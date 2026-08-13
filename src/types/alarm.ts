export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type AlarmConfig = {
    routineId: string;
    alarmTime: string;
    repeatDays: RepeatDay[];
    activationValidated: boolean;
    isAlarmArmed: boolean;
    scheduledNotificationId: string | null;
    followUpIntervals: number[];
};

export type AlarmRuntimeStatus = "ringing" | "waiting" | "completed";

export type AlarmRuntimeState = {
    routineId: string;
    status: AlarmRuntimeStatus;
    startedAt: string;
    currentAlarmIndex: number;
    nextAlarmDueAt: string | null;
    followUpIntervals: number[];
    lastScanAt: string | null;
};
