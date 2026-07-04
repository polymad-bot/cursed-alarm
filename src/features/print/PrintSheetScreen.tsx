import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Print from "expo-print";

import type { AlarmConfig } from "../../types/alarm";
import { STEP_QR_PAYLOADS } from "../../data/defaultSteps";
import { buildQrSheetHtml } from "./buildQrSheetHtml";
import { PrimaryButton, SecondaryButton, Colors } from "../ui";

type PrintSheetScreenProps = {
    config: AlarmConfig;
    onBack: () => void;
    onContinue: () => void;
};

export function PrintSheetScreen({ config, onBack, onContinue }: PrintSheetScreenProps) {
    const [isPrinting, setIsPrinting] = useState(false);
    const [printError, setPrintError] = useState<string | null>(null);
    const htmlRef = useRef<string | null>(null);

    // Pre-build the HTML once so the Print button is instant
    useEffect(() => {
        void buildQrSheetHtml({ routineName: config.routineName, steps: config.steps.slice(0, 3) }).then((html) => {
            htmlRef.current = html;
        });
    }, [config]);

    const handlePrint = async () => {
        try {
            setPrintError(null);
            setIsPrinting(true);
            const html =
                htmlRef.current ??
                (await buildQrSheetHtml({ routineName: config.routineName, steps: config.steps.slice(0, 3) }));
            await Print.printAsync({ html });
        } catch (err) {
            setPrintError(err instanceof Error ? err.message : "Print failed — try again.");
        } finally {
            setIsPrinting(false);
        }
    };

    const stepPayloads = useMemo(
        () =>
            config.steps.slice(0, 3).map((step, index) => ({
                step,
                payload: STEP_QR_PAYLOADS[index as 0 | 1 | 2],
            })),
        [config],
    );

    return (
        <>
            {/* Header */}
            <View style={styles.headerBlock}>
                <Text style={styles.title}>Your QR Codes</Text>
                <Text style={styles.subtitle}>
                    Tap <Text style={styles.subtitleBold}>Print / Save PDF</Text> to download a ready-to-print sheet.
                    Tape each code to its location.
                </Text>
            </View>

            {/* Print button */}
            <View style={styles.printStrip}>
                {isPrinting ? (
                    <View style={styles.printRow}>
                        <ActivityIndicator size="small" color={Colors.accent} />
                        <Text style={styles.printText}>Opening print dialog…</Text>
                    </View>
                ) : (
                    <View style={styles.printRow}>
                        <PrimaryButton label="🖨  Print / Save PDF" onPress={handlePrint} />
                        {printError ? <Text style={styles.errorText}>{printError}</Text> : null}
                    </View>
                )}
            </View>

            {/* QR code preview cards */}
            {stepPayloads.map(({ step, payload }, index) => (
                <View key={step.id} style={styles.qrCard}>
                    <View style={styles.qrCardLeft}>
                        <View style={styles.qrWrap}>
                            <QRCode size={110} value={payload} backgroundColor={Colors.surface} color={Colors.ink} />
                        </View>
                    </View>
                    <View style={styles.qrCardRight}>
                        <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeText}>Step {index + 1}</Text>
                        </View>
                        <Text style={styles.stepEmoji}>{step.emoji}</Text>
                        <Text style={styles.stepTitle}>{step.title}</Text>
                        <Text style={styles.stepMeta}>
                            Place at: <Text style={styles.stepMetaBold}>{step.qrLabel}</Text>
                        </Text>
                        <Text style={styles.stepMeta}>
                            {step.delaySeconds === 0
                                ? "Scan immediately"
                                : `Alarm re-rings after ${step.delaySeconds}s`}
                        </Text>
                    </View>
                </View>
            ))}

            {/* Navigation */}
            <View style={styles.navRow}>
                <SecondaryButton label="← Back" onPress={onBack} />
                <PrimaryButton label="I printed it →" onPress={onContinue} />
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    headerBlock: {
        gap: 6,
        paddingBottom: 4,
    },
    title: {
        color: Colors.ink,
        fontSize: 28,
        fontWeight: "800",
    },
    subtitle: {
        color: Colors.inkMuted,
        fontSize: 14,
        lineHeight: 20,
    },
    statusStrip: {},
    statusRow: {},
    statusText: {},
    errorText: {
        color: Colors.danger,
        fontSize: 12,
        flex: 1,
    },
    successDot: {},
    printStrip: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 14,
    },
    printRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
    },
    printText: {
        color: Colors.inkMuted,
        fontSize: 13,
    },
    subtitleBold: {
        fontWeight: "700",
        color: Colors.ink,
    },
    qrCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        flexDirection: "row",
        overflow: "hidden",
        shadowColor: Colors.ink,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    qrCardLeft: {
        backgroundColor: Colors.surfaceAlt,
        padding: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    qrWrap: {
        padding: 6,
        backgroundColor: Colors.surface,
        borderRadius: 10,
    },
    qrCardRight: {
        flex: 1,
        padding: 16,
        gap: 4,
    },
    stepBadge: {
        alignSelf: "flex-start",
        backgroundColor: Colors.accent,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 3,
        marginBottom: 4,
    },
    stepBadgeText: {
        color: Colors.white,
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 0.5,
    },
    stepEmoji: {
        fontSize: 22,
    },
    stepTitle: {
        color: Colors.ink,
        fontSize: 15,
        fontWeight: "700",
    },
    stepMeta: {
        color: Colors.inkMuted,
        fontSize: 12,
        lineHeight: 18,
    },
    stepMetaBold: {
        color: Colors.ink,
        fontWeight: "700",
    },
    navRow: {
        flexDirection: "row",
        gap: 10,
        justifyContent: "space-between",
        paddingTop: 4,
    },
});
