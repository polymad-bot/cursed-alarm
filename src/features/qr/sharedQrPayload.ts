export const SHARED_QR_PAYLOAD = "MR:1";

export function isSharedQrPayload(value: string): boolean {
    return value.trim() === SHARED_QR_PAYLOAD;
}
