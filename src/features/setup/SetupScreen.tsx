import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { MAX_ALARM_COUNT } from "../../data/alarmDefaults";
import type { AlarmConfig } from "../../types/alarm";
import { isValidAlarmTime } from "../schedule/alarmSchedule";
import { Colors, PrimaryButton, sharedStyles } from "../ui";
import { addFollowUpAlarm, removeFollowUpAlarm, updateFollowUpInterval } from "./alarmConfig";

type SetupScreenProps = {
    config: AlarmConfig;
    onChange: (next: AlarmConfig) => void;
    onContinue: () => void;
    errorMessage: string | null;
};

function IntervalControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
    return (
        <View style={styles.intervalControl}>
            <Pressable accessibilityLabel="Decrease interval" onPress={() => onChange(Math.max(1, value - 1))} style={styles.intervalButton}>
                <Text style={styles.intervalButtonText}>−</Text>
            </Pressable>
            <View style={styles.intervalValue}>
                <Text style={styles.intervalNumber}>{value}</Text>
                <Text style={styles.intervalUnit}>minutes</Text>
            </View>
            <Pressable accessibilityLabel="Increase interval" onPress={() => onChange(Math.min(30, value + 1))} style={styles.intervalButton}>
                <Text style={styles.intervalButtonText}>+</Text>
            </Pressable>
        </View>
    );
}

