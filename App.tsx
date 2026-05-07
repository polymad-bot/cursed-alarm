import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

import { DEFAULT_CONFIG } from './src/data/defaultSteps';
import { ActivationScreen } from './src/features/activation/ActivationScreen';
import { AlarmScreen } from './src/features/alarm/AlarmScreen';
import { createAlarmRuntimeState } from './src/features/alarm/alarmRuntime';
import { PrintSheetScreen } from './src/features/print/PrintSheetScreen';
import { ScheduleScreen } from './src/features/schedule/ScheduleScreen';
import { SetupScreen } from './src/features/setup/SetupScreen';
import { sanitizeRoutineSteps } from './src/features/setup/sanitizeRoutineSteps';
import type { AlarmConfig, AlarmRuntimeState } from './src/types/alarm';

const STORAGE_KEY = 'moverup-alarm/config-v1';

type AppScreen = 'setup' | 'print' | 'activation' | 'schedule' | 'alarm';

export default function App() {
  const [config, setConfig] = useState<AlarmConfig>(DEFAULT_CONFIG);
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [runtime, setRuntime] = useState<AlarmRuntimeState | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw) {
          setHydrated(true);
          return;
        }

        const parsed = JSON.parse(raw) as AlarmConfig;
        setConfig(parsed);
        setScreen(parsed.activationValidated ? 'schedule' : 'setup');
      } catch {
        setScreen('setup');
      } finally {
        setHydrated(true);
      }
    };

    void load();
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config, hydrated]);

  const subtitle = useMemo(() => {
    switch (screen) {
      case 'setup':
        return 'Define the wake-up steps, timing, emojis, and printable QR labels.';
      case 'print':
        return 'Generate the QR sheet before the routine can be armed.';
      case 'activation':
        return 'First QR scan is required exactly once to prove the printout exists.';
      case 'schedule':
        return 'One Android-first alarm routine. Start the demo alarm when ready.';
      case 'alarm':
        return 'Alarm mode';
    }
  }, [screen]);

  const continueFromSetup = () => {
    try {
      const steps = sanitizeRoutineSteps(config.steps);
      const nextConfig: AlarmConfig = {
        ...config,
        steps,
        routineId: `routine-${Date.now()}`,
        activationValidated: false,
      };
      setConfig(nextConfig);
      setSetupError(null);
      setScreen('print');
    } catch (error) {
      setSetupError(error instanceof Error ? error.message : 'Fix the step configuration before continuing.');
    }
  };

  const activateRoutine = () => {
    setConfig((current) => ({ ...current, activationValidated: true }));
    setScreen('schedule');
  };

  const startAlarm = () => {
    const nextRuntime = createAlarmRuntimeState({
      routineId: config.routineId,
      steps: config.steps,
      startedAt: new Date().toISOString(),
    });
    setRuntime(nextRuntime);
    setScreen('alarm');
  };

  const resetToSchedule = () => {
    setRuntime(null);
    setScreen('schedule');
  };

  const resetToSetup = () => {
    setRuntime(null);
    setConfig((current) => ({ ...current, activationValidated: false }));
    setScreen('setup');
  };

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading alarm routine…</Text>
      </SafeAreaView>
    );
  }

  if (screen === 'alarm' && runtime) {
    return (
      <>
        <StatusBar style="dark" />
        <AlarmScreen onReset={resetToSchedule} onRuntimeChange={setRuntime} runtime={runtime} soundName={config.soundName} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>MoverUp Alarm · Android-first MVP</Text>
        <Text style={styles.title}>{config.routineName}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {screen === 'setup' ? (
          <SetupScreen config={config} errorMessage={setupError} onChange={setConfig} onContinue={continueFromSetup} />
        ) : null}

        {screen === 'print' ? (
          <PrintSheetScreen
            config={config}
            onBack={() => setScreen('setup')}
            onContinue={() => setScreen('activation')}
            onPdfCreated={setPdfUri}
            pdfUri={pdfUri}
          />
        ) : null}

        {screen === 'activation' ? (
          <ActivationScreen config={config} onActivated={activateRoutine} onBack={() => setScreen('print')} />
        ) : null}

        {screen === 'schedule' ? (
          <ScheduleScreen
            config={config}
            onBack={() => setScreen('activation')}
            onChange={setConfig}
            onResetRoutine={resetToSetup}
            onStartDemo={startAlarm}
          />
        ) : null}

        <View style={styles.footerNote}>
          <Text style={styles.footerText}>Known limitation: true background alarm reliability, flashlight auto-on, brightness escalation, and system-volume ramp still need deeper Android-native integration.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  content: {
    padding: 20,
    gap: 18,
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
  },
  subtitle: {
    color: '#4b5563',
    fontSize: 16,
    lineHeight: 24,
  },
  footerNote: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 16,
    marginBottom: 24,
  },
  footerText: {
    color: '#d1d5db',
    fontSize: 13,
    lineHeight: 20,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#f4f6f8',
  },
  loadingText: {
    color: '#4b5563',
    fontSize: 14,
  },
});
