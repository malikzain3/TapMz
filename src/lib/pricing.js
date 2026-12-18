import {
  PRODUCTS,
  DELIVERY_OPTIONS,
  BRAND,
  PRICE_TABLE,
  PRICE_FLOOR,
  CUSTOM_CARD_BASE,
  DESK_STAND_PRICE,
  MARGINAL_STEP,
} from "../config/site.js";

/** Format a PKR amount with thousands separators. */
export function formatPKR(amount) {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${BRAND.currency} ${safe.toLocaleString("en-PK")}`;
}

/** Resolve a product by id. */
export function getProduct(productId) {
  return PRODUCTS.find((p) => p.id === productId) || null;
}

/** Resolve a delivery option by id. */
export function getDelivery(deliveryId) {
  return DELIVERY_OPTIONS.find((d) => d.id === deliveryId) || null;
}

/**
 * Compute the cards subtotal for a given quantity.
 * - Custom/blank cards: flat CUSTOM_CARD_BASE per card.
 * - Standard cards:
 *     qty 1 -> 750, qty 2 -> 1450 (explicit table).
 *     qty 3+ -> previous total + a marginal step that decreases with volume,
 *     while the effective per-card price is clamped to never fall below
 *     PRICE_FLOOR (Rs. 500).
 * Returns { subtotal, unitPrice }.
 */
export function computeCardsSubtotal(product, quantity) {
  const qty = Math.max(1, Number(quantity) || 1);

  if (product?.deskStand) {
    const subtotal = DESK_STAND_PRICE * qty;
    return { subtotal, unitPrice: DESK_STAND_PRICE };
  }

  if (product?.custom) {
    const subtotal = CUSTOM_CARD_BASE * qty;
    return { subtotal, unitPrice: CUSTOM_CARD_BASE };
  }

  // Start from the explicit table.
  let total = PRICE_TABLE[1];
  if (qty === 1) {
    total = PRICE_TABLE[1];
  } else {
    total = PRICE_TABLE[2]; // base for 2 cards
    for (let n = 3; n <= qty; n++) {
      // Marginal cost shrinks ~5% each extra card, but never below the floor.
      const decay = Math.max(0.55, 1 - (n - 2) * 0.05);
      const step = Math.max(PRICE_FLOOR, Math.round(MARGINAL_STEP * decay));
      total += step;
    }
  }

  const unitPrice = Math.round(total / qty);
  return { subtotal: total, unitPrice };
}


/** Price breakdown for a single cart line. */
export function computeLine(item) {
  const product = getProduct(item.productId);
  const quantity = Math.max(1, Number(item.quantity) || 1);
  const { subtotal, unitPrice } = computeCardsSubtotal(product, quantity);
  const singleRate = product?.deskStand
    ? DESK_STAND_PRICE
    : product?.custom
    ? CUSTOM_CARD_BASE
    : PRICE_TABLE[1];
  const savings = Math.max(0, singleRate * quantity - subtotal);
  return { item, product, quantity, unitPrice, subtotal, savings };
}

/**
 * Compute the full cart breakdown. Delivery / pickup is charged once per order.
 * Payment is always Cash on Delivery / Pay on Pickup.
 */
export function computeCartQuote(items, deliveryId) {
  const lines = items.map(computeLine);
  const delivery = getDelivery(deliveryId);
  const subtotal = lines.reduce((s, l) => s + l.subtotal, 0);
  const savings = lines.reduce((s, l) => s + l.savings, 0);
  const cardCount = lines.reduce((s, l) => s + l.quantity, 0);
  const deliveryPrice = lines.length && delivery ? delivery.price : 0;
  return {
    lines,
    delivery,
    cardCount,
    subtotal,
    savings,
    deliveryPrice,
    total: subtotal + deliveryPrice,
  };
}
