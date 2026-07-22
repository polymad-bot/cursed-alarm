import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, Platform, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";

import { DEFAULT_CONFIG } from "./src/data/defaultSteps";
import { ActivationScreen } from "./src/features/activation/ActivationScreen";
import { AlarmScreen } from "./src/features/alarm/AlarmScreen";
import { createAlarmRuntimeState } from "./src/features/alarm/alarmRuntime";
import { PrintSheetScreen } from "./src/features/print/PrintSheetScreen";
import { getNextOccurrenceFromTimeString, isValidAlarmTime } from "./src/features/schedule/alarmSchedule";
import {
    cancelScheduledAlarm,
    consumeTriggeredAlarm,
    dismissActiveAlarm,
    ensureAlarmNotificationChannel,
    getAlarmPermissionReadiness,
    getAlarmSchedulingBackend,
    openAlarmPermissionSettings,
    requestAlarmNotificationPermissions,
    scheduleDailyAlarm,
} from "./src/features/schedule/alarmSchedulingService";
import { ScheduleScreen } from "./src/features/schedule/ScheduleScreen";
import { SetupScreen } from "./src/features/setup/SetupScreen";
import { sanitizeRoutineSteps } from "./src/features/setup/sanitizeRoutineSteps";
import type { AlarmConfig, AlarmRuntimeState } from "./src/types/alarm";
import { Colors } from "./src/features/ui";

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

const STORAGE_KEY = "moverup-alarm/config-v1";

type AppScreen = "setup" | "print" | "activation" | "schedule" | "alarm";

