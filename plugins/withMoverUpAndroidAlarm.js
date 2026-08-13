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
  'MoverUpAlarmActivity.kt',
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

function ensureActivity(app, activity) {
  if (!app.activity) {
    app.activity = [];
  }

  const existing = app.activity.find((entry) => entry?.$?.['android:name'] === activity.$['android:name']);
  if (!existing) {
    app.activity.push(activity);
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

  const legacyCustomAlarm = path.join(
    projectRoot,
    'android',
    'app',
    'src',
    'main',
    'res',
    'raw',
    'moverup_alarm_classic.wav',
  );
  if (fs.existsSync(legacyCustomAlarm)) {
    fs.unlinkSync(legacyCustomAlarm);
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
    'MoverUpAlarmActivity.kt': buildAlarmActivitySource(packageName),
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
    repeatDaysCsv: String,
    promise: Promise,
  ) {
    try {
      val alarmRecord = ScheduledAlarmRecord(
        alarmId = identifier,
        routineId = routineId,
        routineName = routineName,
        firstStepTitle = firstStepTitle,
        alarmTime = alarmTime,
        repeatDaysCsv = repeatDaysCsv,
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
  fun scheduleFollowUpAlarm(
    triggerAtMillis: Double,
    routineId: String,
    alarmIndex: Int,
    promise: Promise,
  ) {
    try {
      val scheduledId = MoverUpAlarmScheduler.scheduleFollowUpAlarm(
        reactApplicationContext,
        triggerAtMillis.toLong(),
        routineId,
        alarmIndex,
      )
      promise.resolve(scheduledId)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_SCHEDULE_FOLLOW_UP", error)
    }
  }

  @ReactMethod
  fun cancelFollowUpAlarm(promise: Promise) {
    try {
      MoverUpAlarmScheduler.cancelFollowUpAlarm(reactApplicationContext)
      promise.resolve(null)
    } catch (error: Throwable) {
      promise.reject("MOVERUP_CANCEL_FOLLOW_UP", error)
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
        putInt("alarmIndex", payload.checkpointIndex)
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
import android.app.AlarmManager.AlarmClockInfo
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

private const val MOVERUP_ALARM_PREFS = "moverup_alarm_native"
private const val EXTRA_ALARM_ID = "moverup_alarm_id"
private const val EXTRA_ROUTINE_ID = "moverup_routine_id"
private const val EXTRA_ROUTINE_NAME = "moverup_routine_name"
private const val EXTRA_FIRST_STEP_TITLE = "moverup_first_step_title"
private const val EXTRA_ALARM_TIME = "moverup_alarm_time"
private const val EXTRA_REPEAT_DAYS = "moverup_repeat_days"
private const val EXTRA_TRIGGER_AT_MILLIS = "moverup_trigger_at_millis"
private const val EXTRA_TRIGGERED_AT_MILLIS = "moverup_triggered_at_millis"
private const val EXTRA_CHECKPOINT_INDEX = "moverup_checkpoint_index"
private const val EXACT_ALARM_ACTION = "${packageName}.EXACT_ALARM"
private const val FOLLOW_UP_ALARM_ACTION = "${packageName}.FOLLOW_UP_ALARM"
private const val ALARM_NOTIFICATION_ID = 7301

data class ScheduledAlarmRecord(
  val alarmId: String,
  val routineId: String,
  val routineName: String,
  val firstStepTitle: String,
  val alarmTime: String,
  val repeatDaysCsv: String,
  val triggerAtMillis: Long,
)

data class TriggeredAlarmPayload(
  val alarmId: String,
  val routineId: String,
  val routineName: String,
  val firstStepTitle: String,
  val triggeredAtMillis: Long,
  val checkpointIndex: Int,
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
    val nextRecord = record.copy(triggerAtMillis = shiftToFuture(record))
    persistScheduledAlarm(context, nextRecord)
    schedulePendingIntent(context, nextRecord)
    return nextRecord.alarmId
  }

  fun scheduleNextOccurrence(context: Context): String? {
    val current = getScheduledAlarm(context) ?: return null
    val nextTriggerAtMillis = calculateNextOccurrence(
      current.alarmTime,
      current.repeatDaysCsv,
      System.currentTimeMillis(),
    )
    return scheduleExactAlarm(context, current.copy(triggerAtMillis = nextTriggerAtMillis))
  }

  fun reschedulePersistedAlarm(context: Context) {
    val current = getScheduledAlarm(context)
    if (current != null) {
      scheduleExactAlarm(context, current)
    }
    val followUp = getPersistedFollowUp(context)
    if (followUp != null && followUp.first > System.currentTimeMillis()) {
      scheduleFollowUpAlarm(context, followUp.first, followUp.second, followUp.third)
    } else if (followUp != null) {
      clearFollowUpAlarm(context)
    }
  }

  fun cancelExactAlarm(context: Context, alarmId: String) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.cancel(createPendingIntent(context, alarmId))

    val current = getScheduledAlarm(context)
    if (current?.alarmId == alarmId) {
      clearScheduledAlarm(context)
    }
  }

  fun scheduleFollowUpAlarm(
    context: Context,
    triggerAtMillis: Long,
    routineId: String,
    checkpointIndex: Int,
  ): String {
    require(checkpointIndex in 1..9) { "Follow-up alarm index must be from 1 to 9" }
    val alarmId = "follow-up-${'$'}routineId-${'$'}checkpointIndex"
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    persistFollowUpAlarm(context, triggerAtMillis, routineId, checkpointIndex)
    alarmManager.setAlarmClock(
      AlarmClockInfo(triggerAtMillis, createLaunchPendingIntent(context)),
      createFollowUpPendingIntent(context, alarmId, routineId, checkpointIndex),
    )
    return alarmId
  }

  fun cancelFollowUpAlarm(context: Context) {
    val followUp = getPersistedFollowUp(context) ?: return
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val alarmId = "follow-up-${'$'}{followUp.second}-${'$'}{followUp.third}"
    alarmManager.cancel(createFollowUpPendingIntent(context, alarmId, followUp.second, followUp.third))
    clearFollowUpAlarm(context)
  }

  fun handleAlarmBroadcast(context: Context, intent: Intent): Intent? {
    if (intent.action == FOLLOW_UP_ALARM_ACTION) {
      val routineId = intent.getStringExtra(EXTRA_ROUTINE_ID) ?: return null
      val checkpointIndex = intent.getIntExtra(EXTRA_CHECKPOINT_INDEX, -1)
      if (checkpointIndex !in 1..9) return null
      persistTriggeredFollowUp(context, routineId, checkpointIndex, System.currentTimeMillis())
      clearFollowUpAlarm(context)
      return buildServiceIntent(context, routineId, checkpointIndex)
    }

    persistTriggeredAlarm(context, System.currentTimeMillis())
    scheduleNextOccurrence(context)
    return buildServiceIntent(context)
  }

  fun persistTriggeredAlarm(context: Context, triggeredAtMillis: Long) {
    val current = getScheduledAlarm(context) ?: return
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putString("trigger_alarm_id", current.alarmId)
      .putString("trigger_routine_id", current.routineId)
      .putString("trigger_routine_name", current.routineName)
      .putString("trigger_first_step_title", current.firstStepTitle)
      .putLong("trigger_triggered_at_millis", triggeredAtMillis)
      .putInt("trigger_checkpoint_index", 0)
      .apply()
  }

  private fun persistTriggeredFollowUp(
    context: Context,
    routineId: String,
    checkpointIndex: Int,
    triggeredAtMillis: Long,
  ) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putString("trigger_alarm_id", "follow-up-${'$'}routineId-${'$'}checkpointIndex")
      .putString("trigger_routine_id", routineId)
      .putString("trigger_routine_name", "MoverUp Alarm")
      .putString("trigger_first_step_title", "Scan your QR code")
      .putLong("trigger_triggered_at_millis", triggeredAtMillis)
      .putInt("trigger_checkpoint_index", checkpointIndex)
      .apply()
  }

  fun consumeTriggeredAlarm(context: Context): TriggeredAlarmPayload? {
    val prefs = context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE)
    val alarmId = prefs.getString("trigger_alarm_id", null) ?: return null
    val routineId = prefs.getString("trigger_routine_id", null) ?: return null
    val routineName = prefs.getString("trigger_routine_name", null) ?: return null
    val firstStepTitle = prefs.getString("trigger_first_step_title", null) ?: return null
    val triggeredAtMillis = prefs.getLong("trigger_triggered_at_millis", 0L)
    val checkpointIndex = prefs.getInt("trigger_checkpoint_index", 0)

    return TriggeredAlarmPayload(
      alarmId = alarmId,
      routineId = routineId,
      routineName = routineName,
      firstStepTitle = firstStepTitle,
      triggeredAtMillis = triggeredAtMillis,
      checkpointIndex = checkpointIndex,
    )
  }

  fun dismissAlarm(context: Context) {
    context.stopService(Intent(context, MoverUpAlarmForegroundService::class.java))
    val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    notificationManager.cancel(ALARM_NOTIFICATION_ID)
    clearTriggeredAlarm(context)
  }

  private fun clearTriggeredAlarm(context: Context) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .remove("trigger_alarm_id")
      .remove("trigger_routine_id")
      .remove("trigger_routine_name")
      .remove("trigger_first_step_title")
      .remove("trigger_triggered_at_millis")
      .remove("trigger_checkpoint_index")
      .apply()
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

  private fun buildServiceIntent(context: Context, routineId: String, checkpointIndex: Int): Intent {
    return Intent(context, MoverUpAlarmForegroundService::class.java).apply {
      putExtra(EXTRA_ALARM_ID, "follow-up-${'$'}routineId-${'$'}checkpointIndex")
      putExtra(EXTRA_ROUTINE_ID, routineId)
      putExtra(EXTRA_ROUTINE_NAME, "MoverUp Alarm")
      putExtra(EXTRA_FIRST_STEP_TITLE, "Scan your QR code")
    }
  }

  private fun schedulePendingIntent(context: Context, record: ScheduledAlarmRecord) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val launchIntent = createLaunchPendingIntent(context)
    alarmManager.setAlarmClock(
      AlarmClockInfo(record.triggerAtMillis, launchIntent),
      createPendingIntent(context, record.alarmId),
    )
  }

  private fun createLaunchPendingIntent(context: Context): PendingIntent {
    val launchIntent = createLaunchIntent(context) ?: Intent(context, MainActivity::class.java)
    return PendingIntent.getActivity(
      context,
      0,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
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

  private fun createFollowUpPendingIntent(
    context: Context,
    alarmId: String,
    routineId: String,
    checkpointIndex: Int,
  ): PendingIntent {
    val intent = Intent(context, MoverUpAlarmReceiver::class.java).apply {
      action = FOLLOW_UP_ALARM_ACTION
      putExtra(EXTRA_ALARM_ID, alarmId)
      putExtra(EXTRA_ROUTINE_ID, routineId)
      putExtra(EXTRA_CHECKPOINT_INDEX, checkpointIndex)
    }
    return PendingIntent.getBroadcast(
      context,
      alarmId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun persistFollowUpAlarm(context: Context, triggerAtMillis: Long, routineId: String, checkpointIndex: Int) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putLong("follow_up_trigger_at", triggerAtMillis)
      .putString("follow_up_routine_id", routineId)
      .putInt("follow_up_checkpoint_index", checkpointIndex)
      .apply()
  }

  private fun getPersistedFollowUp(context: Context): Triple<Long, String, Int>? {
    val prefs = context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE)
    val triggerAtMillis = prefs.getLong("follow_up_trigger_at", 0L)
    val routineId = prefs.getString("follow_up_routine_id", null) ?: return null
    val checkpointIndex = prefs.getInt("follow_up_checkpoint_index", -1)
    if (triggerAtMillis <= 0L || checkpointIndex !in 1..9) return null
    return Triple(triggerAtMillis, routineId, checkpointIndex)
  }

  private fun clearFollowUpAlarm(context: Context) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .remove("follow_up_trigger_at")
      .remove("follow_up_routine_id")
      .remove("follow_up_checkpoint_index")
      .apply()
  }

  private fun persistScheduledAlarm(context: Context, record: ScheduledAlarmRecord) {
    context.getSharedPreferences(MOVERUP_ALARM_PREFS, Context.MODE_PRIVATE).edit()
      .putString(EXTRA_ALARM_ID, record.alarmId)
      .putString(EXTRA_ROUTINE_ID, record.routineId)
      .putString(EXTRA_ROUTINE_NAME, record.routineName)
      .putString(EXTRA_FIRST_STEP_TITLE, record.firstStepTitle)
      .putString(EXTRA_ALARM_TIME, record.alarmTime)
      .putString(EXTRA_REPEAT_DAYS, record.repeatDaysCsv)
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
      .remove(EXTRA_REPEAT_DAYS)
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
    val repeatDaysCsv = prefs.getString(EXTRA_REPEAT_DAYS, null) ?: "0,1,2,3,4,5,6"
    val triggerAtMillis = prefs.getLong(EXTRA_TRIGGER_AT_MILLIS, 0L)

    return ScheduledAlarmRecord(
      alarmId = alarmId,
      routineId = routineId,
      routineName = routineName,
      firstStepTitle = firstStepTitle,
      alarmTime = alarmTime,
      repeatDaysCsv = repeatDaysCsv,
      triggerAtMillis = triggerAtMillis,
    )
  }

  private fun shiftToFuture(record: ScheduledAlarmRecord): Long {
    if (record.triggerAtMillis > System.currentTimeMillis()) {
      return record.triggerAtMillis
    }
    return calculateNextOccurrence(record.alarmTime, record.repeatDaysCsv, System.currentTimeMillis())
  }

  private fun calculateNextOccurrence(alarmTime: String, repeatDaysCsv: String, afterMillis: Long): Long {
    val repeatDays = repeatDaysCsv
      .split(",")
      .mapNotNull { it.trim().toIntOrNull() }
      .filter { it in 0..6 }
      .toSet()
      .ifEmpty { (0..6).toSet() }
    val timeParts = alarmTime.split(":")
    val hour = timeParts.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 7
    val minute = timeParts.getOrNull(1)?.toIntOrNull()?.coerceIn(0, 59) ?: 0
    val next = Calendar.getInstance().apply {
      timeInMillis = afterMillis
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      if (timeInMillis <= afterMillis) {
        add(Calendar.DAY_OF_YEAR, 1)
      }
    }
    while ((next.get(Calendar.DAY_OF_WEEK) - 1) !in repeatDays) {
      next.add(Calendar.DAY_OF_YEAR, 1)
    }
    return next.timeInMillis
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
    val serviceIntent = MoverUpAlarmScheduler.handleAlarmBroadcast(context, intent)
    if (serviceIntent != null) {
      ContextCompat.startForegroundService(context, serviceIntent)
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

function buildAlarmActivitySource(packageName) {
  return `package ${packageName}

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager

class MoverUpAlarmActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
      )
    }

    window.addFlags(
      WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON,
    )

    val launchIntent = MoverUpAlarmScheduler.createLaunchIntent(this)
      ?: Intent(this, MainActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }
    startActivity(launchIntent)
    finish()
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
import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat

private const val FOREGROUND_CHANNEL_ID = "moverup-native-alarm-service-v2"
private const val FOREGROUND_NOTIFICATION_ID = 7301
private const val WAKE_LOCK_TIMEOUT_MS = 60_000L

class MoverUpAlarmForegroundService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null
  private var alarmRingtone: Ringtone? = null
  private var torchCameraId: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    ensureNotificationChannel()
    acquireAlarmWakeLock()
    startForeground(FOREGROUND_NOTIFICATION_ID, buildNotification(intent))
    startFlashlight()
    startAlarmSound()
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    stopFlashlight()
    releaseAlarmWakeLock()
    stopAlarmSound()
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
      .setDefaults(NotificationCompat.DEFAULT_VIBRATE)
      .setSound(null)

    if (contentIntent != null) {
      builder.setContentIntent(contentIntent)
    }

    val fullScreenIntent = PendingIntent.getActivity(
      this,
      7302,
      Intent(this, MoverUpAlarmActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    builder.setFullScreenIntent(fullScreenIntent, true)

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

  private fun startAlarmSound() {
    stopAlarmSound()
    try {
      val alarmUri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM)
        ?: RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_NOTIFICATION)
        ?: return
      val ringtone = RingtoneManager.getRingtone(this, alarmUri) ?: return
      ringtone.audioAttributes = alarmAudioAttributes()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        ringtone.isLooping = true
      }
      ringtone.play()
      alarmRingtone = ringtone
    } catch (_: Throwable) {
      alarmRingtone = null
    }
  }

  private fun alarmAudioAttributes(): AudioAttributes =
    AudioAttributes.Builder()
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .setUsage(AudioAttributes.USAGE_ALARM)
      .build()

  private fun stopAlarmSound() {
    try { alarmRingtone?.stop() } catch (_: Throwable) {}
    alarmRingtone = null
  }

  private fun startFlashlight() {
    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      return
    }

    try {
      val cameraManager = getSystemService(Context.CAMERA_SERVICE) as CameraManager
      val cameraId = cameraManager.cameraIdList.firstOrNull { id ->
        val characteristics = cameraManager.getCameraCharacteristics(id)
        characteristics.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true &&
          characteristics.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK
      } ?: cameraManager.cameraIdList.firstOrNull { id ->
        cameraManager.getCameraCharacteristics(id)
          .get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
      } ?: return

      cameraManager.setTorchMode(cameraId, true)
      torchCameraId = cameraId
    } catch (_: Throwable) {
      torchCameraId = null
    }
  }

  private fun stopFlashlight() {
    val cameraId = torchCameraId ?: return
    torchCameraId = null
    try {
      val cameraManager = getSystemService(Context.CAMERA_SERVICE) as CameraManager
      cameraManager.setTorchMode(cameraId, false)
    } catch (_: Throwable) {}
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
      setSound(null, null)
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

      ensureActivity(app, {
        $: {
          'android:name': '.MoverUpAlarmActivity',
          'android:enabled': 'true',
          'android:exported': 'false',
          'android:excludeFromRecents': 'true',
          'android:noHistory': 'true',
          'android:showWhenLocked': 'true',
          'android:turnScreenOn': 'true',
          'android:theme': '@style/AppTheme',
        },
      });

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
