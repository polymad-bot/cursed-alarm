import { parseStepQrPayload } from "../qr/createStepQrPayload";

type ValidateActivationScanArgs = {
    expectedStepIndex: number;
    scannedValue: string;
};

export function validateActivationScan(args: ValidateActivationScanArgs): {
    isValid: boolean;
    reason?: string;
} {
    try {
        const parsed = parseStepQrPayload(args.scannedValue);

        if (parsed.stepIndex !== args.expectedStepIndex) {
            return { isValid: false, reason: `Scan QR code ${args.expectedStepIndex + 1} — wrong code.` };
        }

        return { isValid: true };
    } catch (error) {
        return {
            isValid: false,
            reason: error instanceof Error ? error.message : "Failed to read QR payload.",
        };
    }
}
