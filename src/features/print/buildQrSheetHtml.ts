import * as QRCode from "qrcode";
import { STEP_QR_PAYLOADS } from "../../data/defaultSteps";

export async function buildQrSheetHtml(): Promise<string> {
    const cards = await Promise.all(STEP_QR_PAYLOADS.map(async (payload, index) => {
        const svg = await QRCode.toString(payload, {
            type: "svg",
            width: 300,
            margin: 1,
            color: { dark: "#10213D", light: "#FFFFFF" },
        });
        return `<section><div class="number">QR ${index + 1}</div><div class="qr">${svg}</div></section>`;
    }));

    return `<!doctype html><html><head><meta charset="utf-8"><style>
      @page { size: A4; margin: 22px 32px; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Helvetica, Arial, sans-serif; color: #10213D; background: #fff; }
      header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #176BEB; padding-bottom: 10px; margin-bottom: 16px; }
      h1 { margin: 0; font-size: 20px; } header span { color: #61708A; font-size: 11px; }
      section { display: flex; align-items: center; justify-content: center; gap: 32px; min-height: 225px; border-bottom: 1px solid #DCE7F8; page-break-inside: avoid; }
      .number { width: 90px; color: #176BEB; font-size: 26px; font-weight: 700; }
      .qr svg { display: block; width: 205px; height: 205px; }
      footer { color: #61708A; text-align: center; font-size: 11px; margin-top: 14px; }
    </style></head><body>
      <header><h1>MoverUp alarm codes</h1><span>PRINT ALL THREE</span></header>
      ${cards.join("")}
      <footer>Place the codes in three different locations. You will scan them in number order.</footer>
    </body></html>`;
}
