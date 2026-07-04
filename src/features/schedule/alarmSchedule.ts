export function isValidAlarmTime(value: string): boolean {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function getNextOccurrenceFromTimeString(value: string, now: Date = new Date()): Date {
    if (!isValidAlarmTime(value)) {
        throw new Error("Alarm time must use HH:MM format.");
    }

    const [hoursString, minutesString] = value.split(":");
    const next = new Date(now);
    next.setHours(Number(hoursString), Number(minutesString), 0, 0);

    if (next.getTime() <= now.getTime()) {
        next.setDate(next.getDate() + 1);
    }

    return next;
}

export function buildDailyAlarmNotificationContent(routineName: string, firstStepTitle: string) {
    return {
        title: `${routineName} is starting`,
        body: `Start with: ${firstStepTitle}`,
    };
}
