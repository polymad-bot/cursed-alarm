import * as QRCode from "qrcode";
import { SHARED_QR_PAYLOAD } from "../qr/sharedQrPayload";

export async function buildQrSheetHtml(): Promise<string> {
    const svg = await QRCode.toString(SHARED_QR_PAYLOAD, {
            type: "svg",
            width: 300,
            margin: 1,
            color: { dark: "#152734", light: "#FFFFFF" },
    });
    const cards = Array.from({ length: 4 }, () => `<section><div class="qr">${svg}</div><div class="cut">CUT OUT</div></section>`);

    return `<!doctype html><html><head><meta charset="utf-8"><style>
      @page { size: A4; margin: 22px 32px; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: "Segoe UI", Helvetica, Arial, sans-serif; color: #152734; background: #fff; }
      header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #1967D2; padding-bottom: 10px; margin-bottom: 16px; }
      h1 { margin: 0; font-size: 20px; } header span { color: #647785; font-size: 11px; }
      main { display: flex; flex-wrap: wrap; justify-content: space-between; }
      section { position: relative; display: flex; align-items: center; justify-content: center; width: calc(50% - 5px); min-height: 330px; border: 1px dashed #AFC5D3; border-radius: 12px; margin-bottom: 10px; page-break-inside: avoid; }
      .qr svg { display: block; width: 245px; height: 245px; }
      .cut { position: absolute; right: 12px; bottom: 10px; color: #647785; font-size: 9px; letter-spacing: 1px; }
      footer { color: #647785; text-align: center; font-size: 11px; line-height: 16px; margin: 8px auto 0; max-width: 680px; }
    </style></head><body>
      <header><h1>Your reusable Cursed Alarm QR</h1><span>4 IDENTICAL COPIES</span></header>
      <main>${cards.join("")}</main>
      <footer>Place the copies wherever they help you get moving (in your bathroom, kitchen, or garage). Keep at least one QR copy somewhere you can reach safely (in your wallet). Any printed copy works for every alarm.</footer>
    </body></html>`;
}
