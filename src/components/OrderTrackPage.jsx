import { useEffect, useState } from "react";
import {
  Search,
  PackageSearch,
  Loader2,
  AlertCircle,
  Package,
  PackageCheck,
  BadgeCheck,
  Printer,
  Truck,
  Store,
  Home,
  Clock,
} from "lucide-react";
import {
  getOrderByCode,
  getOrdersByPhone,
  statusLabel,
} from "../lib/firebase.js";
import { formatPKR } from "../lib/pricing.js";
import { clean, liveClean, LIMITS } from "../lib/validation.js";
import { PAYMENT_LABEL } from "../config/site.js";
import { navigate } from "../lib/router.js";
import { orderDate } from "../lib/order.js";

const FLOW = ["pending", "confirmed", "printing", "shipped", "delivered"];

const STATUS_ICONS = {
  pending: Package,
  confirmed: BadgeCheck,
  printing: Printer,
  shipped: Truck,
  "ready-for-pickup": Store,
  delivered: Home,
};

const STATUS_NOTES = {
  pending: "We have your order and will confirm it on WhatsApp shortly.",
  confirmed: "Your order is confirmed and queued for production.",
  printing: "Your cards are being printed right now.",
  shipped: "Your order is on its way via courier.",
  "ready-for-pickup": "Your order is waiting at the pickup point.",
  delivered: "Delivered. Thank you for choosing TapMz!",
  cancelled: "This order was cancelled. Contact support for help.",
};

function dateOf(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return orderDate(d);
}

