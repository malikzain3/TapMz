/**
 * Order helpers — unique order ID generation + shared formatting.
 */

/** Generate a unique, human-friendly order ID like "#TMZ-8492". */
export function generateOrderId() {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `#TMZ-${n}`;
}

/** Destination text for an item; Wi-Fi cards combine SSID + password. */
export function formatDestination(item) {
  if (item.wifiPassword) {
    return `SSID: ${item.destinationUrl} | Password: ${item.wifiPassword}`;
  }
  return item.destinationUrl || "";
}

/** Short readable date for receipts. */
export function orderDate(d = new Date()) {
  return d.toLocaleDateString("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
