import { isSharedQrPayload } from "../qr/sharedQrPayload";

export function validateActivationScan(scannedValue: string): {
    isValid: boolean;
    reason?: string;
} {
    return isSharedQrPayload(scannedValue)
        ? { isValid: true }
        : { isValid: false, reason: "That is not your Cursed Alarm QR code." };
}
