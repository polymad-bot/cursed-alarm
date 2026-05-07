import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AlarmConfig, AlarmStep } from '../../types/alarm';
import { createDraftStep, routineStepLimit } from './sanitizeRoutineSteps';
import { PrimaryButton, ScreenCard, SecondaryButton, sharedStyles } from '../ui';

type SetupScreenProps = {
  config: AlarmConfig;
  onChange: (nextConfig: AlarmConfig) => void;
  onContinue: () => void;
  errorMessage: string | null;
};

const EMOJI_CHOICES = ['🚿', '🪥', '🍳', '💊', '🛏️', '🚶', '🏃', '☕'];

export function SetupScreen({ config, onChange, onContinue, errorMessage }: SetupScreenProps) {
  const updateStep = (id: string, patch: Partial<AlarmStep>) => {
    onChange({
      ...config,
      activationValidated: false,
      steps: config.steps.map((step) => (step.id === id ? { ...step, ...patch } : step)),
    });
  };

  const removeStep = (id: string) => {
    onChange({
      ...config,
      activationValidated: false,
      steps: config.steps.filter((step) => step.id !== id),
    });
  };

  const addStep = () => {
    onChange({
      ...config,
      activationValidated: false,
      steps: [...config.steps, createDraftStep({ title: `Custom step ${config.steps.length + 1}` })],
    });
  };

  const normalizedCount = Math.min(config.steps.length, routineStepLimit);

  return (
    <>
      <ScreenCard title="Setup your alarm routine">
        <Text style={styles.lead}>
          Android-first MVP. Edit the default routine, choose a sound, and define up to 6 QR checkpoints.
        </Text>

        <View>
          <Text style={sharedStyles.fieldLabel}>Routine name</Text>
          <TextInput
            onChangeText={(routineName) => onChange({ ...config, routineName, activationValidated: false })}
            style={sharedStyles.textInput}
            value={config.routineName}
          />
        </View>

        <View>
          <Text style={sharedStyles.fieldLabel}>Alarm sound label</Text>
          <TextInput
            onChangeText={(soundName) => onChange({ ...config, soundName, activationValidated: false })}
            placeholder="Classic alarm"
            style={sharedStyles.textInput}
            value={config.soundName}
          />
          <Text style={sharedStyles.helpText}>MVP now plays a bundled looping alarm tone during alarm mode; this label still controls the chosen routine name for future ringtone picker work.</Text>
        </View>
      </ScreenCard>

      {config.steps.map((step, index) => (
        <ScreenCard key={step.id} title={`Step ${index + 1}`}>
          <View style={styles.stepHeader}>
            <Text style={styles.stepEmoji}>{step.emoji}</Text>
            <Text style={styles.stepKind}>{step.kind === 'default' ? 'Predefined action' : 'Custom action'}</Text>
          </View>

          <View>
            <Text style={sharedStyles.fieldLabel}>Step title</Text>
            <TextInput
              onChangeText={(title) => updateStep(step.id, { title })}
              style={sharedStyles.textInput}
              value={step.title}
            />
          </View>

          <View>
            <Text style={sharedStyles.fieldLabel}>Emoji / icon</Text>
            <View style={styles.emojiRow}>
              {EMOJI_CHOICES.map((emoji) => (
                <Pressable key={emoji} onPress={() => updateStep(step.id, { emoji })} style={[styles.emojiChip, step.emoji === emoji && styles.emojiChipActive]}>
                  <Text style={styles.emojiChipText}>{emoji}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              onChangeText={(emoji) => updateStep(step.id, { emoji })}
              placeholder="Custom emoji"
              style={sharedStyles.textInput}
              value={step.emoji}
            />
          </View>

          <View>
            <Text style={sharedStyles.fieldLabel}>Delay from alarm start (seconds)</Text>
            <TextInput
              keyboardType="number-pad"
              onChangeText={(value) => updateStep(step.id, { delaySeconds: Number(value || 0) })}
              style={sharedStyles.textInput}
              value={String(step.delaySeconds)}
            />
          </View>

          <View>
            <Text style={sharedStyles.fieldLabel}>QR label text</Text>
            <TextInput
              onChangeText={(qrLabel) => updateStep(step.id, { qrLabel })}
              placeholder="Bathroom mirror"
              style={sharedStyles.textInput}
              value={step.qrLabel}
            />
          </View>

          {step.kind === 'custom' ? (
            <SecondaryButton label="Remove step" onPress={() => removeStep(step.id)} />
          ) : null}
        </ScreenCard>
      ))}

      <ScreenCard title="Rules before you continue">
        <Text style={styles.warning}>• The alarm cannot be dismissed without the correct QR code sequence.</Text>
        <Text style={styles.warning}>• If you lose the printed QR sheet, the fallback is uninstall + reinstall.</Text>
        <Text style={styles.warning}>• Steps are capped at {routineStepLimit}; current validated count: {normalizedCount}.</Text>
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <View style={sharedStyles.buttonRow}>
          <SecondaryButton label="Add custom step" onPress={addStep} />
          <PrimaryButton label="Continue to printable QR sheet" onPress={onContinue} />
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
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepEmoji: {
    fontSize: 28,
  },
  stepKind: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emojiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  emojiChip: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  emojiChipActive: {
    borderColor: '#2563eb',
    backgroundColor: '#dbeafe',
  },
  emojiChipText: {
    fontSize: 18,
  },
  warning: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '700',
  },
});
