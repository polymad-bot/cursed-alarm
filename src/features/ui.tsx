import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// ─── Design Tokens ───────────────────────────────────────────────────────────
export const Colors = {
    // App chrome
    bg: "#FFF8F0", // bright warm white — blinding at max brightness
    surface: "#FFFFFF", // pure white cards
    surfaceAlt: "#FFE9CC", // warm orange tint
    ink: "#1A0800", // deep near-black
    inkMuted: "#8A5C30", // warm brown muted
    // Actions
    accent: "#FF6200", // electric orange
    accentDark: "#CC4E00", // pressed state
    accentLight: "#FFF0E0", // soft orange tint
    success: "#00A854",
    danger: "#FF3000", // alarm red — also used as alarm BG
    white: "#FFFFFF",
    // Alarm-specific — maximum visual aggression at 100% brightness
    alarmBg: "#FF3000", // screaming red-orange
    alarmBgHot: "#FF0040", // hotter second color for pulse feel
    alarmText: "#FFFFFF",
    alarmAccent: "#FFE500", // electric yellow on red = maximum contrast
};
// ─────────────────────────────────────────────────────────────────────────────

export function ScreenCard({ title, children }: { title: string; children: ReactNode }) {
    return (
        <View style={styles.card}>
            {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
            <View style={styles.body}>{children}</View>
        </View>
    );
}

export function PrimaryButton({
    label,
    onPress,
    disabled,
}: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={({ pressed }) => [
                styles.primaryButton,
                disabled && styles.disabledButton,
                pressed && !disabled && styles.primaryPressed,
            ]}
        >
            <Text style={styles.primaryLabel}>{label}</Text>
        </Pressable>
    );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryPressed]}
        >
            <Text style={styles.secondaryLabel}>{label}</Text>
        </Pressable>
    );
}

export const sharedStyles = StyleSheet.create({
    fieldLabel: {
        color: Colors.inkMuted,
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 6,
    },
    textInput: {
        borderBottomWidth: 1.5,
        borderColor: Colors.surfaceAlt,
        paddingHorizontal: 0,
        paddingVertical: 10,
        backgroundColor: "transparent",
        color: Colors.ink,
        fontSize: 16,
    },
    helpText: {
        color: Colors.inkMuted,
        fontSize: 12,
        lineHeight: 18,
    },
    row: {
        flexDirection: "row",
        gap: 10,
        alignItems: "center",
        flexWrap: "wrap",
    },
    buttonRow: {
        flexDirection: "row",
        gap: 10,
        flexWrap: "wrap",
    },
});

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 20,
        gap: 16,
        shadowColor: Colors.ink,
        shadowOpacity: 0.07,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 6 },
        elevation: 2,
    },
    cardTitle: {
        color: Colors.inkMuted,
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
    body: {
        gap: 14,
    },
    primaryButton: {
        backgroundColor: Colors.accent,
        borderRadius: 999,
        paddingHorizontal: 24,
        paddingVertical: 14,
        alignItems: "center",
    },
    primaryLabel: {
        color: Colors.white,
        fontWeight: "800",
        fontSize: 14,
        letterSpacing: 0.5,
    },
    primaryPressed: {
        backgroundColor: Colors.accentDark,
    },
    secondaryButton: {
        borderRadius: 999,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderWidth: 1.5,
        borderColor: Colors.surfaceAlt,
        alignItems: "center",
    },
    secondaryPressed: {
        backgroundColor: Colors.surfaceAlt,
    },
    secondaryLabel: {
        color: Colors.ink,
        fontWeight: "700",
        fontSize: 14,
    },
    disabledButton: {
        opacity: 0.4,
    },
    pressed: {
        opacity: 0.75,
    },
});
