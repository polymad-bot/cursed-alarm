import { parseStepQrPayload } from '../qr/createStepQrPayload';

type ValidateActivationScanArgs = {
  expectedRoutineId: string;
  expectedStepId: string;
  scannedValue: string;
};

export function validateActivationScan(args: ValidateActivationScanArgs): {
  isValid: boolean;
  reason?: string;
} {
  try {
    const parsed = parseStepQrPayload(args.scannedValue);

    if (parsed.routineId !== args.expectedRoutineId) {
      return { isValid: false, reason: 'Scanned QR belongs to a different routine.' };
    }

    if (parsed.stepId !== args.expectedStepId) {
      return { isValid: false, reason: 'Scanned QR is not the activation step.' };
    }

    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      reason: error instanceof Error ? error.message : 'Failed to read QR payload.',
    };
  }
}
