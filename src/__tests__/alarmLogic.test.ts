import { describe, expect, it } from "vitest";

import { ALL_REPEAT_DAYS, DEFAULT_CONFIG, MAX_ALARM_COUNT } from "../data/alarmDefaults";
import type { RepeatDay } from "../types/alarm";
import { validateActivationScan } from "../features/activation/validateActivationScan";
import { advanceAlarm, createAlarmRuntimeState, validateAlarmScan } from "../features/alarm/alarmRuntime";
import { buildAlarmChannelSpec, buildOneShotAlarmTrigger } from "../features/alarm/alarmExperience";
import { buildAlarmWakePlan } from "../features/device/alarmWakePlan";
import { buildQrSheetHtml } from "../features/print/buildQrSheetHtml";
import { isSharedQrPayload, SHARED_QR_PAYLOAD } from "../features/qr/sharedQrPayload";
import { formatRepeatDays, getNextOccurrenceFromTimeString, isValidAlarmTime } from "../features/schedule/alarmSchedule";
import { buildNativeAlarmScheduleRequest, chooseAlarmSchedulingBackend } from "../features/schedule/alarmSchedulingPlan";
import {
    addFollowUpAlarm,
    migrateAlarmConfig,
    removeFollowUpAlarm,
    sanitizeIntervalMinutes,
    sanitizeRepeatDays,
    toggleRepeatDay,
    updateFollowUpInterval,
} from "../features/setup/alarmConfig";

describe("dynamic alarm configuration", () => {
    it("accepts only whole intervals from 1 to 30 minutes", () => {
        expect(sanitizeIntervalMinutes(1, 5)).toBe(1);
        expect(sanitizeIntervalMinutes(30, 5)).toBe(30);
        expect(sanitizeIntervalMinutes(0, 5)).toBe(5);
        expect(sanitizeIntervalMinutes(2.5, 5)).toBe(5);
        expect(sanitizeIntervalMinutes(31, 5)).toBe(5);
    });

    it("migrates current checkpoint data and preserves safe alarm state", () => {
        const migrated = migrateAlarmConfig({
            routineId: "current-routine",
            alarmTime: "06:45",
            activationValidated: true,
            isAlarmArmed: true,
            scheduledNotificationId: "native-id",
            checkpoints: [
                { id: "qr-1", intervalMinutes: 0 },
                { id: "qr-2", intervalMinutes: 3 },
                { id: "qr-3", intervalMinutes: 12 },
            ],
        });
        expect(migrated.followUpIntervals).toEqual([3, 12]);
        expect(migrated.isAlarmArmed).toBe(true);
        expect(migrated.scheduledNotificationId).toBe("native-id");
        expect(migrated.repeatDays).toEqual(ALL_REPEAT_DAYS);
    });

    it("migrates older delays and defaults malformed configuration", () => {
        expect(migrateAlarmConfig({
            steps: [{ delaySeconds: 0 }, { delaySeconds: 180 }, { delaySeconds: 720 }],
        }).followUpIntervals).toEqual([3, 12]);

        const malformed = migrateAlarmConfig({ alarmTime: "99:00", isAlarmArmed: true });
        expect(malformed.alarmTime).toBe("07:00");
        expect(malformed.followUpIntervals).toEqual([5, 10]);
        expect(malformed.isAlarmArmed).toBe(false);
    });

    it("preserves a valid one-alarm configuration", () => {
        const migrated = migrateAlarmConfig({ activationValidated: true, followUpIntervals: [] });
        expect(migrated.followUpIntervals).toEqual([]);
        expect(migrated.activationValidated).toBe(true);
    });

    it("adds, edits, and removes follow-up alarms while disarming", () => {
        const oneAlarm = { ...DEFAULT_CONFIG, isAlarmArmed: true, followUpIntervals: [] };
        const added = addFollowUpAlarm(oneAlarm);
        expect(added.followUpIntervals).toEqual([5]);
        expect(added.isAlarmArmed).toBe(false);

        const edited = updateFollowUpInterval(added, 0, 8);
        expect(edited.followUpIntervals).toEqual([8]);
        expect(removeFollowUpAlarm(edited, 0).followUpIntervals).toEqual([]);
    });

    it("caps the sequence at ten alarms", () => {
        let config = { ...DEFAULT_CONFIG, followUpIntervals: [] as number[] };
        for (let index = 0; index < 20; index += 1) config = addFollowUpAlarm(config);
        expect(config.followUpIntervals).toHaveLength(MAX_ALARM_COUNT - 1);
    });

    it("sanitizes repeat days and prevents removing the final day", () => {
        expect(sanitizeRepeatDays([5, 1, 5, 9, -1])).toEqual([1, 5]);
        expect(sanitizeRepeatDays([])).toEqual(ALL_REPEAT_DAYS);
        const mondayOnly = { ...DEFAULT_CONFIG, repeatDays: [1] as RepeatDay[] };
        expect(toggleRepeatDay(mondayOnly, 1)).toBe(mondayOnly);
        expect(toggleRepeatDay(mondayOnly, 3).repeatDays).toEqual([1, 3]);
    });
});

