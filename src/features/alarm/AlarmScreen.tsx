import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";

import type { AlarmRuntimeState } from "../../types/alarm";
import { STEP_QR_PAYLOADS } from "../../data/defaultSteps";
import { useAlarmPresentation } from "../device/useAlarmPresentation";
import { advanceAlarm, validateAlarmScan } from "./alarmRuntime";
import { Colors } from "../ui";

type AlarmScreenProps = {
    runtime: AlarmRuntimeState;
    soundName: string;
    onRuntimeChange: (next: AlarmRuntimeState) => void;
    onReset: () => void;
};

export function AlarmScreen({ runtime, soundName, onRuntimeChange, onReset }: AlarmScreenProps) {
    const [feedback, setFeedback] = useState<string | null>(null);
    const [hasScanned, setHasScanned] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();
    const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const currentStep = runtime.steps[runtime.currentStepIndex];
    const { volumeLevel } = useAlarmPresentation(runtime.status === "ringing", soundName);

    // Request camera permission as soon as alarm fires
    useEffect(() => {
        if (!permission?.granted) void requestPermission();
    }, []);

    const showFeedback = useCallback((msg: string) => {
        setFeedback(msg);
        if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
        feedbackTimer.current = setTimeout(() => setFeedback(null), 2200);
    }, []);

    // Transition "waiting" → "ringing" when nextStepDueAt arrives
    useEffect(() => {
        if (runtime.status !== "waiting" || !runtime.nextStepDueAt) return;
        const delay = Math.max(0, new Date(runtime.nextStepDueAt).getTime() - Date.now());
        const timer = setTimeout(() => {
            onRuntimeChange({ ...runtime, status: "ringing" });
        }, delay);
        return () => clearTimeout(timer);
    }, [runtime.status, runtime.nextStepDueAt]);

    const handleScanned = useCallback(
        ({ data }: { data: string }) => {
            if (hasScanned) return;
            setHasScanned(true);

            const validation = validateAlarmScan(runtime, data.trim());
            if (!validation.isValid) {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                showFeedback(validation.reason ?? "Wrong QR — try again.");
                setTimeout(() => setHasScanned(false), 1200);
                return;
            }

            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            const next = advanceAlarm(runtime, data.trim(), new Date().toISOString());
            onRuntimeChange(next);
            setTimeout(() => setHasScanned(false), 800);
        },
        [hasScanned, runtime, onRuntimeChange, showFeedback],
    );

    // ── Completed screen ──────────────────────────────────────────────────────
    if (runtime.status === "completed") {
        return (
            <View style={styles.completedScreen}>
                <Text style={styles.completedEmoji}>🌅</Text>
                <Text style={styles.completedTitle}>Good morning.</Text>
                <Text style={styles.completedSub}>All {runtime.completedStepIds.length} steps completed.</Text>
                <Pressable onPress={onReset} style={styles.completedButton}>
                    <Text style={styles.completedButtonLabel}>Back to schedule</Text>
                </Pressable>
            </View>
        );
    }

    // ── Waiting screen (between steps) ────────────────────────────────────────
    if (runtime.status === "waiting") {
        const nextStep = runtime.steps[runtime.currentStepIndex];
        return (
            <View style={styles.waitingScreen}>
                <Text style={styles.waitingEmoji}>{nextStep?.emoji}</Text>
                <Text style={styles.waitingLabel}>NEXT ALARM</Text>
                <Text style={styles.waitingStep}>{nextStep?.title}</Text>
                {runtime.nextStepDueAt ? (
                    <Text style={styles.waitingTime}>
                        Rings at{" "}
                        {new Date(runtime.nextStepDueAt).toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </Text>
                ) : null}
                <Pressable onPress={onReset} style={styles.devExit}>
                    <Text style={styles.devExitLabel}>Developer exit</Text>
                </Pressable>
            </View>
        );
    }

    // ── Active alarm screen ───────────────────────────────────────────────────
    const stepsTotal = runtime.steps.length;
    const stepsDone = runtime.completedStepIds.length;
    const volumePct = Math.round(volumeLevel * 100);

    return (
        <View style={styles.screen}>
            {/* Top strip — progress */}
            <View style={styles.progressStrip}>
                {runtime.steps.map((step, i) => (
                    <View
                        key={step.id}
                        style={[
                            styles.progressDot,
                            i < stepsDone && styles.progressDotDone,
                            i === stepsDone && styles.progressDotActive,
                        ]}
                    >
                        {i < stepsDone ? (
                            <Text style={styles.progressDotCheck}>✓</Text>
                        ) : (
                            <Text style={styles.progressDotNum}>{i + 1}</Text>
                        )}
                    </View>
                ))}
                <Text style={styles.progressLabel}>
                    {stepsDone}/{stepsTotal} steps
                </Text>
            </View>

            {/* Big step block */}
            <View style={styles.stepBlock}>
                <Text style={styles.alarmLabel}>ALARM ACTIVE</Text>
                <Text style={styles.stepEmoji}>{currentStep?.emoji}</Text>
                <Text style={styles.stepTitle}>{currentStep?.title}</Text>
                <Text style={styles.stepLocation}>
                    Go to: <Text style={styles.stepLocationBold}>{currentStep?.qrLabel}</Text>
                </Text>
                {runtime.nextStepDueAt && stepsDone > 0 ? (
                    <Text style={styles.stepTiming}>
                        Next step opens at{" "}
                        {new Date(runtime.nextStepDueAt).toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </Text>
                ) : null}
            </View>

            {/* Live camera — full width, always visible */}
            <View style={styles.cameraBlock}>
                {permission?.granted ? (
                    <CameraView
                        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                        enableTorch
                        onBarcodeScanned={handleScanned}
                        style={styles.camera}
                    >
                        {/* Scan reticle */}
                        <View style={styles.reticleOuter}>
                            <View style={styles.reticle}>
                                <View style={[styles.corner, styles.cornerTL]} />
                                <View style={[styles.corner, styles.cornerTR]} />
                                <View style={[styles.corner, styles.cornerBL]} />
                                <View style={[styles.corner, styles.cornerBR]} />
                            </View>
                        </View>
                        {/* Feedback overlay */}
                        {feedback ? (
                            <View
                                style={[
                                    styles.feedbackBand,
                                    hasScanned && !feedback.includes("Wrong")
                                        ? styles.feedbackBandOk
                                        : styles.feedbackBandErr,
                                ]}
                            >
                                <Text style={styles.feedbackText}>{feedback}</Text>
                            </View>
                        ) : (
                            <View style={styles.scanHintBand}>
                                <Text style={styles.scanHint}>Point at QR #{stepsDone + 1}</Text>
                            </View>
                        )}
                    </CameraView>
                ) : (
                    <View style={styles.cameraBlocked}>
                        <Text style={styles.cameraBlockedText}>
                            Camera permission required.{"\n"}Grant it in Settings to scan QR codes.
                        </Text>
                    </View>
                )}
            </View>

            {/* Volume indicator */}
            <View style={styles.footer}>
                <View style={styles.volumeBar}>
                    <View style={[styles.volumeFill, { width: `${volumePct}%` as `${number}%` }]} />
                </View>
                <Text style={styles.footerNote}>Volume {volumePct}% · torch on · screen locked awake</Text>
                <Pressable onPress={onReset} style={styles.devExit}>
                    <Text style={styles.devExitLabel}>Developer exit</Text>
                </Pressable>
            </View>
        </View>
    );
}

const C = Colors; // shorthand

const styles = StyleSheet.create({
    // ── Alarm active ─────────────────────────────────────────────────────────
    screen: {
        flex: 1,
        backgroundColor: C.alarmBg,
    },
    progressStrip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 20,
        paddingTop: 52,
        paddingBottom: 12,
    },
    progressDot: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#FFFFFF30",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: "#FFFFFF40",
    },
    progressDotDone: {
        backgroundColor: "#FFFFFF50",
        borderColor: C.alarmText,
    },
    progressDotActive: {
        backgroundColor: C.alarmAccent,
        borderColor: C.alarmAccent,
    },
    progressDotNum: {
        color: C.alarmText,
        fontWeight: "800",
        fontSize: 13,
    },
    progressDotCheck: {
        color: C.alarmBg,
        fontWeight: "800",
        fontSize: 13,
    },
    progressLabel: {
        color: C.alarmText,
        fontSize: 13,
        fontWeight: "700",
        opacity: 0.7,
        marginLeft: 4,
    },
    stepBlock: {
        paddingHorizontal: 20,
        paddingBottom: 16,
        gap: 4,
    },
    alarmLabel: {
        color: C.alarmAccent,
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 2,
        textTransform: "uppercase",
        marginBottom: 4,
    },
    stepEmoji: {
        fontSize: 40,
    },
    stepTitle: {
        color: C.alarmText,
        fontSize: 28,
        fontWeight: "800",
        lineHeight: 34,
    },
    stepLocation: {
        color: C.alarmText,
        fontSize: 14,
        opacity: 0.75,
    },
    stepLocationBold: {
        fontWeight: "800",
        opacity: 1,
    },
    stepTiming: {
        color: C.alarmText,
        fontSize: 12,
        opacity: 0.55,
        marginTop: 2,
    },
    // ── Camera block ──────────────────────────────────────────────────────────
    cameraBlock: {
        flex: 1,
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 22,
        overflow: "hidden",
        backgroundColor: "#000",
    },
    camera: {
        flex: 1,
    },
    reticleOuter: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
    },
    reticle: {
        width: 200,
        height: 200,
    },
    corner: {
        position: "absolute",
        width: 28,
        height: 28,
        borderColor: C.alarmAccent,
    },
    cornerTL: {
        top: 0,
        left: 0,
        borderTopWidth: 3,
        borderLeftWidth: 3,
        borderTopLeftRadius: 6,
    },
    cornerTR: {
        top: 0,
        right: 0,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderTopRightRadius: 6,
    },
    cornerBL: {
        bottom: 0,
        left: 0,
        borderBottomWidth: 3,
        borderLeftWidth: 3,
        borderBottomLeftRadius: 6,
    },
    cornerBR: {
        bottom: 0,
        right: 0,
        borderBottomWidth: 3,
        borderRightWidth: 3,
        borderBottomRightRadius: 6,
    },
    feedbackBand: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: 14,
        alignItems: "center",
    },
    feedbackBandOk: {
        backgroundColor: "#00A854CC",
    },
    feedbackBandErr: {
        backgroundColor: "#FF0040CC",
    },
    feedbackText: {
        color: C.alarmText,
        fontSize: 15,
        fontWeight: "800",
    },
    scanHintBand: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: 12,
        alignItems: "center",
        backgroundColor: "#00000055",
    },
    scanHint: {
        color: C.alarmText,
        fontSize: 13,
        fontWeight: "700",
    },
    cameraBlocked: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#1A0800",
        padding: 24,
    },
    cameraBlockedText: {
        color: C.alarmText,
        fontSize: 15,
        textAlign: "center",
        lineHeight: 22,
    },
    // ── Footer ────────────────────────────────────────────────────────────────
    footer: {
        paddingHorizontal: 20,
        paddingBottom: 32,
        gap: 8,
        alignItems: "center",
    },
    volumeBar: {
        width: "100%",
        height: 4,
        backgroundColor: "#FFFFFF30",
        borderRadius: 2,
        overflow: "hidden",
    },
    volumeFill: {
        height: "100%",
        backgroundColor: C.alarmAccent,
        borderRadius: 2,
    },
    footerNote: {
        color: C.alarmText,
        fontSize: 11,
        opacity: 0.5,
        letterSpacing: 0.3,
    },
    devExit: {
        paddingVertical: 6,
        paddingHorizontal: 16,
    },
    devExitLabel: {
        color: C.alarmText,
        fontSize: 11,
        opacity: 0.3,
    },
    // ── Completed ─────────────────────────────────────────────────────────────
    completedScreen: {
        flex: 1,
        backgroundColor: C.bg,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 24,
    },
    // ── Waiting (between steps) ───────────────────────────────────────────────
    waitingScreen: {
        flex: 1,
        backgroundColor: C.bg,
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        padding: 24,
    },
    waitingEmoji: {
        fontSize: 64,
    },
    waitingLabel: {
        color: C.accent,
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 2,
        textTransform: "uppercase",
    },
    waitingStep: {
        color: C.ink,
        fontSize: 28,
        fontWeight: "800",
        textAlign: "center",
    },
    waitingTime: {
        color: C.inkMuted,
        fontSize: 18,
        fontWeight: "600",
    },
    completedEmoji: {
        fontSize: 64,
    },
    completedTitle: {
        color: C.ink,
        fontSize: 34,
        fontWeight: "800",
    },
    completedSub: {
        color: C.inkMuted,
        fontSize: 16,
    },
    completedButton: {
        marginTop: 16,
        backgroundColor: C.accent,
        borderRadius: 999,
        paddingHorizontal: 28,
        paddingVertical: 14,
    },
    completedButtonLabel: {
        color: C.white,
        fontWeight: "800",
        fontSize: 15,
    },
});
