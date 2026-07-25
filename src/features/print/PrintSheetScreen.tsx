import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Print from "expo-print";

import { STEP_QR_PAYLOADS } from "../../data/defaultSteps";
import { buildQrSheetHtml } from "./buildQrSheetHtml";
import { Colors, PrimaryButton, SecondaryButton, sharedStyles } from "../ui";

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
                <Text style={sharedStyles.eyebrow}>Step 2 of 3</Text>
                <Text style={sharedStyles.title}>Print your codes.</Text>
                <Text style={sharedStyles.subtitle}>Print all three, then place them in different locations. You will scan them in order when each alarm rings.</Text>
            </View>
            <View style={styles.preview}>
                {STEP_QR_PAYLOADS.map((payload, index) => (
                    <View key={payload} style={styles.qrItem}>
                        <QRCode backgroundColor="#FFFFFF" color={Colors.ink} size={74} value={payload} />
                        <Text style={styles.qrLabel}>QR {index + 1}</Text>
                    </View>
                ))}
            </View>
            {isPrinting ? <View style={styles.loading}><ActivityIndicator color={Colors.accent} /><Text style={styles.note}>Opening print dialog...</Text></View> : <PrimaryButton label="Print or save PDF" onPress={handlePrint} />}
            {printError ? <Text style={styles.error}>{printError}</Text> : null}
            <Text style={styles.note}>After printing, the app will ask you to scan every code before the alarm can be armed.</Text>
            <PrimaryButton label="I printed all three" onPress={onContinue} />
            <SecondaryButton label="Back to alarm setup" onPress={onBack} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 24 }, header: { gap: 10 },
    preview: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.surfaceAlt, paddingVertical: 20 },
    qrItem: { alignItems: "center", gap: 9 }, qrLabel: { color: Colors.ink, fontWeight: "800", fontSize: 13 },
    loading: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
    note: { color: Colors.inkMuted, fontSize: 13, lineHeight: 19, textAlign: "center" },
    error: { color: Colors.danger, fontSize: 13, fontWeight: "700", textAlign: "center" },
});
