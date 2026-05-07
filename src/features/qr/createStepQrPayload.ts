import type { ParsedQrPayload } from '../../types/alarm';

type CreateQrPayloadArgs = Omit<ParsedQrPayload, 'version'>;

const PREFIX = 'moverup://step?data=';

export function createStepQrPayload(args: CreateQrPayloadArgs): string {
  const payload: ParsedQrPayload = {
    version: 1,
    routineId: args.routineId,
    stepId: args.stepId,
    stepIndex: args.stepIndex,
    qrLabel: args.qrLabel,
  };

  return `${PREFIX}${encodeURIComponent(JSON.stringify(payload))}`;
}

export function parseStepQrPayload(value: string): ParsedQrPayload {
  if (!value.startsWith(PREFIX)) {
    throw new Error('Invalid QR payload prefix.');
  }

  const encoded = value.slice(PREFIX.length);
  const parsed = JSON.parse(decodeURIComponent(encoded)) as ParsedQrPayload;

  if (parsed.version !== 1 || !parsed.routineId || !parsed.stepId) {
    throw new Error('Invalid QR payload body.');
  }

  return parsed;
}
