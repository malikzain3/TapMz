import { useEffect } from "react";
import { CheckCircle2, Printer, MessageCircle, X } from "lucide-react";
import Logo from "./Logo.jsx";
import { formatPKR } from "../lib/pricing.js";
import { orderDate, formatDestination } from "../lib/order.js";
import { buildWhatsAppMessage, openWhatsApp } from "../lib/whatsapp.js";
import { buildReceiptHTML, printReceipt } from "../lib/receipt.js";
import { PHONE_DISPLAY, BRAND, PAYMENT_LABEL } from "../config/site.js";
import Portal from "./Portal.jsx";

/**
 * Success + printable receipt modal.
 * Shown after "Place Order & Generate Receipt".
 */
export default function ReceiptModal({ open, onClose, order, quote, orderId }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  // Reliable print via a self-contained iframe document (fixes blank preview).
  const handlePrint = () => {
    const html = buildReceiptHTML({ order, quote, orderId });
    printReceipt(html);
  };

  const handleSupport = () => {
    const msg = buildWhatsAppMessage({ order, quote, orderId });
    openWhatsApp(msg);
  };


  return (
    <Portal>
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order receipt"
    >
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md animate-fade-in print:hidden"
        onClick={onClose}
      />

      <div
        id="tapmz-receipt"
        className="relative z-10 max-h-[94vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-matte-900 p-6 shadow-card animate-fade-up no-scrollbar sm:rounded-3xl sm:p-8 print:max-h-none print:rounded-none print:border-0 print:bg-white print:text-black print:shadow-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg border border-white/10 p-2 text-white/60 transition-colors hover:border-white/30 hover:text-white print:hidden"
          aria-label="Close receipt"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Success badge */}
        <div className="mb-5 flex flex-col items-center text-center print:hidden">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15 text-green-400 animate-fade-up">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h3 className="mt-4 text-2xl font-black">Order Placed!</h3>
          <p className="mt-1 text-sm text-white/55">
            Your order has been recorded. Save or print your receipt below.
          </p>
        </div>

        {/* Receipt header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 print:border-black/20">
          <Logo className="h-12" />
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wide text-white/40 print:text-black/50">
              Order ID
            </p>
            <p className="font-mono text-base font-black text-neon-light print:text-black">
              {orderId}
            </p>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-xs text-white/45 print:text-black/60">
          <span>Date: {orderDate()}</span>
          <span>{BRAND.name} • Islamabad, PK</span>
        </div>

        {/* Customer */}
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40 print:text-black/60">
            Customer
          </p>
          <div className="rounded-xl border border-white/10 bg-matte-800 p-4 text-sm print:border-black/15 print:bg-transparent">
            <p className="font-semibold">{order.contactName || "—"}</p>
            <p className="text-white/55 print:text-black/70">
              {order.contactPhone || "—"}
            </p>
            {order.address && (
              <p className="text-white/55 print:text-black/70">
                {order.address}
                {order.city ? `, ${order.city}` : ""}
              </p>
            )}
          </div>
        </div>

        {/* Line items */}
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40 print:text-black/60">
            Order Details
          </p>
          <ul className="space-y-3 text-sm">
            {quote.lines.map((line) => (
              <li key={line.item.id} className="flex items-start gap-3">
                {line.product?.preview?.front && (
                  <img
                    src={line.product.preview.front}
                    alt=""
                    className="h-12 w-[76px] shrink-0 rounded-md border border-white/10 object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {line.product?.name} × {line.quantity}
                  </p>
                  <p className="break-all text-xs text-white/55 print:text-black/60">
                    {line.item.businessName}
                    {line.item.destinationUrl
                      ? ` • ${formatDestination(line.item)}`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 font-semibold">
                  {formatPKR(line.subtotal)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-white/55 print:text-black/60">
            Delivery: {quote.delivery?.name || "—"}
          </p>
        </div>

        {/* Totals */}
        <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm print:border-black/20">
          <div className="flex justify-between">
            <span className="text-white/55 print:text-black/60">Subtotal</span>
            <span>{formatPKR(quote.subtotal)}</span>
          </div>
          {quote.savings > 0 && (
            <div className="flex justify-between text-green-400 print:text-green-700">
              <span>Bulk savings (included)</span>
              <span>{formatPKR(quote.savings)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-white/55 print:text-black/60">
              Delivery / Pickup
            </span>
            <span>
              {quote.deliveryPrice === 0
                ? "Free"
                : formatPKR(quote.deliveryPrice)}
            </span>
          </div>
          <div className="flex justify-between text-base font-black">
            <span>Total</span>
            <span>{formatPKR(quote.total)}</span>
          </div>
        </div>

        {/* Payment method */}
        <div className="mt-5 rounded-xl border border-neon/30 bg-neon/5 p-4 text-sm print:border-black/20 print:bg-transparent">
          <p className="font-semibold text-neon-light print:text-black">
            Payment: {PAYMENT_LABEL}
          </p>
          <p className="mt-1 text-xs text-white/55 print:text-black/60">
            Pay when you receive or collect your order. Our team will confirm it
            on WhatsApp.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 print:hidden">
          <button type="button" onClick={handlePrint} className="btn-ghost w-full">
            <Printer className="h-4 w-4" />
            Download / Print Receipt
          </button>
          <button
            type="button"
            onClick={handleSupport}
            className="btn-whatsapp w-full"
          >
            <MessageCircle className="h-5 w-5" />
            Chat with Support on WhatsApp
          </button>
          <p className="text-center text-xs text-white/40">
            Track this order anytime at{" "}
            <a
              href={`/track?id=${(orderId || "").replace(/^#/, "")}`}
              className="text-neon-light hover:underline"
            >
              TapMz · Track Order
            </a>
          </p>
          <p className="text-center text-xs text-white/40">
            Support: {PHONE_DISPLAY}
          </p>
        </div>
      </div>
    </div>
    </Portal>
  );
}
