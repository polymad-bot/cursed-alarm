import { describe, expect, it } from "vitest";

import { DEFAULT_STEPS } from "../data/defaultSteps";
import { createStepQrPayload, parseStepQrPayload } from "../features/qr/createStepQrPayload";
import { createDraftStep, sanitizeRoutineSteps } from "../features/setup/sanitizeRoutineSteps";
import { advanceAlarm, createAlarmRuntimeState, validateAlarmScan } from "../features/alarm/alarmRuntime";
import { buildQrSheetHtml } from "../features/print/buildQrSheetHtml";
import { validateActivationScan } from "../features/activation/validateActivationScan";
import {
    buildDailyAlarmNotificationContent,
    getNextOccurrenceFromTimeString,
    isValidAlarmTime,
} from "../features/schedule/alarmSchedule";
import { buildAlarmChannelSpec, buildOneShotAlarmTrigger, buildSnoozeRamp } from "../features/alarm/alarmExperience";
import { buildAlarmPlaybackPlan, getAlarmRampVolumeAtTick } from "../features/alarm/alarmPlaybackPlan";
import { ALARM_KEEP_AWAKE_TAG, buildAlarmWakePlan } from "../features/device/alarmWakePlan";
import {
    ANDROID_EXACT_ALARM_PERMISSIONS,
    buildAndroidExactAlarmPlan,
} from "../features/schedule/androidExactAlarmPlan";
import {
    buildNativeAlarmScheduleRequest,
    chooseAlarmSchedulingBackend,
} from "../features/schedule/alarmSchedulingPlan";

function expectLocalDateParts(
    value: Date,
    expected: { year: number; month: number; day: number; hour: number; minute: number },
) {
    expect(value.getFullYear()).toBe(expected.year);
    expect(value.getMonth()).toBe(expected.month - 1);
    expect(value.getDate()).toBe(expected.day);
    expect(value.getHours()).toBe(expected.hour);
    expect(value.getMinutes()).toBe(expected.minute);
}

describe("sanitizeRoutineSteps", () => {
    it("keeps required defaults, preserves custom metadata, and caps the routine at 3 steps", () => {
        const steps = sanitizeRoutineSteps([
            createDraftStep({ id: "step-1", title: "Shower", delaySeconds: 0 }),
            createDraftStep({ id: "step-2", title: "Brush", delaySeconds: 60 }),
            createDraftStep({ id: "step-3", title: "Breakfast", delaySeconds: 180 }),
            createDraftStep({ title: "Vitamins", emoji: "pill", qrLabel: "Supplements", delaySeconds: 240 }),
            createDraftStep({ title: "Make bed", emoji: "bed", qrLabel: "Bed done", delaySeconds: 300 }),
            createDraftStep({ title: "Walk", emoji: "walk", qrLabel: "Outside", delaySeconds: 420 }),
            createDraftStep({ title: "Should be dropped", delaySeconds: 480 }),
        ]);

        expect(steps).toHaveLength(3);
        expect(steps[0]).toMatchObject({ title: "Shower", qrLabel: "Shower" });
        expect(steps[2].title).toBe("Breakfast");
    });

    it("rejects blank step titles and negative delays", () => {
        expect(() =>
            sanitizeRoutineSteps([
                createDraftStep({ id: "step-1", title: " ", delaySeconds: 0 }),
                ...DEFAULT_STEPS.slice(1),
            ]),
        ).toThrow(/title/i);

        expect(() =>
            sanitizeRoutineSteps([
                createDraftStep({ id: "step-1", title: "Wake", delaySeconds: -5 }),
                ...DEFAULT_STEPS.slice(1),
            ]),
        ).toThrow(/delay/i);
    });
});

