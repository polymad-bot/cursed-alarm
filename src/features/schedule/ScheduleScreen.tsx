import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { AlarmConfig } from "../../types/alarm";
import { getNextOccurrenceFromTimeString, isValidAlarmTime } from "./alarmSchedule";
import { Colors, PrimaryButton, SecondaryButton, sharedStyles } from "../ui";

type Props = {
    config: AlarmConfig;
    onArmAlarm: () => void;
    onDisarmAlarm: () => void;
    onEdit: () => void;
    onReprint: () => void;
    onStartDemo: () => void;
    scheduleError: string | null;
};

export function ScheduleScreen({ config, onArmAlarm, onDisarmAlarm, onEdit, onReprint, onStartDemo, scheduleError }: Props) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(timer);
    }, []);
    const hasValidTime = isValidAlarmTime(config.alarmTime);
    const nextOccurrence = useMemo(() => isValidAlarmTime(config.alarmTime)
        ? getNextOccurrenceFromTimeString(config.alarmTime, now)
        : null, [config.alarmTime, now]);
    const next = nextOccurrence?.toLocaleString(undefined, { weekday: "long", hour: "2-digit", minute: "2-digit" }) ?? "Invalid time";
    const remaining = nextOccurrence ? formatTimeRemaining(nextOccurrence.getTime() - now.getTime()) : null;
    const [hour = "--", minute = "--"] = hasValidTime ? config.alarmTime.split(":") : [];

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>MoverUp / Alarm</Text>
                <View style={styles.statusRow}><View style={[styles.statusDot, config.isAlarmArmed && styles.statusDotArmed]} /><Text style={styles.status}>{config.isAlarmArmed ? "ARMED" : "NOT ARMED"}</Text></View>
            </View>
            <View style={styles.clockBlock}>
                <Text style={styles.clock}>{hour}:{minute}</Text>
                <Text style={styles.next}>Next alarm: {next}{remaining ? `  ·  ${remaining}` : ""}</Text>
            </View>
            <View style={styles.timeline}>
                <View style={styles.timelineItem}><Text style={styles.timelineNumber}>1</Text><Text style={styles.timelineTitle}>Wake alarm</Text><Text style={styles.timelineMeta}>Scan QR 1</Text></View>
                <View style={styles.timelineRule} />
                <View style={styles.timelineItem}><Text style={styles.timelineNumber}>2</Text><Text style={styles.timelineTitle}>+{config.checkpoints[1].intervalMinutes} min</Text><Text style={styles.timelineMeta}>Scan QR 2</Text></View>
                <View style={styles.timelineRule} />
                <View style={styles.timelineItem}><Text style={styles.timelineNumber}>3</Text><Text style={styles.timelineTitle}>+{config.checkpoints[2].intervalMinutes} min</Text><Text style={styles.timelineMeta}>Scan QR 3</Text></View>
            </View>
            {scheduleError ? <Text style={styles.error}>{scheduleError}</Text> : null}
            <PrimaryButton label={config.isAlarmArmed ? "Re-arm alarm" : "Arm alarm"} onPress={onArmAlarm} />
            {config.isAlarmArmed ? <SecondaryButton label="Disarm alarm" onPress={onDisarmAlarm} /> : null}
            <View style={styles.lowerActions}>
                <View style={styles.utilityRow}>
                    <Pressable onPress={onEdit}><Text style={styles.utility}>Edit</Text></Pressable>
                    <Pressable onPress={onReprint}><Text style={styles.utility}>Reprint QR codes</Text></Pressable>
                    <Pressable onPress={onStartDemo}><Text style={styles.utility}>Test alarm</Text></Pressable>
                </View>
                <Text style={styles.reliability}>For lock-screen wake, allow notifications, exact alarms, and full-screen alarms when Android asks.</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, gap: 26 }, header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    statusRow: { flexDirection: "row", alignItems: "center", gap: 7 }, statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.inkMuted }, statusDotArmed: { backgroundColor: Colors.success }, status: { color: Colors.inkMuted, fontSize: 11, fontWeight: "800", letterSpacing: 1.3 },
    clockBlock: { paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.surfaceAlt },
    clock: { color: Colors.ink, fontSize: 88, fontWeight: "200", letterSpacing: -5 }, next: { color: Colors.inkMuted, fontSize: 14 },
    timeline: { flexDirection: "row", alignItems: "center" }, timelineItem: { alignItems: "center", gap: 4 }, timelineRule: { flex: 1, height: 1, backgroundColor: Colors.surfaceAlt, marginHorizontal: 7 },
    timelineNumber: { width: 32, height: 32, borderRadius: 16, textAlign: "center", textAlignVertical: "center", backgroundColor: Colors.accentLight, color: Colors.accent, fontWeight: "800" },
    timelineTitle: { color: Colors.ink, fontSize: 13, fontWeight: "800" }, timelineMeta: { color: Colors.inkMuted, fontSize: 11 },
    error: { color: Colors.danger, fontSize: 13, fontWeight: "700", lineHeight: 19 },
    lowerActions: { marginTop: "auto", gap: 22, paddingTop: 64 },
    utilityRow: { flexDirection: "row", justifyContent: "space-between" }, utility: { color: Colors.accent, fontSize: 13, fontWeight: "700" },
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
