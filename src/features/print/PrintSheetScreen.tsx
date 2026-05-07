import { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';

import type { AlarmConfig } from '../../types/alarm';
import { buildQrSheetHtml } from './buildQrSheetHtml';
import { createStepQrPayload } from '../qr/createStepQrPayload';
import { PrimaryButton, ScreenCard, SecondaryButton, sharedStyles } from '../ui';

type PrintSheetScreenProps = {
  config: AlarmConfig;
  pdfUri: string | null;
  onPdfCreated: (uri: string) => void;
  onBack: () => void;
  onContinue: () => void;
};

export function PrintSheetScreen({ config, pdfUri, onPdfCreated, onBack, onContinue }: PrintSheetScreenProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const stepPayloads = useMemo(
    () =>
      config.steps.map((step, index) => ({
        step,
        payload: createStepQrPayload({
          routineId: config.routineId,
          stepId: step.id,
          stepIndex: index,
          qrLabel: step.qrLabel,
        }),
      })),
    [config],
  );

  const generatePdf = async () => {
    try {
      setIsGenerating(true);
      const html = await buildQrSheetHtml({
        routineName: config.routineName,
        routineId: config.routineId,
        steps: config.steps,
      });
      const file = await Print.printToFileAsync({ html });
      onPdfCreated(file.uri);
      Alert.alert('PDF ready', `Saved printable QR sheet to:\n${file.uri}`);
    } catch (error) {
      Alert.alert('Failed to build PDF', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <ScreenCard title="Print your QR sheet">
        <Text style={styles.lead}>
          Generate a printable A4 sheet, then tape each code in the real world. The app should not be armed until you do this.
        </Text>
        <View style={sharedStyles.buttonRow}>
          <SecondaryButton label="Back to setup" onPress={onBack} />
          <PrimaryButton label={isGenerating ? 'Generating PDF…' : 'Generate printable PDF'} onPress={generatePdf} disabled={isGenerating} />
          <PrimaryButton label="I printed the sheet" onPress={onContinue} />
        </View>
        {pdfUri ? <Text style={styles.uri}>Latest PDF: {pdfUri}</Text> : null}
      </ScreenCard>

      {stepPayloads.map(({ step, payload }, index) => (
        <ScreenCard key={step.id} title={`QR ${index + 1}: ${step.title}`}>
          <View style={styles.previewRow}>
            <View style={styles.qrBox}>
              <QRCode size={140} value={payload} />
            </View>
            <View style={styles.metaColumn}>
              <Text style={styles.meta}>{step.emoji} Label: {step.qrLabel}</Text>
              <Text style={styles.meta}>Delay: {step.delaySeconds}s from alarm start</Text>
              <Text style={styles.payload}>{payload}</Text>
            </View>
          </View>
        </ScreenCard>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  lead: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 22,
  },
  uri: {
    color: '#1d4ed8',
    fontSize: 12,
  },
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'center',
  },
  qrBox: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  metaColumn: {
    flex: 1,
    gap: 8,
    minWidth: 180,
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
});