export default function OrderTrackPage({ initialId }) {
  const [term, setTerm] = useState(
    initialId ? `#${initialId.replace(/^#/, "")}` : ""
  );
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runSearch = async (value) => {
    setLoading(true);
    setError("");
    setOrders(null);
    try {
      const looksLikeCode = /^#?tmz/i.test(value);
      let result = looksLikeCode
        ? await getOrderByCode(value)
        : await getOrdersByPhone(value);
      if (looksLikeCode && !result) result = [];
      setOrders(looksLikeCode ? (result ? [result] : []) : result);
      if (Array.isArray(result) && result.length === 0)
        setError("No orders found. Check your order ID or phone number.");
    } catch (err) {
      console.error(err);
      setError(
        "Could not reach the order service. Please try again in a moment."
      );
    } finally {
      setLoading(false);
    }
  };

  // Auto-search when arriving via /track?id=TMZ-1234 (e.g. from a receipt).
  useEffect(() => {
    if (!initialId) return;
    setTerm(`#${initialId.replace(/^#/, "")}`);
    runSearch(initialId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  const search = (e) => {
    e.preventDefault();
    const value = term.trim();
    if (!value) return;
    runSearch(value);
  };

  return (
    <div className="min-h-screen bg-matte pb-20">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-matte/90 backdrop-blur-xl">
        <div className="container-tapmz flex h-16 items-center justify-between sm:h-20">
          <a href="/" aria-label="TapMz home" className="shrink-0">
            <span className="text-xl font-black">
              Tap<span className="text-neon-light">Mz</span>
            </span>
          </a>
          <a
            href="/"
            className="text-sm font-medium text-white/60 transition-colors hover:text-white"
          >
            ← Back to Shop
          </a>
        </div>
      </header>

      <div className="container-tapmz pt-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">Order Tracking</span>
          <h1 className="heading-xl">Track your order</h1>
          <p className="mt-4 text-white/60">
            Enter your order ID (e.g. #TMZ-1234) or the phone number you
            ordered with.
          </p>
        </div>

        <form
          onSubmit={search}
          className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              maxLength={LIMITS.search}
              value={term}
              onChange={(e) => setTerm(liveClean(e.target.value, LIMITS.search))}
              placeholder="#TMZ-1234 or 03XX XXXXXXX"
              className="input-field !pl-11"
              aria-label="Order ID or phone number"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !term.trim()}
            className="btn-primary"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Searching…
              </>
            ) : (
              "Track Order"
            )}
          </button>
        </form>

        {error && (
          <p className="mx-auto mt-6 flex max-w-xl items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        {orders && orders.length > 0 && (
          <div className="mx-auto mt-8 max-w-2xl space-y-6">
            {orders.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order }) {
  const status = order.status || "pending";
  const isPickup = String(order.delivery?.id || "").startsWith("pickup");
  const flow = isPickup
    ? ["pending", "confirmed", "printing", "ready-for-pickup", "delivered"]
    : FLOW;
  const idx = flow.indexOf(status);
  const cancelled = status === "cancelled";
  const Icon = STATUS_ICONS[status] || Package;

  return (
    <article className="rounded-3xl border border-white/10 bg-matte-800/60 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-white/40">
            Order
          </p>
          <p className="font-mono text-lg font-black text-neon-light">
            #{order.code}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-white/40">
            Placed
          </p>
          <p className="text-sm font-semibold">{dateOf(order.createdAt)}</p>
        </div>
      </div>

      {/* Status */}
      <div
        className={`mt-5 flex items-center gap-3 rounded-2xl border p-4 ${
          cancelled
            ? "border-red-500/30 bg-red-500/10"
            : "border-neon/30 bg-neon/5"
        }`}
      >
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
            cancelled
              ? "border-red-500/40 text-red-400"
              : "border-neon/40 text-neon-light"
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="font-bold">{statusLabel(status)}</p>
          <p className="text-xs text-white/55">{STATUS_NOTES[status]}</p>
        </div>
        {status !== "delivered" && !cancelled && (
          <Clock className="ml-auto h-4 w-4 text-white/30" />
        )}
      </div>

      {/* Progress — tactile hardware-grade stepper */}
      {!cancelled && (
        <ol className="mt-7 flex items-start">
          {flow.map((s, i) => {
            const done = i <= idx;
            const isCurrent = i === idx;
            const StepIcon = STATUS_ICONS[s] || Package;
            return (
              <li key={s} className="flex flex-1 items-start last:flex-none">
                <div className="flex w-10 flex-col items-center gap-2">
                  <span className="relative flex h-10 w-10 items-center justify-center">
                    {/* Active pulse ring */}
                    {isCurrent && (
                      <span className="absolute inset-0 animate-ping rounded-full border border-neon/40 [animation-duration:2.2s]" />
                    )}
                    <span
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${
                        done
                          ? "border-neon/50 bg-neon/15 text-neon-light shadow-[0_0_18px_rgba(30,144,255,0.25)]"
                          : "border-white/[0.08] bg-white/[0.02] text-white/30"
                      }`}
                    >
                      <StepIcon className="h-4 w-4" />
                    </span>
                  </span>
                  <span
                    className={`max-w-[4.5rem] text-center text-[10px] font-semibold leading-tight ${
                      done ? "text-white" : "text-white/35"
                    }`}
                  >
                    {statusLabel(s)}
                  </span>
                  {/* Timestamps: placed under the first node, updated under the current */}
                  {i === 0 && (
                    <span className="text-[9px] text-white/35">
                      {dateOf(order.createdAt)}
                    </span>
                  )}
                  {isCurrent && order.updatedAt && (
                    <span className="text-[9px] text-neon-light/70">
                      {dateOf(order.updatedAt)}
                    </span>
                  )}
                </div>
                {i < flow.length - 1 && (
                  <span
                    className={`mx-1 mt-[18px] h-[2px] flex-1 rounded-full transition-colors duration-500 ${
                      i < idx
                        ? "bg-gradient-to-r from-neon/70 to-neon/30"
                        : "bg-white/[0.08]"
                    }`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {/* Items */}
      {Array.isArray(order.items) && order.items.length > 0 && (
        <ul className="mt-6 space-y-3">
          {order.items.map((it, i) => (
            <li key={i} className="flex items-center gap-3">
              {it.frontImage ? (
                <img
                  src={it.frontImage}
                  alt=""
                  className="aspect-[1/1.58] w-12 shrink-0 rounded-md border border-white/10 bg-matte-900 object-contain"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {it.productName || "Card"} × {it.quantity}
                </p>
                <p className="truncate text-xs text-white/50">
                  {it.businessName}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Delivery + total */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-sm">
        <span className="text-white/55">{order.delivery?.name}</span>
        <span className="font-bold">
          {formatPKR(order.totals?.total ?? 0)} · {PAYMENT_LABEL}
        </span>
      </div>
    </article>
  );
}
