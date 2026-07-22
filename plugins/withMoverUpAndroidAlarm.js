const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod, createRunOncePlugin } = require('expo/config-plugins');

const ANDROID_EXACT_ALARM_PERMISSIONS = [
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
];

const NATIVE_FILES = [
  'MoverUpAlarmPackage.kt',
  'MoverUpAlarmModule.kt',
  'MoverUpAlarmScheduler.kt',
  'MoverUpAlarmReceiver.kt',
  'MoverUpAlarmBootReceiver.kt',
  'MoverUpAlarmForegroundService.kt',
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

function ensureService(app, service) {
  if (!app.service) {
    app.service = [];
  }

  const existing = app.service.find((entry) => entry?.$?.['android:name'] === service.$['android:name']);
  if (!existing) {
    app.service.push(service);
  }
}

function ensureReceiver(app, receiver) {
  if (!app.receiver) {
    app.receiver = [];
  }

  const existing = app.receiver.find((entry) => entry?.$?.['android:name'] === receiver.$['android:name']);
  if (!existing) {
    app.receiver.push(receiver);
  }
}

function ensureMainActivityAlarmAttributes(app) {
  const activity = app.activity?.find((entry) => entry?.$?.['android:name'] === '.MainActivity');
  if (!activity?.$) {
    return;
  }

  activity.$['android:showWhenLocked'] = 'true';
  activity.$['android:turnScreenOn'] = 'true';
}

function getPackagePath(packageName) {
  return packageName.split('.').join(path.sep);
}

function ensureNativeFiles(projectRoot, packageName) {
  const nativeDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'java', getPackagePath(packageName));
  fs.mkdirSync(nativeDir, { recursive: true });

  const fileMap = buildNativeFileMap(packageName);
  for (const fileName of NATIVE_FILES) {
    fs.writeFileSync(path.join(nativeDir, fileName), fileMap[fileName]);
  }
}

function patchMainApplication(projectRoot, packageName) {
  const mainApplicationPath = path.join(
    projectRoot,
    'android',
    'app',
    'src',
    'main',
    'java',
    getPackagePath(packageName),
    'MainApplication.kt',
  );

  if (!fs.existsSync(mainApplicationPath)) {
    return;
  }

  const source = fs.readFileSync(mainApplicationPath, 'utf8');
  if (source.includes('add(MoverUpAlarmPackage())')) {
    return;
  }

  const patched = source.replace(
    '// add(MyReactNativePackage())',
    '// add(MyReactNativePackage())\n              add(MoverUpAlarmPackage())',
  );

  fs.writeFileSync(mainApplicationPath, patched);
}

function buildNativeFileMap(packageName) {
  return {
    'MoverUpAlarmPackage.kt': buildPackageSource(packageName),
    'MoverUpAlarmModule.kt': buildModuleSource(packageName),
    'MoverUpAlarmScheduler.kt': buildSchedulerSource(packageName),
    'MoverUpAlarmReceiver.kt': buildReceiverSource(packageName),
    'MoverUpAlarmBootReceiver.kt': buildBootReceiverSource(packageName),
    'MoverUpAlarmForegroundService.kt': buildForegroundServiceSource(packageName),
  };
}

function buildPackageSource(packageName) {
  return `package ${packageName}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class MoverUpAlarmPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(MoverUpAlarmModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
`;
}