describe("QR payloads and activation", () => {
    it("creates stable QR payloads that can be parsed and validated", () => {
        const payload = createStepQrPayload(1);

        expect(parseStepQrPayload(payload)).toMatchObject({
            stepIndex: 1,
        });

        const result = validateActivationScan({
            expectedStepIndex: 1,
            scannedValue: payload,
        });

        expect(result.isValid).toBe(true);
    });

    it("rejects wrong step number and unsupported dynamic QR indexes", () => {
        const payload = createStepQrPayload(1);

        const result = validateActivationScan({
            expectedStepIndex: 0,
            scannedValue: payload,
        });

        expect(result.isValid).toBe(false);
        expect(result.reason).toMatch(/QR code/i);
        expect(() => createStepQrPayload(3)).toThrow(/3 fixed QR payloads/i);
        expect(() => parseStepQrPayload("MR:4")).toThrow(/valid MoverUp QR/i);
    });
});

describe("alarm runtime progression", () => {
    it("rings immediately for the first step and waits for delayed later steps", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            steps: DEFAULT_STEPS,
            startedAt: "2026-05-07T12:00:00.000Z",
        });

        const wrongScan = createStepQrPayload(1);
        expect(validateAlarmScan(runtime, wrongScan).isValid).toBe(false);

        const correctScan = createStepQrPayload(0);
        expect(validateAlarmScan(runtime, correctScan).isValid).toBe(true);

        const next = advanceAlarm(runtime, correctScan, "2026-05-07T12:01:00.000Z");
        expect(next.currentStepIndex).toBe(1);
        expect(next.status).toBe("waiting");
        expect(next.nextStepDueAt).toBe("2026-05-07T12:01:00.000Z");

        const ringingStep2 = { ...next, status: "ringing" as const };
        const final1 = advanceAlarm(ringingStep2, createStepQrPayload(1), "2026-05-07T12:02:00.000Z");
        expect(final1.currentStepIndex).toBe(2);
        expect(final1.status).toBe("waiting");
        expect(final1.nextStepDueAt).toBe("2026-05-07T12:03:00.000Z");

        const ringingStep3 = { ...final1, status: "ringing" as const };
        const final2 = advanceAlarm(ringingStep3, createStepQrPayload(2), "2026-05-07T12:03:00.000Z");

        expect(final2.status).toBe("completed");
        expect(final2.completedStepIds).toEqual(["step-1", "step-2", "step-3"]);
    });
});

describe("buildQrSheetHtml", () => {
    it("renders simple step labels and real SVG QR codes for printing", async () => {
        const html = await buildQrSheetHtml({
            routineName: "Morning routine",
            steps: DEFAULT_STEPS,
        });

        expect(html).toContain("Morning routine");
        expect(html).toContain("Step 1");
        expect(html).not.toContain(DEFAULT_STEPS[0].qrLabel);
        expect(html).toContain("Tape these QR codes");
        expect(html).toContain("<svg");
        expect((html.match(/<svg/g) ?? []).length).toBe(3);
    });
});

