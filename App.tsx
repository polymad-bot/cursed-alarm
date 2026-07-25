import { useEffect, useRef, useState } from "react";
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
    cancelFollowUpAlarm,
    consumeTriggeredAlarm,
    dismissActiveAlarm,
    ensureAlarmNotificationChannel,
    getAlarmPermissionReadiness,
    getAlarmSchedulingBackend,
    openAlarmPermissionSettings,
    requestAlarmNotificationPermissions,
    scheduleDailyAlarm,
    scheduleFollowUpAlarm,
} from "./src/features/schedule/alarmSchedulingService";
import { ScheduleScreen } from "./src/features/schedule/ScheduleScreen";
import { migrateAlarmConfig } from "./src/features/setup/alarmConfig";
import { SetupScreen } from "./src/features/setup/SetupScreen";
import type { AlarmConfig, AlarmRuntimeState } from "./src/types/alarm";
import { Colors } from "./src/features/ui";

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

const STORAGE_KEY = "moverup-alarm/config-v1";
type AppScreen = "setup" | "print" | "activation" | "schedule" | "alarm";

export default function App() {
    const [config, setConfig] = useState<AlarmConfig>(DEFAULT_CONFIG);
    const [screen, setScreen] = useState<AppScreen>("setup");
    const [runtime, setRuntime] = useState<AlarmRuntimeState | null>(null);
    const [setupError, setSetupError] = useState<string | null>(null);
    const [scheduleError, setScheduleError] = useState<string | null>(null);
    const [nativeAlarmPresentationActive, setNativeAlarmPresentationActive] = useState(false);
    const [hydrated, setHydrated] = useState(false);
    const configRef = useRef(config);

    useEffect(() => { configRef.current = config; }, [config]);
    useEffect(() => { if (Platform.OS === "android") void ensureAlarmNotificationChannel(); }, []);

    const launchAlarm = async (current: AlarmConfig, checkpointIndex = 0, keepNativePresentation = false) => {
        // Native playback must continue while Android is locked. It is stopped only after a valid scan.
        if (!keepNativePresentation) {
            await dismissActiveAlarm();
        }
        setNativeAlarmPresentationActive(keepNativePresentation);
        setRuntime(createAlarmRuntimeState({
            routineId: current.routineId,
            checkpoints: current.checkpoints,
            startedAt: new Date().toISOString(),
            currentCheckpointIndex: checkpointIndex,
        }));
        setScreen("alarm");
    };

    const consumeNativeAlarm = async () => {
        const triggered = await consumeTriggeredAlarm();
        if (triggered && triggered.routineId === configRef.current.routineId) {
            await launchAlarm(configRef.current, triggered.checkpointIndex, true);
        }
    };

    useEffect(() => {
        if (!hydrated) {
            return;
        }

        void consumeNativeAlarm();
        const appState = AppState.addEventListener("change", (state) => { if (state === "active") void consumeNativeAlarm(); });
        const appFocus = Platform.OS === "android"
            ? AppState.addEventListener("focus", () => { void consumeNativeAlarm(); })
            : null;
        const beginFromNotification = async (data: Record<string, unknown>) => {
            const current = configRef.current;
            const isDailyAlarm = data.type === "daily-alarm";
            if (isDailyAlarm && current.isAlarmArmed && await getAlarmSchedulingBackend() === "expo-notifications") {
                try {
                    const scheduled = await scheduleDailyAlarm({ routineId: current.routineId, alarmTime: current.alarmTime });
                    setConfig((previous) => ({ ...previous, scheduledNotificationId: scheduled.identifier }));
                } catch {
                    setConfig((previous) => ({ ...previous, isAlarmArmed: false, scheduledNotificationId: null }));
                }
            }
            const checkpointIndex = data.type === "follow-up-alarm" && typeof data.checkpointIndex === "number"
                ? data.checkpointIndex
                : 0;
            await launchAlarm(current, checkpointIndex);
        };
        const received = Notifications.addNotificationReceivedListener((event) => {
            const data = event.request.content.data;
            if (data?.type === "daily-alarm" || data?.type === "follow-up-alarm") void beginFromNotification(data);
        });
        const responded = Notifications.addNotificationResponseReceivedListener((response) => {
            const data = response.notification.request.content.data;
            if (data?.type === "daily-alarm" || data?.type === "follow-up-alarm") void beginFromNotification(data);
        });
        return () => { appState.remove(); appFocus?.remove(); received.remove(); responded.remove(); };
    }, [hydrated]);

    useEffect(() => {
        const load = async () => {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const migrated = migrateAlarmConfig(JSON.parse(raw));
                    setConfig(migrated);
                    setScreen(migrated.activationValidated ? "schedule" : "setup");
                }
            } catch { setConfig(DEFAULT_CONFIG); setScreen("setup"); }
            finally { setHydrated(true); }
        };
        void load();
    }, []);
    useEffect(() => { if (hydrated) void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config)); }, [config, hydrated]);

    const continueFromSetup = async () => {
        if (!isValidAlarmTime(config.alarmTime)) { setSetupError("Enter a valid time in HH:MM format."); return; }
        setSetupError(null);
        await cancelScheduledAlarm(config.scheduledNotificationId);
        const next = { ...config, isAlarmArmed: false, scheduledNotificationId: null };
        setConfig(next);
        setScreen(config.activationValidated ? "schedule" : "print");
    };

    const activate = () => {
        setConfig((current) => ({ ...current, activationValidated: true, isAlarmArmed: false, scheduledNotificationId: null }));
        setScreen("schedule");
    };

    const arm = async () => {
        try {
            setScheduleError(null);
            if (!isValidAlarmTime(config.alarmTime)) throw new Error("Enter a valid wake time before arming.");
            getNextOccurrenceFromTimeString(config.alarmTime);
            if (!await requestAlarmNotificationPermissions()) {
                if (Platform.OS === "android") await openAlarmPermissionSettings("notifications");
                throw new Error("Allow notifications, then return and tap Arm alarm again.");
            }
            const readiness = await getAlarmPermissionReadiness();
            if (Platform.OS === "android" && readiness.nativeModuleAvailable && !readiness.canScheduleExactAlarms) {
                await openAlarmPermissionSettings("exact-alarm");
                throw new Error("Allow Alarms & reminders, then return and arm again.");
            }
            if (Platform.OS === "android" && readiness.nativeModuleAvailable && !readiness.canUseFullScreenIntent) {
                await openAlarmPermissionSettings("full-screen");
                throw new Error("Allow full-screen alarms, then return and arm again.");
            }
            await ensureAlarmNotificationChannel();
            await cancelScheduledAlarm(config.scheduledNotificationId);
            const scheduled = await scheduleDailyAlarm({ routineId: config.routineId, alarmTime: config.alarmTime });
            setConfig((current) => ({ ...current, isAlarmArmed: true, scheduledNotificationId: scheduled.identifier }));
        } catch (error) { setScheduleError(error instanceof Error ? error.message : "Could not arm the alarm."); }
    };

    const disarm = async () => {
        await cancelScheduledAlarm(config.scheduledNotificationId);
        await cancelFollowUpAlarm();
        await dismissActiveAlarm();
        setConfig((current) => ({ ...current, isAlarmArmed: false, scheduledNotificationId: null }));
        setScheduleError(null);
    };

    const handleRuntimeChange = async (next: AlarmRuntimeState) => {
        setRuntime(next);
        if (next.status !== "ringing" && nativeAlarmPresentationActive) {
            await dismissActiveAlarm();
            setNativeAlarmPresentationActive(false);
        }
        if (next.status === "waiting" && next.nextAlarmDueAt) {
            await scheduleFollowUpAlarm({
                routineId: next.routineId,
                checkpointIndex: next.currentCheckpointIndex,
                triggerAtMillis: new Date(next.nextAlarmDueAt).getTime(),
            });
        } else if (next.status === "completed") {
            await cancelFollowUpAlarm();
        }
    };

    if (!hydrated) return <SafeAreaView style={styles.loading}><ActivityIndicator color={Colors.accent} /><Text style={styles.loadingText}>Loading alarm...</Text></SafeAreaView>;
    if (screen === "alarm" && runtime) return <><StatusBar style="dark" /><AlarmScreen runtime={runtime} useNativePresentation={nativeAlarmPresentationActive} onRuntimeChange={(next) => void handleRuntimeChange(next)} onReset={() => { void dismissActiveAlarm(); void cancelFollowUpAlarm(); setNativeAlarmPresentationActive(false); setRuntime(null); setScreen("schedule"); }} /></>;

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar style="dark" />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                {screen === "setup" ? <SetupScreen config={config} errorMessage={setupError} onChange={setConfig} onContinue={() => void continueFromSetup()} /> : null}
                {screen === "print" ? <PrintSheetScreen onBack={() => setScreen(config.activationValidated ? "schedule" : "setup")} onContinue={() => setScreen(config.activationValidated ? "schedule" : "activation")} /> : null}
                {screen === "activation" ? <ActivationScreen onActivated={activate} onBack={() => setScreen("print")} /> : null}
                {screen === "schedule" ? <ScheduleScreen config={config} onArmAlarm={() => void arm()} onDisarmAlarm={() => void disarm()} onEdit={() => setScreen("setup")} onReprint={() => setScreen("print")} onStartDemo={() => void launchAlarm(config)} scheduleError={scheduleError} /> : null}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.bg }, content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 38, paddingBottom: 34 },
    loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: Colors.bg }, loadingText: { color: Colors.inkMuted },
});
