import * as QRCode from 'qrcode';

import type { AlarmStep } from '../../types/alarm';
import { createStepQrPayload } from '../qr/createStepQrPayload';

type BuildQrSheetHtmlArgs = {
  routineName: string;
  routineId: string;
  steps: AlarmStep[];
};

export async function buildQrSheetHtml(args: BuildQrSheetHtmlArgs): Promise<string> {
  const cards = await Promise.all(
    args.steps.slice(0, 6).map(async (step, index) => {
      const payload = createStepQrPayload({
        routineId: args.routineId,
        stepId: step.id,
        stepIndex: index,
        qrLabel: step.qrLabel,
      });

      const dataUrl = await QRCode.toDataURL(payload, {
        margin: 1,
        width: 240,
        color: { dark: '#111827', light: '#ffffff' },
      });

      return `
        <div class="card">
          <div class="emoji">${escapeHtml(step.emoji)}</div>
          <div class="title">${escapeHtml(step.title)}</div>
          <div class="meta">Scan after ${formatDelay(step.delaySeconds)}</div>
          <div class="meta">Label: ${escapeHtml(step.qrLabel)}</div>
          <img src="${dataUrl}" alt="${escapeHtml(step.title)} QR code" />
          <div class="payload">${escapeHtml(payload)}</div>
        </div>
      `;
    }),
  );

  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
          h1 { margin: 0 0 8px; }
          p { margin: 0 0 18px; color: #4b5563; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
          .card { border: 1px solid #d1d5db; border-radius: 16px; padding: 16px; break-inside: avoid; }
          .emoji { font-size: 28px; }
          .title { font-weight: 700; font-size: 18px; margin-top: 8px; }
          .meta { color: #4b5563; font-size: 12px; margin-top: 4px; }
          img { width: 100%; margin-top: 12px; }
          .payload { margin-top: 8px; font-size: 10px; word-break: break-all; color: #6b7280; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(args.routineName)}</h1>
        <p>Print and tape each QR code where you will physically go during the alarm routine.</p>
        <div class="grid">${cards.join('')}</div>
      </body>
    </html>
  `;
}

function formatDelay(delaySeconds: number): string {
  if (delaySeconds <= 0) {
    return 'alarm start';
  }

  const minutes = Math.floor(delaySeconds / 60);
  const seconds = delaySeconds % 60;

  if (minutes > 0 && seconds > 0) {
    return `${minutes}m ${seconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

  return `${seconds}s`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
