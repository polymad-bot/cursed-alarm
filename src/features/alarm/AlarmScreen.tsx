import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AlarmRuntimeState } from '../../types/alarm';
import { createStepQrPayload } from '../qr/createStepQrPayload';
import { CameraScanner } from '../qr/CameraScanner';
import { useAlarmPresentation } from '../device/useAlarmPresentation';
import { advanceAlarm, validateAlarmScan } from './alarmRuntime';

type AlarmScreenProps = {
  runtime: AlarmRuntimeState;
  soundName: string;
  onRuntimeChange: (next: AlarmRuntimeState) => void;
  onReset: () => void;
};

export function AlarmScreen({ runtime, soundName, onRuntimeChange, onReset }: AlarmScreenProps) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanValue, setScanValue] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const currentStep = runtime.steps[runtime.currentStepIndex];
  const { volumeLevel } = useAlarmPresentation(runtime.status === 'ringing');

  const expectedPayload = useMemo(() => {
    if (!currentStep) {
      return null;
    }

    return createStepQrPayload({
      routineId: runtime.routineId,
      stepId: currentStep.id,
      stepIndex: runtime.currentStepIndex,
      qrLabel: currentStep.qrLabel,
    });
  }, [currentStep, runtime.currentStepIndex, runtime.routineId]);

  const submit = (value: string = scanValue) => {
    const validation = validateAlarmScan(runtime, value.trim());

    if (!validation.isValid) {
      setFeedback(validation.reason ?? 'Incorrect QR code.');
      return;
    }

    const next = advanceAlarm(runtime, value.trim(), new Date().toISOString());
    onRuntimeChange(next);
    setScanValue('');
    setScannerOpen(next.status !== 'completed');
    setFeedback(next.status === 'completed' ? 'Routine complete. Alarm dismissed.' : 'Correct QR. Move to the next checkpoint.');
  };

  if (runtime.status === 'completed') {
    return (
      <View style={styles.completedScreen}>
        <Text style={styles.completedTitle}>Alarm dismissed</Text>
        <Text style={styles.completedSubtitle}>Completed steps: {runtime.completedStepIds.length}</Text>
        <Pressable onPress={onReset} style={styles.resetButton}>
          <Text style={styles.resetLabel}>Return to schedule</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBlock}>
        <Text style={styles.status}>ALARM ACTIVE</Text>
        <Text style={styles.title}>{currentStep?.emoji} {currentStep?.title}</Text>
        <Text style={styles.subtitle}>Sound: {soundName} · screen awake + brightness boosted · live camera scanner with torch available</Text>
        <Text style={styles.subtitle}>Alarm playback ramp: {Math.round(volumeLevel * 100)}%</Text>
        <Text style={styles.subtitle}>Next step due: {runtime.nextStepDueAt ?? 'complete after this scan'}</Text>
      </View>

      <View style={styles.middleBlock}>
        <Text style={styles.stepLabel}>Scan label: {currentStep?.qrLabel}</Text>
        <Text style={styles.stepLabel}>Completed: {runtime.completedStepIds.length}/{runtime.steps.length}</Text>
      </View>

      {scannerOpen ? (
        <View style={styles.scannerSheet}>
          <CameraScanner
            fallbackValue={scanValue}
            helperText="Scan the exact QR for the current step. Torch is enabled while the scanner is open."
            onFallbackValueChange={setScanValue}
            onScanned={(value) => {
              setScanValue(value);
              submit(value);
            }}
            onSubmitFallback={() => submit()}
            title="Alarm scanner"
            torchEnabled
          />
          {expectedPayload ? <Text style={styles.payload}>{expectedPayload}</Text> : null}
          {feedback ? <Text style={feedback.includes('Correct') || feedback.includes('complete') ? styles.success : styles.error}>{feedback}</Text> : null}
        </View>
      ) : null}

      <View style={styles.bottomBar}>
        <Pressable onPress={() => setScannerOpen((value) => !value)} style={styles.scanButton}>
          <Text style={styles.scanButtonLabel}>{scannerOpen ? 'Close scanner' : 'Open camera / scanner'}</Text>
        </Pressable>
        <Pressable onPress={onReset} style={styles.devExitButton}>
          <Text style={styles.devExitLabel}>Developer reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 24,
  },
  topBlock: {
    gap: 10,
  },
  status: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#111827',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
  },
  subtitle: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
  },
  middleBlock: {
    gap: 8,
  },
  stepLabel: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
  },
  scannerSheet: {
    backgroundColor: '#f3f4f6',
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  payload: {
    color: '#6b7280',
    fontSize: 11,
    lineHeight: 16,
  },
  success: {
    color: '#166534',
    fontWeight: '700',
  },
  error: {
    color: '#b91c1c',
    fontWeight: '700',
  },
  bottomBar: {
    gap: 10,
  },
  scanButton: {
    backgroundColor: '#111827',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  scanButtonLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  devExitButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  devExitLabel: {
    color: '#6b7280',
    fontSize: 12,
  },
  completedScreen: {
    flex: 1,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
  },
  completedTitle: {
    color: '#065f46',
    fontSize: 28,
    fontWeight: '800',
  },
  completedSubtitle: {
    color: '#047857',
    fontSize: 16,
  },
  resetButton: {
    backgroundColor: '#065f46',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resetLabel: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
