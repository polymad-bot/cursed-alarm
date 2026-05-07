import { NativeModules, Platform } from 'react-native';

import type { NativeAlarmScheduleRequest } from './alarmSchedulingPlan';

export type NativeTriggeredAlarm = {
  alarmId: string;
  routineId: string;
  routineName: string;
  firstStepTitle: string;
  triggeredAtMillis: number;
};

type MoverUpAlarmNativeModule = {
  canScheduleExactAlarms: () => Promise<boolean>;
  scheduleExactAlarm: (
    triggerAtMillis: number,
    identifier: string,
    routineId: string,
    routineName: string,
    firstStepTitle: string,
    alarmTime: string,
  ) => Promise<string>;
  cancelExactAlarm: (identifier: string) => Promise<void>;
  consumeTriggeredAlarm: () => Promise<NativeTriggeredAlarm | null>;
  dismissAlarm: () => Promise<void>;
};

const nativeAlarmModule =
  Platform.OS === 'android' ? (NativeModules.MoverUpAlarmNative as MoverUpAlarmNativeModule | undefined) : undefined;

export function isNativeExactAlarmModuleAvailable(): boolean {
  return Platform.OS === 'android' && !!nativeAlarmModule;
}

export async function canNativeModuleScheduleExactAlarms(): Promise<boolean> {
  if (!nativeAlarmModule) {
    return false;
  }

  try {
    return await nativeAlarmModule.canScheduleExactAlarms();
  } catch {
    return false;
  }
}

export async function scheduleNativeExactAlarm(request: NativeAlarmScheduleRequest): Promise<string> {
  if (!nativeAlarmModule) {
    throw new Error('Native exact-alarm module is not available.');
  }

  return nativeAlarmModule.scheduleExactAlarm(
    request.triggerAtMillis,
    request.identifier,
    request.routineId,
    request.routineName,
    request.firstStepTitle,
    request.alarmTime,
  );
}

export async function cancelNativeExactAlarm(identifier: string): Promise<void> {
  if (!nativeAlarmModule) {
    return;
  }

  await nativeAlarmModule.cancelExactAlarm(identifier);
}

export async function consumeNativeTriggeredAlarm(): Promise<NativeTriggeredAlarm | null> {
  if (!nativeAlarmModule) {
    return null;
  }

  return nativeAlarmModule.consumeTriggeredAlarm();
}

export async function dismissNativeAlarm(): Promise<void> {
  if (!nativeAlarmModule) {
    return;
  }

  await nativeAlarmModule.dismissAlarm();
}
