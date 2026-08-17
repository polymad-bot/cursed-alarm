import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import { validateActivationScan } from "./validateActivationScan";
import { Colors, Radii, ScanReticle, SecondaryButton, sharedStyles } from "../ui";

export function ActivationScreen({ onBack, onActivated }: { onBack: () => void; onActivated: () => void }) {
    const [locked, setLocked] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [permission, requestPermission] = useCameraPermissions();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => { if (!permission?.granted) void requestPermission(); }, [permission?.granted, requestPermission]);
    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    const handleScanned = useCallback(({ data }: { data: string }) => {
        if (locked) return;
        setLocked(true);
        const result = validateActivationScan(data.trim());
        if (!result.isValid) {
            setFeedback(result.reason ?? "That is not your Cursed Alarm QR code.");
            timer.current = setTimeout(() => { setFeedback(null); setLocked(false); }, 1200);
            return;
        }
        setFeedback("QR code confirmed");
        timer.current = setTimeout(onActivated, 700);
    }, [locked, onActivated]);

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>Verify your print</Text>
                <Text style={sharedStyles.title}>Prove your code is ready.</Text>
                <Text style={sharedStyles.subtitle}>Scan any printed copy once. This reusable code will stop every alarm in your sequence.</Text>
            </View>
            <View style={styles.scanHeading}>
                <Text style={styles.scanLabel}>SCAN NOW</Text>
                <Text style={styles.scanTitle}>Your Cursed Alarm QR</Text>
            </View>
            <View style={styles.cameraFrame}>
                {permission?.granted ? (
                    <CameraView barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={handleScanned} style={styles.camera}>
                        <ScanReticle size={184} />
                        {feedback ? <View style={[styles.feedback, feedback.includes("confirmed") ? styles.ok : styles.bad]}><Text style={styles.feedbackText}>{feedback}</Text></View> : null}
                    </CameraView>
                ) : (
                    <View style={styles.noCamera}><Text style={styles.noCameraTitle}>Camera access is required</Text><Text style={styles.noCameraText}>Allow camera access in Settings, then return to verify your printed code.</Text></View>
                )}
            </View>
            <SecondaryButton label="Back to printing" onPress={onBack} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 24 }, header: { gap: 9 },
    scanHeading: { gap: 4, paddingTop: 4 }, scanLabel: { color: Colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
    scanTitle: { color: Colors.ink, fontSize: 28, fontWeight: "700", letterSpacing: -0.8 },
    cameraFrame: { height: 345, overflow: "hidden", borderRadius: Radii.panel, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.ink }, camera: { flex: 1, alignItems: "center", justifyContent: "center" },
    feedback: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 15, alignItems: "center" }, ok: { backgroundColor: Colors.success }, bad: { backgroundColor: Colors.danger },
    feedbackText: { color: Colors.white, fontWeight: "800" },
    noCamera: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 8, backgroundColor: Colors.accentSoft },
    noCameraTitle: { color: Colors.ink, fontSize: 17, fontWeight: "800" }, noCameraText: { color: Colors.inkMuted, fontSize: 14, lineHeight: 20, textAlign: "center" },
});
