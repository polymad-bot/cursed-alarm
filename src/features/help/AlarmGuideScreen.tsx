import { StyleSheet, Text, View } from "react-native";

import { Colors, PrimaryButton, sharedStyles } from "../ui";

const GUIDE_ITEMS = [
    {
        number: "01",
        title: "When an alarm rings",
        copy: "The phone uses its alarm sound, wakes the screen, and turns on the flashlight. The sound continues even if you close the app.",
    },
    {
        number: "02",
        title: "To stop the sound",
        copy: "Open MoverUp and scan any copy of your reusable QR code. There is no dismiss button while an alarm is ringing.",
    },
    {
        number: "03",
        title: "Follow-up alarms",
        copy: "Each interval starts after the previous successful scan. Locking the phone again will not cancel the next alarm.",
    },
    {
        number: "04",
        title: "Repeat days",
        copy: "The wake alarm runs only on the days selected in Edit. Follow-up alarms still finish the sequence started on that day.",
    },
    {
        number: "05",
        title: "Keep it reliable",
        copy: "Allow notifications, alarms and reminders, full-screen alarms, and camera access. Some phones may also require battery optimization to be disabled.",
    },
    {
        number: "06",
        title: "Changing future alarms",
        copy: "Use Edit to change or turn off the saved schedule, then arm it again when you are ready. A ringing alarm still requires a QR scan.",
    },
] as const;

export function AlarmGuideScreen({ onBack }: { onBack: () => void }) {
    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Text style={sharedStyles.eyebrow}>MoverUp / How it works</Text>
                <Text style={sharedStyles.title}>The alarm only stops after a scan.</Text>
                <Text style={sharedStyles.subtitle}>Your printed QR code is the key to every alarm in the sequence.</Text>
            </View>
            <View style={styles.guide}>
                {GUIDE_ITEMS.map((item) => (
                    <View key={item.number} style={styles.guideRow}>
                        <Text style={styles.number}>{item.number}</Text>
                        <View style={styles.guideCopy}>
                            <Text style={styles.title}>{item.title}</Text>
                            <Text style={styles.copy}>{item.copy}</Text>
                        </View>
                    </View>
                ))}
            </View>
            <View style={styles.note}>
                <Text style={styles.noteLabel}>IMPORTANT</Text>
                <Text style={styles.noteText}>Keep at least one QR copy somewhere you can reach safely. Any printed copy works for every alarm.</Text>
            </View>
            <PrimaryButton label="Back to alarm" onPress={onBack} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { gap: 28 },
    header: { gap: 10 },
    guide: { borderTopWidth: 1, borderTopColor: Colors.surfaceAlt },
    guideRow: { flexDirection: "row", gap: 18, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: Colors.surfaceAlt },
    number: { width: 28, color: Colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1 },
    guideCopy: { flex: 1, gap: 6 },
    title: { color: Colors.ink, fontSize: 17, fontWeight: "800" },
    copy: { color: Colors.inkMuted, fontSize: 14, lineHeight: 21 },
    note: { gap: 7, padding: 18, backgroundColor: Colors.accentLight, borderLeftWidth: 3, borderLeftColor: Colors.accent },
    noteLabel: { color: Colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
    noteText: { color: Colors.ink, fontSize: 13, lineHeight: 19 },
});
