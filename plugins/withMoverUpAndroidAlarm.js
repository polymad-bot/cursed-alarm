const { withAndroidManifest, createRunOncePlugin } = require('expo/config-plugins');

const ANDROID_EXACT_ALARM_PERMISSIONS = [
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
];

function ensureUsesPermission(manifest, permission) {
  if (!manifest.manifest['uses-permission']) {
    manifest.manifest['uses-permission'] = [];
  }

  const hasPermission = manifest.manifest['uses-permission'].some(
    (entry) => entry?.$?.['android:name'] === permission,
  );

  if (!hasPermission) {
    manifest.manifest['uses-permission'].push({
      $: {
        'android:name': permission,
      },
    });
  }

  return manifest;
}

function withMoverUpAndroidAlarm(config) {
  return withAndroidManifest(config, (configWithManifest) => {
    for (const permission of ANDROID_EXACT_ALARM_PERMISSIONS) {
      ensureUsesPermission(configWithManifest.modResults, permission);
    }

    return configWithManifest;
  });
}

module.exports = createRunOncePlugin(
  withMoverUpAndroidAlarm,
  'with-moverup-android-alarm',
  '1.0.0',
);
module.exports.ANDROID_EXACT_ALARM_PERMISSIONS = ANDROID_EXACT_ALARM_PERMISSIONS;
module.exports.withMoverUpAndroidAlarm = withMoverUpAndroidAlarm;
