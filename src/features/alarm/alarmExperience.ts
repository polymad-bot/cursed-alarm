import { getNextOccurrenceFromTimeString } from '../schedule/alarmSchedule';
import type { RepeatDay } from '../../types/alarm';

export const ALARM_CHANNEL_ID = 'moverup-alarm-channel';

export function buildOneShotAlarmTrigger(alarmTime: string, repeatDays?: RepeatDay[], now: Date = new Date()) {
  return {
    type: 'date' as const,
    channelId: ALARM_CHANNEL_ID,
    date: getNextOccurrenceFromTimeString(alarmTime, now, repeatDays),
  };
}
export function buildAlarmChannelSpec() {
  return {
    name: 'MoverUp Alarm',
    description: 'Aggressive alarm channel for QR wake-up routines.',
    importance: 7,
    bypassDnd: true,
    lockscreenVisibility: 1,
    sound: 'default',
    enableLights: true,
    enableVibrate: true,
    vibrationPattern: [0, 500, 250, 500, 250, 750],
    showBadge: false,
    lightColor: '#ffffff',
    audioAttributes: {
      usage: 4,
      contentType: 4,
      flags: {
        enforceAudibility: true,
        requestHardwareAudioVideoSynchronization: false,
      },
    },
  };
}
