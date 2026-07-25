import type { AlarmConfig, AlarmCheckpoint } from "../types/alarm";

export const STEP_QR_PAYLOADS: readonly [string, string, string] = ["MR:1", "MR:2", "MR:3"];

export const DEFAULT_CHECKPOINTS: [AlarmCheckpoint, AlarmCheckpoint, AlarmCheckpoint] = [
    { id: "qr-1", intervalMinutes: 0 },
    { id: "qr-2", intervalMinutes: 5 },
    { id: "qr-3", intervalMinutes: 10 },
];

// Kept as an alias for small pure helpers and older imports during migration.
export const DEFAULT_STEPS = DEFAULT_CHECKPOINTS;

export const DEFAULT_CONFIG: AlarmConfig = {
    routineId: "routine-moverup-default",
    alarmTime: "07:00",
    activationValidated: false,
    isAlarmArmed: false,
    scheduledNotificationId: null,
    checkpoints: DEFAULT_CHECKPOINTS,
};
