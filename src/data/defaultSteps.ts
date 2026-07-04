import type { AlarmConfig, AlarmStep } from "../types/alarm";

// Short, fixed QR payload strings — small QR codes are easier to scan.
// MR:1, MR:2, MR:3 are the only valid values the scanner will accept.
export const STEP_QR_PAYLOADS: readonly [string, string, string] = ["MR:1", "MR:2", "MR:3"];

export const DEFAULT_STEPS: AlarmStep[] = [
    {
        id: "step-1",
        title: "Enter the shower",
        delaySeconds: 0,
        emoji: "🚿",
        qrLabel: "Shower door",
        kind: "default",
    },
    {
        id: "step-2",
        title: "Wash face and brush teeth",
        delaySeconds: 60,
        emoji: "🪥",
        qrLabel: "Bathroom mirror",
        kind: "default",
    },
    {
        id: "step-3",
        title: "Prepare breakfast",
        delaySeconds: 180,
        emoji: "🍳",
        qrLabel: "Fridge door",
        kind: "default",
    },
];

export const DEFAULT_CONFIG: AlarmConfig = {
    routineId: "routine-moverup-default",
    routineName: "Morning routine",
    alarmTime: "07:00",
    soundName: "Classic alarm",
    activationValidated: false,
    isAlarmArmed: false,
    scheduledNotificationId: null,
    steps: DEFAULT_STEPS,
};
