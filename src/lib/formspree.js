import { uploadImage } from "./cloudinary.js";
import { saveOrder } from "./firebase.js";
import { sanitizeItem, sanitizeOrderFields } from "./validation.js";

/**
 * Order submission pipeline:
 *  1. Upload each optional logo / QR image to Cloudinary (unsigned preset).
 *  2. Persist the full multi-item order to Firestore.
 *  3. Return the Firestore order record.
 *
 * All strings are sanitized here again (defense in depth — the UI already
 * clamps inputs, and firestore.rules validate the final payload).
 * A failed upload is not fatal — the Cloudinary URL is left empty and the
 * customer can still send the file on WhatsApp.
 */
export async function submitOrderToFormspree({ order, quote, orderId }) {
  const cleanOrder = sanitizeOrderFields(order);
  const items = [];
  const uploads = [];

  for (const line of quote.lines) {
    const it = line.item;
    const [logoUrl, qrUrl] = await Promise.all([
      uploadImage(it.logoFile),
      uploadImage(it.qrFile),
    ]);
    items.push(sanitizeItem({ ...it, logoUrl, qrUrl }));
    if (logoUrl) uploads.push(logoUrl);
    if (qrUrl) uploads.push(qrUrl);
  }

  // Rebuild the quote with sanitized items + upload URLs attached.
  const enriched = {
    ...quote,
    lines: quote.lines.map((l, i) => ({ ...l, item: items[i] })),
  };

  const record = await saveOrder({
    orderId,
    order: cleanOrder,
    quote: enriched,
    uploads,
  });
  return { id: record, lines: enriched.lines, uploads };
}
