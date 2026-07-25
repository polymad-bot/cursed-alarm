import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export const Colors = {
    bg: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceAlt: "#E8F0FF",
    ink: "#10213D",
    inkMuted: "#61708A",
    accent: "#176BEB",
    accentDark: "#0C4FB8",
    accentLight: "#EDF4FF",
    success: "#137A54",
    danger: "#B4233A",
    white: "#FFFFFF",
    alarmBg: "#FFFFFF",
    alarmBgHot: "#F5F9FF",
    alarmText: "#10213D",
    alarmAccent: "#176BEB",
};

export function ScreenCard({ title, children }: { title: string; children: ReactNode }) {
    return <View style={styles.card}>{title ? <Text style={styles.cardTitle}>{title}</Text> : null}{children}</View>;
}

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [styles.primary, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
        >
            <Text style={styles.primaryLabel}>{label}</Text>
        </Pressable>
    );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
    return (
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}>
            <Text style={styles.secondaryLabel}>{label}</Text>
        </Pressable>
    );
}

export const sharedStyles = StyleSheet.create({
    eyebrow: { color: Colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1.8, textTransform: "uppercase" },
    title: { color: Colors.ink, fontSize: 38, fontWeight: "800", lineHeight: 43, letterSpacing: -1.3 },
    subtitle: { color: Colors.inkMuted, fontSize: 16, lineHeight: 24 },
});

const styles = StyleSheet.create({
    card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceAlt, padding: 20, gap: 12 },
    cardTitle: { color: Colors.ink, fontSize: 16, fontWeight: "800" },
    primary: { minHeight: 56, backgroundColor: Colors.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 22 },
    primaryLabel: { color: Colors.white, fontSize: 16, fontWeight: "800" },
    pressed: { backgroundColor: Colors.accentDark },
    disabled: { opacity: 0.4 },
    secondary: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
    secondaryPressed: { backgroundColor: Colors.accentLight },
    secondaryLabel: { color: Colors.accent, fontSize: 14, fontWeight: "700" },
});
