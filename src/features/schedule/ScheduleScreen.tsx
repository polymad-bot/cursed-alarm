import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { AlarmConfig } from "../../types/alarm";
import { formatRepeatDays, getNextOccurrenceFromTimeString, isValidAlarmTime } from "./alarmSchedule";
import { Colors, PrimaryButton, Radii, sharedStyles } from "../ui";

type Props = {
    config: AlarmConfig;
    onArmAlarm: () => void;
    activeAlarmRinging: boolean;
    onOpenScanner: () => void;
    onEdit: () => void;
    onReprint: () => void;
    onOpenGuide: () => void;
    scheduleError: string | null;
};

export function ScheduleScreen({ config, onArmAlarm, activeAlarmRinging, onOpenScanner, onEdit, onReprint, onOpenGuide, scheduleError }: Props) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(timer);
    }, []);
    const hasValidTime = isValidAlarmTime(config.alarmTime);
    const nextOccurrence = useMemo(() => isValidAlarmTime(config.alarmTime)
        ? getNextOccurrenceFromTimeString(config.alarmTime, now, config.repeatDays)
        : null, [config.alarmTime, config.repeatDays, now]);
    const next = nextOccurrence?.toLocaleString(undefined, { weekday: "long", hour: "2-digit", minute: "2-digit" }) ?? "Invalid time";
    const remaining = nextOccurrence ? formatTimeRemaining(nextOccurrence.getTime() - now.getTime()) : null;
    const [hour = "--", minute = "--"] = hasValidTime ? config.alarmTime.split(":") : [];

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>Cursed Alarm</Text>
                <View style={styles.statusRow}><View style={[styles.statusDot, config.isAlarmArmed && styles.statusDotArmed]} /><Text style={styles.status}>{config.isAlarmArmed ? "ARMED" : "NOT ARMED"}</Text></View>
            </View>
            <View style={styles.clockBlock}>
                <Text style={styles.clock}>{hour}:{minute}</Text>
                <Text style={styles.next}>Next alarm: {next}{remaining ? `, ${remaining}` : ""}</Text>
                <Text style={styles.repeat}>{formatRepeatDays(config.repeatDays)}</Text>
            </View>
            <View style={styles.sequence}>
                <View style={styles.sequenceHeading}>
                    <Text style={styles.sequenceLabel}>ALARM SEQUENCE</Text>
                    <Text style={styles.sequenceCount}>{config.followUpIntervals.length + 1} alarms</Text>
                </View>
                <View style={styles.alarmRow}>
                    <Text style={styles.alarmNumber}>1</Text>
                    <View style={styles.alarmCopy}><Text style={styles.alarmTitle}>Wake alarm</Text><Text style={styles.alarmMeta}>Scan your QR code</Text></View>
                    <Text style={styles.alarmTiming}>{hour}:{minute}</Text>
                </View>
                {config.followUpIntervals.map((interval, index) => (
                    <View key={`alarm-${index + 2}`} style={styles.alarmRow}>
                        <Text style={styles.alarmNumber}>{index + 2}</Text>
                        <View style={styles.alarmCopy}><Text style={styles.alarmTitle}>Follow-up alarm</Text><Text style={styles.alarmMeta}>After the previous scan</Text></View>
                        <Text style={styles.alarmTiming}>+{interval} min</Text>
                    </View>
                ))}
            </View>
            {scheduleError ? (
                <View accessibilityLiveRegion="polite" style={styles.errorAlert}>
                    <View style={styles.errorIcon}>
                        <Text style={styles.errorIconText}>!</Text>
                    </View>
                    <Text style={styles.errorText}>{scheduleError}</Text>
                </View>
            ) : null}
            {activeAlarmRinging ? (
                <View style={styles.ringingAction}>
                    <Text style={styles.ringingLabel}>ALARM RINGING</Text>
                    <Text style={styles.ringingCopy}>Open the scanner and scan your printed QR code to stop the alarm.</Text>
                    <PrimaryButton label="Open QR scanner" onPress={onOpenScanner} />
                </View>
            ) : (
                <PrimaryButton label={config.isAlarmArmed ? "Re-arm alarm" : "Arm alarm"} onPress={onArmAlarm} />
            )}
            <View style={styles.lowerActions}>
                <View style={styles.utilityRow}>
                    <Pressable onPress={onEdit}><Text style={styles.utility}>Edit</Text></Pressable>
                    <Pressable onPress={onReprint}><Text style={styles.utility}>Reprint QR code</Text></Pressable>
                    <Pressable onPress={onOpenGuide}><Text style={styles.utility}>How it works</Text></Pressable>
                </View>
                <Text style={styles.reliability}>For lock-screen wake, allow notifications, exact alarms, and full-screen alarms when Android asks.</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, gap: 24 }, header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    statusRow: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 11, paddingVertical: 8, borderRadius: Radii.compact, backgroundColor: Colors.surfaceRaised, borderWidth: 1, borderColor: Colors.surfaceAlt },
    statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.inkDim }, statusDotArmed: { backgroundColor: Colors.success }, status: { color: Colors.inkMuted, fontSize: 10, fontWeight: "800", letterSpacing: 1.1 },
    clockBlock: { padding: 22, borderRadius: Radii.panel, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.surfaceRaised, shadowColor: "#235370", shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 2 },
    clock: { color: Colors.ink, fontSize: 76, fontWeight: "200", letterSpacing: -5 }, next: { color: Colors.inkMuted, fontSize: 13, lineHeight: 19 },
    repeat: { color: Colors.accent, fontSize: 12, fontWeight: "800", marginTop: 9 },
    sequence: { borderWidth: 1, borderColor: Colors.surfaceAlt, borderRadius: Radii.panel, paddingHorizontal: 16, backgroundColor: Colors.surfaceRaised, overflow: "hidden" },
    sequenceHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14 },
    sequenceLabel: { color: Colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
    sequenceCount: { color: Colors.inkMuted, fontSize: 12 },
    alarmRow: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: 1, borderTopColor: Colors.surfaceAlt },
    alarmNumber: { width: 28, height: 28, borderRadius: Radii.compact, textAlign: "center", textAlignVertical: "center", backgroundColor: Colors.accentLight, color: Colors.accent, fontWeight: "800" },
    alarmCopy: { flex: 1, gap: 2 }, alarmTitle: { color: Colors.ink, fontSize: 13, fontWeight: "800" }, alarmMeta: { color: Colors.inkMuted, fontSize: 11 },
    alarmTiming: { color: Colors.ink, fontSize: 14, fontWeight: "700" },
    errorAlert: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: Colors.dangerLight, borderWidth: 1, borderColor: Colors.dangerBorder, borderRadius: Radii.control },
    errorIcon: { width: 26, height: 26, borderRadius: Radii.compact, alignItems: "center", justifyContent: "center", backgroundColor: Colors.danger },
    errorIconText: { color: Colors.white, fontSize: 17, fontWeight: "900", lineHeight: 21 },
    errorText: { flex: 1, color: Colors.danger, fontSize: 13, fontWeight: "700", lineHeight: 19 },
    ringingAction: { gap: 12, padding: 18, backgroundColor: Colors.accentSoft, borderWidth: 1, borderColor: Colors.accentBorder, borderRadius: Radii.panel },
    ringingLabel: { color: Colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
    ringingCopy: { color: Colors.ink, fontSize: 13, lineHeight: 19 },
    lowerActions: { marginTop: "auto", gap: 20, paddingTop: 42 },
    utilityRow: { flexDirection: "row", justifyContent: "space-between", padding: 4, borderRadius: Radii.control, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.surfaceRaised },
    utility: { color: Colors.accent, fontSize: 12, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 10 },
    reliability: { color: Colors.inkMuted, fontSize: 12, lineHeight: 18, textAlign: "center" },
});

function formatTimeRemaining(milliseconds: number): string {
    const totalMinutes = Math.max(0, Math.ceil(milliseconds / 60_000));
    if (totalMinutes < 1) return "in less than 1 min";
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `in ${minutes} min`;
    if (minutes === 0) return `in ${hours}h`;
    return `in ${hours}h ${minutes}m`;
}