function buildModuleSource(packageName) {
  return `package ${packageName}

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class MoverUpAlarmModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "MoverUpAlarmNative"

  @ReactMethod
  fun canScheduleExactAlarms(promise: Promise) {
    promise.resolve(MoverUpAlarmScheduler.canScheduleExactAlarms(reactApplicationContext))
  }

  @ReactMethod
  fun canUseFullScreenIntent(promise: Promise) {
    if (Build.VERSION.SDK_INT >= 34) {
      val notificationManager = reactApplicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      promise.resolve(notificationManager.canUseFullScreenIntent())
      return
    }

    promise.resolve(true)
  }

  @ReactMethod
  fun openExactAlarmSettings(promise: Promise) {
    try {
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
          data = Uri.parse("package:${'$'}{reactApplicationContext.packageName}")
        }
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:${'$'}{reactApplicationContext.packageName}")
        }
      }
      openSettingsIntent(intent)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_OPEN_EXACT_ALARM_SETTINGS", error)
    }
  }

  @ReactMethod
  fun openFullScreenIntentSettings(promise: Promise) {
    try {
      val intent = if (Build.VERSION.SDK_INT >= 34) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT).apply {
          data = Uri.parse("package:${'$'}{reactApplicationContext.packageName}")
        }
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:${'$'}{reactApplicationContext.packageName}")
        }
      }
      openSettingsIntent(intent)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_OPEN_FULL_SCREEN_SETTINGS", error)
    }
  }

  @ReactMethod
  fun openNotificationSettings(promise: Promise) {
    try {
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
          putExtra(Settings.EXTRA_APP_PACKAGE, reactApplicationContext.packageName)
        }
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:${'$'}{reactApplicationContext.packageName}")
        }
      }
      openSettingsIntent(intent)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_OPEN_NOTIFICATION_SETTINGS", error)
    }
  }

  @ReactMethod
  fun scheduleExactAlarm(
    triggerAtMillis: Double,
    identifier: String,
    routineId: String,
    routineName: String,
    firstStepTitle: String,
    alarmTime: String,
    promise: Promise,
  ) {
    try {
      val alarmRecord = ScheduledAlarmRecord(
        alarmId = identifier,
        routineId = routineId,
        routineName = routineName,
        firstStepTitle = firstStepTitle,
        alarmTime = alarmTime,
        triggerAtMillis = triggerAtMillis.toLong(),
      )
      val scheduledId = MoverUpAlarmScheduler.scheduleExactAlarm(reactApplicationContext, alarmRecord)
      promise.resolve(scheduledId)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_SCHEDULE_ALARM", error)
    }
  }

  @ReactMethod
  fun cancelExactAlarm(identifier: String, promise: Promise) {
    try {
      MoverUpAlarmScheduler.cancelExactAlarm(reactApplicationContext, identifier)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_CANCEL_ALARM", error)
    }
  }

  @ReactMethod
  fun consumeTriggeredAlarm(promise: Promise) {
    try {
      val payload = MoverUpAlarmScheduler.consumeTriggeredAlarm(reactApplicationContext)
      if (payload == null) {
        promise.resolve(null)
        return
      }

      val map = Arguments.createMap().apply {
        putString("alarmId", payload.alarmId)
        putString("routineId", payload.routineId)
        putString("routineName", payload.routineName)
        putString("firstStepTitle", payload.firstStepTitle)
        putDouble("triggeredAtMillis", payload.triggeredAtMillis.toDouble())
      }
      promise.resolve(map)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_CONSUME_TRIGGERED", error)
    }
  }

  @ReactMethod
  fun dismissAlarm(promise: Promise) {
    try {
      MoverUpAlarmScheduler.dismissAlarm(reactApplicationContext)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_DISMISS_ALARM", error)
    }
  }

  private fun openSettingsIntent(intent: Intent) {
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactApplicationContext.startActivity(intent)
  }
}
`;
}

