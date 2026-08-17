import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Platform, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";

import { DEFAULT_CONFIG } from "./src/data/alarmDefaults";
import { ActivationScreen } from "./src/features/activation/ActivationScreen";
import { AlarmScreen } from "./src/features/alarm/AlarmScreen";
import { createAlarmRuntimeState } from "./src/features/alarm/alarmRuntime";
import { AlarmGuideScreen } from "./src/features/help/AlarmGuideScreen";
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
type AppScreen = "setup" | "print" | "activation" | "schedule" | "alarm" | "guide";

export default function App() {
    const [config, setConfig] = useState<AlarmConfig>(DEFAULT_CONFIG);
    const [screen, setScreen] = useState<AppScreen>("setup");
    const [runtime, setRuntime] = useState<AlarmRuntimeState | null>(null);
    const [setupError, setSetupError] = useState<string | null>(null);
    const [scheduleError, setScheduleError] = useState<string | null>(null);
    const [nativeAlarmPresentationActive, setNativeAlarmPresentationActive] = useState(false);
    const [activeAlarmRinging, setActiveAlarmRinging] = useState(false);
    const [hydrated, setHydrated] = useState(false);
    const configRef = useRef(config);
    const runtimeRef = useRef<AlarmRuntimeState | null>(null);
    const activeNativeAlarmIdRef = useRef<string | null>(null);

    useEffect(() => { configRef.current = config; }, [config]);
    useEffect(() => { runtimeRef.current = runtime; }, [runtime]);
    useEffect(() => { if (Platform.OS === "android") void ensureAlarmNotificationChannel(); }, []);

    const launchAlarm = async (current: AlarmConfig, alarmIndex = 0, keepNativePresentation = false) => {
        // Native playback must continue while Android is locked. It is stopped only after a valid scan.
        if (!keepNativePresentation) {
            await dismissActiveAlarm();
        }
        setNativeAlarmPresentationActive(keepNativePresentation);
        setActiveAlarmRinging(keepNativePresentation);
        const nextRuntime = createAlarmRuntimeState({
            routineId: current.routineId,
            followUpIntervals: current.followUpIntervals,
            startedAt: new Date().toISOString(),
            currentAlarmIndex: alarmIndex,
        });
        runtimeRef.current = nextRuntime;
        setRuntime(nextRuntime);
        setScreen("alarm");
    };

    const consumeNativeAlarm = async (forceOpen = false) => {
        const triggered = await consumeTriggeredAlarm();
        if (triggered && triggered.routineId === configRef.current.routineId) {
            setActiveAlarmRinging(true);
            if (activeNativeAlarmIdRef.current === triggered.alarmId && runtimeRef.current) {
                if (forceOpen) setScreen("alarm");
                return;
            }
            activeNativeAlarmIdRef.current = triggered.alarmId;
            await launchAlarm(configRef.current, triggered.alarmIndex, true);
            return;
        }
        setActiveAlarmRinging(false);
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
                    const scheduled = await scheduleDailyAlarm({ routineId: current.routineId, alarmTime: current.alarmTime, repeatDays: current.repeatDays });
                    setConfig((previous) => ({ ...previous, scheduledNotificationId: scheduled.identifier }));
                } catch {
                    setConfig((previous) => ({ ...previous, isAlarmArmed: false, scheduledNotificationId: null }));
                }
            }
            const alarmIndex = data.type === "follow-up-alarm" && typeof data.alarmIndex === "number"
                ? data.alarmIndex
                : 0;
            await launchAlarm(current, alarmIndex);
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
            getNextOccurrenceFromTimeString(config.alarmTime, new Date(), config.repeatDays);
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
            const scheduled = await scheduleDailyAlarm({ routineId: config.routineId, alarmTime: config.alarmTime, repeatDays: config.repeatDays });
            setConfig((current) => ({ ...current, isAlarmArmed: true, scheduledNotificationId: scheduled.identifier }));
        } catch (error) { setScheduleError(error instanceof Error ? error.message : "Could not arm the alarm."); }
    };

    const handleRuntimeChange = async (next: AlarmRuntimeState) => {
        runtimeRef.current = next;
        setRuntime(next);
        if (next.status !== "ringing" && nativeAlarmPresentationActive) {
            await dismissActiveAlarm();
            setNativeAlarmPresentationActive(false);
            setActiveAlarmRinging(false);
            activeNativeAlarmIdRef.current = null;
        }
        if (next.status === "waiting" && next.nextAlarmDueAt) {
            await scheduleFollowUpAlarm({
                routineId: next.routineId,
                alarmIndex: next.currentAlarmIndex,
                triggerAtMillis: new Date(next.nextAlarmDueAt).getTime(),
            });
        } else if (next.status === "completed") {
            await cancelFollowUpAlarm();
        }
    };

    if (!hydrated) return <SafeAreaView style={styles.loading}><ActivityIndicator color={Colors.accent} /><Text style={styles.loadingText}>Loading alarm...</Text></SafeAreaView>;
    if (screen === "alarm" && runtime) return <><StatusBar style="dark" /><AlarmScreen runtime={runtime} useNativePresentation={nativeAlarmPresentationActive} onRuntimeChange={(next) => void handleRuntimeChange(next)} onReset={() => { void dismissActiveAlarm(); void cancelFollowUpAlarm(); setNativeAlarmPresentationActive(false); setActiveAlarmRinging(false); activeNativeAlarmIdRef.current = null; runtimeRef.current = null; setRuntime(null); setScreen("schedule"); }} /></>;

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar style="dark" />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                {screen === "setup" ? <SetupScreen config={config} errorMessage={setupError} onChange={setConfig} onContinue={() => void continueFromSetup()} /> : null}
                {screen === "print" ? <PrintSheetScreen onBack={() => setScreen(config.activationValidated ? "schedule" : "setup")} onContinue={() => setScreen(config.activationValidated ? "schedule" : "activation")} /> : null}
                {screen === "activation" ? <ActivationScreen onActivated={activate} onBack={() => setScreen("print")} /> : null}
                {screen === "schedule" ? <ScheduleScreen config={config} activeAlarmRinging={activeAlarmRinging} onArmAlarm={() => void arm()} onOpenScanner={() => void consumeNativeAlarm(true)} onEdit={() => setScreen("setup")} onReprint={() => setScreen("print")} onOpenGuide={() => setScreen("guide")} scheduleError={scheduleError} /> : null}
                {screen === "guide" ? <AlarmGuideScreen onBack={() => setScreen("schedule")} /> : null}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.bg },
    content: { flexGrow: 1, width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 22, paddingTop: 32, paddingBottom: 40 },
    loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: Colors.bg },
    loadingText: { color: Colors.inkMuted, fontSize: 13, fontWeight: "600" },
});
