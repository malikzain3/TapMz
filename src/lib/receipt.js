import { formatPKR } from "./pricing.js";
import { orderDate, formatDestination } from "./order.js";
import {
  BRAND,
  PHONE_DISPLAY,
  LOGO_SRC,
  PAYMENT_LABEL,
} from "../config/site.js";

/** Escape user-provided text for safe HTML injection. */
function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Build a fully self-contained, print-ready HTML document for the receipt.
 * Lists every cart item with its thumbnail, then the price breakdown.
 */
export function buildReceiptHTML({ order, quote, orderId }) {
  const origin = window.location.origin;
  const logoUrl = `${origin}${LOGO_SRC}`;

  const items = quote.lines
    .map((line, i) => {
      const it = line.item;
      const thumb = line.product?.preview?.front
        ? `<img class="thumb" src="${esc(origin + line.product.preview.front)}" alt="" />`
        : "";
      return `<div class="item">${thumb}<div class="info">
        <div class="iname">${i + 1}. ${esc(line.product?.name || "Card")} &times; ${line.quantity}</div>
        <div class="isub">${esc(it.businessName || "—")}</div>
        ${it.destinationUrl ? `<div class="isub">${esc(formatDestination(it))}</div>` : ""}
        ${it.customText ? `<div class="isub">"${esc(it.customText)}"</div>` : ""}
        <div class="isub">Logo: ${esc(it.logoName || "Not uploaded")} &bull; QR: ${esc(it.qrName || "Not uploaded")}</div>
      </div><div class="iprice">${formatPKR(line.subtotal)}</div></div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(BRAND.name)} Receipt ${esc(orderId || "")}</title>
<style>
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: Inter, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    margin: 0; background: #f4f5f7; color: #0b0b0b; padding: 24px;
  }
  .sheet {
    max-width: 480px; margin: 0 auto; background: #fff; border-radius: 16px;
    padding: 28px; box-shadow: 0 10px 40px -12px rgba(0,0,0,.25); border: 1px solid #ececef;
  }
  .head { display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #eee; padding-bottom:16px; }
  .head img { height: 52px; width:auto; object-fit: contain; }
  .oid-label { font-size: 10px; text-transform: uppercase; letter-spacing: .12em; color:#8a8a8f; text-align:right; }
  .oid { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 800; font-size: 16px; color:#0a66c2; text-align:right; }
  .meta { display:flex; justify-content:space-between; font-size:12px; color:#8a8a8f; margin-top:8px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing:.1em; color:#8a8a8f; margin: 20px 0 8px; }
  .box { border:1px solid #ededf0; border-radius:10px; padding:12px 14px; }
  .box .name { font-weight:700; }
  .box .sub { color:#5c5c63; font-size:13px; margin-top:2px; }
  table { width:100%; border-collapse: collapse; font-size:13px; }
  td { padding:5px 0; vertical-align: top; }
  .totals .label { color:#5c5c63; }
  .totals .amt { text-align:right; font-weight:600; }
  .grand td { font-weight:800; font-size:15px; border-top:1px solid #eee; padding-top:10px; }
  .item { display:flex; gap:12px; align-items:flex-start; padding:10px 0; border-bottom:1px solid #f0f0f2; }
  .thumb { width:64px; height:auto; border-radius:6px; border:1px solid #ececef; }
  .info { flex:1; min-width:0; }
  .iname { font-weight:700; font-size:13px; }
  .isub { color:#5c5c63; font-size:12px; word-break:break-word; }
  .iprice { font-weight:700; font-size:13px; white-space:nowrap; }
  .status { margin-top:18px; border:1px solid #cfe3f7; background:#f1f8ff; border-radius:10px; padding:12px 14px; }
  .status .t { font-weight:700; color:#0a66c2; font-size:13px; }
  .status .d { font-size:12px; color:#6b6b70; margin-top:4px; }
  .foot { margin-top:20px; text-align:center; font-size:11px; color:#9a9aa0; }
  @media print {
    body { background:#fff; padding:0; }
    .sheet { box-shadow:none; border:none; max-width:none; border-radius:0; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <img src="${esc(logoUrl)}" alt="${esc(BRAND.name)} logo" />
      <div>
        <div class="oid-label">Order ID</div>
        <div class="oid">${esc(orderId || "—")}</div>
      </div>
    </div>
    <div class="meta">
      <span>Date: ${esc(orderDate())}</span>
      <span>${esc(BRAND.name)} &bull; Islamabad, PK</span>
    </div>

    <h2>Customer</h2>
    <div class="box">
      <div class="name">${esc(order.contactName || "—")}</div>
      <div class="sub">${esc(order.contactPhone || "—")}</div>
      ${
        order.address
          ? `<div class="sub">${esc(order.address)}${
              order.city ? `, ${esc(order.city)}` : ""
            }</div>`
          : ""
      }
      <div class="sub">Delivery: ${esc(quote.delivery?.name || "—")}</div>
    </div>

    <h2>Items</h2>
    ${items}

    <h2>Summary</h2>
    <table class="totals">
      <tr><td class="label">Subtotal</td><td class="amt">${formatPKR(
        quote.subtotal
      )}</td></tr>
      ${
        quote.savings > 0
          ? `<tr><td class="label">Bulk savings (included)</td><td class="amt">${formatPKR(
              quote.savings
            )}</td></tr>`
          : ""
      }
      <tr><td class="label">Delivery / Pickup</td><td class="amt">${
        quote.deliveryPrice === 0 ? "Free" : formatPKR(quote.deliveryPrice)
      }</td></tr>
      <tr class="grand"><td>Total</td><td class="amt">${formatPKR(
        quote.total
      )}</td></tr>
    </table>

    <div class="status">
      <div class="t">Payment: ${esc(PAYMENT_LABEL)}</div>
      <div class="d">Pay when you receive or collect your order. Our team will confirm it on WhatsApp.</div>
    </div>

    <div class="foot">
      Thank you for choosing ${esc(BRAND.name)}. &bull; Support: ${esc(
    PHONE_DISPLAY
  )}
    </div>
  </div>
</body>
</html>`;
}

/**
 * Print the receipt reliably via a hidden iframe.
 * Waits for the iframe document (including images) to load before print().
 */
export function printReceipt(html) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  };

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch {
      /* ignore */
    } finally {
      cleanup();
    }
  };

  const img = doc.querySelector("img");
  if (img && !img.complete) {
    img.addEventListener("load", triggerPrint, { once: true });
    img.addEventListener("error", triggerPrint, { once: true });
    setTimeout(triggerPrint, 1200);
  } else {
    setTimeout(triggerPrint, 250);
  }
}