export default function App() {
    const [config, setConfig] = useState<AlarmConfig>(DEFAULT_CONFIG);
    const [screen, setScreen] = useState<AppScreen>("setup");
    const [runtime, setRuntime] = useState<AlarmRuntimeState | null>(null);
    const [setupError, setSetupError] = useState<string | null>(null);
    const [scheduleError, setScheduleError] = useState<string | null>(null);
    const [hydrated, setHydrated] = useState(false);
    const configRef = useRef(config);

    useEffect(() => {
        configRef.current = config;
    }, [config]);

    useEffect(() => {
        if (Platform.OS === "android") {
            void ensureAlarmNotificationChannel();
        }
    }, []);

    const launchAlarmRuntime = (current: AlarmConfig) => {
        const nextRuntime = createAlarmRuntimeState({
            routineId: current.routineId,
            steps: current.steps,
            startedAt: new Date().toISOString(),
        });
        setRuntime(nextRuntime);
        setScreen("alarm");
    };

    const maybeConsumeNativeTriggeredAlarm = async () => {
        const triggered = await consumeTriggeredAlarm();
        if (!triggered) {
            return;
        }

        const current = configRef.current;
        if (current.routineId !== triggered.routineId) {
            return;
        }

        launchAlarmRuntime(current);
    };

    useEffect(() => {
        const beginFromNotification = async () => {
            const current = configRef.current;

            if (current.isAlarmArmed && current.activationValidated && isValidAlarmTime(current.alarmTime)) {
                const backend = await getAlarmSchedulingBackend();

                if (backend === "expo-notifications") {
                    try {
                        const scheduled = await scheduleDailyAlarm({
                            routineId: current.routineId,
                            routineName: current.routineName,
                            firstStepTitle: current.steps[0]?.title ?? "Start routine",
                            alarmTime: current.alarmTime,
                        });

                        setConfig((previous) => ({
                            ...previous,
                            isAlarmArmed: true,
                            scheduledNotificationId: scheduled.identifier,
                        }));
                    } catch {
                        setConfig((previous) => ({
                            ...previous,
                            isAlarmArmed: false,
                            scheduledNotificationId: null,
                        }));
                    }
                }
            }

            launchAlarmRuntime(current);
        };

        void maybeConsumeNativeTriggeredAlarm();

        const appStateSubscription = AppState.addEventListener("change", (nextState) => {
            if (nextState === "active") {
                void maybeConsumeNativeTriggeredAlarm();
            }
        });

        const received = Notifications.addNotificationReceivedListener((event) => {
            if (event.request.content.data?.type === "daily-alarm") {
                void beginFromNotification();
            }
        });

        const responded = Notifications.addNotificationResponseReceivedListener((response) => {
            if (response.notification.request.content.data?.type === "daily-alarm") {
                void beginFromNotification();
            }
        });

        return () => {
            appStateSubscription.remove();
            received.remove();
            responded.remove();
        };
    }, []);

    useEffect(() => {
        const load = async () => {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_KEY);
                if (!raw) {
                    setHydrated(true);
                    return;
                }

                const parsed = JSON.parse(raw) as AlarmConfig;
                setConfig({
                    ...DEFAULT_CONFIG,
                    ...parsed,
                });
                setScreen(parsed.activationValidated ? "schedule" : "setup");
            } catch {
                setScreen("setup");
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
            case "setup":
                return "Define the 3 wake-up steps, timing, and alarm sound.";
            case "print":
                return "Generate the QR sheet before the routine can be armed.";
            case "activation":
                return "First QR scan is required exactly once to prove the printout exists.";
            case "schedule":
                return "One Android-first alarm routine. Prefer the native exact-alarm path when available, or fall back to the Expo alarm path.";
            case "alarm":
                return "Alarm mode";
        }
    }, [screen]);

    const continueFromSetup = () => {
        try {
            const steps = sanitizeRoutineSteps(config.steps);
            void cancelScheduledAlarm(config.scheduledNotificationId);
            const nextConfig: AlarmConfig = {
                ...config,
                steps,
                routineId: `routine-${Date.now()}`,
                activationValidated: false,
                isAlarmArmed: false,
                scheduledNotificationId: null,
            };
            setConfig(nextConfig);
            setSetupError(null);
            setScreen("print");
        } catch (error) {
            setSetupError(error instanceof Error ? error.message : "Fix the step configuration before continuing.");
        }
    };

    const activateRoutine = () => {
        setConfig((current) => ({
            ...current,
            activationValidated: true,
            isAlarmArmed: false,
            scheduledNotificationId: null,
        }));
        setScreen("schedule");
    };

    const startAlarm = () => {
        launchAlarmRuntime(config);
    };

    const armDailyAlarm = async () => {
        try {
            setScheduleError(null);

            if (!isValidAlarmTime(config.alarmTime)) {
                throw new Error("Alarm time must use HH:MM in 24-hour format.");
            }

            getNextOccurrenceFromTimeString(config.alarmTime);
            const granted = await requestAlarmNotificationPermissions();
            if (!granted) {
                if (Platform.OS === "android") {
                    await openAlarmPermissionSettings("notifications");
                }
                throw new Error("Notification permission is required to arm the daily alarm.");
            }

            const readiness = await getAlarmPermissionReadiness();
            if (Platform.OS === "android" && readiness.nativeModuleAvailable && !readiness.canScheduleExactAlarms) {
                await openAlarmPermissionSettings("exact-alarm");
                throw new Error("Allow exact alarms for MoverUp, then return and arm the alarm again.");
            }

            if (Platform.OS === "android" && readiness.nativeModuleAvailable && !readiness.canUseFullScreenIntent) {
                await openAlarmPermissionSettings("full-screen");
                setScheduleError("Allow full-screen alarms so MoverUp can show over the lock screen, then arm again.");
                return;
            }

            await ensureAlarmNotificationChannel();
            await cancelScheduledAlarm(config.scheduledNotificationId);
            const scheduled = await scheduleDailyAlarm({
                routineId: config.routineId,
                routineName: config.routineName,
                firstStepTitle: config.steps[0].title,
                alarmTime: config.alarmTime,
            });

            setConfig((current) => ({
                ...current,
                isAlarmArmed: true,
                scheduledNotificationId: scheduled.identifier,
            }));
        } catch (error) {
            setScheduleError(error instanceof Error ? error.message : "Failed to arm daily alarm.");
        }
    };

    const disarmDailyAlarm = async () => {
        await cancelScheduledAlarm(config.scheduledNotificationId);
        await dismissActiveAlarm();
        setConfig((current) => ({
            ...current,
            isAlarmArmed: false,
            scheduledNotificationId: null,
        }));
        setScheduleError(null);
    };

    const resetToSchedule = () => {
        void dismissActiveAlarm();
        setRuntime(null);
        setScreen("schedule");
    };

    const resetToSetup = () => {
        void dismissActiveAlarm();
        setRuntime(null);
        void cancelScheduledAlarm(config.scheduledNotificationId);
        setConfig((current) => ({
            ...current,
            activationValidated: false,
            isAlarmArmed: false,
            scheduledNotificationId: null,
        }));
        setScreen("setup");
    };

    if (!hydrated) {
        return (
            <SafeAreaView style={styles.loadingScreen}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={styles.loadingText}>Loading alarm routine…</Text>
            </SafeAreaView>
        );
    }

    if (screen === "alarm" && runtime) {
        return (
            <>
                <StatusBar style="light" />
                <AlarmScreen
                    onReset={resetToSchedule}
                    onRuntimeChange={setRuntime}
                    runtime={runtime}
                    soundName={config.soundName}
                />
            </>
        );
    }

    // Step indicator for non-alarm screens
    const STEPS: AppScreen[] = ["setup", "print", "activation", "schedule"];
    const stepIndex = STEPS.indexOf(screen);

    const STEP_LABELS: Record<AppScreen, string> = {
        setup: "Setup",
        print: "Print",
        activation: "Scan",
        schedule: "Schedule",
        alarm: "Alarm",
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar style="dark" />

            <ScrollView contentContainerStyle={styles.content}>
                {screen === "setup" ? (
                    <SetupScreen
                        config={config}
                        errorMessage={setupError}
                        onChange={setConfig}
                        onContinue={continueFromSetup}
                    />
                ) : null}

                {screen === "print" ? (
                    <PrintSheetScreen
                        config={config}
                        onBack={() => setScreen("setup")}
                        onContinue={() => setScreen("activation")}
                    />
                ) : null}

                {screen === "activation" ? (
                    <ActivationScreen config={config} onActivated={activateRoutine} onBack={() => setScreen("print")} />
                ) : null}

                {screen === "schedule" ? (
                    <ScheduleScreen
                        config={config}
                        onArmAlarm={armDailyAlarm}
                        onBack={() => setScreen("activation")}
                        onChange={setConfig}
                        onDisarmAlarm={disarmDailyAlarm}
                        onResetRoutine={resetToSetup}
                        onStartDemo={startAlarm}
                        scheduleError={scheduleError}
                    />
                ) : null}

                <View style={styles.spacer} />
            </ScrollView>

            {/* Bottom step indicator */}
            <View style={styles.bottomNav}>
                {STEPS.map((s, i) => {
                    const active = i === stepIndex;
                    const done = i < stepIndex;
                    return (
                        <View key={s} style={styles.bottomNavItem}>
                            <View style={[styles.navDot, active && styles.navDotActive, done && styles.navDotDone]} />
                            <Text
                                style={[
                                    styles.navStepLabel,
                                    active && styles.navStepLabelActive,
                                    done && styles.navStepLabelDone,
                                ]}
                            >
                                {STEP_LABELS[s]}
                            </Text>
                        </View>
                    );
                })}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.bg,
    },
    bottomNav: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.surfaceAlt,
        backgroundColor: Colors.bg,
    },
    bottomNavItem: {
        alignItems: "center",
        gap: 4,
        flex: 1,
    },
    navDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.surfaceAlt,
    },
    navDotActive: {
        backgroundColor: Colors.accent,
        width: 18,
        borderRadius: 3,
    },
    navDotDone: {
        backgroundColor: Colors.ink,
        opacity: 0.25,
    },
    navStepLabel: {
        fontSize: 10,
        fontWeight: "600",
        color: Colors.inkMuted,
        opacity: 0.5,
    },
    navStepLabelActive: {
        color: Colors.accent,
        opacity: 1,
        fontWeight: "800",
    },
    navStepLabelDone: {
        opacity: 0.35,
        color: Colors.ink,
    },
    content: {
        padding: 20,
        paddingTop: 36,
        gap: 16,
        paddingBottom: 48,
    },
    spacer: {
        height: 12,
    },
    loadingScreen: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        backgroundColor: Colors.bg,
    },
    loadingText: {
        color: Colors.inkMuted,
        fontSize: 14,
    },
});
