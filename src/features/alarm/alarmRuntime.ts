import type { AlarmRuntimeState, AlarmStep } from "../../types/alarm";
import { parseStepQrPayload } from "../qr/createStepQrPayload";

function addSeconds(iso: string, seconds: number): string {
    return new Date(new Date(iso).getTime() + seconds * 1000).toISOString();
}

export function createAlarmRuntimeState(args: {
    routineId: string;
    steps: AlarmStep[];
    startedAt: string;
}): AlarmRuntimeState {
    return {
        routineId: args.routineId,
        status: "ringing",
        startedAt: args.startedAt,
        currentStepIndex: 0,
        completedStepIds: [],
        nextStepDueAt: args.steps[1] ? addSeconds(args.startedAt, args.steps[1].delaySeconds) : null,
        steps: args.steps,
        lastScanAt: null,
    };
}

export function validateAlarmScan(
    runtime: AlarmRuntimeState,
    scannedValue: string,
): {
    isValid: boolean;
    reason?: string;
} {
    try {
        const parsed = parseStepQrPayload(scannedValue);
        const expectedStep = runtime.steps[runtime.currentStepIndex];

        if (!expectedStep) {
            return { isValid: false, reason: "Alarm has no active step." };
        }

        if (parsed.stepIndex !== runtime.currentStepIndex) {
            return { isValid: false, reason: `Expected ${expectedStep.title} QR code.` };
        }

        return { isValid: true };
    } catch (error) {
        return {
            isValid: false,
            reason: error instanceof Error ? error.message : "Failed to read QR payload.",
        };
    }
}

export function advanceAlarm(runtime: AlarmRuntimeState, scannedValue: string, scannedAt: string): AlarmRuntimeState {
    const validation = validateAlarmScan(runtime, scannedValue);

    if (!validation.isValid) {
        throw new Error(validation.reason ?? "Invalid alarm scan.");
    }

    const currentStep = runtime.steps[runtime.currentStepIndex];
    const completedStepIds = [...runtime.completedStepIds, currentStep.id];
    const nextIndex = runtime.currentStepIndex + 1;
    const nextStep = runtime.steps[nextIndex];

    if (!nextStep) {
        return {
            ...runtime,
            status: "completed",
            completedStepIds,
            currentStepIndex: runtime.currentStepIndex,
            nextStepDueAt: null,
            lastScanAt: scannedAt,
        };
    }

    return {
        ...runtime,
        status: "waiting",
        currentStepIndex: nextIndex,
        completedStepIds,
        nextStepDueAt: addSeconds(runtime.startedAt, nextStep.delaySeconds),
        lastScanAt: scannedAt,
    };
}
