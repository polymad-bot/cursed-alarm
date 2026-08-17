import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Print from "expo-print";

import { SHARED_QR_PAYLOAD } from "../qr/sharedQrPayload";
import { buildQrSheetHtml } from "./buildQrSheetHtml";
import { Colors, PrimaryButton, Radii, SecondaryButton, sharedStyles } from "../ui";

export function PrintSheetScreen({ onBack, onContinue }: { onBack: () => void; onContinue: () => void }) {
    const [isPrinting, setIsPrinting] = useState(false);
    const [printError, setPrintError] = useState<string | null>(null);
    const htmlRef = useRef<string | null>(null);

    useEffect(() => { void buildQrSheetHtml().then((html) => { htmlRef.current = html; }); }, []);

    const handlePrint = async () => {
        try {
            setPrintError(null);
            setIsPrinting(true);
            await Print.printAsync({ html: htmlRef.current ?? await buildQrSheetHtml() });
        } catch (error) {
            setPrintError(error instanceof Error ? error.message : "Could not open the print dialog.");
        } finally {
            setIsPrinting(false);
        }
    };

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>Print your code</Text>
                <Text style={sharedStyles.title}>Place the QR where you must get up.</Text>
                <Text style={sharedStyles.subtitle}>Print four identical copies. Any one of them can stop every alarm in the sequence.</Text>
            </View>
            <View style={styles.preview}>
                {Array.from({ length: 4 }, (_, index) => (
                    <View key={index} style={styles.qrItem}>
                        <QRCode backgroundColor="#FFFFFF" color={Colors.ink} size={74} value={SHARED_QR_PAYLOAD} />
                    </View>
                ))}
            </View>
            {isPrinting ? <View style={styles.loading}><ActivityIndicator color={Colors.accent} /><Text style={styles.note}>Opening print dialog...</Text></View> : <PrimaryButton label="Print or save PDF" onPress={handlePrint} />}
            {printError ? <Text style={styles.error}>{printError}</Text> : null}
            <Text style={styles.note}>After printing, scan any one copy to confirm it works.</Text>
            <PrimaryButton label="I printed my QR code" onPress={onContinue} />
            <SecondaryButton label="Back to alarm setup" onPress={onBack} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 24 }, header: { gap: 9 },
    preview: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10, borderWidth: 1, borderColor: Colors.surfaceAlt, borderRadius: Radii.panel, padding: 10, backgroundColor: Colors.surface },
    qrItem: { width: "48%", alignItems: "center", paddingVertical: 16, borderRadius: Radii.control, backgroundColor: Colors.surfaceRaised, shadowColor: "#235370", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 1 },
    loading: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
    note: { color: Colors.inkMuted, fontSize: 13, lineHeight: 19, textAlign: "center", paddingHorizontal: 8 },
    error: { color: Colors.danger, fontSize: 13, fontWeight: "700", textAlign: "center" },
});
