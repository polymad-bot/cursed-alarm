import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import type { AlarmConfig, AlarmStep } from "../../types/alarm";
import { PrimaryButton, Colors } from "../ui";

const ALARM_SOUNDS: { name: string; emoji: string }[] = [
    { name: "Classic alarm", emoji: "🔔" },
    { name: "Gentle", emoji: "🌅" },
    { name: "Birds", emoji: "🐦" },
];

type SetupScreenProps = {
    config: AlarmConfig;
    onChange: (nextConfig: AlarmConfig) => void;
    onContinue: () => void;
    errorMessage: string | null;
};

export function SetupScreen({ config, onChange, onContinue, errorMessage }: SetupScreenProps) {
    const updateStep = (index: number, patch: Partial<AlarmStep>) => {
        const steps = config.steps.map((s, i) => (i === index ? { ...s, ...patch } : s));
        onChange({ ...config, steps, activationValidated: false });
    };

    const setDelayMinutes = (index: number, text: string) => {
        const mins = parseFloat(text.replace(",", "."));
        const delaySeconds = isNaN(mins) || mins < 0 ? 0 : Math.round(mins * 60);
        updateStep(index, { delaySeconds });
    };

    return (
        <>
            <View style={styles.headerBlock}>
                <Text style={styles.appName}>MoverUp</Text>
                <Text style={styles.tagline}>Your alarm won't stop{"\n"}until you move.</Text>
                <Text style={styles.taglineSub}>
                    Place 3 QR codes around your home. Scan them in order to dismiss the alarm.
                </Text>
            </View>

            {config.steps.slice(0, 3).map((step, index) => (
                <View key={step.id} style={styles.stepCard}>
                    <View style={styles.stepHeader}>
                        <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeText}>{index + 1}</Text>
                        </View>
                        <Text style={styles.stepCardTitle}>Step {index + 1}</Text>
                        {index === 0 ? (
                            <View style={styles.immediatePill}>
                                <Text style={styles.immediatePillText}>Scans immediately</Text>
                            </View>
                        ) : null}
                    </View>

                    <TextInput
                        onChangeText={(title) => updateStep(index, { title })}
                        placeholder="Step name…"
                        placeholderTextColor={Colors.inkMuted}
                        style={styles.input}
                        value={step.title}
                    />

                    {index > 0 ? (
                        <View style={styles.fieldBlock}>
                            <Text style={styles.fieldLabel}>Alarm re-rings how many minutes after starting?</Text>
                            <View style={styles.delayRow}>
                                <TextInput
                                    keyboardType="numeric"
                                    onChangeText={(t) => setDelayMinutes(index, t)}
                                    style={[styles.input, styles.delayInput]}
                                    value={String(Math.round((step.delaySeconds / 60) * 10) / 10)}
                                />
                                <Text style={styles.delayUnit}>min</Text>
                            </View>
                        </View>
                    ) : null}
                </View>
            ))}

            {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

            {/* Sound picker */}
            <View style={styles.soundCard}>
                <Text style={styles.fieldLabel}>ALARM SOUND</Text>
                <View style={styles.soundRow}>
                    {ALARM_SOUNDS.map((s) => {
                        const active = config.soundName === s.name;
                        return (
                            <Pressable
                                key={s.name}
                                onPress={() => onChange({ ...config, soundName: s.name })}
                                style={[styles.soundOption, active && styles.soundOptionActive]}
                            >
                                <Text style={styles.soundEmoji}>{s.emoji}</Text>
                                <Text style={[styles.soundLabel, active && styles.soundLabelActive]}>{s.name}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            <PrimaryButton label="Continue → Print QR sheet" onPress={onContinue} />
        </>
    );
}

const styles = StyleSheet.create({
    headerBlock: { paddingVertical: 8, gap: 8 },
    appName: { color: Colors.accent, fontSize: 13, fontWeight: "800", letterSpacing: 2, textTransform: "uppercase" },
    tagline: { color: Colors.ink, fontSize: 32, fontWeight: "800", lineHeight: 38 },
    taglineSub: { color: Colors.inkMuted, fontSize: 14, lineHeight: 20 },
    stepCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 18,
        gap: 14,
        shadowColor: Colors.ink,
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 1,
    },
    stepHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
    stepBadge: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: Colors.accent,
        alignItems: "center",
        justifyContent: "center",
    },
    stepBadgeText: { color: Colors.white, fontWeight: "800", fontSize: 13 },
    stepCardTitle: { color: Colors.ink, fontSize: 15, fontWeight: "800", flex: 1 },
    immediatePill: {
        backgroundColor: Colors.accentLight,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    immediatePillText: { color: Colors.accent, fontSize: 11, fontWeight: "700" },
    fieldRow: { flexDirection: "row", gap: 10, alignItems: "center" },
    fieldBlock: { gap: 6 },
    fieldLabel: { color: Colors.inkMuted, fontSize: 12, fontWeight: "600" },
    input: {
        backgroundColor: Colors.bg,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        color: Colors.ink,
        fontSize: 15,
        fontWeight: "600",
        borderWidth: 1.5,
        borderColor: Colors.surfaceAlt,
    },
    emojiInput: { width: 52, textAlign: "center", fontSize: 22 },
    titleInput: { flex: 1 },
    delayRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    delayInput: { width: 80, textAlign: "center" },
    delayUnit: { color: Colors.inkMuted, fontSize: 15, fontWeight: "600" },
    delayHint: { color: Colors.inkMuted, fontSize: 12, lineHeight: 16 },
    error: { color: Colors.danger, fontSize: 14, fontWeight: "700", textAlign: "center" },
    soundCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 18,
        gap: 12,
        shadowColor: Colors.ink,
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 1,
    },
    soundRow: { flexDirection: "row", gap: 10 },
    soundOption: {
        flex: 1,
        alignItems: "center",
        gap: 6,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: Colors.surfaceAlt,
        backgroundColor: Colors.bg,
    },
    soundOptionActive: {
        borderColor: Colors.accent,
        backgroundColor: Colors.accentLight,
    },
    soundEmoji: { fontSize: 26 },
    soundLabel: { color: Colors.inkMuted, fontSize: 11, fontWeight: "700", textAlign: "center" },
    soundLabelActive: { color: Colors.accent },
});
