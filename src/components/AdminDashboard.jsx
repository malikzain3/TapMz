import { useEffect, useMemo, useRef, useState } from "react";
import {
  LogOut,
  Search,
  Loader2,
  Lock,
  ArrowLeft,
  Package,
  Printer,
  Truck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  MapPin,
} from "lucide-react";
import {
  auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  subscribeOrders,
  setOrderStatus,
  statusLabel,
  ORDER_STATUSES,
} from "../lib/firebase.js";
import { formatPKR } from "../lib/pricing.js";
import { WHATSAPP_NUMBER } from "../config/site.js";
import { orderDate, formatDestination } from "../lib/order.js";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "printing", label: "Printing" },
  { id: "shipped", label: "Shipped / Ready" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

const STATUS_STYLES = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  confirmed: "border-blue-400/40 bg-blue-400/10 text-blue-300",
  printing: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  shipped: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
  "ready-for-pickup": "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
  delivered: "border-green-400/40 bg-green-400/10 text-green-300",
  cancelled: "border-red-400/40 bg-red-400/10 text-red-300",
};

/** Next status in the delivery flow (order cards' quick button). */
function nextStatus(order) {
  const isPickup = String(order.delivery?.id || "").startsWith("pickup");
  const flow = isPickup
    ? ["pending", "confirmed", "printing", "ready-for-pickup", "delivered"]
    : ["pending", "confirmed", "printing", "shipped", "delivered"];
  const i = flow.indexOf(order.status);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

const dateOf = (ts) => {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return orderDate(d);
};

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u);
    setAuthReady(true);
  }), []);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-matte">
        <Loader2 className="h-8 w-8 animate-spin text-neon-light" />
      </div>
    );
  }

  return user ? <Dashboard user={user} /> : <Login />;
}

