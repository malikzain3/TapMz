import { WHATSAPP_NUMBER, BRAND, PAYMENT_LABEL } from "../config/site.js";
import { formatPKR } from "./pricing.js";
import { formatDestination } from "./order.js";

/**
 * Build a clean, human-readable WhatsApp message for a multi-item order.
 * `order` holds contact + delivery fields; `quote.lines` holds the cart lines.
 */
export function buildWhatsAppMessage({ order, quote, orderId }) {
  const L = [];

  L.push(`🟦 *NEW ${BRAND.name.toUpperCase()} ORDER* 🟦`);
  if (orderId) L.push(`*Order ID:* ${orderId}`);
  L.push("");

  quote.lines.forEach((line, i) => {
    const it = line.item;
    L.push(`*— Item ${i + 1}: ${line.product ? line.product.name : "Card"} —*`);
    L.push(`• Business / Profile: ${it.businessName || "—"}`);    L.push(`• Destination: ${formatDestination(it) || "—"}`);
    if (it.customText) L.push(`• Custom Text: ${it.customText}`);
    L.push(
      `• Company Logo: ${
        it.logoUrl
          ? it.logoUrl
          : it.logoName
          ? `${it.logoName} (sending separately)`
          : "None"
      }`
    );
    L.push(
      `• QR Code: ${
        it.qrUrl
          ? it.qrUrl
          : it.qrName
          ? `${it.qrName} (sending separately)`
          : "None"
      }`
    );
    L.push(`• Quantity: ${line.quantity} × ${formatPKR(line.unitPrice)}`);
    L.push(`• Line Total: ${formatPKR(line.subtotal)}`);
    L.push("");
  });

  L.push("*— Delivery —*");
  L.push(`• Method: ${quote.delivery ? quote.delivery.name : "—"}`);
  if (order.contactName) L.push(`• Name: ${order.contactName}`);
  if (order.contactPhone) L.push(`• Phone: ${order.contactPhone}`);
  if (order.address) L.push(`• Address: ${order.address}`);
  if (order.city) L.push(`• City: ${order.city}`);
  L.push("");

  L.push("*— Payment —*");
  L.push(`• Subtotal: ${formatPKR(quote.subtotal)}`);
  if (quote.savings > 0) L.push(`• Bulk Savings: ${formatPKR(quote.savings)}`);
  L.push(
    `• Delivery / Pickup: ${
      quote.deliveryPrice === 0 ? "Free" : formatPKR(quote.deliveryPrice)
    }`
  );
  L.push(`• Total: ${formatPKR(quote.total)}`);
  L.push(`• Method: ${PAYMENT_LABEL}`);
  L.push("");
  L.push("_Sent from the TapMz order builder._");

  return L.join("\n");
}

/** Open WhatsApp (app or web) with a pre-filled message to the founder. */
export function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    message
  )}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
