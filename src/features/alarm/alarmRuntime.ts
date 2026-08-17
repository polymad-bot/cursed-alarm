import type { AlarmRuntimeState } from "../../types/alarm";
import { isSharedQrPayload } from "../qr/sharedQrPayload";

function addMinutes(iso: string, minutes: number): string {
    return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function createAlarmRuntimeState(args: {
    routineId: string;
    followUpIntervals: number[];
    startedAt: string;
    currentAlarmIndex?: number;
}): AlarmRuntimeState {
    const finalAlarmIndex = args.followUpIntervals.length;
    const currentAlarmIndex = Math.min(finalAlarmIndex, Math.max(0, args.currentAlarmIndex ?? 0));
    return {
        routineId: args.routineId,
        status: "ringing",
        startedAt: args.startedAt,
        currentAlarmIndex,
        nextAlarmDueAt: null,
        followUpIntervals: [...args.followUpIntervals],
        lastScanAt: null,
    };
}

export function validateAlarmScan(runtime: AlarmRuntimeState, scannedValue: string) {
    return isSharedQrPayload(scannedValue)
        ? { isValid: true }
        : { isValid: false, reason: "Scan your printed Cursed Alarm QR code." };
}

export function advanceAlarm(runtime: AlarmRuntimeState, scannedValue: string, scannedAt: string): AlarmRuntimeState {
    const validation = validateAlarmScan(runtime, scannedValue);
    if (!validation.isValid) throw new Error(validation.reason ?? "Invalid alarm scan.");

    const nextIndex = runtime.currentAlarmIndex + 1;
    if (nextIndex > runtime.followUpIntervals.length) {
        return { ...runtime, status: "completed", nextAlarmDueAt: null, lastScanAt: scannedAt };
    }

    return {
        ...runtime,
        status: "waiting",
        currentAlarmIndex: nextIndex,
        nextAlarmDueAt: addMinutes(scannedAt, runtime.followUpIntervals[nextIndex - 1]),
        lastScanAt: scannedAt,
    };
}
