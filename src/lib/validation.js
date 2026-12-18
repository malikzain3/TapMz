/**
 * Central input validation & sanitization for TapMz.
 * Used by the OrderBuilder, TrackOrder and (as defense in depth) by the
 * Firestore save path. Everything here is client-side; the authoritative
 * checks live in firestore.rules.
 */

export const LIMITS = {
  businessName: 60,
  contactName: 60,
  phone: 15, // digits (Pakistani 03XXXXXXXXX / international)
  destinationUrl: 250,
  wifi: 64,
  customText: 80,
  address: 200,
  city: 60,
  orderId: 20,
  search: 60,
};

/**
 * Strip control characters and cap length WITHOUT touching spaces or
 * trimming — safe to run on every keystroke (trailing spaces survive).
 */
export function liveClean(value, max = 250) {
  return String(value ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .slice(0, max);
}

/** Strip control characters, collapse whitespace, trim, and cap length. */
export function clean(value, max = 200) {
  return String(value ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Digits-only phone with optional leading +; 7-15 digits. */
export function isValidPhone(value) {
  const trimmed = String(value || "").trim();
  if (!/^\+?[0-9][0-9\s-]{5,17}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= LIMITS.phone;
}

/**
 * Validate a destination link. Allows:
 *  - http:// and https:// URLs
 *  - mailto: and tel: links
 *  - plain social handles (e.g. "@cafe.aroma", "cafe_aroma")
 * Blocks javascript:, data:, vbscript:, file:, and anything with
 * quotes/angle brackets before the protocol check.
 */
const SAFE_PROTOCOLS = ["https:", "http:", "mailto:", "tel:"];

export function checkDestinationUrl(raw) {
  const value = clean(raw, LIMITS.destinationUrl);
  if (!value) return { ok: false, value, reason: "This field is required." };
  if (/[<>"']/.test(value))
    return { ok: false, value, reason: "Link contains invalid characters." };

  // Scheme check (case-insensitive, allows leading whitespace already trimmed).
  const scheme = value.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme) {
    const proto = scheme[1].toLowerCase() + ":";
    if (!SAFE_PROTOCOLS.includes(proto)) {
      return {
        ok: false,
        value,
        reason: "Only http, https, mailto or tel links are allowed.",
      };
    }
    if (proto === "http:" || proto === "https:") {
      try {
        const u = new URL(value);
        if (!/^https?:$/.test(u.protocol))
          return { ok: false, value, reason: "Invalid URL." };
        if (u.username || u.password)
          return { ok: false, value, reason: "Credentials in URLs are not allowed." };
      } catch {
        return { ok: false, value, reason: "That URL looks malformed." };
      }
    }
    return { ok: true, value };
  }

  // No scheme: plain handle / SSID / short text (e.g. "@handle", "CafeAroma").
  // Scheme payloads were already rejected above; anything else is inert text.
  return { ok: true, value };
}

/** Sanitize one customization item before it is committed/saved. */
export function sanitizeItem(item) {
  return {
    ...item,
    businessName: clean(item.businessName, LIMITS.businessName),
    destinationUrl: clean(item.destinationUrl, LIMITS.destinationUrl),
    wifiPassword: clean(item.wifiPassword, LIMITS.wifi),
    customText: clean(item.customText, LIMITS.customText),
  };
}

/** Sanitize the order-level customer fields. */
export function sanitizeOrderFields(order) {
  return {
    ...order,
    contactName: clean(order.contactName, LIMITS.contactName),
    contactPhone: clean(order.contactPhone, LIMITS.phone + 2),
    address: clean(order.address, LIMITS.address),
    city: clean(order.city, LIMITS.city),
  };
}

/** Order cooldown helpers (anti double-submit / spam). */
const COOLDOWN_MS = 60 * 1000;
const COOLDOWN_KEY = "tapmz:lastOrderAt";

export function orderCooldownRemaining() {
  const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
  if (!last) return 0;
  return Math.max(0, COOLDOWN_MS - (Date.now() - last));
}

export function markOrderSubmitted() {
  localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
}
