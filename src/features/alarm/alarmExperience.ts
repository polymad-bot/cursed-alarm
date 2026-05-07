import { getNextOccurrenceFromTimeString } from '../schedule/alarmSchedule';

export const ALARM_CHANNEL_ID = 'moverup-alarm-channel';

const VOLUME_RAMP_TEMPLATE = [0.25, 0.45, 0.65, 0.8, 0.9, 1] as const;

export function buildOneShotAlarmTrigger(alarmTime: string, now: Date = new Date()) {
  return {
    type: 'date' as const,
    channelId: ALARM_CHANNEL_ID,
    date: getNextOccurrenceFromTimeString(alarmTime, now),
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

export function buildSnoozeRamp(stepCount: number): number[] {
  const safeCount = Math.max(0, Math.floor(stepCount));
  return VOLUME_RAMP_TEMPLATE.slice(0, Math.min(safeCount + 1, VOLUME_RAMP_TEMPLATE.length));
}
