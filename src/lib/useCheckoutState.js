import { useCallback, useMemo, useState } from "react";
import { PRODUCTS, DELIVERY_OPTIONS } from "../config/site.js";
import { LIMITS, checkDestinationUrl, isValidPhone } from "./validation.js";

/**
 * Wizard + cart state. Lives in <App /> (not in the page component) so it
 * survives navigating between the shop and the customize/checkout views.
 * It is cleared only on a full page reload or after an order is submitted.
 */

let counter = 0;
const newId = () => `item-${Date.now()}-${++counter}`;

export const makeDraft = (productId) => ({
  id: newId(),
  productId: productId || PRODUCTS[0].id,
  businessName: "",
  destinationUrl: "",
  wifiPassword: "",
  customText: "",
  quantity: 1,
  logoName: "",
  logoFile: null,
  logoPreview: "",
  qrName: "",
  qrFile: null,
  qrPreview: "",
});

const makeInitial = () => ({
  items: [], // committed cart lines
  draft: makeDraft(), // the card currently being customized
  deliveryId: DELIVERY_OPTIONS[0].id,
  contactName: "",
  contactPhone: "",
  address: "",
  city: "",
  step: 1,
  maxStep: 1,
});

/** Per-field validity of the Step 2 required inputs. */
export function draftErrors(d) {
  const wifi = Boolean(PRODUCTS.find((p) => p.id === d.productId)?.wifi);
  const urlCheck = checkDestinationUrl(d.destinationUrl);
  return {
    businessName: !d.businessName.trim(),
    destinationUrl: !urlCheck.ok,
    destinationReason: urlCheck.reason,
    wifiPassword: wifi && !d.wifiPassword.trim(),
  };
}

export const isDraftValid = (d) => !Object.values(draftErrors(d)).some(Boolean);

/** Insert or replace the draft inside the cart (only if it is valid). */
function commitDraft(s) {
  if (!isDraftValid(s.draft)) return s.items;
  const exists = s.items.some((i) => i.id === s.draft.id);
  return exists
    ? s.items.map((i) => (i.id === s.draft.id ? s.draft : i))
    : [...s.items, s.draft];
}

function revoke(item) {
  if (item.logoPreview) URL.revokeObjectURL(item.logoPreview);
  if (item.qrPreview) URL.revokeObjectURL(item.qrPreview);
}

export function useCheckoutState() {
  const [state, setState] = useState(makeInitial);

  const patchDraft = useCallback(
    (patch) => setState((s) => ({ ...s, draft: { ...s.draft, ...patch } })),
    []
  );

  const patchOrder = useCallback(
    (patch) => setState((s) => ({ ...s, ...patch })),
    []
  );

  const setProduct = useCallback(
    (productId) =>
      setState((s) =>
        s.draft.productId === productId
          ? s
          : { ...s, draft: { ...s.draft, productId, wifiPassword: "" } }
      ),
    []
  );

  /** Move to a step. Going to checkout commits the current card to the cart. */
  const goToStep = useCallback((step, { advance = false } = {}) => {
    setState((s) => {
      const allowed = advance || step <= s.maxStep;
      if (!allowed) return s;
      const items = step >= 4 ? commitDraft(s) : s.items;
      return { ...s, items, step, maxStep: Math.max(s.maxStep, step) };
    });
  }, []);

  /** Add the current card to the cart and start a fresh card at step 1. */
  const addAnother = useCallback(() => {
    setState((s) => ({
      ...s,
      items: commitDraft(s),
      draft: makeDraft(),
      step: 1,
    }));
  }, []);

  /** Load a cart line back into the editor. */
  const editItem = useCallback((id) => {
    setState((s) => {
      const items = commitDraft(s);
      const target = items.find((i) => i.id === id);
      if (!target) return s;
      return { ...s, items, draft: target, step: 2 };
    });
  }, []);

  const removeItem = useCallback((id) => {
    setState((s) => {
      const removed = s.items.find((i) => i.id === id);
      if (removed) revoke(removed);
      const items = s.items.filter((i) => i.id !== id);
      const draft = s.draft.id === id ? makeDraft() : s.draft;
      return { ...s, items, draft };
    });
  }, []);

  const setItemQuantity = useCallback((id, quantity) => {
    const q = Math.max(1, Math.min(9999, Number(quantity) || 1));
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.id === id ? { ...i, quantity: q } : i)),
      draft: s.draft.id === id ? { ...s.draft, quantity: q } : s.draft,
    }));
  }, []);

  const reset = useCallback(() => {
    setState((s) => {
      [...s.items, s.draft].forEach(revoke);
      return makeInitial();
    });
  }, []);

  /** Cart as shown in the summary: committed lines plus the live draft. */
  const cartItems = useMemo(() => {
    const inCart = state.items.some((i) => i.id === state.draft.id);
    if (state.step >= 4) return state.items;
    if (inCart)
      return state.items.map((i) => (i.id === state.draft.id ? state.draft : i));
    // Show the card being configured immediately, even before it is named.
    return [...state.items, state.draft];
  }, [state.items, state.draft, state.step]);

  return {
    state,
    cartItems,
    patchDraft,
    patchOrder,
    setProduct,
    goToStep,
    addAnother,
    editItem,
    removeItem,
    setItemQuantity,
    reset,
  };
}
