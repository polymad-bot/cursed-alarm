import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type AlarmStep = {
  id: number;
  title: string;
  delayLabel: string;
  qrPlacement: string;
};

const defaultSteps: AlarmStep[] = [
  {
    id: 1,
    title: 'Enter the shower',
    delayLabel: 'Alarm step 1: immediately after alarm starts',
    qrPlacement: 'Tape QR code to the shower door',
  },
  {
    id: 2,
    title: 'Wash face and brush teeth',
    delayLabel: 'Alarm step 2: 1 minute later',
    qrPlacement: 'Tape QR code to the mirror',
  },
  {
    id: 3,
    title: 'Prepare breakfast',
    delayLabel: 'Alarm step 3: 3 minutes later',
    qrPlacement: 'Tape QR code to the fridge',
  },
];

const customStepIdeas = [
  'Take vitamins',
  'Make the bed',
  'Walk outside',
];

const alarmRules = [
  'Full white alarm screen with max brightness intent',
  'Tiny camera button to scan the required QR code',
  'Sound ramps up gradually until the correct QR is scanned',
  'Flashlight turns on automatically for dark rooms',
  'Alarm stays active until QR is scanned or app is uninstalled',
];

export default function App() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>MoverUp / QR Alarm MVP</Text>
        <Text style={styles.title}>Wake up by moving through real-world checkpoints.</Text>
        <Text style={styles.subtitle}>
          Initial product scaffold for a React Native app that forces wake-up tasks
          through printed QR codes.
        </Text>

        <Section title="Onboarding flow">
          <Bullet text="Setup screen starts with 3 predefined actions and allows custom steps up to 6 total." />
          <Bullet text="App generates one printable A4/PDF sheet with QR codes for each step." />
          <Bullet text="User must scan the first QR once during setup to prove the codes were printed." />
          <Bullet text="App warns the user that losing the QR sheet means uninstalling to stop the alarm." />
        </Section>

        <Section title="Default wake-up steps">
          {defaultSteps.map((step) => (
            <View key={step.id} style={styles.stepCard}>
              <Text style={styles.stepNumber}>Step {step.id}</Text>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepMeta}>{step.delayLabel}</Text>
              <Text style={styles.stepMeta}>{step.qrPlacement}</Text>
            </View>
          ))}
        </Section>

        <Section title="Custom step ideas">
          {customStepIdeas.map((idea) => (
            <View key={idea} style={styles.tag}>
              <Text style={styles.tagText}>{idea}</Text>
            </View>
          ))}
        </Section>

        <Section title="Alarm behavior">
          {alarmRules.map((rule) => (
            <Bullet key={rule} text={rule} />
          ))}
        </Section>

        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>Important product warning</Text>
          <Text style={styles.warningText}>
            Native alarm scheduling, forced audio, brightness escalation, and flashlight
            control will need platform-specific implementation and careful Android/iOS
            permission handling.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type SectionProps = {
  title: string;
  children: ReactNode;
};

function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  content: {
    padding: 20,
    gap: 20,
  },
  eyebrow: {
    color: '#5f6c7b',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#111827',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  subtitle: {
    color: '#4b5563',
    fontSize: 16,
    lineHeight: 24,
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    gap: 12,
    shadowColor: '#111827',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
  },
  sectionBody: {
    gap: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    color: '#2563eb',
    fontSize: 18,
    lineHeight: 22,
  },
  bulletText: {
    flex: 1,
    color: '#374151',
    fontSize: 15,
    lineHeight: 22,
  },
  stepCard: {
    borderWidth: 1,
    borderColor: '#dbe2ea',
    borderRadius: 16,
    padding: 14,
    gap: 6,
    backgroundColor: '#fbfdff',
  },
  stepNumber: {
    color: '#2563eb',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  stepTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
  },
  stepMeta: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5efff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tagText: {
    color: '#1d4ed8',
    fontSize: 14,
    fontWeight: '600',
  },
  warningBox: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: '#111827',
    gap: 8,
    marginBottom: 32,
  },
  warningTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  warningText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 21,
  },
});
