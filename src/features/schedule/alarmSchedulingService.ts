import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { ALARM_CHANNEL_ID, buildAlarmChannelSpec, buildOneShotAlarmTrigger } from '../alarm/alarmExperience';
import { buildDailyAlarmNotificationContent } from './alarmSchedule';
import { buildNativeAlarmScheduleRequest, chooseAlarmSchedulingBackend, type AlarmSchedulingBackend } from './alarmSchedulingPlan';
import {
  canNativeModuleScheduleExactAlarms,
  cancelNativeExactAlarm,
  consumeNativeTriggeredAlarm,
  dismissNativeAlarm,
  isNativeExactAlarmModuleAvailable,
  scheduleNativeExactAlarm,
  type NativeTriggeredAlarm,
} from './nativeAlarmModule';

export type ScheduleDailyAlarmArgs = {
  routineId: string;
  routineName: string;
  firstStepTitle: string;
  alarmTime: string;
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

export async function scheduleDailyAlarm(args: ScheduleDailyAlarmArgs): Promise<ScheduledAlarmResult> {
  const backend = await getAlarmSchedulingBackend();

  if (backend === 'native-exact-alarm') {
    const request = buildNativeAlarmScheduleRequest(args);
    const identifier = await scheduleNativeExactAlarm(request);
    return { identifier, backend };
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      ...buildDailyAlarmNotificationContent(args.routineName, args.firstStepTitle),
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      data: {
        type: 'daily-alarm',
      },
    },
    trigger: buildOneShotAlarmTrigger(args.alarmTime),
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

export async function consumeTriggeredAlarm(): Promise<NativeTriggeredAlarm | null> {
  return consumeNativeTriggeredAlarm();
}

export async function dismissActiveAlarm() {
  await dismissNativeAlarm();
}