function buildSchedulerSource(packageName) {
  return `package ${packageName}

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

private const val MOVERUP_ALARM_PREFS = "moverup_alarm_native"
private const val EXTRA_ALARM_ID = "moverup_alarm_id"
private const val EXTRA_ROUTINE_ID = "moverup_routine_id"
private const val EXTRA_ROUTINE_NAME = "moverup_routine_name"
private const val EXTRA_FIRST_STEP_TITLE = "moverup_first_step_title"
private const val EXTRA_ALARM_TIME = "moverup_alarm_time"
private const val EXTRA_TRIGGER_AT_MILLIS = "moverup_trigger_at_millis"
private const val EXTRA_TRIGGERED_AT_MILLIS = "moverup_triggered_at_millis"
private const val EXACT_ALARM_ACTION = "${packageName}.EXACT_ALARM"
private const val DAY_IN_MILLIS = 24L * 60L * 60L * 1000L
private const val ALARM_NOTIFICATION_ID = 7301

data class ScheduledAlarmRecord(
  val alarmId: String,
  val routineId: String,
  val routineName: String,
  val firstStepTitle: String,
  val alarmTime: String,
  val triggerAtMillis: Long,
)

data class TriggeredAlarmPayload(
  val alarmId: String,
  val routineId: String,
  val routineName: String,
  val firstStepTitle: String,
  val triggeredAtMillis: Long,
)

object MoverUpAlarmScheduler {
  fun canScheduleExactAlarms(context: Context): Boolean {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      alarmManager.canScheduleExactAlarms()
    } else {
      true
    }
  }

  fun scheduleExactAlarm(context: Context, record: ScheduledAlarmRecord): String {
    val nextRecord = record.copy(triggerAtMillis = shiftToFuture(record.triggerAtMillis))
    persistScheduledAlarm(context, nextRecord)
    schedulePendingIntent(context, nextRecord)
    return nextRecord.alarmId
  }

  fun scheduleNextOccurrence(context: Context): String? {
    val current = getScheduledAlarm(context) ?: return null
    return scheduleExactAlarm(context, current.copy(triggerAtMillis = current.triggerAtMillis + DAY_IN_MILLIS))
  }

  fun reschedulePersistedAlarm(context: Context) {
    val current = getScheduledAlarm(context) ?: return
    scheduleExactAlarm(context, current)
  }

  fun cancelExactAlarm(context: Context, alarmId: String) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.cancel(createPendingIntent(context, alarmId))

    val current = getScheduledAlarm(context)
    if (current?.alarmId == alarmId) {
      clearScheduledAlarm(context)
    }
  }

  fun persistTriggeredAlarm(context: Context, triggeredAtMillis: Long) {
    val current = getScheduledAlarm(context) ?: return
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putString("trigger_alarm_id", current.alarmId)
      .putString("trigger_routine_id", current.routineId)
      .putString("trigger_routine_name", current.routineName)
      .putString("trigger_first_step_title", current.firstStepTitle)
      .putLong("trigger_triggered_at_millis", triggeredAtMillis)
      .apply()
  }

  fun consumeTriggeredAlarm(context: Context): TriggeredAlarmPayload? {
    val prefs = context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE)
    val alarmId = prefs.getString("trigger_alarm_id", null) ?: return null
    val routineId = prefs.getString("trigger_routine_id", null) ?: return null
    val routineName = prefs.getString("trigger_routine_name", null) ?: return null
    val firstStepTitle = prefs.getString("trigger_first_step_title", null) ?: return null
    val triggeredAtMillis = prefs.getLong("trigger_triggered_at_millis", 0L)

    prefs.edit()
      .remove("trigger_alarm_id")
      .remove("trigger_routine_id")
      .remove("trigger_routine_name")
      .remove("trigger_first_step_title")
      .remove("trigger_triggered_at_millis")
      .apply()

    return TriggeredAlarmPayload(
      alarmId = alarmId,
      routineId = routineId,
      routineName = routineName,
      firstStepTitle = firstStepTitle,
      triggeredAtMillis = triggeredAtMillis,
    )
  }

  fun dismissAlarm(context: Context) {
    context.stopService(Intent(context, MoverUpAlarmForegroundService::class.java))
    val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    notificationManager.cancel(ALARM_NOTIFICATION_ID)
  }

  fun createLaunchIntent(context: Context): Intent? {
    return context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      putExtra("moverup_alarm_triggered", true)
    }
  }

  fun buildServiceIntent(context: Context): Intent? {
    val current = getScheduledAlarm(context) ?: return null
    return Intent(context, MoverUpAlarmForegroundService::class.java).apply {
      putExtra(EXTRA_ALARM_ID, current.alarmId)
      putExtra(EXTRA_ROUTINE_ID, current.routineId)
      putExtra(EXTRA_ROUTINE_NAME, current.routineName)
      putExtra(EXTRA_FIRST_STEP_TITLE, current.firstStepTitle)
    }
  }

  private fun schedulePendingIntent(context: Context, record: ScheduledAlarmRecord) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.setExactAndAllowWhileIdle(
      AlarmManager.RTC_WAKEUP,
      record.triggerAtMillis,
      createPendingIntent(context, record.alarmId),
    )
  }

  private fun createPendingIntent(context: Context, alarmId: String): PendingIntent {
    val intent = Intent(context, MoverUpAlarmReceiver::class.java).apply {
      action = EXACT_ALARM_ACTION
      putExtra(EXTRA_ALARM_ID, alarmId)
    }
    return PendingIntent.getBroadcast(
      context,
      alarmId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun persistScheduledAlarm(context: Context, record: ScheduledAlarmRecord) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putString(EXTRA_ALARM_ID, record.alarmId)
      .putString(EXTRA_ROUTINE_ID, record.routineId)
      .putString(EXTRA_ROUTINE_NAME, record.routineName)
      .putString(EXTRA_FIRST_STEP_TITLE, record.firstStepTitle)
      .putString(EXTRA_ALARM_TIME, record.alarmTime)
      .putLong(EXTRA_TRIGGER_AT_MILLIS, record.triggerAtMillis)
      .apply()
  }

  private fun clearScheduledAlarm(context: Context) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .remove(EXTRA_ALARM_ID)
      .remove(EXTRA_ROUTINE_ID)
      .remove(EXTRA_ROUTINE_NAME)
      .remove(EXTRA_FIRST_STEP_TITLE)
      .remove(EXTRA_ALARM_TIME)
      .remove(EXTRA_TRIGGER_AT_MILLIS)
      .apply()
  }

  private fun getScheduledAlarm(context: Context): ScheduledAlarmRecord? {
    val prefs = context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE)
    val alarmId = prefs.getString(EXTRA_ALARM_ID, null) ?: return null
    val routineId = prefs.getString(EXTRA_ROUTINE_ID, null) ?: return null
    val routineName = prefs.getString(EXTRA_ROUTINE_NAME, null) ?: return null
    val firstStepTitle = prefs.getString(EXTRA_FIRST_STEP_TITLE, null) ?: return null
    val alarmTime = prefs.getString(EXTRA_ALARM_TIME, null) ?: return null
    val triggerAtMillis = prefs.getLong(EXTRA_TRIGGER_AT_MILLIS, 0L)

    return ScheduledAlarmRecord(
      alarmId = alarmId,
      routineId = routineId,
      routineName = routineName,
      firstStepTitle = firstStepTitle,
      alarmTime = alarmTime,
      triggerAtMillis = triggerAtMillis,
    )
  }

  private fun shiftToFuture(triggerAtMillis: Long): Long {
    var nextTriggerAtMillis = triggerAtMillis
    val now = System.currentTimeMillis()
    while (nextTriggerAtMillis <= now) {
      nextTriggerAtMillis += DAY_IN_MILLIS
    }
    return nextTriggerAtMillis
  }
}
`;
}