describe("alarm scheduling helpers", () => {
    it("validates alarm time strings", () => {
        expect(isValidAlarmTime("07:30")).toBe(true);
        expect(isValidAlarmTime("23:59")).toBe(true);
        expect(isValidAlarmTime("24:01")).toBe(false);
        expect(isValidAlarmTime("7:30")).toBe(false);
    });

    it("calculates the next alarm occurrence from HH:MM in local time", () => {
        const next = getNextOccurrenceFromTimeString("07:30", new Date(2026, 4, 7, 7, 10));
        expectLocalDateParts(next, { year: 2026, month: 5, day: 7, hour: 7, minute: 30 });

        const wrapped = getNextOccurrenceFromTimeString("07:30", new Date(2026, 4, 7, 7, 45));
        expectLocalDateParts(wrapped, { year: 2026, month: 5, day: 8, hour: 7, minute: 30 });
    });

    it("builds an exactish one-shot trigger for the next occurrence instead of a repeating daily trigger", () => {
        const trigger = buildOneShotAlarmTrigger("07:30", new Date(2026, 4, 7, 7, 45));
        expect(trigger.type).toBe("date");
        expect(trigger.channelId).toBe("moverup-alarm-channel");
        expectLocalDateParts(trigger.date, { year: 2026, month: 5, day: 8, hour: 7, minute: 30 });
    });

    it("builds aggressive Android channel settings for alarm behavior", () => {
        const spec = buildAlarmChannelSpec();
        expect(spec.importance).toBe(7);
        expect(spec.bypassDnd).toBe(true);
        expect(spec.audioAttributes?.usage).toBe(4);
        expect(spec.enableVibrate).toBe(true);
        expect(spec.vibrationPattern).toEqual([0, 500, 250, 500, 250, 750]);
    });

    it("builds an alarm volume ramp that reaches full volume quickly", () => {
        expect(buildSnoozeRamp(0)).toEqual([0.25]);
        expect(buildSnoozeRamp(5)).toEqual([0.25, 0.45, 0.65, 0.8, 0.9, 1]);
    });

    it("builds an alarm playback plan with a looping local asset and shared ramp levels", () => {
        const plan = buildAlarmPlaybackPlan();
        expect(plan.assetModule).toBe("local-alarm-tone");
        expect(plan.shouldLoop).toBe(true);
        expect(plan.tickMs).toBe(2500);
        expect(plan.rampLevels).toEqual([0.25, 0.45, 0.65, 0.8, 0.9, 1]);
    });

    it("caps requested alarm ramp ticks at the final volume", () => {
        expect(getAlarmRampVolumeAtTick(0)).toBe(0.25);
        expect(getAlarmRampVolumeAtTick(3)).toBe(0.8);
        expect(getAlarmRampVolumeAtTick(999)).toBe(1);
    });

    it("builds an alarm wake plan that keeps the screen awake during alarm mode", () => {
        const plan = buildAlarmWakePlan();
        expect(plan.keepAwakeTag).toBe(ALARM_KEEP_AWAKE_TAG);
        expect(plan.keepScreenAwake).toBe(true);
        expect(plan.targetBrightness).toBe(1);
        expect(plan.preferTorchScanner).toBe(true);
    });

    it("builds Android native alarm groundwork with exact-alarm and foreground-service permissions", () => {
        const plan = buildAndroidExactAlarmPlan();
        expect(plan.scheduleMode).toBe("native-exact-alarm-preferred");
        expect(plan.fallbackMode).toBe("expo-notifications-one-shot");
        expect(plan.permissions).toEqual(ANDROID_EXACT_ALARM_PERMISSIONS);
        expect(plan.permissions).toContain("android.permission.SCHEDULE_EXACT_ALARM");
        expect(plan.permissions).toContain("android.permission.USE_FULL_SCREEN_INTENT");
        expect(plan.permissions).toContain("android.permission.FOREGROUND_SERVICE");
        expect(plan.permissions).toContain("android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK");
        expect(plan.permissions).toContain("android.permission.RECEIVE_BOOT_COMPLETED");
        expect(plan.requiresNativeService).toBe(true);
        expect(plan.requestsFullScreenIntent).toBe(true);
    });

    it("prefers native exact alarms on Android when the native module can schedule them", () => {
        expect(
            chooseAlarmSchedulingBackend({
                platformOs: "android",
                nativeModuleAvailable: true,
                canScheduleExactAlarms: true,
            }),
        ).toBe("native-exact-alarm");

        expect(
            chooseAlarmSchedulingBackend({
                platformOs: "android",
                nativeModuleAvailable: false,
                canScheduleExactAlarms: false,
            }),
        ).toBe("expo-notifications");
    });

    it("builds a native exact-alarm request using the next occurrence timestamp", () => {
        const request = buildNativeAlarmScheduleRequest(
            {
                routineId: "routine-1",
                routineName: "Morning routine",
                firstStepTitle: "Enter the shower",
                alarmTime: "07:30",
            },
            new Date(2026, 4, 7, 7, 45),
        );

        expect(request.identifier).toBe("routine-1");
        expect(request.routineName).toBe("Morning routine");
        expect(request.firstStepTitle).toBe("Enter the shower");
        expect(request.alarmTime).toBe("07:30");
        expectLocalDateParts(new Date(request.triggerAtMillis), {
            year: 2026,
            month: 5,
            day: 8,
            hour: 7,
            minute: 30,
        });
    });

    it("builds notification content for the armed routine", () => {
        const content = buildDailyAlarmNotificationContent("Morning routine", DEFAULT_STEPS[0].title);
        expect(content.title).toContain("Morning routine");
        expect(content.body).toContain(DEFAULT_STEPS[0].title);
    });
});