export function SetupScreen({ config, onChange, onContinue, errorMessage }: SetupScreenProps) {
    const initialParts = isValidAlarmTime(config.alarmTime) ? config.alarmTime.split(":") : ["07", "00"];
    const [hourText, setHourText] = useState(initialParts[0]);
    const [minuteText, setMinuteText] = useState(initialParts[1]);

    useEffect(() => {
        if (!isValidAlarmTime(config.alarmTime)) return;
        const [hour, minute] = config.alarmTime.split(":");
        setHourText(hour);
        setMinuteText(minute);
    }, [config.alarmTime]);

    const updateTime = (nextHour: string, nextMinute: string) => {
        const hour = nextHour.replace(/\D/g, "").slice(0, 2);
        const minute = nextMinute.replace(/\D/g, "").slice(0, 2);
        setHourText(hour);
        setMinuteText(minute);

        const hourNumber = Number(hour);
        const minuteNumber = Number(minute);
        const valid = hour.length === 2 && minute.length === 2 && hourNumber <= 23 && minuteNumber <= 59;
        const alarmTime = valid
            ? `${String(hourNumber).padStart(2, "0")}:${String(minuteNumber).padStart(2, "0")}`
            : `${hour}:${minute}`;
        onChange({ ...config, alarmTime, isAlarmArmed: false, scheduledNotificationId: null });
    };

    const normalizeDisplay = () => {
        const hourNumber = Number(hourText);
        const minuteNumber = Number(minuteText);
        if (!hourText || !minuteText || hourNumber > 23 || minuteNumber > 59) return;
        const hour = String(hourNumber).padStart(2, "0");
        const minute = String(minuteNumber).padStart(2, "0");
        setHourText(hour);
        setMinuteText(minute);
        onChange({ ...config, alarmTime: `${hour}:${minute}`, isAlarmArmed: false, scheduledNotificationId: null });
    };

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>MoverUp / Setup</Text>
                <Text style={sharedStyles.title}>Set your alarm sequence.</Text>
                <Text style={sharedStyles.subtitle}>Choose up to ten alarms. The same reusable QR code stops every one.</Text>
            </View>

            <View style={styles.timeSection}>
                <Text style={styles.label}>WAKE TIME</Text>
                <View style={[styles.timeEditor, !isValidAlarmTime(config.alarmTime) && styles.inputInvalid]}>
                    <TextInput
                        accessibilityLabel="Wake hour, from 00 to 23"
                        keyboardType="number-pad"
                        maxLength={2}
                        onBlur={normalizeDisplay}
                        onChangeText={(value) => updateTime(value, minuteText)}
                        placeholder="07"
                        placeholderTextColor={Colors.inkMuted}
                        selectTextOnFocus
                        style={styles.timePart}
                        value={hourText}
                    />
                    <Text accessibilityElementsHidden style={styles.timeColon}>:</Text>
                    <TextInput
                        accessibilityLabel="Wake minutes, from 00 to 59"
                        keyboardType="number-pad"
                        maxLength={2}
                        onBlur={normalizeDisplay}
                        onChangeText={(value) => updateTime(hourText, value)}
                        placeholder="00"
                        placeholderTextColor={Colors.inkMuted}
                        selectTextOnFocus
                        style={styles.timePart}
                        value={minuteText}
                    />
                </View>
                <Text style={styles.hint}>24-hour format, for example 06:45 or 21:30.</Text>
            </View>

            <View style={styles.rule} />
            <View style={styles.sequenceHeader}>
                <View>
                    <Text style={styles.label}>ALARM SEQUENCE</Text>
                    <Text style={styles.sequenceCount}>{config.followUpIntervals.length + 1} of {MAX_ALARM_COUNT} alarms</Text>
                </View>
            </View>
            <View style={styles.firstAlarmRow}>
                <Text style={styles.intervalTitle}>Alarm 1</Text>
                <Text style={styles.intervalCopy}>at your wake time</Text>
            </View>
            {config.followUpIntervals.map((interval, index) => (
                <View key={`follow-up-${index}`} style={styles.followUpBlock}>
                    <View style={styles.intervalHeader}>
                        <View style={styles.intervalHeadingCopy}>
                            <Text style={styles.intervalTitle}>Alarm {index + 2}</Text>
                            <Text style={styles.intervalCopy}>after the previous scan</Text>
                        </View>
                        <Pressable accessibilityLabel={`Remove alarm ${index + 2}`} onPress={() => onChange(removeFollowUpAlarm(config, index))}>
                            <Text style={styles.removeAction}>Remove</Text>
                        </Pressable>
                    </View>
                    <IntervalControl value={interval} onChange={(value) => onChange(updateFollowUpInterval(config, index, value))} />
                </View>
            ))}
            {config.followUpIntervals.length < MAX_ALARM_COUNT - 1 ? (
                <Pressable
                    accessibilityLabel="Add another alarm"
                    accessibilityRole="button"
                    onPress={() => onChange(addFollowUpAlarm(config))}
                    style={({ pressed }) => [styles.addAction, pressed && styles.addActionPressed]}
                >
                    <View style={styles.addIcon}>
                        <Text style={styles.addIconText}>+</Text>
                    </View>
                    <Text style={styles.addActionText}>Add another alarm</Text>
                </Pressable>
            ) : null}

            {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
            <PrimaryButton label="Continue to QR code" onPress={onContinue} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 26 },
    header: { gap: 10, marginBottom: 6 },
    label: { color: Colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.8 },
    timeSection: { gap: 8 },
    timeEditor: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: Colors.accent, paddingHorizontal: 20 },
    timePart: { width: 94, color: Colors.ink, fontSize: 64, fontWeight: "300", letterSpacing: -3, paddingVertical: 2, textAlign: "center" },
    timeColon: { color: Colors.ink, fontSize: 58, fontWeight: "200", lineHeight: 72, marginHorizontal: 2 },
    inputInvalid: { borderBottomColor: Colors.danger },
    hint: { color: Colors.inkMuted, fontSize: 13 },
    rule: { height: 1, backgroundColor: Colors.surfaceAlt },
    sequenceHeader: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 16 },
    sequenceCount: { color: Colors.inkMuted, fontSize: 13, marginTop: 5 },
    addAction: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1, borderColor: Colors.surfaceAlt, backgroundColor: Colors.bg },
    addActionPressed: { backgroundColor: Colors.accentLight },
    addIcon: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: Colors.accent },
    addIconText: { color: Colors.white, fontSize: 20, fontWeight: "500", lineHeight: 23 },
    addActionText: { color: Colors.accent, fontSize: 14, fontWeight: "800" },
    firstAlarmRow: { flexDirection: "row", alignItems: "baseline", gap: 8, paddingVertical: 2 },
    followUpBlock: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: Colors.surfaceAlt },
    intervalHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    intervalHeadingCopy: { flexDirection: "row", alignItems: "baseline", gap: 8 },
    intervalTitle: { color: Colors.ink, fontSize: 20, fontWeight: "800" },
    intervalCopy: { color: Colors.inkMuted, fontSize: 14 },
    removeAction: { color: Colors.danger, fontSize: 12, fontWeight: "700", paddingVertical: 8 },
    intervalControl: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: Colors.surfaceAlt },
    intervalButton: { width: 64, height: 64, alignItems: "center", justifyContent: "center", backgroundColor: Colors.accentLight },
    intervalButtonText: { color: Colors.accent, fontSize: 28, fontWeight: "400" },
    intervalValue: { flexDirection: "row", alignItems: "baseline", gap: 7 },
    intervalNumber: { color: Colors.ink, fontSize: 34, fontWeight: "700" },
    intervalUnit: { color: Colors.inkMuted, fontSize: 13 },
    error: { color: Colors.danger, fontSize: 14, fontWeight: "700" },
});
