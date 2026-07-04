import { useMemo } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

function stepRingTime(alarmTime: string, delaySeconds: number): string {
    const [h, m] = alarmTime.split(":").map(Number);
    const totalMinutes = h * 60 + m + Math.round(delaySeconds / 60);
    const hh = Math.floor(totalMinutes / 60) % 24;
    const mm = totalMinutes % 60;
    const ampm = hh >= 12 ? "PM" : "AM";
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

import type { AlarmConfig } from "../../types/alarm";
import { getNextOccurrenceFromTimeString, isValidAlarmTime } from "./alarmSchedule";
import { PrimaryButton, SecondaryButton, Colors, sharedStyles } from "../ui";

type ScheduleScreenProps = {
    config: AlarmConfig;
    onChange: (nextConfig: AlarmConfig) => void;
    onBack: () => void;
    onStartDemo: () => void;
    onResetRoutine: () => void;
    onArmAlarm: () => void;
    onDisarmAlarm: () => void;
    scheduleError: string | null;
};

export function ScheduleScreen({
    config,
    onChange,
    onBack,
    onStartDemo,
    onResetRoutine,
    onArmAlarm,
    onDisarmAlarm,
    scheduleError,
}: ScheduleScreenProps) {
    const nextOccurrenceText = useMemo(() => {
        if (!isValidAlarmTime(config.alarmTime)) return null;
        return getNextOccurrenceFromTimeString(config.alarmTime).toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }, [config.alarmTime]);

    const [hour, minute] = config.alarmTime.split(":");
    const ampm = Number(hour) >= 12 ? "PM" : "AM";
    const hour12 = Number(hour) % 12 || 12;

    return (
        <>
            {/* Big clock card */}
            <View style={styles.clockCard}>
                <Text style={styles.clockLabel}>Wake-up time</Text>
                <View style={styles.clockRow}>
                    <Text style={styles.clockTime}>
                        {String(hour12).padStart(2, "0")}:{minute ?? "00"}
                    </Text>
                    <Text style={styles.clockAmPm}>{ampm}</Text>
                </View>
                {nextOccurrenceText ? <Text style={styles.clockNext}>Next: {nextOccurrenceText}</Text> : null}

                {/* Inline time editor */}
                <View style={styles.timeInputRow}>
                    <TextInput
                        onChangeText={(alarmTime) => onChange({ ...config, alarmTime, isAlarmArmed: false })}
                        placeholder="07:00"
                        placeholderTextColor={Colors.inkMuted}
                        style={styles.timeInput}
                        value={config.alarmTime}
                        keyboardType="numbers-and-punctuation"
                    />
                    <Text style={styles.timeInputHint}>HH:MM (24-hour)</Text>
                </View>
            </View>

            {/* Action buttons */}
            <PrimaryButton label={config.isAlarmArmed ? "✓ Armed — Tap to Re-arm" : "Arm Alarm"} onPress={onArmAlarm} />
            {/* Status pill */}
            <View style={[styles.statusPill, config.isAlarmArmed && styles.statusPillArmed]}>
                <View style={[styles.statusDot, config.isAlarmArmed && styles.statusDotArmed]} />
                <Text style={[styles.statusText, config.isAlarmArmed && styles.statusTextArmed]}>
                    {config.isAlarmArmed ? "Alarm armed — 3 QR codes required to dismiss" : "Alarm disarmed"}
                </Text>
            </View>

            {scheduleError ? <Text style={styles.error}>{scheduleError}</Text> : null}

            {/* Steps reminder */}
            <View style={styles.stepsCard}>
                <Text style={styles.stepsHint}>Scan in order to stop alarm</Text>
                {config.steps.slice(0, 3).map((step, i) => (
                    <View key={step.id} style={styles.stepRow}>
                        <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeEmoji}>{step.emoji}</Text>
                            <Text style={styles.stepBadgeNum}>{i + 1}</Text>
                        </View>
                        <Text style={styles.stepRowTitle} numberOfLines={1}>
                            {step.title}
                        </Text>
                        {isValidAlarmTime(config.alarmTime) ? (
                            <Text style={styles.stepRowTime}>{stepRingTime(config.alarmTime, step.delaySeconds)}</Text>
                        ) : null}
                    </View>
                ))}
            </View>

            <View style={styles.secondaryRow}>
                <SecondaryButton label="Disarm" onPress={onDisarmAlarm} />
                <SecondaryButton label="Test alarm now" onPress={onStartDemo} />
            </View>
            <View style={styles.secondaryRow}>
                <SecondaryButton label="← Back" onPress={onBack} />
                <SecondaryButton label="Edit routine" onPress={onResetRoutine} />
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    clockCard: {
        backgroundColor: Colors.ink,
        borderRadius: 24,
        padding: 24,
        gap: 8,
    },
    clockLabel: {
        color: Colors.inkMuted,
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.5,
        textTransform: "uppercase",
        opacity: 0.7,
    },
    clockRow: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 8,
    },
    clockTime: {
        color: Colors.white,
        fontSize: 72,
        fontWeight: "800",
        lineHeight: 80,
        letterSpacing: -2,
    },
    clockAmPm: {
        color: Colors.accent,
        fontSize: 22,
        fontWeight: "800",
        marginBottom: 12,
    },
    clockNext: {
        color: Colors.white,
        fontSize: 13,
        opacity: 0.5,
    },
    timeInputRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginTop: 8,
        borderTopWidth: 1,
        borderTopColor: "#FFFFFF18",
        paddingTop: 12,
    },
    timeInput: {
        color: Colors.white,
        fontSize: 22,
        fontWeight: "700",
        borderBottomWidth: 1.5,
        borderBottomColor: Colors.accent,
        paddingVertical: 4,
        minWidth: 80,
        textAlign: "center",
    },
    timeInputHint: {
        color: Colors.white,
        fontSize: 12,
        opacity: 0.4,
    },
    statusPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: Colors.surface,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1.5,
        borderColor: Colors.surfaceAlt,
    },
    statusPillArmed: {
        backgroundColor: "#FFF0E0",
        borderColor: Colors.accent,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.inkMuted,
    },
    statusDotArmed: {
        backgroundColor: Colors.accent,
    },
    statusText: {
        color: Colors.inkMuted,
        fontSize: 13,
        flex: 1,
    },
    statusTextArmed: {
        color: Colors.accent,
        fontWeight: "700",
    },
    error: {
        color: Colors.danger,
        fontSize: 13,
        fontWeight: "700",
        textAlign: "center",
    },
    stepsCard: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 14,
        gap: 10,
        borderWidth: 1.5,
        borderColor: Colors.surfaceAlt,
    },
    stepsHint: {
        color: Colors.inkMuted,
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1,
        textTransform: "uppercase",
    },
    stepRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    stepBadge: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: Colors.accentLight,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1.5,
        borderColor: Colors.surfaceAlt,
    },
    stepBadgeEmoji: {
        fontSize: 16,
        position: "absolute",
    },
    stepBadgeNum: {
        color: Colors.accent,
        fontSize: 8,
        fontWeight: "800",
        position: "absolute",
        bottom: 2,
        right: 3,
    },
    stepRowTitle: {
        flex: 1,
        color: Colors.ink,
        fontSize: 13,
        fontWeight: "600",
    },
    stepRowTime: {
        color: Colors.accent,
        fontSize: 13,
        fontWeight: "800",
    },
    secondaryRow: {
        flexDirection: "row",
        gap: 10,
    },
});
