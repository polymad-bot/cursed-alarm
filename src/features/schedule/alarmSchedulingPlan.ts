import { getNextOccurrenceFromTimeString } from './alarmSchedule';

export type AlarmSchedulingBackend = 'native-exact-alarm' | 'expo-notifications';

export type ChooseAlarmSchedulingBackendArgs = {
  platformOs: string;
  nativeModuleAvailable: boolean;
  canScheduleExactAlarms: boolean;
};

export type NativeAlarmScheduleRequest = {
  identifier: string;
  routineId: string;
  routineName: string;
  firstStepTitle: string;
  alarmTime: string;
  triggerAtMillis: number;
};

export function chooseAlarmSchedulingBackend({
  platformOs,
  nativeModuleAvailable,
  canScheduleExactAlarms,
}: ChooseAlarmSchedulingBackendArgs): AlarmSchedulingBackend {
  if (platformOs === 'android' && nativeModuleAvailable && canScheduleExactAlarms) {
    return 'native-exact-alarm';
  }

  return 'expo-notifications';
}

export function buildNativeAlarmScheduleRequest(
  args: Omit<NativeAlarmScheduleRequest, 'identifier' | 'triggerAtMillis'>,
  now: Date = new Date(),
): NativeAlarmScheduleRequest {
  return {
    identifier: args.routineId,
    ...args,
    triggerAtMillis: getNextOccurrenceFromTimeString(args.alarmTime, now).getTime(),
  };
}
