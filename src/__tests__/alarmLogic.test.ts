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

describe("sanitizeRoutineSteps", () => {
    it("keeps required defaults, preserves custom metadata, and caps the routine at 6 steps", () => {
        const steps = sanitizeRoutineSteps([
            createDraftStep({ id: "step-1", title: "Shower", delaySeconds: 0 }),
            createDraftStep({ id: "step-2", title: "Brush", delaySeconds: 60 }),
            createDraftStep({ id: "step-3", title: "Breakfast", delaySeconds: 180 }),
            createDraftStep({ title: "Vitamins", emoji: "💊", qrLabel: "Supplements", delaySeconds: 240 }),
            createDraftStep({ title: "Make bed", emoji: "🛏️", qrLabel: "Bed done", delaySeconds: 300 }),
            createDraftStep({ title: "Walk", emoji: "🚶", qrLabel: "Outside", delaySeconds: 420 }),
            createDraftStep({ title: "Should be dropped", delaySeconds: 480 }),
        ]);

        expect(steps).toHaveLength(6);
        expect(steps[3]).toMatchObject({ title: "Vitamins", emoji: "💊", qrLabel: "Supplements" });
        expect(steps[5].title).toBe("Walk");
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
        const payload = createStepQrPayload(1); // step index 1 = MR:2

        expect(parseStepQrPayload(payload)).toMatchObject({
            stepIndex: 1,
        });

        const result = validateActivationScan({
            expectedStepIndex: 1,
            scannedValue: payload,
        });

        expect(result.isValid).toBe(true);
    });

    it("rejects wrong step number", () => {
        const payload = createStepQrPayload(1); // step 2

        const result = validateActivationScan({
            expectedStepIndex: 0, // expecting step 1
            scannedValue: payload,
        });

        expect(result.isValid).toBe(false);
        expect(result.reason).toMatch(/QR code/i);
    });
});

describe("alarm runtime progression", () => {
    it("only advances when the expected step QR is scanned", () => {
        const runtime = createAlarmRuntimeState({
            routineId: "routine-1",
            steps: DEFAULT_STEPS,
            startedAt: "2026-05-07T12:00:00.000Z",
        });

        const wrongScan = createStepQrPayload(1); // step 2, wrong for currentStepIndex=0

        expect(validateAlarmScan(runtime, wrongScan).isValid).toBe(false);

        const correctScan = createStepQrPayload(0); // step 1

        const validation = validateAlarmScan(runtime, correctScan);
        expect(validation.isValid).toBe(true);

        const next = advanceAlarm(runtime, correctScan, "2026-05-07T12:01:00.000Z");
        expect(next.currentStepIndex).toBe(1);
        expect(next.status).toBe("ringing");

        const final1 = advanceAlarm(next, createStepQrPayload(1), "2026-05-07T12:02:00.000Z");
        const final2 = advanceAlarm(final1, createStepQrPayload(2), "2026-05-07T12:03:00.000Z");

        expect(final2.status).toBe("completed");
        expect(final2.completedStepIds).toEqual(["step-1", "step-2", "step-3"]);
    });
});

describe("buildQrSheetHtml", () => {
    it("renders step labels and real SVG QR codes for printing", async () => {
        const html = await buildQrSheetHtml({
            routineName: "Morning routine",
            steps: DEFAULT_STEPS,
        });

        expect(html).toContain("Morning routine");
        expect(html).toContain(DEFAULT_STEPS[0].qrLabel);
        expect(html).toContain("Tape these QR codes");
        expect(html).toContain("<svg");
        // 3 SVG QR codes embedded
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

    it("calculates the next alarm occurrence from HH:MM", () => {
        const next = getNextOccurrenceFromTimeString("07:30", new Date("2026-05-07T07:10:00.000Z"));
        expect(next.toISOString()).toBe("2026-05-07T07:30:00.000Z");

        const wrapped = getNextOccurrenceFromTimeString("07:30", new Date("2026-05-07T07:45:00.000Z"));
        expect(wrapped.toISOString()).toBe("2026-05-08T07:30:00.000Z");
    });

    it("builds an exactish one-shot trigger for the next occurrence instead of a repeating daily trigger", () => {
        const trigger = buildOneShotAlarmTrigger("07:30", new Date("2026-05-07T07:45:00.000Z"));
        expect(trigger.type).toBe("date");
        expect(trigger.channelId).toBe("moverup-alarm-channel");
        expect(trigger.date.toISOString()).toBe("2026-05-08T07:30:00.000Z");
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
        expect(plan.permissions).toContain("android.permission.FOREGROUND_SERVICE");
        expect(plan.permissions).toContain("android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK");
        expect(plan.permissions).toContain("android.permission.RECEIVE_BOOT_COMPLETED");
        expect(plan.requiresNativeService).toBe(true);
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
            new Date("2026-05-07T07:45:00.000Z"),
        );

        expect(request.identifier).toBe("routine-1");
        expect(request.routineName).toBe("Morning routine");
        expect(request.firstStepTitle).toBe("Enter the shower");
        expect(request.alarmTime).toBe("07:30");
        expect(request.triggerAtMillis).toBe(new Date("2026-05-08T07:30:00.000Z").getTime());
    });

    it("builds notification content for the armed routine", () => {
        const content = buildDailyAlarmNotificationContent("Morning routine", DEFAULT_STEPS[0].title);
        expect(content.title).toContain("Morning routine");
        expect(content.body).toContain(DEFAULT_STEPS[0].title);
    });
});
