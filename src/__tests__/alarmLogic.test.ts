import { describe, expect, it } from "vitest";

import { DEFAULT_CHECKPOINTS } from "../data/defaultSteps";
import { validateActivationScan } from "../features/activation/validateActivationScan";
import { advanceAlarm, createAlarmRuntimeState, validateAlarmScan } from "../features/alarm/alarmRuntime";
import { buildAlarmChannelSpec, buildOneShotAlarmTrigger } from "../features/alarm/alarmExperience";
import { buildAlarmPlaybackPlan, getAlarmRampVolumeAtTick } from "../features/alarm/alarmPlaybackPlan";
import { buildAlarmWakePlan } from "../features/device/alarmWakePlan";
import { buildQrSheetHtml } from "../features/print/buildQrSheetHtml";
import { createStepQrPayload, parseStepQrPayload } from "../features/qr/createStepQrPayload";
import { getNextOccurrenceFromTimeString, isValidAlarmTime } from "../features/schedule/alarmSchedule";
import { buildNativeAlarmScheduleRequest, chooseAlarmSchedulingBackend } from "../features/schedule/alarmSchedulingPlan";
import { migrateAlarmConfig, sanitizeIntervalMinutes, updateCheckpointInterval } from "../features/setup/alarmConfig";

describe("simplified alarm configuration", () => {
    it("accepts only whole intervals from 1 to 30 minutes", () => {
        expect(sanitizeIntervalMinutes(1, 5)).toBe(1);
        expect(sanitizeIntervalMinutes(30, 5)).toBe(30);
        expect(sanitizeIntervalMinutes(0, 5)).toBe(5);
        expect(sanitizeIntervalMinutes(2.5, 5)).toBe(5);
        expect(sanitizeIntervalMinutes(31, 5)).toBe(5);
    });

    it("migrates legacy delays and preserves safe alarm state", () => {
        const migrated = migrateAlarmConfig({
            routineId: "old-routine",
            alarmTime: "06:45",
            activationValidated: true,
            isAlarmArmed: true,
            scheduledNotificationId: "native-id",
            steps: [{ delaySeconds: 0 }, { delaySeconds: 180 }, { delaySeconds: 720 }],
        });
        expect(migrated.checkpoints.map((item) => item.intervalMinutes)).toEqual([0, 3, 12]);
        expect(migrated.isAlarmArmed).toBe(true);
        expect(migrated.scheduledNotificationId).toBe("native-id");
    });

    it("defaults invalid legacy values and does not preserve an unverified armed state", () => {
        const migrated = migrateAlarmConfig({ alarmTime: "99:00", isAlarmArmed: true });
        expect(migrated.alarmTime).toBe("07:00");
        expect(migrated.checkpoints.map((item) => item.intervalMinutes)).toEqual([0, 5, 10]);
        expect(migrated.isAlarmArmed).toBe(false);
    });

    it("edits intervals without invalidating QR verification", () => {
        const config = migrateAlarmConfig({ activationValidated: true });
        const next = updateCheckpointInterval(config, 1, 8);
        expect(next.activationValidated).toBe(true);
        expect(next.checkpoints[1].intervalMinutes).toBe(8);
        expect(next.isAlarmArmed).toBe(false);
    });
});

