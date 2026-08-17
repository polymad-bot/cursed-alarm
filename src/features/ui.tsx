import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export const Colors = {
    bg: "#EEF4F8",
    surface: "#F6FAFC",
    surfaceRaised: "#FBFDFF",
    surfaceAlt: "#D9E4EA",
    ink: "#152734",
    inkMuted: "#647785",
    inkDim: "#8EA0AA",
    accent: "#1967D2",
    accentDark: "#1354B0",
    accentLight: "#E5EFFD",
    accentSoft: "#F0F5FD",
    accentBorder: "#C6D9F4",
    success: "#1967D2",
    danger: "#B4233F",
    dangerLight: "#FCECEF",
    dangerBorder: "#F0C1CB",
    white: "#FFFFFF",
    alarmBg: "#EEF4F8",
    alarmBgHot: "#E7F0FA",
    alarmText: "#152734",
    alarmAccent: "#1967D2",
};

export const Radii = {
    panel: 20,
    control: 13,
    compact: 10,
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

export function ScanReticle({ size = 184 }: { size?: number }) {
    return (
        <View pointerEvents="none" style={[styles.reticle, { width: size, height: size }]}>
            <View style={[styles.reticleCorner, styles.reticleTopLeft]} />
            <View style={[styles.reticleCorner, styles.reticleTopRight]} />
            <View style={[styles.reticleCorner, styles.reticleBottomLeft]} />
            <View style={[styles.reticleCorner, styles.reticleBottomRight]} />
        </View>
    );
}

export const sharedStyles = StyleSheet.create({
    eyebrow: { color: Colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, textTransform: "uppercase" },
    title: { color: Colors.ink, fontSize: 38, fontWeight: "700", lineHeight: 41, letterSpacing: -1.5 },
    subtitle: { color: Colors.inkMuted, fontSize: 15, lineHeight: 23 },
});

const styles = StyleSheet.create({
    card: { backgroundColor: Colors.surfaceRaised, borderWidth: 1, borderColor: Colors.surfaceAlt, borderRadius: Radii.panel, padding: 20, gap: 12 },
    cardTitle: { color: Colors.ink, fontSize: 16, fontWeight: "700" },
    primary: { minHeight: 56, borderRadius: Radii.control, backgroundColor: Colors.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 22, shadowColor: "#235370", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
    primaryLabel: { color: Colors.white, fontSize: 15, fontWeight: "800", letterSpacing: 0.1 },
    pressed: { backgroundColor: Colors.accentDark, transform: [{ scale: 0.98 }] },
    disabled: { opacity: 0.4 },
    secondary: { minHeight: 48, borderRadius: Radii.control, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.surfaceRaised, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
    secondaryPressed: { backgroundColor: Colors.accentLight },
    secondaryLabel: { color: Colors.accent, fontSize: 14, fontWeight: "700" },
    reticle: { position: "relative" },
    reticleCorner: { position: "absolute", width: 42, height: 42, borderColor: Colors.white },
    reticleTopLeft: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: Radii.control },
    reticleTopRight: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: Radii.control },
    reticleBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: Radii.control },
    reticleBottomRight: { right: 0, bottom: 0, borderRightWidth: 3, borderBottomWidth: 3, borderBottomRightRadius: Radii.control },
});
