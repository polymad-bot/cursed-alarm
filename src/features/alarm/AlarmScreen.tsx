import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";

import type { AlarmRuntimeState } from "../../types/alarm";
import { useAlarmPresentation } from "../device/useAlarmPresentation";
import { advanceAlarm, validateAlarmScan } from "./alarmRuntime";
import { Colors, Radii, ScanReticle } from "../ui";

type Props = {
    runtime: AlarmRuntimeState;
    useNativePresentation: boolean;
    onRuntimeChange: (next: AlarmRuntimeState) => void;
    onReset: () => void;
};

export function AlarmScreen({ runtime, useNativePresentation, onRuntimeChange, onReset }: Props) {
    useKeepAwake("moverup-alarm-runtime");
    const [feedback, setFeedback] = useState<string | null>(null);
    const [locked, setLocked] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useAlarmPresentation(runtime.status === "ringing" && !useNativePresentation);

    useEffect(() => { if (!permission?.granted) void requestPermission(); }, [permission?.granted, requestPermission]);
    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
    useEffect(() => {
        if (Platform.OS === "android") return;
        if (runtime.status !== "waiting" || !runtime.nextAlarmDueAt) return;
        const wait = Math.max(0, new Date(runtime.nextAlarmDueAt).getTime() - Date.now());
        const alarmTimer = setTimeout(() => onRuntimeChange({ ...runtime, status: "ringing" }), wait);
        return () => clearTimeout(alarmTimer);
    }, [runtime, onRuntimeChange]);

    const handleScanned = useCallback(({ data }: { data: string }) => {
        if (locked) return;
        setLocked(true);
        const validation = validateAlarmScan(runtime, data.trim());
        if (!validation.isValid) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setFeedback(validation.reason ?? "Wrong QR code.");
            timer.current = setTimeout(() => { setFeedback(null); setLocked(false); }, 1200);
            return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onRuntimeChange(advanceAlarm(runtime, data.trim(), new Date().toISOString()));
        setLocked(false);
    }, [locked, runtime, onRuntimeChange]);

    const alarmCount = runtime.followUpIntervals.length + 1;

    if (runtime.status === "completed") {
        return (
            <View style={styles.centerScreen}>
                <View style={styles.centerPanel}>
                    <View style={styles.successMark}><Text style={styles.successMarkText}>✓</Text></View>
                    <Text style={styles.eyebrow}>SEQUENCE COMPLETE</Text>
                    <Text style={styles.completeTitle}>You are up.</Text>
                    <Text style={styles.centerCopy}>Your full alarm sequence is complete.</Text>
                    <View style={styles.completeSummary}>
                        <View style={styles.summaryCell}><Text style={styles.summaryValue}>{alarmCount}</Text><Text style={styles.summaryLabel}>alarms cleared</Text></View>
                        <View style={styles.summaryCell}><Text style={styles.summaryValue}>{runtime.followUpIntervals.length}</Text><Text style={styles.summaryLabel}>QR follow-ups</Text></View>
                    </View>
                    <Pressable onPress={onReset} style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}><Text style={styles.primaryButtonText}>Back to alarm</Text></Pressable>
                </View>
            </View>
        );
    }

    if (runtime.status === "waiting") {
        const due = runtime.nextAlarmDueAt ? new Date(runtime.nextAlarmDueAt) : null;
        const interval = runtime.followUpIntervals[runtime.currentAlarmIndex - 1];
        return (
            <View style={styles.centerScreen}>
                <View style={styles.centerPanel}>
                    <View style={styles.waitingMark}><View style={styles.waitingMarkInner} /></View>
                    <Text style={styles.eyebrow}>NEXT ALARM</Text>
                    <Text style={styles.waitTitle}>Alarm {runtime.currentAlarmIndex + 1}</Text>
                    <Text style={styles.waitTime}>{due?.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</Text>
                    <Text style={styles.centerCopy}>It will ring {interval} minutes after your last scan.</Text>
                    {__DEV__ ? <Pressable onPress={onReset}><Text style={styles.devExit}>Exit test</Text></Pressable> : null}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.screen}>
            <View style={styles.top}>
                <Text style={styles.eyebrow}>ALARM {runtime.currentAlarmIndex + 1} OF {alarmCount}</Text>
                <Text style={styles.title}>Scan your QR code.</Text>
                <Text style={styles.copy}>The alarm stops when the correct printed code is scanned.</Text>
            </View>
            <View style={styles.cameraFrame}>
                {permission?.granted ? <CameraView barcodeScannerSettings={{ barcodeTypes: ["qr"] }} enableTorch onBarcodeScanned={handleScanned} style={styles.camera}><ScanReticle size={220} />{feedback ? <View style={styles.feedback}><Text style={styles.feedbackText}>{feedback}</Text></View> : null}</CameraView> : <View style={styles.permission}><Text style={styles.permissionTitle}>Camera access needed</Text><Text style={styles.centerCopy}>Allow camera access to scan the code and stop this alarm.</Text></View>}
            </View>
            <View style={styles.progress}>{Array.from({ length: alarmCount }, (_, index) => <View key={index} style={[styles.progressLine, index <= runtime.currentAlarmIndex && styles.progressActive]} />)}</View>
            {__DEV__ ? <Pressable onPress={onReset}><Text style={styles.devExit}>Exit test alarm</Text></Pressable> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, width: "100%", maxWidth: 620, alignSelf: "center", backgroundColor: Colors.bg, paddingTop: 48, paddingHorizontal: 22, paddingBottom: 28, gap: 20 },
    top: { gap: 7 }, eyebrow: { color: Colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.7 },
    title: { color: Colors.ink, fontSize: 38, fontWeight: "700", letterSpacing: -1.3 }, copy: { color: Colors.inkMuted, fontSize: 15, lineHeight: 22 },
    cameraFrame: { flex: 1, minHeight: 360, borderRadius: Radii.panel, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.ink, overflow: "hidden" }, camera: { flex: 1, alignItems: "center", justifyContent: "center" },
    feedback: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 17, alignItems: "center", backgroundColor: Colors.danger }, feedbackText: { color: Colors.white, fontWeight: "800" },
    permission: { flex: 1, backgroundColor: Colors.accentSoft, alignItems: "center", justifyContent: "center", padding: 30, gap: 8 }, permissionTitle: { color: Colors.ink, fontSize: 20, fontWeight: "800" },
    progress: { flexDirection: "row", gap: 6 }, progressLine: { flex: 1, height: 5, borderRadius: 3, backgroundColor: Colors.surfaceAlt }, progressActive: { backgroundColor: Colors.accent },
    centerScreen: { flex: 1, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center", padding: 30, gap: 12 },
    centerPanel: { width: "100%", maxWidth: 420, alignItems: "center", gap: 12, padding: 20 },
    successMark: { width: 86, height: 86, alignItems: "center", justifyContent: "center", marginBottom: 16, borderRadius: 43, backgroundColor: Colors.accent },
    successMarkText: { color: Colors.white, fontSize: 40, fontWeight: "700" },
    completeTitle: { color: Colors.ink, fontSize: 48, fontWeight: "700", letterSpacing: -2 }, centerCopy: { color: Colors.inkMuted, fontSize: 15, lineHeight: 22, textAlign: "center" },
    completeSummary: { width: "100%", flexDirection: "row", gap: 8, marginTop: 6 },
    summaryCell: { flex: 1, alignItems: "center", gap: 3, padding: 14, borderWidth: 1, borderColor: Colors.surfaceAlt, borderRadius: Radii.control, backgroundColor: Colors.surfaceRaised },
    summaryValue: { color: Colors.ink, fontSize: 24, fontWeight: "800" },
    summaryLabel: { color: Colors.inkMuted, fontSize: 10 },
    waitingMark: { width: 90, height: 90, alignItems: "center", justifyContent: "center", marginBottom: 16, borderWidth: 8, borderColor: Colors.accentLight, borderTopColor: Colors.accent, borderRadius: 45, transform: [{ rotate: "20deg" }] },
    waitingMarkInner: { width: 18, height: 18, borderRadius: 9, backgroundColor: Colors.accent, transform: [{ rotate: "-20deg" }] },
    waitTitle: { color: Colors.ink, fontSize: 26, fontWeight: "800" }, waitTime: { color: Colors.ink, fontSize: 70, fontWeight: "200", letterSpacing: -4 },
    primaryButton: { width: "100%", marginTop: 16, minHeight: 54, borderRadius: Radii.control, backgroundColor: Colors.accent, paddingHorizontal: 26, alignItems: "center", justifyContent: "center", shadowColor: "#235370", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
    primaryButtonPressed: { backgroundColor: Colors.accentDark, transform: [{ scale: 0.98 }] },
    primaryButtonText: { color: Colors.white, fontWeight: "800" },
    devExit: { color: Colors.inkMuted, fontSize: 12, padding: 12, textAlign: "center" },
});