describe("shared QR verification and alarm progression", () => {
    it("accepts only the reusable QR 1 payload", () => {
        expect(SHARED_QR_PAYLOAD).toBe("MR:1");
        expect(isSharedQrPayload(" MR:1 ")).toBe(true);
        expect(isSharedQrPayload("MR:2")).toBe(false);
        expect(validateActivationScan("MR:1").isValid).toBe(true);
        expect(validateActivationScan("MR:3").isValid).toBe(false);
    });

    it("uses the same QR for every alarm and starts intervals at each scan", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            followUpIntervals: [5, 10],
            startedAt: "2026-05-07T06:00:00.000Z",
        });
        expect(validateAlarmScan(runtime, "MR:2").isValid).toBe(false);
        const afterFirst = advanceAlarm(runtime, "MR:1", "2026-05-07T06:02:00.000Z");
        expect(afterFirst.currentAlarmIndex).toBe(1);
        expect(afterFirst.nextAlarmDueAt).toBe("2026-05-07T06:07:00.000Z");

        const afterSecond = advanceAlarm({ ...afterFirst, status: "ringing" }, "MR:1", "2026-05-07T06:08:00.000Z");
        expect(afterSecond.currentAlarmIndex).toBe(2);
        expect(afterSecond.nextAlarmDueAt).toBe("2026-05-07T06:18:00.000Z");

        const complete = advanceAlarm({ ...afterSecond, status: "ringing" }, "MR:1", "2026-05-07T06:19:00.000Z");
        expect(complete.status).toBe("completed");
    });

    it("completes a one-alarm sequence after one scan", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            followUpIntervals: [],
            startedAt: "2026-05-07T06:00:00.000Z",
        });
        expect(advanceAlarm(runtime, "MR:1", "2026-05-07T06:01:00.000Z").status).toBe("completed");
    });

    it("reconstructs and completes the tenth native follow-up alarm", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-10",
            followUpIntervals: Array.from({ length: 9 }, () => 1),
            startedAt: "2026-05-07T06:10:00.000Z",
            currentAlarmIndex: 9,
        });
        expect(runtime.currentAlarmIndex).toBe(9);
        expect(advanceAlarm(runtime, "MR:1", "2026-05-07T06:11:00.000Z").status).toBe("completed");
    });
});

describe("print sheet", () => {
    it("renders exactly four identical, unnumbered QR copies", async () => {
        const html = await buildQrSheetHtml();
        expect((html.match(/<svg/g) ?? [])).toHaveLength(4);
        expect(html).toContain("4 IDENTICAL COPIES");
        expect(html).toContain("Any printed copy works for every alarm.");
        expect(html).not.toContain("QR 1");
        expect(html).not.toContain("QR 3");
    });
});

describe("scheduling and device plans", () => {
    it("validates time and calculates the next local occurrence", () => {
        expect(isValidAlarmTime("07:30")).toBe(true);
        expect(isValidAlarmTime("7:30")).toBe(false);
        const next = getNextOccurrenceFromTimeString("07:30", new Date(2026, 4, 7, 7, 45));
        expect(next.getDate()).toBe(8);
        expect(next.getHours()).toBe(7);
        const nextMonday = getNextOccurrenceFromTimeString("07:30", new Date(2026, 4, 7, 7, 45), [1]);
        expect(nextMonday.getDate()).toBe(11);
        expect(formatRepeatDays([1, 2, 3, 4, 5])).toBe("Weekdays");
        expect(formatRepeatDays([0, 6])).toBe("Weekends");
    });

    it("builds the fallback one-shot trigger and native request", () => {
        expect(buildOneShotAlarmTrigger("07:30", [1], new Date(2026, 4, 7, 7, 45)).date.getDate()).toBe(11);
        const request = buildNativeAlarmScheduleRequest({
            routineId: "r1",
            routineName: "MoverUp Alarm",
            firstStepTitle: "Scan your QR code",
            alarmTime: "07:30",
            repeatDays: [1],
        }, new Date(2026, 4, 7, 7, 45));
        expect(request.identifier).toBe("r1");
        expect(new Date(request.triggerAtMillis).getDate()).toBe(11);
        expect(request.repeatDays).toEqual([1]);
    });

    it("prefers native exact alarms and keeps wake behavior", () => {
        expect(chooseAlarmSchedulingBackend({
            platformOs: "android",
            nativeModuleAvailable: true,
            canScheduleExactAlarms: true,
        })).toBe("native-exact-alarm");
        expect(buildAlarmChannelSpec().bypassDnd).toBe(true);
        expect(buildAlarmWakePlan()).toMatchObject({ keepScreenAwake: true, targetBrightness: 1 });
    });
});
