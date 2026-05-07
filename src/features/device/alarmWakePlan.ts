export const ALARM_KEEP_AWAKE_TAG = 'moverup-alarm-active';

export type AlarmWakePlan = {
  keepAwakeTag: string;
  keepScreenAwake: boolean;
  targetBrightness: number;
  preferTorchScanner: boolean;
};

export function buildAlarmWakePlan(): AlarmWakePlan {
  return {
    keepAwakeTag: ALARM_KEEP_AWAKE_TAG,
    keepScreenAwake: true,
    targetBrightness: 1,
    preferTorchScanner: true,
  };
}
