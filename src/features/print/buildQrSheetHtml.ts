import * as QRCode from "qrcode";

import type { AlarmStep } from "../../types/alarm";
import { STEP_QR_PAYLOADS } from "../../data/defaultSteps";

type BuildQrSheetHtmlArgs = {
    routineName: string;
    steps: AlarmStep[];
};

export async function buildQrSheetHtml(args: BuildQrSheetHtmlArgs): Promise<string> {
    const cards = await Promise.all(
        args.steps.slice(0, 3).map(async (step, index) => {
            const payload = STEP_QR_PAYLOADS[index as 0 | 1 | 2];
            // toString with type:'svg' is pure JS — no canvas, works in React Native
            const svgString = await QRCode.toString(payload, {
                type: "svg",
                width: 260,
                margin: 1,
                color: { dark: "#000000", light: "#FFFFFF" },
            });

            const delay =
                step.delaySeconds === 0
                    ? "Scan immediately when alarm rings"
                    : `Alarm re-rings ${step.delaySeconds}s after this scan`;

            return `
        <div class="card">
          <div class="step-label">Step ${index + 1}</div>
          <div class="qr-wrap">${svgString}</div>
          <div class="delay">${escapeHtml(delay)}</div>
        </div>`;
        }),
    );

    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
    @page { size: A4; margin: 24px 32px; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, Helvetica, Arial, sans-serif;
        background: #ffffff;
        color: #000000;
        
      }
      .sheet-title {
        font-size: 13px;
        font-weight: 700;
        text-align: center;
        letter-spacing: 1px;
        text-transform: uppercase;
        margin-bottom: 20px;
        color: #555;
      }
      .card {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-bottom: 28px;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .step-label {
        font-size: 17px;
        font-weight: 800;
        margin-bottom: 4px;
      }
      .step-title {
        font-size: 13px;
        color: #555;
        margin-bottom: 10px;
      }
      .qr-wrap svg {
        width: 220px;
        height: 220px;
        display: block;
      }
      .delay {
        font-size: 11px;
        color: #888;
        margin-top: 2px;
      }
      hr { border: none; border-top: 1px solid #eee; margin: 4px 0 24px; }
      footer {
        margin-top: 16px;
        font-size: 11px;
        color: #888;
        text-align: center;
      }
    </style>
  </head>
  <body>
    <div class="sheet-title">MoverUp Alarm — ${escapeHtml(args.routineName)}</div>
    ${cards.join("<hr />")}
    <footer>Tape these QR codes around the house, e.g. bathroom door, fridge.</footer>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
