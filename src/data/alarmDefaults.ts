import type { AlarmConfig } from "../types/alarm";

export const MIN_ALARM_COUNT = 1;
export const MAX_ALARM_COUNT = 10;
export const DEFAULT_FOLLOW_UP_INTERVAL_MINUTES = 5;
export const DEFAULT_FOLLOW_UP_INTERVALS = [5, 10];

export const DEFAULT_CONFIG: AlarmConfig = {
    routineId: "routine-moverup-default",
    alarmTime: "07:00",
    activationValidated: false,
    isAlarmArmed: false,
    scheduledNotificationId: null,
    followUpIntervals: [...DEFAULT_FOLLOW_UP_INTERVALS],
};
