import type { ParsedQrPayload } from "../../types/alarm";

// Simple format: MR:<stepNumber> where stepNumber is 1-indexed.
// Short string → small QR code → reliable scanning.
export function createStepQrPayload(stepIndex: number): string {
    if (stepIndex < 0 || stepIndex >= 3) {
        throw new Error("MoverUp supports exactly 3 fixed QR payloads in this version.");
    }

    return `MR:${stepIndex + 1}`;
}

export function parseStepQrPayload(value: string): ParsedQrPayload {
    const match = value.trim().match(/^MR:([1-3])$/);
    if (!match) throw new Error("Not a valid MoverUp QR code.");
    return { stepIndex: parseInt(match[1], 10) - 1 };
}
