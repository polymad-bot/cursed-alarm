export type AlarmConfig = {
    routineId: string;
    alarmTime: string;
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
