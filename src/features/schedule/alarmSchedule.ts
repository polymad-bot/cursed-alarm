import { ALL_REPEAT_DAYS } from "../../data/alarmDefaults";
import type { RepeatDay } from "../../types/alarm";

export function isValidAlarmTime(value: string): boolean {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function getNextOccurrenceFromTimeString(
    value: string,
    now: Date = new Date(),
    repeatDays: RepeatDay[] = ALL_REPEAT_DAYS,
): Date {
    if (!isValidAlarmTime(value)) {
        throw new Error("Alarm time must use HH:MM format.");
    }
    if (repeatDays.length === 0) {
        throw new Error("Choose at least one repeat day.");
    }

    const [hoursString, minutesString] = value.split(":");
    const next = new Date(now);
    next.setHours(Number(hoursString), Number(minutesString), 0, 0);

    if (next.getTime() <= now.getTime()) {
        next.setDate(next.getDate() + 1);
    }
    while (!repeatDays.includes(next.getDay() as RepeatDay)) {
        next.setDate(next.getDate() + 1);
    }

    return next;
}

const DAY_NAMES: Record<RepeatDay, string> = {
    0: "Sun",
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
};

export function formatRepeatDays(repeatDays: RepeatDay[]): string {
    const sorted = [...repeatDays].sort((a, b) => a - b);
    if (sorted.length === 7) return "Every day";
    if (sorted.join(",") === "1,2,3,4,5") return "Weekdays";
    if (sorted.join(",") === "0,6") return "Weekends";
    const displayOrder: RepeatDay[] = [1, 2, 3, 4, 5, 6, 0];
    return displayOrder.filter((day) => repeatDays.includes(day)).map((day) => DAY_NAMES[day]).join(", ");
}

export function buildDailyAlarmNotificationContent(routineName: string, firstStepTitle: string) {
    return {
        title: `${routineName} is starting`,
        body: `Start with: ${firstStepTitle}`,
    };
}
