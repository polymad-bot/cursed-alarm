import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import type { AlarmConfig } from '../../types/alarm';
import { createStepQrPayload } from '../qr/createStepQrPayload';
import { CameraScanner } from '../qr/CameraScanner';
import { validateActivationScan } from './validateActivationScan';
import { PrimaryButton, ScreenCard, SecondaryButton, sharedStyles } from '../ui';

type ActivationScreenProps = {
  config: AlarmConfig;
  onBack: () => void;
  onActivated: () => void;
};

export function ActivationScreen({ config, onBack, onActivated }: ActivationScreenProps) {
  const firstStep = config.steps[0];
  const expectedPayload = useMemo(
    () =>
      createStepQrPayload({
        routineId: config.routineId,
        stepId: firstStep.id,
        stepIndex: 0,
        qrLabel: firstStep.qrLabel,
      }),
    [config.routineId, firstStep.id, firstStep.qrLabel],
  );

  const [scanValue, setScanValue] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const submit = (value: string = scanValue) => {
    const result = validateActivationScan({
      expectedRoutineId: config.routineId,
      expectedStepId: firstStep.id,
      scannedValue: value.trim(),
    });

    if (!result.isValid) {
      setFeedback(result.reason ?? 'Activation failed.');
      return;
    }

    setFeedback('Activation successful. This routine can now be armed.');
    onActivated();
  };

  return (
    <>
      <ScreenCard title="Prove the QR sheet exists">
        <Text style={styles.lead}>
          The alarm will not arm until the first QR code is scanned once. This prevents enabling the alarm before printing.
        </Text>
        <Text style={styles.warning}>If you lose the printed sheet later, uninstalling the app is the emergency off-switch.</Text>
        <View style={sharedStyles.buttonRow}>
          <SecondaryButton label="Back to QR sheet" onPress={onBack} />
          <PrimaryButton label="Validate first QR" onPress={() => submit()} />
        </View>
      </ScreenCard>

      <ScreenCard title={`Activation QR: ${firstStep.title}`}>
        <View style={styles.centered}>
          <View style={styles.qrBox}>
            <QRCode size={180} value={expectedPayload} />
          </View>
        </View>
        <Text style={styles.meta}>Expected label: {firstStep.qrLabel}</Text>
        <Text style={styles.meta}>Live camera scanning is now enabled. Manual payload entry remains as a fallback while iterating.</Text>
        <CameraScanner
          fallbackValue={scanValue}
          helperText="Point the camera at the printed first QR. It will auto-submit on scan."
          onFallbackValueChange={setScanValue}
          onScanned={(value) => {
            setScanValue(value);
            submit(value);
          }}
          onSubmitFallback={() => submit()}
          title="Activation scanner"
          torchEnabled
        />
        <Text style={styles.payload}>{expectedPayload}</Text>
        {feedback ? <Text style={feedback.startsWith('Activation successful') ? styles.success : styles.error}>{feedback}</Text> : null}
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
  warning: {
    color: '#92400e',
    fontSize: 14,
    lineHeight: 20,
  },
  centered: {
    alignItems: 'center',
  },
  qrBox: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 16,
  },
  meta: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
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
});
