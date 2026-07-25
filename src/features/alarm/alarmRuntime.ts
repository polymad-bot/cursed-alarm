import type { AlarmCheckpoint, AlarmRuntimeState } from "../../types/alarm";
import { parseStepQrPayload } from "../qr/createStepQrPayload";

function addMinutes(iso: string, minutes: number): string {
    return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function createAlarmRuntimeState(args: {
    routineId: string;
    checkpoints: [AlarmCheckpoint, AlarmCheckpoint, AlarmCheckpoint];
    startedAt: string;
    currentCheckpointIndex?: number;
}): AlarmRuntimeState {
    const currentCheckpointIndex = Math.min(2, Math.max(0, args.currentCheckpointIndex ?? 0));
    return {
        routineId: args.routineId,
        status: "ringing",
        startedAt: args.startedAt,
        currentCheckpointIndex,
        completedCheckpointIds: args.checkpoints.slice(0, currentCheckpointIndex).map((checkpoint) => checkpoint.id),
        nextAlarmDueAt: null,
        checkpoints: args.checkpoints,
        lastScanAt: null,
    };
}

export function validateAlarmScan(runtime: AlarmRuntimeState, scannedValue: string) {
    try {
        const parsed = parseStepQrPayload(scannedValue);
        if (parsed.stepIndex !== runtime.currentCheckpointIndex) {
            return { isValid: false, reason: `Scan QR ${runtime.currentCheckpointIndex + 1}.` };
        }
        return { isValid: true };
    } catch (error) {
        return { isValid: false, reason: error instanceof Error ? error.message : "Could not read that QR code." };
    }
}

export function advanceAlarm(runtime: AlarmRuntimeState, scannedValue: string, scannedAt: string): AlarmRuntimeState {
    const validation = validateAlarmScan(runtime, scannedValue);
    if (!validation.isValid) throw new Error(validation.reason ?? "Invalid alarm scan.");

    const current = runtime.checkpoints[runtime.currentCheckpointIndex];
    const completedCheckpointIds = [...runtime.completedCheckpointIds, current.id];
    const nextIndex = runtime.currentCheckpointIndex + 1;
    const next = runtime.checkpoints[nextIndex];
    if (!next) {
        return { ...runtime, status: "completed", completedCheckpointIds, nextAlarmDueAt: null, lastScanAt: scannedAt };
    }

    return {
        ...runtime,
        status: "waiting",
        currentCheckpointIndex: nextIndex,
        completedCheckpointIds,
        nextAlarmDueAt: addMinutes(scannedAt, next.intervalMinutes),
        lastScanAt: scannedAt,
    };
}
