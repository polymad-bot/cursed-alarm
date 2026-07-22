export const ANDROID_EXACT_ALARM_PERMISSIONS = [
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
] as const;

export type AndroidExactAlarmPlan = {
  scheduleMode: 'native-exact-alarm-preferred';
  fallbackMode: 'expo-notifications-one-shot';
  permissions: readonly string[];
  requiresNativeService: boolean;
  requestsFullScreenIntent: boolean;
};

export function buildAndroidExactAlarmPlan(): AndroidExactAlarmPlan {
  return {
    scheduleMode: 'native-exact-alarm-preferred',
    fallbackMode: 'expo-notifications-one-shot',
    permissions: ANDROID_EXACT_ALARM_PERMISSIONS,
    requiresNativeService: true,
    requestsFullScreenIntent: true,
  };
}
