import * as Notifications from 'expo-notifications';

import { ALARM_CHANNEL_ID, buildAlarmChannelSpec, buildOneShotAlarmTrigger } from '../alarm/alarmExperience';
import { buildDailyAlarmNotificationContent } from './alarmSchedule';

export async function ensureAlarmNotificationChannel() {
  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, buildAlarmChannelSpec());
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

  return identifier;
}

export async function cancelScheduledAlarmNotification(identifier: string | null | undefined) {
  if (!identifier) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(identifier);
}
