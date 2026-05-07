export type StepKind = 'default' | 'custom';

export type AlarmStep = {
  id: string;
  title: string;
  delaySeconds: number;
  emoji: string;
  qrLabel: string;
  kind: StepKind;
};

export type AlarmConfig = {
  routineId: string;
  routineName: string;
  alarmTime: string;
  soundName: string;
  activationValidated: boolean;
  isAlarmArmed: boolean;
  scheduledNotificationId: string | null;
  steps: AlarmStep[];
};

export type DraftAlarmStep = Partial<AlarmStep> & Pick<AlarmStep, 'title'>;

export type AlarmRuntimeStatus = 'idle' | 'ringing' | 'completed';

export type AlarmRuntimeState = {
  routineId: string;
  status: AlarmRuntimeStatus;
  startedAt: string;
  currentStepIndex: number;
  completedStepIds: string[];
  nextStepDueAt: string | null;
  steps: AlarmStep[];
  lastScanAt: string | null;
};

export type ParsedQrPayload = {
  version: 1;
  routineId: string;
  stepId: string;
  stepIndex: number;
  qrLabel: string;
};
