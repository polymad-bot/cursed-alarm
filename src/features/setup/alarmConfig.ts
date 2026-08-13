import {
    ALL_REPEAT_DAYS,
    DEFAULT_CONFIG,
    DEFAULT_FOLLOW_UP_INTERVAL_MINUTES,
    DEFAULT_FOLLOW_UP_INTERVALS,
    MAX_ALARM_COUNT,
} from "../../data/alarmDefaults";
import type { AlarmConfig, RepeatDay } from "../../types/alarm";
import { isValidAlarmTime } from "../schedule/alarmSchedule";

export function sanitizeIntervalMinutes(value: unknown, fallback: number): number {
    const numeric = typeof value === "number" ? value : Number(value);
    if (!Number.isInteger(numeric) || numeric < 1 || numeric > 30) {
        return fallback;
    }
    return numeric;
}

export function migrateAlarmConfig(value: unknown): AlarmConfig {
    if (!value || typeof value !== "object") return { ...DEFAULT_CONFIG, followUpIntervals: [...DEFAULT_FOLLOW_UP_INTERVALS] };
    const raw = value as Record<string, unknown>;
    const legacySteps = Array.isArray(raw.steps) ? raw.steps : [];
    const checkpoints = Array.isArray(raw.checkpoints) ? raw.checkpoints : [];
    const savedFollowUps = Array.isArray(raw.followUpIntervals) ? raw.followUpIntervals : null;
    const legacySource = checkpoints.length > 0 ? checkpoints.slice(1) : legacySteps.slice(1);
    const source = savedFollowUps ?? (legacySource.length > 0 ? legacySource : DEFAULT_FOLLOW_UP_INTERVALS);
    const followUpIntervals = source.slice(0, MAX_ALARM_COUNT - 1).map((item, index) => {
        const record = item && typeof item === "object" ? item as Record<string, unknown> : null;
        const legacyMinutes = typeof record?.delaySeconds === "number"
            ? Math.round(record.delaySeconds / 60)
            : undefined;
        const value = record?.intervalMinutes ?? legacyMinutes ?? item;
        const fallback = savedFollowUps === null && index === 1 ? 10 : DEFAULT_FOLLOW_UP_INTERVAL_MINUTES;
        return sanitizeIntervalMinutes(value, fallback);
    });

    const alarmTime = typeof raw.alarmTime === "string" && isValidAlarmTime(raw.alarmTime)
        ? raw.alarmTime
        : DEFAULT_CONFIG.alarmTime;
    const activationValidated = raw.activationValidated === true;
    const repeatDays = sanitizeRepeatDays(raw.repeatDays);

    return {
        routineId: typeof raw.routineId === "string" ? raw.routineId : DEFAULT_CONFIG.routineId,
        alarmTime,
        repeatDays,
        activationValidated,
        isAlarmArmed: activationValidated && raw.isAlarmArmed === true,
        scheduledNotificationId:
            activationValidated && typeof raw.scheduledNotificationId === "string"
                ? raw.scheduledNotificationId
                : null,
        followUpIntervals,
    };
}

export function sanitizeRepeatDays(value: unknown): RepeatDay[] {
    if (!Array.isArray(value)) return [...ALL_REPEAT_DAYS];
    const repeatDays = Array.from(new Set(
        value.filter((day): day is RepeatDay =>
            Number.isInteger(day) && Number(day) >= 0 && Number(day) <= 6,
        ),
    )).sort((a, b) => a - b);
    return repeatDays.length > 0 ? repeatDays : [...ALL_REPEAT_DAYS];
}

export function toggleRepeatDay(config: AlarmConfig, day: RepeatDay): AlarmConfig {
    const isSelected = config.repeatDays.includes(day);
    if (isSelected && config.repeatDays.length === 1) return config;
    const repeatDays = isSelected
        ? config.repeatDays.filter((selectedDay) => selectedDay !== day)
        : [...config.repeatDays, day].sort((a, b) => a - b);
    return {
        ...config,
        repeatDays,
        isAlarmArmed: false,
        scheduledNotificationId: null,
    };
}

export function updateFollowUpInterval(config: AlarmConfig, index: number, value: number): AlarmConfig {
    const followUpIntervals = config.followUpIntervals.map((interval, intervalIndex) =>
        intervalIndex === index ? sanitizeIntervalMinutes(value, interval) : interval,
    );
    return disarmedConfig(config, followUpIntervals);
}

export function addFollowUpAlarm(config: AlarmConfig): AlarmConfig {
    if (config.followUpIntervals.length >= MAX_ALARM_COUNT - 1) return config;
    return disarmedConfig(config, [...config.followUpIntervals, DEFAULT_FOLLOW_UP_INTERVAL_MINUTES]);
}

export function removeFollowUpAlarm(config: AlarmConfig, index: number): AlarmConfig {
    if (index < 0 || index >= config.followUpIntervals.length) return config;
    return disarmedConfig(config, config.followUpIntervals.filter((_, intervalIndex) => intervalIndex !== index));
}

function disarmedConfig(config: AlarmConfig, followUpIntervals: number[]): AlarmConfig {
    return { ...config, followUpIntervals, isAlarmArmed: false, scheduledNotificationId: null };
}