function buildReceiverSource(packageName) {
  return `package ${packageName}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class MoverUpAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    MoverUpAlarmScheduler.persistTriggeredAlarm(context, System.currentTimeMillis())
    MoverUpAlarmScheduler.scheduleNextOccurrence(context)

    val serviceIntent = MoverUpAlarmScheduler.buildServiceIntent(context)
    if (serviceIntent != null) {
      ContextCompat.startForegroundService(context, serviceIntent)
    }

    val launchIntent = MoverUpAlarmScheduler.createLaunchIntent(context)
    if (launchIntent != null) {
      try {
        context.startActivity(launchIntent)
      } catch (_: Throwable) {
      }
    }
  }
}
`;
}

function buildBootReceiverSource(packageName) {
  return `package ${packageName}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class MoverUpAlarmBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED -> MoverUpAlarmScheduler.reschedulePersistedAlarm(context)
    }
  }
}
`;
}

function buildForegroundServiceSource(packageName) {
  return `package ${packageName}

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat

private const val FOREGROUND_CHANNEL_ID = "moverup-native-alarm-service"
private const val FOREGROUND_NOTIFICATION_ID = 7301
private const val WAKE_LOCK_TIMEOUT_MS = 60_000L

class MoverUpAlarmForegroundService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    ensureNotificationChannel()
    acquireAlarmWakeLock()
    startForeground(FOREGROUND_NOTIFICATION_ID, buildNotification(intent))
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    releaseAlarmWakeLock()
    super.onDestroy()
    stopForeground(STOP_FOREGROUND_REMOVE)
  }

  private fun buildNotification(intent: Intent?): Notification {
    val launchIntent = MoverUpAlarmScheduler.createLaunchIntent(this)
    val contentIntent = launchIntent?.let {
      PendingIntent.getActivity(
        this,
        0,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    val routineName = intent?.getStringExtra("moverup_routine_name") ?: "MoverUp Alarm"
    val firstStepTitle = intent?.getStringExtra("moverup_first_step_title") ?: "Start routine"

    val builder = NotificationCompat.Builder(this, FOREGROUND_CHANNEL_ID)
      .setSmallIcon(applicationInfo.icon)
      .setContentTitle(routineName)
      .setContentText("Time to wake up · ${'$'}firstStepTitle")
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setOngoing(true)
      .setAutoCancel(false)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM))

    if (contentIntent != null) {
      builder.setContentIntent(contentIntent)
      builder.setFullScreenIntent(contentIntent, true)
    }

    return builder.build()
  }

  private fun acquireAlarmWakeLock() {
    releaseAlarmWakeLock()
    val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = powerManager.newWakeLock(
      PowerManager.PARTIAL_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
      "MoverUpAlarm:ForegroundWakeLock",
    ).apply {
      setReferenceCounted(false)
      acquire(WAKE_LOCK_TIMEOUT_MS)
    }
  }

  private fun releaseAlarmWakeLock() {
    val lock = wakeLock
    wakeLock = null
    if (lock?.isHeld == true) {
      lock.release()
    }
  }

  private fun ensureNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }

    val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val existing = notificationManager.getNotificationChannel(FOREGROUND_CHANNEL_ID)
    if (existing != null) {
      return
    }

    val channel = NotificationChannel(
      FOREGROUND_CHANNEL_ID,
      "MoverUp native alarm",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Foreground alarm handoff for exact Android alarms"
      enableVibration(true)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      val attributes = AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .setUsage(AudioAttributes.USAGE_ALARM)
        .build()
      setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), attributes)
    }
    notificationManager.createNotificationChannel(channel)
  }
}
`;
}

