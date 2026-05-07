import { useMemo } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { AlarmConfig } from '../../types/alarm';
import { getNextOccurrenceFromTimeString, isValidAlarmTime } from './alarmSchedule';
import { PrimaryButton, ScreenCard, SecondaryButton, sharedStyles } from '../ui';

type ScheduleScreenProps = {
  config: AlarmConfig;
  onChange: (nextConfig: AlarmConfig) => void;
  onBack: () => void;
  onStartDemo: () => void;
  onResetRoutine: () => void;
  onArmAlarm: () => void;
  onDisarmAlarm: () => void;
  scheduleError: string | null;
};

export function ScheduleScreen({
  config,
  onChange,
  onBack,
  onStartDemo,
  onResetRoutine,
  onArmAlarm,
  onDisarmAlarm,
  scheduleError,
}: ScheduleScreenProps) {
  const nextOccurrenceText = useMemo(() => {
    if (!isValidAlarmTime(config.alarmTime)) {
      return 'Enter a valid HH:MM time.';
    }

    return getNextOccurrenceFromTimeString(config.alarmTime).toLocaleString();
  }, [config.alarmTime]);

  return (
    <>
      <ScreenCard title="Arm the alarm routine">
        <Text style={styles.lead}>
          Android-only first. One routine is supported in this MVP. You can now schedule a repeating daily notification and start a demo alarm instantly.
        </Text>

        <View>
          <Text style={sharedStyles.fieldLabel}>Alarm time (HH:MM)</Text>
          <TextInput
            onChangeText={(alarmTime) => onChange({ ...config, alarmTime, isAlarmArmed: false })}
            placeholder="07:00"
            style={sharedStyles.textInput}
            value={config.alarmTime}
          />
          <Text style={styles.meta}>Next trigger: {nextOccurrenceText}</Text>
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>Selected sound</Text>
          <Text style={styles.meta}>{config.soundName}</Text>
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>Arming status</Text>
          <Text style={styles.meta}>{config.isAlarmArmed ? 'Daily notification alarm is armed.' : 'Alarm is not armed yet.'}</Text>
          {scheduleError ? <Text style={styles.error}>{scheduleError}</Text> : null}
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>What this MVP now enforces</Text>
          <Text style={styles.meta}>• One daily routine</Text>
          <Text style={styles.meta}>• First QR activation gate</Text>
          <Text style={styles.meta}>• Real camera QR scanning with manual fallback</Text>
          <Text style={styles.meta}>• Daily notification scheduling</Text>
          <Text style={styles.meta}>• Brightness boost + torch-enabled scanner during alarm mode</Text>
        </View>

        <View style={sharedStyles.buttonRow}>
          <SecondaryButton label="Back to activation" onPress={onBack} />
          <PrimaryButton label="Arm daily alarm" onPress={onArmAlarm} />
          <SecondaryButton label="Disarm" onPress={onDisarmAlarm} />
          <PrimaryButton label="Start demo alarm now" onPress={onStartDemo} />
          <SecondaryButton label="Edit routine again" onPress={onResetRoutine} />
        </View>
      </ScreenCard>
    </>
  );
}

const styles = StyleSheet.create({
  lead: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 22,
  },
  meta: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '700',
  },
});
