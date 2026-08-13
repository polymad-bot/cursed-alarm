import type { AlarmConfig, RepeatDay } from "../types/alarm";

export const MIN_ALARM_COUNT = 1;
export const MAX_ALARM_COUNT = 10;
export const DEFAULT_FOLLOW_UP_INTERVAL_MINUTES = 5;
export const DEFAULT_FOLLOW_UP_INTERVALS = [5, 10];
export const ALL_REPEAT_DAYS: RepeatDay[] = [0, 1, 2, 3, 4, 5, 6];

export const DEFAULT_CONFIG: AlarmConfig = {
    routineId: "routine-moverup-default",
    alarmTime: "07:00",
    repeatDays: [...ALL_REPEAT_DAYS],
    activationValidated: false,
    isAlarmArmed: false,
    scheduledNotificationId: null,
    followUpIntervals: [...DEFAULT_FOLLOW_UP_INTERVALS],
};
