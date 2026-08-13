import { NativeModules, Platform } from 'react-native';

import type { NativeAlarmScheduleRequest } from './alarmSchedulingPlan';

export type NativeTriggeredAlarm = {
  alarmId: string;
  routineId: string;
  routineName: string;
  firstStepTitle: string;
  triggeredAtMillis: number;
  alarmIndex: number;
};

type MoverUpAlarmNativeModule = {
  canScheduleExactAlarms: () => Promise<boolean>;
  canUseFullScreenIntent: () => Promise<boolean>;
  openExactAlarmSettings: () => Promise<void>;
  openFullScreenIntentSettings: () => Promise<void>;
  openNotificationSettings: () => Promise<void>;
  scheduleExactAlarm: (
    triggerAtMillis: number,
    identifier: string,
    routineId: string,
    routineName: string,
    firstStepTitle: string,
    alarmTime: string,
    repeatDaysCsv: string,
  ) => Promise<string>;
  cancelExactAlarm: (identifier: string) => Promise<void>;
  scheduleFollowUpAlarm: (triggerAtMillis: number, routineId: string, alarmIndex: number) => Promise<string>;
  cancelFollowUpAlarm: () => Promise<void>;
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

export async function canNativeModuleUseFullScreenIntent(): Promise<boolean> {
  if (!nativeAlarmModule) {
    return false;
  }

  try {
    return await nativeAlarmModule.canUseFullScreenIntent();
  } catch {
    return false;
  }
}

export async function openNativeExactAlarmSettings(): Promise<void> {
  await nativeAlarmModule?.openExactAlarmSettings();
}

export async function openNativeFullScreenIntentSettings(): Promise<void> {
  await nativeAlarmModule?.openFullScreenIntentSettings();
}

export async function openNativeNotificationSettings(): Promise<void> {
  await nativeAlarmModule?.openNotificationSettings();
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
    request.repeatDays.join(','),
  );
}

export async function cancelNativeExactAlarm(identifier: string): Promise<void> {
  if (!nativeAlarmModule) {
    return;
  }

  await nativeAlarmModule.cancelExactAlarm(identifier);
}

export async function scheduleNativeFollowUpAlarm(
  triggerAtMillis: number,
  routineId: string,
  alarmIndex: number,
): Promise<string> {
  if (!nativeAlarmModule) {
    throw new Error('Native alarm module is not available.');
  }
  return nativeAlarmModule.scheduleFollowUpAlarm(triggerAtMillis, routineId, alarmIndex);
}

export async function cancelNativeFollowUpAlarm(): Promise<void> {
  await nativeAlarmModule?.cancelFollowUpAlarm();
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