function withMoverUpAndroidAlarm(config) {
  const packageName = config.android?.package;
  if (!packageName) {
    return config;
  }

  config = withAndroidManifest(config, (configWithManifest) => {
    for (const permission of ANDROID_EXACT_ALARM_PERMISSIONS) {
      ensureUsesPermission(configWithManifest.modResults, permission);
    }

    const app = configWithManifest.modResults.manifest.application?.[0];
    if (app) {
      ensureMainActivityAlarmAttributes(app);

      ensureService(app, {
        $: {
          'android:name': '.MoverUpAlarmForegroundService',
          'android:enabled': 'true',
          'android:exported': 'false',
          'android:foregroundServiceType': 'mediaPlayback',
        },
      });

      ensureReceiver(app, {
        $: {
          'android:name': '.MoverUpAlarmReceiver',
          'android:enabled': 'true',
          'android:exported': 'false',
        },
      });

      ensureReceiver(app, {
        $: {
          'android:name': '.MoverUpAlarmBootReceiver',
          'android:enabled': 'true',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
              { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
            ],
          },
        ],
      });
    }

    return configWithManifest;
  });

  config = withDangerousMod(config, ['android', async (configWithFiles) => {
    ensureNativeFiles(configWithFiles.modRequest.projectRoot, packageName);
    patchMainApplication(configWithFiles.modRequest.projectRoot, packageName);
    return configWithFiles;
  }]);

  return config;
}

module.exports = createRunOncePlugin(
  withMoverUpAndroidAlarm,
  'with-moverup-android-alarm',
  '1.1.0',
);
module.exports.ANDROID_EXACT_ALARM_PERMISSIONS = ANDROID_EXACT_ALARM_PERMISSIONS;
module.exports.withMoverUpAndroidAlarm = withMoverUpAndroidAlarm;
