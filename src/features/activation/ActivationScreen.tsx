import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import { validateActivationScan } from "./validateActivationScan";
import { Colors, SecondaryButton, sharedStyles } from "../ui";

export function ActivationScreen({ onBack, onActivated }: { onBack: () => void; onActivated: () => void }) {
    const [scanIndex, setScanIndex] = useState(0);
    const [locked, setLocked] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [permission, requestPermission] = useCameraPermissions();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => { if (!permission?.granted) void requestPermission(); }, [permission?.granted, requestPermission]);
    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    const handleScanned = useCallback(({ data }: { data: string }) => {
        if (locked) return;
        setLocked(true);
        const result = validateActivationScan({ expectedStepIndex: scanIndex, scannedValue: data.trim() });
        if (!result.isValid) {
            setFeedback(`That is not QR ${scanIndex + 1}.`);
            timer.current = setTimeout(() => { setFeedback(null); setLocked(false); }, 1200);
            return;
        }
        setFeedback(`QR ${scanIndex + 1} confirmed`);
        timer.current = setTimeout(() => {
            if (scanIndex === 2) onActivated();
            else { setScanIndex((value) => value + 1); setFeedback(null); setLocked(false); }
        }, 700);
    }, [locked, scanIndex, onActivated]);

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>Step 3 of 3</Text>
                <Text style={sharedStyles.title}>Prove they are ready.</Text>
                <Text style={sharedStyles.subtitle}>Scan each printed code in number order. This is required once before you can arm the alarm.</Text>
            </View>
            <View style={styles.progress}>
                {[0, 1, 2].map((index) => <View key={index} style={[styles.progressSegment, index <= scanIndex && styles.progressActive]} />)}
            </View>
            <View style={styles.scanHeading}>
                <Text style={styles.scanLabel}>SCAN NOW</Text>
                <Text style={styles.scanNumber}>QR {scanIndex + 1}</Text>
                <Text style={styles.scanCount}>{scanIndex} of 3 confirmed</Text>
            </View>
            <View style={styles.cameraFrame}>
                {permission?.granted ? (
                    <CameraView barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={handleScanned} style={styles.camera}>
                        <View style={styles.reticle} />
                        {feedback ? <View style={[styles.feedback, feedback.includes("confirmed") ? styles.ok : styles.bad]}><Text style={styles.feedbackText}>{feedback}</Text></View> : null}
                    </CameraView>
                ) : (
                    <View style={styles.noCamera}><Text style={styles.noCameraTitle}>Camera access is required</Text><Text style={styles.noCameraText}>Allow camera access in Settings, then return to scan your printed codes.</Text></View>
                )}
            </View>
            <SecondaryButton label="Back to printing" onPress={onBack} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 22 }, header: { gap: 10 },
    progress: { flexDirection: "row", gap: 5 }, progressSegment: { flex: 1, height: 3, backgroundColor: Colors.surfaceAlt }, progressActive: { backgroundColor: Colors.accent },
    scanHeading: { alignItems: "center", gap: 4 }, scanLabel: { color: Colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 2 },
    scanNumber: { color: Colors.ink, fontSize: 42, fontWeight: "300", letterSpacing: -1 }, scanCount: { color: Colors.inkMuted, fontSize: 13 },
    cameraFrame: { height: 300, overflow: "hidden", backgroundColor: Colors.ink }, camera: { flex: 1, alignItems: "center", justifyContent: "center" },
    reticle: { width: 176, height: 176, borderWidth: 3, borderColor: "#FFFFFF" },
    feedback: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 15, alignItems: "center" }, ok: { backgroundColor: Colors.success }, bad: { backgroundColor: Colors.danger },
    feedbackText: { color: Colors.white, fontWeight: "800" },
    noCamera: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 8, backgroundColor: Colors.accentLight },
    noCameraTitle: { color: Colors.ink, fontSize: 17, fontWeight: "800" }, noCameraText: { color: Colors.inkMuted, fontSize: 14, lineHeight: 20, textAlign: "center" },
});
