export type AlarmCheckpoint = {
    id: string;
    intervalMinutes: number;
};

export type AlarmConfig = {
    routineId: string;
    alarmTime: string;
    activationValidated: boolean;
    isAlarmArmed: boolean;
    scheduledNotificationId: string | null;
    checkpoints: [AlarmCheckpoint, AlarmCheckpoint, AlarmCheckpoint];
};

export type AlarmRuntimeStatus = "ringing" | "waiting" | "completed";

export type AlarmRuntimeState = {
    routineId: string;
    status: AlarmRuntimeStatus;
    startedAt: string;
    currentCheckpointIndex: number;
    completedCheckpointIds: string[];
    nextAlarmDueAt: string | null;
    checkpoints: [AlarmCheckpoint, AlarmCheckpoint, AlarmCheckpoint];
    lastScanAt: string | null;
};

export type ParsedQrPayload = {
    stepIndex: number;
};
