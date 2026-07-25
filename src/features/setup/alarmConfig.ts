import { DEFAULT_CHECKPOINTS, DEFAULT_CONFIG } from "../../data/defaultSteps";
import type { AlarmConfig } from "../../types/alarm";
import { isValidAlarmTime } from "../schedule/alarmSchedule";

export function sanitizeIntervalMinutes(value: unknown, fallback: number): number {
    const numeric = typeof value === "number" ? value : Number(value);
    if (!Number.isInteger(numeric) || numeric < 1 || numeric > 30) {
        return fallback;
    }
    return numeric;
}

export function migrateAlarmConfig(value: unknown): AlarmConfig {
    if (!value || typeof value !== "object") return DEFAULT_CONFIG;
    const raw = value as Record<string, unknown>;
    const legacySteps = Array.isArray(raw.steps) ? raw.steps : [];
    const checkpoints = Array.isArray(raw.checkpoints) ? raw.checkpoints : [];
    const intervalAt = (index: 1 | 2, fallback: number) => {
        const checkpoint = checkpoints[index] as Record<string, unknown> | undefined;
        const legacy = legacySteps[index] as Record<string, unknown> | undefined;
        const legacyMinutes = typeof legacy?.delaySeconds === "number" ? Math.round(legacy.delaySeconds / 60) : undefined;
        return sanitizeIntervalMinutes(checkpoint?.intervalMinutes ?? legacyMinutes, fallback);
    };

    const alarmTime = typeof raw.alarmTime === "string" && isValidAlarmTime(raw.alarmTime)
        ? raw.alarmTime
        : DEFAULT_CONFIG.alarmTime;
    const activationValidated = raw.activationValidated === true;

    return {
        routineId: typeof raw.routineId === "string" ? raw.routineId : DEFAULT_CONFIG.routineId,
        alarmTime,
        activationValidated,
        isAlarmArmed: activationValidated && raw.isAlarmArmed === true,
        scheduledNotificationId:
            activationValidated && typeof raw.scheduledNotificationId === "string"
                ? raw.scheduledNotificationId
                : null,
        checkpoints: [
            { ...DEFAULT_CHECKPOINTS[0] },
            { ...DEFAULT_CHECKPOINTS[1], intervalMinutes: intervalAt(1, 5) },
            { ...DEFAULT_CHECKPOINTS[2], intervalMinutes: intervalAt(2, 10) },
        ],
    };
}

export function updateCheckpointInterval(config: AlarmConfig, index: 1 | 2, value: number): AlarmConfig {
    const checkpoints = config.checkpoints.map((checkpoint, checkpointIndex) =>
        checkpointIndex === index ? { ...checkpoint, intervalMinutes: value } : checkpoint,
    ) as AlarmConfig["checkpoints"];
    return { ...config, checkpoints, isAlarmArmed: false, scheduledNotificationId: null };
}
