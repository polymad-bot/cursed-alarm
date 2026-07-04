import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import type { AlarmConfig } from "../../types/alarm";
import { validateActivationScan } from "./validateActivationScan";
import { SecondaryButton, Colors } from "../ui";

type ActivationScreenProps = {
    config: AlarmConfig;
    onBack: () => void;
    onActivated: () => void;
};

export function ActivationScreen({ config, onBack, onActivated }: ActivationScreenProps) {
    const [scanStep, setScanStep] = useState(0);
    const [hasScanned, setHasScanned] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [permission, requestPermission] = useCameraPermissions();
    const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!permission?.granted) {
            requestPermission();
        }
    }, []);

    const showError = (msg: string) => {
        setFeedback(msg);
        if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
        feedbackTimer.current = setTimeout(() => setFeedback(null), 1800);
    };

    const handleScanned = useCallback(
        ({ data }: { data: string }) => {
            if (hasScanned) return;
            setHasScanned(true);

            const result = validateActivationScan({
                expectedStepIndex: scanStep,
                scannedValue: data.trim(),
            });

            if (!result.isValid) {
                showError(result.reason ?? "Wrong QR — try the code for this step.");
                setTimeout(() => setHasScanned(false), 1200);
                return;
            }

            if (scanStep < 2) {
                setFeedback("✓ QR " + (scanStep + 1) + " confirmed");
                setTimeout(() => {
                    setFeedback(null);
                    setScanStep((s) => s + 1);
                    setHasScanned(false);
                }, 900);
            } else {
                setTimeout(onActivated, 800);
            }
        },
        [hasScanned, scanStep, config, onActivated],
    );

    const step = config.steps[scanStep];

    return (
        <>
            <View style={styles.headerBlock}>
                <Text style={styles.title}>Place all 3 QR codes</Text>
                <Text style={styles.subtitle}>
                    Scan each printed QR to confirm it is placed. The alarm will not arm until all 3 are verified.
                </Text>
            </View>

            <View style={styles.progressRow}>
                {[0, 1, 2].map((i) => (
                    <View
                        key={i}
                        style={[styles.dot, i < scanStep && styles.dotDone, i === scanStep && styles.dotActive]}
                    >
                        {i < scanStep ? (
                            <Text style={styles.dotCheck}>✓</Text>
                        ) : (
                            <Text style={[styles.dotNum, i === scanStep && styles.dotNumActive]}>{i + 1}</Text>
                        )}
                    </View>
                ))}
                <Text style={styles.progressLabel}>{scanStep}/3 confirmed</Text>
            </View>

            {step ? (
                <View style={styles.stepCard}>
                    <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeText}>Scan QR #{scanStep + 1}</Text>
                    </View>
                    <Text style={styles.stepEmoji}>{step.emoji}</Text>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepLocation}>
                        Should be taped at: <Text style={styles.stepLocationBold}>{step.qrLabel}</Text>
                    </Text>
                </View>
            ) : null}

            <View style={styles.cameraCard}>
                {permission?.granted ? (
                    <CameraView
                        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                        onBarcodeScanned={handleScanned}
                        style={styles.camera}
                    >
                        <View style={styles.reticleWrap}>
                            <View style={styles.reticle}>
                                <View style={[styles.corner, styles.cornerTL]} />
                                <View style={[styles.corner, styles.cornerTR]} />
                                <View style={[styles.corner, styles.cornerBL]} />
                                <View style={[styles.corner, styles.cornerBR]} />
                            </View>
                        </View>
                        {feedback ? (
                            <View
                                style={[
                                    styles.feedbackBand,
                                    feedback.startsWith("✓") || feedback.startsWith("All")
                                        ? styles.feedbackOk
                                        : styles.feedbackErr,
                                ]}
                            >
                                <Text style={styles.feedbackText}>{feedback}</Text>
                            </View>
                        ) : (
                            <View style={styles.hintBand}>
                                <Text style={styles.hintText}>Point at QR #{scanStep + 1}</Text>
                            </View>
                        )}
                    </CameraView>
                ) : (
                    <View style={styles.noCam}>
                        <Text style={styles.noCamText}>
                            Camera permission needed. Grant access in Settings to scan QR codes.
                        </Text>
                    </View>
                )}
            </View>

            <SecondaryButton label="← Back" onPress={onBack} />
        </>
    );
}

const styles = StyleSheet.create({
    headerBlock: { gap: 8, paddingBottom: 4 },
    title: { color: Colors.ink, fontSize: 28, fontWeight: "800", lineHeight: 34 },
    subtitle: { color: Colors.inkMuted, fontSize: 14, lineHeight: 20 },
    progressRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    dot: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: Colors.surfaceAlt,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: Colors.surfaceAlt,
    },
    dotDone: { backgroundColor: Colors.success, borderColor: Colors.success },
    dotActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
    dotNum: { color: Colors.inkMuted, fontWeight: "800", fontSize: 13 },
    dotNumActive: { color: Colors.white },
    dotCheck: { color: Colors.white, fontWeight: "800", fontSize: 14 },
    progressLabel: { color: Colors.inkMuted, fontSize: 13, fontWeight: "700", marginLeft: 4 },
    stepCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 18,
        gap: 4,
        shadowColor: Colors.ink,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 1,
    },
    stepBadge: {
        alignSelf: "flex-start",
        backgroundColor: Colors.accent,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginBottom: 6,
    },
    stepBadgeText: { color: Colors.white, fontSize: 11, fontWeight: "800" },
    stepEmoji: { fontSize: 30 },
    stepTitle: { color: Colors.ink, fontSize: 20, fontWeight: "800" },
    stepLocation: { color: Colors.inkMuted, fontSize: 13 },
    stepLocationBold: { color: Colors.ink, fontWeight: "700" },
    cameraCard: { height: 220, borderRadius: 20, overflow: "hidden", backgroundColor: "#000" },
    camera: { flex: 1 },
    reticleWrap: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
    },
    reticle: { width: 150, height: 150 },
    corner: { position: "absolute", width: 22, height: 22, borderColor: Colors.accent },
    cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 5 },
    cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 5 },
    cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 5 },
    cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 5 },
    feedbackBand: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 12, alignItems: "center" },
    feedbackOk: { backgroundColor: "#00A85499" },
    feedbackErr: { backgroundColor: "#FF300099" },
    feedbackText: { color: "#fff", fontSize: 14, fontWeight: "800" },
    hintBand: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: 10,
        alignItems: "center",
        backgroundColor: "#00000055",
    },
    hintText: { color: "#fff", fontSize: 13, fontWeight: "700" },
    noCam: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.ink, padding: 24 },
    noCamText: { color: Colors.white, fontSize: 14, textAlign: "center", lineHeight: 22 },
});
