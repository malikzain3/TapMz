import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Home,
  Building2,
  Truck,
  Crown,
  Minus,
  Plus,
  Tag,
  ShoppingBag,
  CheckCircle2,
  Check,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
  Banknote,
  Loader2,
  MessageCircle,
  Pencil,
  Trash2,
  PlusCircle,
} from "lucide-react";
import Logo from "./Logo.jsx";
import ReceiptModal from "./ReceiptModal.jsx";
import {
  PRODUCTS,
  DELIVERY_OPTIONS,
  QUICK_QUANTITIES,
  QUALITY_HIGHLIGHTS,
  PAYMENT_LABEL,
} from "../config/site.js";
import { computeCartQuote, formatPKR, getProduct } from "../lib/pricing.js";
import { generateOrderId } from "../lib/order.js";
import { submitOrderToFormspree } from "../lib/formspree.js";
import { buildWhatsAppMessage, openWhatsApp } from "../lib/whatsapp.js";
import { navigate } from "../lib/router.js";
import { draftErrors, isDraftValid } from "../lib/useCheckoutState.js";
import {
  liveClean,
  LIMITS,
  isValidPhone,
  orderCooldownRemaining,
  markOrderSubmitted,
} from "../lib/validation.js";
import { validateImageFile } from "../lib/cloudinary.js";

const DELIVERY_ICONS = {
  home: Home,
  building: Building2,
  truck: Truck,
  crown: Crown,
};

const STEPS = [
  { n: 1, label: "Card Type" },
  { n: 2, label: "Your Details" },
  { n: 3, label: "Quantity & Delivery" },
  { n: 4, label: "Checkout" },
];

