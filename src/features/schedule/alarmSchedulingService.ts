import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RepeatDay } from '../../types/alarm';

import { ALARM_CHANNEL_ID, buildAlarmChannelSpec, buildOneShotAlarmTrigger } from '../alarm/alarmExperience';
import { buildDailyAlarmNotificationContent } from './alarmSchedule';
import { buildNativeAlarmScheduleRequest, chooseAlarmSchedulingBackend, type AlarmSchedulingBackend } from './alarmSchedulingPlan';
import {
  canNativeModuleScheduleExactAlarms,
  canNativeModuleUseFullScreenIntent,
  cancelNativeExactAlarm,
  cancelNativeFollowUpAlarm,
  consumeNativeTriggeredAlarm,
  dismissNativeAlarm,
  openNativeExactAlarmSettings,
  openNativeFullScreenIntentSettings,
  openNativeNotificationSettings,
  isNativeExactAlarmModuleAvailable,
  scheduleNativeExactAlarm,
  scheduleNativeFollowUpAlarm,
  type NativeTriggeredAlarm,
} from './nativeAlarmModule';

export type ScheduleDailyAlarmArgs = {
  routineId: string;
  alarmTime: string;
  repeatDays: RepeatDay[];
};

export type ScheduledAlarmResult = {
  identifier: string;
  backend: AlarmSchedulingBackend;
};

export async function ensureAlarmNotificationChannel() {
  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, buildAlarmChannelSpec());
}

export async function requestAlarmNotificationPermissions() {
  const settings = await Notifications.requestPermissionsAsync();
  return settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function getAlarmSchedulingBackend(): Promise<AlarmSchedulingBackend> {
  const nativeModuleAvailable = isNativeExactAlarmModuleAvailable();
  const canScheduleExactAlarms = nativeModuleAvailable ? await canNativeModuleScheduleExactAlarms() : false;

  return chooseAlarmSchedulingBackend({
    platformOs: Platform.OS,
    nativeModuleAvailable,
    canScheduleExactAlarms,
  });
}

export async function getAlarmPermissionReadiness() {
  const nativeModuleAvailable = isNativeExactAlarmModuleAvailable();
  const canScheduleExactAlarms = nativeModuleAvailable ? await canNativeModuleScheduleExactAlarms() : false;
  const canUseFullScreenIntent =
    Platform.OS === 'android' && nativeModuleAvailable ? await canNativeModuleUseFullScreenIntent() : true;

  return {
    nativeModuleAvailable,
    canScheduleExactAlarms,
    canUseFullScreenIntent,
  };
}

export async function openAlarmPermissionSettings(kind: 'exact-alarm' | 'full-screen' | 'notifications') {
  if (kind === 'exact-alarm') {
    await openNativeExactAlarmSettings();
    return;
  }

  if (kind === 'full-screen') {
    await openNativeFullScreenIntentSettings();
    return;
  }

  await openNativeNotificationSettings();
}

export async function scheduleDailyAlarm(args: ScheduleDailyAlarmArgs): Promise<ScheduledAlarmResult> {
  const backend = await getAlarmSchedulingBackend();

  if (backend === 'native-exact-alarm') {
    const request = buildNativeAlarmScheduleRequest({
      ...args,
      routineName: 'MoverUp Alarm',
      firstStepTitle: 'Scan your QR code',
    });
    const identifier = await scheduleNativeExactAlarm(request);
    return { identifier, backend };
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      ...buildDailyAlarmNotificationContent('MoverUp Alarm', 'Scan your QR code'),
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      data: {
        type: 'daily-alarm',
      },
    },
    trigger: buildOneShotAlarmTrigger(args.alarmTime, args.repeatDays),
  });

  return { identifier, backend };
}

export async function cancelScheduledAlarm(identifier: string | null | undefined) {
  if (!identifier) {
    return;
  }

  await Promise.allSettled([
    Notifications.cancelScheduledNotificationAsync(identifier),
    cancelNativeExactAlarm(identifier),
  ]);
}

export async function scheduleFollowUpAlarm(args: {
  routineId: string;
  alarmIndex: number;
  triggerAtMillis: number;
}): Promise<string> {
  if (isNativeExactAlarmModuleAvailable()) {
    return scheduleNativeFollowUpAlarm(args.triggerAtMillis, args.routineId, args.alarmIndex);
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Alarm ${args.alarmIndex + 1}`,
      body: 'Scan your QR code',
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      data: { type: 'follow-up-alarm', alarmIndex: args.alarmIndex },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(args.triggerAtMillis) },
  });
}

export async function cancelFollowUpAlarm() {
  await cancelNativeFollowUpAlarm();
}

export async function consumeTriggeredAlarm(): Promise<NativeTriggeredAlarm | null> {
  return consumeNativeTriggeredAlarm();
}

export async function dismissActiveAlarm() {
  await dismissNativeAlarm();
}
