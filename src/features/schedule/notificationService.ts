import * as Notifications from 'expo-notifications';

import { buildDailyAlarmNotificationContent } from './alarmSchedule';

const CHANNEL_ID = 'moverup-alarm-channel';

export async function ensureAlarmNotificationChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'MoverUp Alarm',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
  });
}

export async function requestAlarmNotificationPermissions() {
  const settings = await Notifications.requestPermissionsAsync();
  return settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function scheduleDailyAlarmNotification(args: {
  routineName: string;
  firstStepTitle: string;
  alarmTime: string;
}) {
  const [hourString, minuteString] = args.alarmTime.split(':');
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      ...buildDailyAlarmNotificationContent(args.routineName, args.firstStepTitle),
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: {
        type: 'daily-alarm',
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: Number(hourString),
      minute: Number(minuteString),
      channelId: CHANNEL_ID,
    },
  });

  return identifier;
}

export async function cancelScheduledAlarmNotification(identifier: string | null | undefined) {
  if (!identifier) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(identifier);
}