export default function OrderBuilder({ preselect, checkout }) {
  const {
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
  } = checkout;
  const { draft, step, deliveryId } = state;

  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState(null); // snapshot shown after success
  const [honeypot, setHoneypot] = useState(""); // bots fill hidden fields
  const [uploadError, setUploadError] = useState("");

  const logoRef = useRef(null);
  const qrRef = useRef(null);

  const quote = useMemo(
    () => computeCartQuote(cartItems, deliveryId),
    [cartItems, deliveryId]
  );
  const activeProduct = getProduct(draft.productId);
  const selectedDelivery = quote.delivery;
  const needsAddress =
    selectedDelivery && !selectedDelivery.id.startsWith("pickup");

  // Apply a product preselected via the URL (e.g. #/customize?card=...).
  useEffect(() => {
    if (preselect) setProduct(preselect);
  }, [preselect, setProduct]);

  // Scroll to the top whenever the step changes.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const errors = {
    ...draftErrors(draft),
    contactName: !clean(state.contactName, LIMITS.contactName),
    contactPhone: !isValidPhone(state.contactPhone),
    address: Boolean(needsAddress) && !state.address.trim(),
    city: Boolean(needsAddress) && !state.city.trim(),
  };
  const draftInvalid = !isDraftValid(draft);
  const checkoutValid =
    cartItems.length > 0 &&
    !errors.contactName &&
    !errors.contactPhone &&
    !errors.address &&
    !errors.city;

  const errClass = (key) =>
    showErrors && errors[key] ? "!border-red-500/60 focus:!ring-red-500/20" : "";

  /* ---------- uploads (validated before Cloudinary) ---------- */
  const handleFile = (kind) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.ok) {
      setUploadError(check.reason);
      e.target.value = "";
      return;
    }
    setUploadError("");
    const prev = draft[`${kind}Preview`];
    if (prev) URL.revokeObjectURL(prev);
    patchDraft({
      [`${kind}Name`]: file.name,
      [`${kind}File`]: file,
      [`${kind}Preview`]: URL.createObjectURL(file),
    });
  };
  const clearFile = (kind, ref) => () => {
    const prev = draft[`${kind}Preview`];
    if (prev) URL.revokeObjectURL(prev);
    patchDraft({
      [`${kind}Name`]: "",
      [`${kind}File`]: null,
      [`${kind}Preview`]: "",
    });
    if (ref.current) ref.current.value = "";
  };

  const setQuantity = (q) =>
    patchDraft({ quantity: Math.max(1, Math.min(9999, q)) });

  /* ---------- navigation ---------- */
  const next = () => {
    if (step === 2 && draftInvalid) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    goToStep(step + 1, { advance: true });
  };
  const back = () => {
    setShowErrors(false);
    goToStep(step - 1);
  };

  const handleAddAnother = () => {
    if (draftInvalid) {
      setShowErrors(true);
      goToStep(2, { advance: true });
      return;
    }
    setShowErrors(false);
    addAnother();
  };

  const handleProceed = () => {
    if (draftInvalid && state.items.length === 0) {
      setShowErrors(true);
      goToStep(2, { advance: true });
      return;
    }
    setShowErrors(false);
    goToStep(4, { advance: true });
  };

  /* ---------- submit ---------- */
  const orderPayload = () => ({
    contactName: state.contactName,
    contactPhone: state.contactPhone,
    address: needsAddress ? state.address : "",
    city: needsAddress ? state.city : "",
  });

  const validateCheckout = () => {
    setShowErrors(true);
    if (!checkoutValid) {
      setTimeout(() => {
        const first = document.querySelector("[data-error='true']");
        if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 0);
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (!validateCheckout()) return;

    // Honeypot: real users never see or fill this field.
    if (honeypot.trim()) {
      setSubmitError(
        "Something went wrong. Please try again or use WhatsApp."
      );
      return;
    }

    // Anti-spam cooldown: one submission per 60 seconds per browser.
    const cooldown = orderCooldownRemaining();
    if (cooldown > 0) {
      setSubmitError(
        `Please wait ${Math.ceil(cooldown / 1000)}s before placing another order.`
      );
      return;
    }

    setSubmitError("");
    setSubmitting(true);
    const orderId = generateOrderId();
    const order = orderPayload();
    try {
      // Uploads images to Cloudinary, saves the order to Firestore.
      await submitOrderToFormspree({ order, quote, orderId });
      markOrderSubmitted();
      // Snapshot for the receipt, then clear everything.
      setReceipt({ order, quote, orderId });
      reset();
    } catch (err) {
      setSubmitError(
        err?.message || "Something went wrong. Please try again or use WhatsApp."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsApp = () => {
    if (!validateCheckout()) return;
    openWhatsApp(buildWhatsAppMessage({ order: orderPayload(), quote }));
  };

  const handleReceiptClose = () => {
    setReceipt(null);
    navigate("home");
  };

  const summary = (
    <OrderSummary
      quote={quote}
      step={step}
      onQty={setItemQuantity}
      onEdit={editItem}
      onRemove={removeItem}
      draftId={draft.id}
      editable
    />
  );

  return (
    <div className="min-h-screen bg-matte pb-20">
      <CheckoutBar />

      <div className="container-tapmz pt-6 sm:pt-8">
        <StepProgress
          step={step}
          maxStep={state.maxStep}
          onGo={(n) => {
            // Block jumping past Step 2 until the required fields are filled.
            if (
              n >= 3 &&
              step < n &&
              draftInvalid &&
              !(n === 4 && state.items.length > 0)
            ) {
              setShowErrors(true);
              goToStep(2, { advance: true });
              return;
            }
            setShowErrors(false);
            goToStep(n);
          }}
        />

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
          {/* LEFT: active step */}
          <div key={step} className="animate-fade-in">
            <div className="rounded-3xl border border-white/10 bg-matte-800/60 p-5 sm:p-8">
              {step === 1 && (
                <StepCardType
                  value={draft.productId}
                  onSelect={(id) =>
                    patchDraft(
                      id === draft.productId
                        ? {}
                        : { productId: id, wifiPassword: "" }
                    )
                  }
                />
              )}

              {step === 2 && (
                <StepDetails
                  draft={draft}
                  product={activeProduct}
                  patchDraft={patchDraft}
                  showErrors={showErrors}
                  errors={errors}
                  errClass={errClass}
                  honeypot={honeypot}
                  setHoneypot={setHoneypot}
                  uploadError={uploadError}
                  logoRef={logoRef}
                  qrRef={qrRef}
                  onLogo={handleFile("logo")}
                  onQr={handleFile("qr")}
                  onClearLogo={clearFile("logo", logoRef)}
                  onClearQr={clearFile("qr", qrRef)}
                />
              )}

              {step === 3 && (
                <StepQuantityDelivery
                  draft={draft}
                  setQuantity={setQuantity}
                  deliveryId={deliveryId}
                  setDelivery={(id) => patchOrder({ deliveryId: id })}
                  quote={quote}
                  draftId={draft.id}
                />
              )}

              {step === 4 && (
                <StepCheckout
                  state={state}
                  patchOrder={patchOrder}
                  needsAddress={needsAddress}
                  showErrors={showErrors}
                  errors={errors}
                  errClass={errClass}
                  quote={quote}
                  onAddAnother={addAnother}
                />
              )}

              {/* Navigation */}
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                {step > 1 ? (
                  <button type="button" onClick={back} className="btn-ghost">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                ) : (
                  <span />
                )}

                {step < 3 && (
                  <button type="button" onClick={next} className="btn-primary">
                    Next Step
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                {step === 3 && (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleAddAnother}
                      className="btn-ghost"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Add Another Card
                    </button>
                    <button
                      type="button"
                      onClick={handleProceed}
                      className="btn-primary"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart &amp; Checkout
                    </button>
                  </div>
                )}

                {step === 4 && (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleWhatsApp}
                      disabled={submitting || cartItems.length === 0}
                      className="btn-whatsapp"
                    >
                      <MessageCircle className="h-5 w-5" />
                      Order via WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={handlePlaceOrder}
                      disabled={submitting || cartItems.length === 0}
                      className="btn-primary"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Placing Order…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Place Order · {formatPKR(quote.total)}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {step === 2 && showErrors && draftInvalid && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-red-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Please fill in all required fields marked with *
                </p>
              )}
              {step === 4 && showErrors && !checkoutValid && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-red-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {cartItems.length === 0
                    ? "Your cart is empty."
                    : "Please fill the highlighted fields."}
                </p>
              )}
              {submitError && (
                <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {submitError}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT: order summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">{summary}</aside>
        </div>
      </div>

      <ReceiptModal
        open={Boolean(receipt)}
        onClose={handleReceiptClose}
        order={receipt?.order || {}}
        quote={receipt?.quote || quote}
        orderId={receipt?.orderId}
      />
    </div>
  );
}

/* ================= layout pieces ================= */

function CheckoutBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-matte/90 backdrop-blur-xl">
      <div className="container-tapmz flex h-16 items-center justify-between sm:h-20">
        <a
          href="/"
          aria-label="TapMz home"
          className="shrink-0"
        >
          <Logo className="h-9 sm:h-12" />
        </a>
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </a>
      </div>
    </header>
  );
}

function StepProgress({ step, maxStep, onGo }) {
  return (
    <nav aria-label="Checkout progress">
      <ol className="flex items-start">
        {STEPS.map((s, i) => {
          const done = s.n < step;
          const active = s.n === step;
          const reachable = s.n <= maxStep;
          return (
            <li key={s.n} className="flex flex-1 items-start last:flex-none">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onGo(s.n)}
                aria-current={active ? "step" : undefined}
                className="group flex flex-col items-center gap-2 disabled:cursor-not-allowed"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold transition-all ${
                    active
                      ? "border-neon bg-neon text-white shadow-neon"
                      : done
                      ? "border-neon/60 bg-neon/15 text-neon-light"
                      : "border-white/15 bg-matte-800 text-white/40"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : s.n}
                </span>
                <span
                  className={`max-w-[5.5rem] text-center text-[11px] font-semibold leading-tight sm:max-w-none sm:text-xs ${
                    active
                      ? "text-white"
                      : done
                      ? "text-neon-light group-hover:text-white"
                      : "text-white/35"
                  }`}
                >
                  {s.label}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <span
                  className={`mx-2 mt-[18px] h-px flex-1 transition-colors sm:mx-4 ${
                    s.n < step ? "bg-neon/60" : "bg-white/10"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ================= steps ================= */

function StepTitle({ title, subtitle }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm text-white/55">{subtitle}</p>}
    </div>
  );
}

function StepCardType({ value, onSelect }) {
  return (
    <>
      <StepTitle
        title="Choose your card"
        subtitle="Pick the design that fits your business. You can add more cards later."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {PRODUCTS.map((p) => {
          const active = value === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              className={`relative flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all ${
                active
                  ? "border-neon/60 bg-neon/5 shadow-neon"
                  : "border-white/10 bg-matte-900 hover:border-white/25"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{p.name}</p>
                <p className="mt-1 text-xs text-white/45">{p.description}</p>
              </div>
              {active && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-neon-light" />
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

function StepDetails({
  draft,
  product,
  patchDraft,
  showErrors,
  errors,
  errClass,
  honeypot,
  setHoneypot,
  uploadError,
  logoRef,
  qrRef,
  onLogo,
  onQr,
  onClearLogo,
  onClearQr,
}) {
  return (
    <>
      <StepTitle
        title="Your details"
        subtitle={`Tell us what to put on your ${product?.name || "card"}.`}
      />
      <div className="space-y-5">
        <Field
          label="Business / Profile Name"
          required
          error={showErrors && errors.businessName}
        >
          <input
            type="text"
            maxLength={LIMITS.businessName}
            value={draft.businessName}
            onChange={(e) =>
              patchDraft({
                businessName: liveClean(e.target.value, LIMITS.businessName),
              })
            }
            placeholder="e.g. Cafe Aroma"
            className={`input-field ${errClass("businessName")}`}
          />
        </Field>

        <Field
          label={product?.urlLabel || "Destination URL"}
          required
          error={showErrors && errors.destinationUrl}
          errorText={errors.destinationReason}
        >
          <input
            type="text"
            maxLength={LIMITS.destinationUrl}
            value={draft.destinationUrl}
            onChange={(e) =>
              patchDraft({
                destinationUrl: liveClean(e.target.value, LIMITS.destinationUrl),
              })
            }
            placeholder={product?.urlPlaceholder}
            className={`input-field ${errClass("destinationUrl")}`}
          />
        </Field>

        {product?.wifi && (
          <Field
            label="Wi-Fi Password"
            required
            error={showErrors && errors.wifiPassword}
          >
            <input
              type="text"
              maxLength={LIMITS.wifi}
              value={draft.wifiPassword}
              onChange={(e) =>
                patchDraft({
                  wifiPassword: liveClean(e.target.value, LIMITS.wifi),
                })
              }
              placeholder="e.g. welcome123"
              className={`input-field ${errClass("wifiPassword")}`}
            />
          </Field>
        )}

        <Field label="Custom Text on Card (optional)">
          <input
            type="text"
            maxLength={LIMITS.customText}
            value={draft.customText}
            onChange={(e) =>
              patchDraft({
                customText: liveClean(e.target.value, LIMITS.customText),
              })
            }
            placeholder='e.g. "Scan & win a free coffee!"'
            className="input-field"
          />
        </Field>

        {/* Honeypot — hidden from humans, irresistible to bots. */}
        <div
          aria-hidden="true"
          className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden"
        >
          <label htmlFor="company-website-hp">Website</label>
          <input
            id="company-website-hp"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <UploadBox
            label="Company Logo (Optional)"
            icon={ImageIcon}
            fileName={draft.logoName}
            preview={draft.logoPreview}
            inputRef={logoRef}
            onChange={onLogo}
            onClear={onClearLogo}
          />
          <UploadBox
            label="QR Code (Optional)"
            icon={QrCode}
            fileName={draft.qrName}
            preview={draft.qrPreview}
            inputRef={qrRef}
            onChange={onQr}
            onClear={onClearQr}
          />
        </div>
        {uploadError && (
          <p className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {uploadError}
          </p>
        )}
        <p className="text-xs text-white/35">
          You can also send these files directly on WhatsApp after placing your
          order.
        </p>
      </div>
    </>
  );
}

function StepQuantityDelivery({
  draft,
  setQuantity,
  deliveryId,
  setDelivery,
  quote,
  draftId,
}) {
  const line = quote.lines.find((l) => l.item.id === draftId);
  return (
    <>
      <StepTitle
        title="Quantity & delivery"
        subtitle="Order more cards for a lower price per card."
      />

      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/50">
        Quantity
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl border border-white/10 bg-matte-900">
          <button
            type="button"
            onClick={() => setQuantity(draft.quantity - 1)}
            className="p-3 text-white/70 hover:text-white"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="number"
            min="1"
            value={draft.quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
            className="w-16 bg-transparent text-center text-lg font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setQuantity(draft.quantity + 1)}
            className="p-3 text-white/70 hover:text-white"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_QUANTITIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuantity(q)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-all ${
                draft.quantity === q
                  ? "border-neon/50 bg-neon/10 text-neon-light"
                  : "border-white/10 bg-matte-900 text-white/60 hover:border-white/25"
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
      {line && line.savings > 0 && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-400">
          <Tag className="h-4 w-4" />
          Bulk pricing: you save {formatPKR(line.savings)} (
          {formatPKR(line.unitPrice)}/{line.product?.unit || "card"})
        </p>
      )}

      <h2 className="mb-1 mt-9 text-sm font-bold uppercase tracking-wider text-white/50">
        Delivery / Pickup
      </h2>
      <p className="mb-3 text-sm text-white/45">
        Free self-pickup in Islamabad, flat-rate courier across Pakistan, or VIP
        hand-delivery. Applies to the whole order.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {DELIVERY_OPTIONS.map((d) => {
          const Icon = DELIVERY_ICONS[d.icon] || Truck;
          const active = deliveryId === d.id;
          const vip = d.id === "vip-founder";
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setDelivery(d.id)}
              className={`relative flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all ${
                active
                  ? vip
                    ? "border-amber-400/60 bg-amber-400/5"
                    : "border-neon/60 bg-neon/5"
                  : "border-white/10 bg-matte-900 hover:border-white/25"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 ${
                    vip ? "text-amber-400" : "text-neon-light"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {d.badge && (
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      d.badge === "FREE"
                        ? "bg-green-500/15 text-green-400"
                        : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {d.badge}
                  </span>
                )}
              </div>
              <p className="font-semibold leading-tight">{d.name}</p>
              <p className="text-xs text-white/50">{d.description}</p>
              {d.note && (
                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300/90">
                  <Crown className="h-3 w-3" />
                  {d.note}
                </p>
              )}
              <p className="mt-1 text-sm font-bold">
                {d.price === 0 ? "Free" : formatPKR(d.price)}
              </p>
            </button>
          );
        })}
      </div>
    </>
  );
}

function StepCheckout({
  state,
  patchOrder,
  needsAddress,
  showErrors,
  errors,
  errClass,
  quote,
  onAddAnother,
}) {
  return (
    <>
      <StepTitle
        title="Checkout"
        subtitle="Confirm your contact details and review your order."
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your Name" error={showErrors && errors.contactName}>
          <input
            type="text"
            maxLength={LIMITS.contactName}
            value={state.contactName}
            onChange={(e) =>
              patchOrder({
                contactName: liveClean(e.target.value, LIMITS.contactName),
              })
            }
            placeholder="Full name"
            className={`input-field ${errClass("contactName")}`}
          />
        </Field>
        <Field
          label="Phone / WhatsApp Number"
          error={showErrors && errors.contactPhone}
        >
          <input
            type="tel"
            maxLength={LIMITS.phone + 2}
            value={state.contactPhone}
            onChange={(e) =>
              patchOrder({
                contactPhone: e.target.value.replace(/[^\d+\-\s]/g, "").slice(0, LIMITS.phone + 2),
              })
            }
            placeholder="03XX XXXXXXX"
            className={`input-field ${errClass("contactPhone")}`}
          />
        </Field>
        {needsAddress && (
          <>
            <Field
              label="Delivery Address"
              error={showErrors && errors.address}
            >
              <input
                type="text"
                maxLength={LIMITS.address}
                value={state.address}
                onChange={(e) =>
                  patchOrder({
                    address: liveClean(e.target.value, LIMITS.address),
                  })
                }
                placeholder="House / Street / Area"
                className={`input-field ${errClass("address")}`}
              />
            </Field>
            <Field label="City" error={showErrors && errors.city}>
              <input
                type="text"
                maxLength={LIMITS.city}
                value={state.city}
                onChange={(e) =>
                  patchOrder({ city: liveClean(e.target.value, LIMITS.city) })
                }
                placeholder="e.g. Lahore"
                className={`input-field ${errClass("city")}`}
              />
            </Field>
          </>
        )}
      </div>

      {/* Delivery recap */}
      <div className="mt-6 rounded-2xl border border-white/10 bg-matte-900 p-4 text-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-white/40">
          {needsAddress ? "Delivery" : "Pickup"}
        </p>
        <p className="mt-1 font-semibold">{quote.delivery?.name || "—"}</p>
        <p className="text-xs text-white/50">{quote.delivery?.description}</p>
      </div>

      {/* Payment method */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-neon/30 bg-neon/5 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neon/30 text-neon-light">
          <Banknote className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold">{PAYMENT_LABEL}</p>
          <p className="mt-0.5 text-xs text-white/55">
            No payment needed now. Pay when you receive or collect your cards.
          </p>
        </div>
      </div>

      {/* Order items on checkout */}
      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-wider text-white/50">
        Your items
      </h2>
      {quote.lines.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-white/50">
          Your cart is empty.
        </p>
      ) : (
        <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-matte-900">
          {quote.lines.map((line) => (
            <li key={line.item.id} className="flex items-center gap-4 p-3">
              <ThumbWithBadge line={line} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {line.product?.name}
                </p>
                <p className="truncate text-xs text-white/50">
                  {line.item.businessName}
                </p>
              </div>
              <span className="text-sm font-semibold">
                {formatPKR(line.subtotal)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onAddAnother}
        className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-neon-light transition-colors hover:text-white"
      >
        <PlusCircle className="h-4 w-4" />
        Add another card
      </button>
    </>
  );
}

/* ================= order summary ================= */

function OrderSummary({ quote, step, onQty, onEdit, onRemove, draftId }) {
  const empty = quote.lines.length === 0;
  return (
    <div className="rounded-3xl border border-white/10 bg-matte-800/60 p-5 sm:p-6">
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <ShoppingBag className="h-5 w-5 text-neon-light" />
        Order Summary
        {!empty && (
          <span className="ml-auto rounded-full bg-neon/15 px-2.5 py-0.5 text-xs font-semibold text-neon-light">
            {quote.cardCount} {quote.cardCount === 1 ? "card" : "cards"}
          </span>
        )}
      </h3>

      {empty ? (
        <p className="mt-5 rounded-2xl border border-dashed border-white/15 p-5 text-center text-sm text-white/45">
          Your cards will appear here as you customize them.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {quote.lines.map((line) => (
            <li key={line.item.id} className="flex gap-3">
              <ThumbWithBadge line={line} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight">
                  {line.product?.name}
                </p>
                {(line.item.businessName ||
                  (line.item.id === draftId && step < 4)) && (
                  <p className="truncate text-xs text-white/50">
                    {line.item.businessName}
                    {line.item.id === draftId && step < 4
                      ? `${line.item.businessName ? " · " : ""}editing`
                      : ""}
                  </p>
                )}
                <p className="text-xs font-medium text-neon-light">
                  {formatPKR(line.unitPrice)} / {line.product?.unit || "card"}
                </p>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center rounded-lg border border-white/10 bg-matte-900">
                    <button
                      type="button"
                      onClick={() => onQty(line.item.id, line.quantity - 1)}
                      className="p-1.5 text-white/70 hover:text-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[1.75rem] text-center text-xs font-bold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQty(line.item.id, line.quantity + 1)}
                      className="p-1.5 text-white/70 hover:text-white"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(line.item.id)}
                      className="rounded-md p-1.5 text-white/45 transition-colors hover:text-neon-light"
                      aria-label="Edit item"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(line.item.id)}
                      className="rounded-md p-1.5 text-white/45 transition-colors hover:text-red-400"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <span className="text-sm font-semibold">
                {formatPKR(line.subtotal)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm">
        <Row label="Subtotal" value={formatPKR(quote.subtotal)} />
        {quote.savings > 0 && (
          <Row
            label="Bulk savings (included)"
            value={formatPKR(quote.savings)}
            green
          />
        )}
        <Row
          label={`Delivery / Pickup${quote.delivery ? ` · ${quote.delivery.name}` : ""}`}
          value={
            quote.deliveryPrice === 0 ? "Free" : formatPKR(quote.deliveryPrice)
          }
          muted
        />
        <div className="border-t border-white/10 pt-3">
          <Row label="Total" value={formatPKR(quote.total)} big />
        </div>
      </dl>

      <p className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-matte-900 px-3 py-2.5 text-xs text-white/60">
        <Banknote className="h-4 w-4 shrink-0 text-neon-light" />
        {PAYMENT_LABEL}
      </p>

      <ul className="mt-5 space-y-2 border-t border-white/10 pt-4">
        {QUALITY_HIGHLIGHTS.map((q) => (
          <li key={q} className="flex items-center gap-2 text-xs text-white/60">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-neon-light" />
            {q}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ================= small helpers ================= */

/** Full, uncropped vertical CR80 card preview. */
function CardThumb({ productId, className = "w-16" }) {
  const product = getProduct(productId);
  return (
    <img
      src={product?.preview?.front}
      alt={product ? `${product.name} front` : ""}
      className={`${className} aspect-[1/1.58] shrink-0 rounded-lg border border-white/10 bg-matte-900 object-contain`}
    />
  );
}

function ThumbWithBadge({ line }) {
  return (
    <div className="relative shrink-0">
      <CardThumb productId={line.item.productId} className="w-16" />
      <span className="absolute -right-2 -top-2 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-neon px-1 text-[11px] font-bold text-white shadow-soft">
        {line.quantity}
      </span>
    </div>
  );
}

function Field({ label, error, errorText, required, children }) {
  return (
    <div data-error={error ? "true" : "false"}>
      <label className="label-field">
        {label}
        {required && (
          <span className="ml-1 font-bold text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {errorText || "This field is required."}
        </p>
      )}
    </div>
  );
}

function UploadBox({
  label,
  icon: Icon,
  fileName,
  preview,
  inputRef,
  onChange,
  onClear,
}) {
  return (
    <div>
      <label className="label-field">{label}</label>
      {fileName ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-neon/30 bg-neon/5 px-3 py-3">
          <span className="flex min-w-0 items-center gap-3 text-sm text-white/80">
            {preview ? (
              <img
                src={preview}
                alt=""
                className="h-10 w-10 shrink-0 rounded-lg border border-white/10 bg-matte-900 object-contain"
              />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-neon-light" />
            )}
            <span className="truncate">{fileName}</span>
          </span>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-md p-1 text-white/50 hover:text-white"
            aria-label="Remove file"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-matte-900 px-4 py-6 text-center transition-colors hover:border-neon/40 hover:bg-white/[0.04]">
          <Icon className="h-5 w-5 text-white/50" />
          <span className="text-xs text-white/60">
            Click to upload <span className="text-white/35">PNG, JPG, SVG</span>
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onChange}
          />
        </label>
      )}
    </div>
  );
}

function Row({ label, value, muted, green, big }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt
        className={`${big ? "font-bold" : ""} ${
          muted ? "text-white/50" : "text-white/80"
        }`}
      >
        {label}
      </dt>
      <dd
        className={`shrink-0 font-semibold ${
          big ? "text-xl font-black" : ""
        } ${green ? "text-green-400" : "text-white"}`}
      >
        {value}
      </dd>
    </div>
  );
}
