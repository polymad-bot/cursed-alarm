import { buildSnoozeRamp } from './alarmExperience';

export const ALARM_PLAYBACK_TICK_MS = 2500;
const DEFAULT_RAMP_TICKS = 5;

export type AlarmPlaybackPlan = {
  assetModule: 'local-alarm-tone';
  shouldLoop: true;
  tickMs: number;
  rampLevels: number[];
};

export function buildAlarmPlaybackPlan(rampTicks: number = DEFAULT_RAMP_TICKS): AlarmPlaybackPlan {
  return {
    assetModule: 'local-alarm-tone',
    shouldLoop: true,
    tickMs: ALARM_PLAYBACK_TICK_MS,
    rampLevels: buildSnoozeRamp(rampTicks),
  };
}

export function getAlarmRampVolumeAtTick(tickIndex: number, rampTicks: number = DEFAULT_RAMP_TICKS): number {
  const plan = buildAlarmPlaybackPlan(rampTicks);
  const safeIndex = Math.max(0, Math.floor(tickIndex));
  return plan.rampLevels[Math.min(safeIndex, plan.rampLevels.length - 1)] ?? 1;
}
