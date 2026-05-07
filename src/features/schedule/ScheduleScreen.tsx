import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { AlarmConfig } from '../../types/alarm';
import { PrimaryButton, ScreenCard, SecondaryButton, sharedStyles } from '../ui';

type ScheduleScreenProps = {
  config: AlarmConfig;
  onChange: (nextConfig: AlarmConfig) => void;
  onBack: () => void;
  onStartDemo: () => void;
  onResetRoutine: () => void;
};

export function ScheduleScreen({ config, onChange, onBack, onStartDemo, onResetRoutine }: ScheduleScreenProps) {
  return (
    <>
      <ScreenCard title="Arm the alarm routine">
        <Text style={styles.lead}>
          Android-only first. One routine is supported in this MVP. Enter the alarm time and start a demo run when ready.
        </Text>

        <View>
          <Text style={sharedStyles.fieldLabel}>Alarm time (HH:MM)</Text>
          <TextInput
            onChangeText={(alarmTime) => onChange({ ...config, alarmTime })}
            placeholder="07:00"
            style={sharedStyles.textInput}
            value={config.alarmTime}
          />
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>Selected sound</Text>
          <Text style={styles.meta}>{config.soundName}</Text>
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>What this MVP already enforces</Text>
          <Text style={styles.meta}>• One alarm routine</Text>
          <Text style={styles.meta}>• First QR activation gate</Text>
          <Text style={styles.meta}>• Expected-step scan validation</Text>
          <Text style={styles.meta}>• Printable QR sheet generation</Text>
        </View>

        <View style={sharedStyles.buttonRow}>
          <SecondaryButton label="Back to activation" onPress={onBack} />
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
});