describe("QR verification and alarm progression", () => {
    it("creates and parses the three stable QR payloads", () => {
        expect(parseStepQrPayload(createStepQrPayload(0))).toEqual({ stepIndex: 0 });
        expect(parseStepQrPayload(createStepQrPayload(2))).toEqual({ stepIndex: 2 });
        expect(() => createStepQrPayload(3)).toThrow();
    });

    it("requires setup verification in number order", () => {
        expect(validateActivationScan({ expectedStepIndex: 0, scannedValue: "MR:1" }).isValid).toBe(true);
        expect(validateActivationScan({ expectedStepIndex: 0, scannedValue: "MR:2" }).isValid).toBe(false);
    });

    it("starts each interval at the preceding successful scan", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            checkpoints: DEFAULT_CHECKPOINTS,
            startedAt: "2026-05-07T06:00:00.000Z",
        });
        expect(validateAlarmScan(runtime, "MR:2").isValid).toBe(false);
        const afterFirst = advanceAlarm(runtime, "MR:1", "2026-05-07T06:02:00.000Z");
        expect(afterFirst.currentCheckpointIndex).toBe(1);
        expect(afterFirst.nextAlarmDueAt).toBe("2026-05-07T06:07:00.000Z");
        const afterSecond = advanceAlarm({ ...afterFirst, status: "ringing" }, "MR:2", "2026-05-07T06:08:00.000Z");
        expect(afterSecond.nextAlarmDueAt).toBe("2026-05-07T06:18:00.000Z");
        const complete = advanceAlarm({ ...afterSecond, status: "ringing" }, "MR:3", "2026-05-07T06:19:00.000Z");
        expect(complete.status).toBe("completed");
        expect(complete.completedCheckpointIds).toEqual(["qr-1", "qr-2", "qr-3"]);
    });

    it("reconstructs the correct checkpoint after a native follow-up wake", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            checkpoints: DEFAULT_CHECKPOINTS,
            startedAt: "2026-05-07T06:10:00.000Z",
            currentCheckpointIndex: 2,
        });
        expect(runtime.status).toBe("ringing");
        expect(runtime.currentCheckpointIndex).toBe(2);
        expect(runtime.completedCheckpointIds).toEqual(["qr-1", "qr-2"]);
        expect(validateAlarmScan(runtime, "MR:3").isValid).toBe(true);
    });
});

describe("print sheet", () => {
    it("renders exactly three numbered QR codes without step names or icons", async () => {
        const html = await buildQrSheetHtml();
        expect((html.match(/<svg/g) ?? [])).toHaveLength(3);
        expect(html).toContain("QR 1");
        expect(html).toContain("QR 3");
        expect(html).not.toContain("Shower");
        expect(html).not.toContain("emoji");
    });
});

describe("scheduling and device plans", () => {
    it("validates time and calculates the next local occurrence", () => {
        expect(isValidAlarmTime("07:30")).toBe(true);
        expect(isValidAlarmTime("7:30")).toBe(false);
        const next = getNextOccurrenceFromTimeString("07:30", new Date(2026, 4, 7, 7, 45));
        expect(next.getDate()).toBe(8);
        expect(next.getHours()).toBe(7);
    });

    it("builds the fallback one-shot trigger and native request", () => {
        expect(buildOneShotAlarmTrigger("07:30", new Date(2026, 4, 7, 7, 45)).type).toBe("date");
        const request = buildNativeAlarmScheduleRequest({ routineId: "r1", routineName: "MoverUp Alarm", firstStepTitle: "Scan QR 1", alarmTime: "07:30" }, new Date(2026, 4, 7, 7, 45));
        expect(request.identifier).toBe("r1");
        expect(new Date(request.triggerAtMillis).getDate()).toBe(8);
    });

    it("prefers the available native exact alarm backend", () => {
        expect(chooseAlarmSchedulingBackend({ platformOs: "android", nativeModuleAvailable: true, canScheduleExactAlarms: true })).toBe("native-exact-alarm");
        expect(chooseAlarmSchedulingBackend({ platformOs: "ios", nativeModuleAvailable: false, canScheduleExactAlarms: false })).toBe("expo-notifications");
    });

    it("keeps aggressive alarm playback and wake behavior", () => {
        expect(buildAlarmChannelSpec().bypassDnd).toBe(true);
        expect(buildAlarmPlaybackPlan().shouldLoop).toBe(true);
        expect(getAlarmRampVolumeAtTick(999)).toBe(1);
        expect(buildAlarmWakePlan()).toMatchObject({ keepScreenAwake: true, targetBrightness: 1 });
    });
});