/* --------------------------------- login --------------------------------- */

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Client-side brute-force protection: 5 failures lock the form for 60s.
  // The lock and attempt count survive page reloads via localStorage.
  const [fails, setFails] = useState(() =>
    Number(localStorage.getItem("tapmz:adminFails") || 0)
  );
  const [lockUntil, setLockUntil] = useState(() =>
    Number(localStorage.getItem("tapmz:adminLock") || 0)
  );
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const locked = lockUntil > now;
  const lockLeft = Math.max(0, Math.ceil((lockUntil - now) / 1000));

  const submit = async (e) => {
    e.preventDefault();
    if (locked) return;
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      localStorage.removeItem("tapmz:adminFails");
      localStorage.removeItem("tapmz:adminLock");
    } catch (err) {
      // Never reveal whether the email exists — always the same message.
      const f = fails + 1;
      setFails(f);
      localStorage.setItem("tapmz:adminFails", String(f));
      if (f >= 5) {
        const until = Date.now() + 60 * 1000;
        setLockUntil(until);
        localStorage.setItem("tapmz:adminLock", String(until));
        setFails(0);
        localStorage.setItem("tapmz:adminFails", "0");
        setError("Too many attempts. Locked for 60 seconds.");
      } else {
        setError(
          err?.code === "auth/too-many-requests"
            ? "Too many attempts. Try again shortly."
            : "Invalid credentials."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-matte px-5">
      <div className="pointer-events-none fixed left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-neon/[0.06] blur-[120px]" />
      <div className="relative w-full max-w-sm rounded-3xl border border-white/[0.08] bg-matte-800/70 p-7 shadow-card backdrop-blur-xl">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-neon/30 bg-neon/10 text-neon-light">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-xl font-black">TapMz Admin</h1>
          <p className="mt-1 text-xs text-white/45">
            Sign in to manage orders
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label-field" htmlFor="admin-email">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="admin@tapmz.com"
            />
          </div>
          <div>
            <label className="label-field" htmlFor="admin-pass">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-pass"
                type={showPass ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field !pr-11"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-white"
              >
                {showPass ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || locked}
            className="btn-primary w-full"
          >
            {locked ? (
              <>
                <Lock className="h-4 w-4" />
                Locked — retry in {lockLeft}s
              </>
            ) : busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in…
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <a
          href="/"
          className="mt-5 flex items-center justify-center gap-1.5 text-xs font-medium text-white/45 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Store
        </a>
      </div>
    </div>
  );
}

/* ------------------------------- dashboard -------------------------------- */

function Dashboard({ user }) {
  const [orders, setOrders] = useState(null);
  const [feedError, setFeedError] = useState("");
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(
    () =>
      subscribeOrders(
        (list) => {
          setOrders(list);
          setFeedError("");
        },
        (err) => setFeedError(err?.message || "Orders feed failed.")
      ),
    []
  );

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const kpis = useMemo(() => {
    const list = orders || [];
    const active = list.filter((o) =>
      ["pending", "confirmed", "printing", "shipped", "ready-for-pickup"].includes(
        o.status
      )
    );
    const printing = list.filter((o) => o.status === "printing");
    const delivered = list.filter((o) => o.status === "delivered");
    const revenue = delivered.reduce(
      (s, o) => s + (o.totals?.total || 0),
      0
    );
    return { total: list.length, active, printing, delivered, revenue };
  }, [orders]);

  const visible = useMemo(() => {
    let list = orders || [];
    if (filter === "shipped")
      list = list.filter(
        (o) => o.status === "shipped" || o.status === "ready-for-pickup"
      );
    else if (filter !== "all")
      list = list.filter((o) => o.status === filter);
    const t = term.trim().toLowerCase();
    if (t) {
      list = list.filter(
        (o) =>
          `#${(o.code || "").toLowerCase()}`.includes(t.replace(/\s/g, "")) ||
          (o.code || "").toLowerCase().includes(t.replace(/^#/, "")) ||
          (o.customer?.name || "").toLowerCase().includes(t) ||
          (o.customer?.phone || "").toLowerCase().includes(t) ||
          (o.customer?.phone_digits || "").includes(t.replace(/\D/g, ""))
      );
    }
    return list;
  }, [orders, filter, term]);

  const changeStatus = async (order, status) => {
    if (order.status === status) return;
    try {
      await setOrderStatus(order.id, status);
      showToast(`#${order.code} → ${statusLabel(status)}`);
    } catch (err) {
      showToast("Could not update status. Check connection/rules.");
    }
  };

  return (
    <div className="min-h-screen bg-matte pb-16">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-matte/90 backdrop-blur-xl">
        <div className="container-tapmz flex h-16 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-black">
              TapMz <span className="text-neon-light">Admin</span>
            </p>
            <p className="truncate text-[11px] text-white/40">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/track"
              className="hidden rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 transition-colors hover:border-white/30 hover:text-white sm:block"
            >
              Track Page
            </a>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="container-tapmz pt-8">
        {/* KPI cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi
            icon={ClipboardList}
            label="Total Orders"
            value={String(kpis.total)}
          />
          <Kpi
            icon={Package}
            label="Pending / Active"
            value={String(kpis.active.length)}
            accent="amber"
          />
          <Kpi
            icon={Printer}
            label="In Printing"
            value={String(kpis.printing.length)}
            accent="violet"
          />
          <Kpi
            icon={CheckCircle2}
            label="Delivered / Revenue"
            value={`${kpis.delivered.length} · ${formatPKR(kpis.revenue)}`}
            accent="green"
          />
        </div>

        {/* Filters + search */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  filter === f.id
                    ? "border-neon/60 bg-neon/15 text-neon-light"
                    : "border-white/10 bg-matte-800 text-white/55 hover:border-white/25 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative lg:w-80">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search #TMZ, name or phone…"
              className="input-field !pl-11 !py-2.5"
            />
          </div>
        </div>

        {/* Feed */}
        {feedError && (
          <p className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {feedError}
          </p>
        )}

        {orders === null ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-neon-light" />
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-10 rounded-3xl border border-dashed border-white/15 py-12 text-center text-sm text-white/45">
            No orders match.
          </p>
        ) : (
          <div className="mt-6 space-y-5">
            {visible.map((o) => (
              <AdminOrderCard
                key={o.id}
                order={o}
                onStatus={changeStatus}
              />
            ))}
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-green-500/40 bg-green-500/15 px-4 py-2.5 text-sm font-semibold text-green-300 shadow-card backdrop-blur-xl animate-fade-up">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
        </div>
      )}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, accent }) {
  const colors = {
    amber: "text-amber-300 border-amber-400/30 bg-amber-400/10",
    violet: "text-violet-300 border-violet-400/30 bg-violet-400/10",
    green: "text-green-300 border-green-400/30 bg-green-400/10",
  };
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-matte-800/60 p-4">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
          accent ? colors[accent] : "border-neon/30 bg-neon/10 text-neon-light"
        }`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-[11px] uppercase tracking-wide text-white/40">
        {label}
      </p>
      <p className="mt-0.5 truncate text-lg font-black">{value}</p>
    </div>
  );
}

/* ------------------------------ order card -------------------------------- */

function AdminOrderCard({ order, onStatus }) {
  const next = nextStatus(order);
  const status = order.status || "pending";
  const isPickup = String(order.delivery?.id || "").startsWith("pickup");
  const phone = order.customer?.phone || "";
  const digits = (order.customer?.phone_digits || phone).replace(/\D/g, "");
  const waHref = digits
    ? `https://wa.me/${digits.length === 10 ? "92" + digits : digits}`
    : `https://wa.me/${WHATSAPP_NUMBER}`;

  return (
    <article className="rounded-3xl border border-white/[0.08] bg-matte-800/60 p-5 sm:p-6">
      {/* Head */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-base font-black text-neon-light">
            #{order.code}
          </p>
          <p className="text-xs text-white/40">{dateOf(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
              STATUS_STYLES[status] || STATUS_STYLES.pending
            }`}
          >
            {statusLabel(status)}
          </span>
          <span className="text-sm font-black">
            {formatPKR(order.totals?.total ?? 0)}
          </span>
        </div>
      </div>

      {/* Customer */}
      <div className="mt-4 grid gap-3 rounded-2xl border border-white/[0.08] bg-matte-900 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
            Customer
          </p>
          <p className="mt-0.5 font-semibold">{order.customer?.name || "—"}</p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-green-400 hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {phone || "—"}
          </a>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
            {isPickup ? "Self-Pickup" : "Home Delivery"}
          </p>
          <p className="mt-0.5 font-semibold">
            {order.delivery?.name || "—"}
          </p>
          {!isPickup && (order.customer?.address || order.customer?.city) && (
            <p className="mt-1 flex items-start gap-1.5 text-xs text-white/55">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {order.customer?.address}
                {order.customer?.city ? `, ${order.customer.city}` : ""}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="mt-4 space-y-3">
        {(order.items || []).map((it, i) => (
          <ItemRow key={i} item={it} />
        ))}
      </div>

      {/* Status controls */}
      <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
        <label className="flex items-center gap-2 text-xs font-semibold text-white/50">
          Status
          <select
            value={status}
            onChange={(e) => onStatus(order, e.target.value)}
            className="input-field !w-auto !py-2 !pr-8 text-sm"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="bg-matte-900">
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        {next && (
          <button
            type="button"
            onClick={() => onStatus(order, next)}
            className="btn-primary !py-2 text-xs"
          >
            Advance to {statusLabel(next)}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}

function ItemRow({ item }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-matte-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">
          {item.productName || item.productId || "Card"}
          <span className="ml-2 rounded-full bg-neon/15 px-2 py-0.5 text-[11px] font-bold text-neon-light">
            × {item.quantity}
          </span>
        </p>
        <p className="text-xs text-white/45">
          {item.businessName || "—"}
        </p>
      </div>

      {item.destination && (
        <div className="mt-2">
          <Destination destination={item.destination} />
        </div>
      )}
      {item.wifiPassword && (
        <div className="mt-1.5">
          <Destination
            destination={`Wi-Fi Password: ${item.wifiPassword}`}
            label="Password"
          />
        </div>
      )}
      {item.customText && (
        <p className="mt-2 text-xs italic text-white/55">
          “{item.customText}”
        </p>
      )}

      {/* Artwork */}
      {(item.logoUrl || item.qrUrl) && (
        <div className="mt-3 flex flex-wrap gap-3">
          {item.logoUrl && <Artwork url={item.logoUrl} label="Logo" />}
          {item.qrUrl && <Artwork url={item.qrUrl} label="QR" />}
        </div>
      )}
    </div>
  );
}

function Destination({ destination, label = "Destination" }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(destination);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-matte-800 px-3 py-2">
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/80">
        {destination}
      </span>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 rounded-md p-1 text-white/50 transition-colors hover:text-neon-light"
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-green-400" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

function Artwork({ url, label }) {
  const file = url.split("/").pop().split("?")[0];
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-matte-800 p-2">
      <a href={url} target="_blank" rel="noopener noreferrer" className="shrink-0">
        <img
          src={url}
          alt={`${label} artwork`}
          loading="lazy"
          className="h-14 w-14 rounded-lg border border-white/10 bg-matte-900 object-contain"
        />
      </a>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
          {label}
        </p>
        <a
          href={url}
          download={file}
          className="inline-flex items-center gap-1 text-xs font-semibold text-neon-light hover:underline"
        >
          <ExternalLink className="h-3 w-3" />
          Open / Download
        </a>
      </div>
    </div>
  );
}
