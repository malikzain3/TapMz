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
  ChevronDown,
  ChevronUp,
  Clock,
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

/** Status dot colors for the custom dropdown + accordion badges. */
const STATUS_DOTS = {
  pending: "bg-amber-400",
  confirmed: "bg-blue-400",
  printing: "bg-violet-400",
  shipped: "bg-cyan-400",
  "ready-for-pickup": "bg-cyan-400",
  delivered: "bg-green-400",
  cancelled: "bg-red-400",
};

/** Login lockout: 5 consecutive failures lock the form for this long. */
const LOCK_MS = 15 * 60 * 1000;
/** Idle auto-logout: warn after 15 minutes, sign out 60s later. */
const IDLE_MS = 15 * 60 * 1000;
const IDLE_GRACE_MS = 60 * 1000;

const fmtMMSS = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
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
  const [notice, setNotice] = useState("");

  // Strict guard: nothing renders except the splash until Firebase has
  // resolved the session, so unauthenticated visitors can never flash the
  // dashboard (and orders are never subscribed to before auth).
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
        if (u) setNotice("");
      }),
    []
  );

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-matte">
        <Loader2 className="h-8 w-8 animate-spin text-neon-light" />
      </div>
    );
  }

  return user ? (
    <Dashboard
      user={user}
      onIdleLogout={() => setNotice("Logged out due to inactivity.")}
    />
  ) : (
    <Login notice={notice} />
  );
}

/* --------------------------------- login --------------------------------- */

function Login({ notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Client-side brute-force protection: 5 consecutive failures lock the
  // form for 15 minutes. Both the counter and lock survive page reloads
  // via localStorage; the counter resets only on a successful sign-in.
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
  const lockLeft = Math.max(0, lockUntil - now);

  const engageLock = () => {
    const until = Date.now() + LOCK_MS;
    setLockUntil(until);
    localStorage.setItem("tapmz:adminLock", String(until));
    setError("");
  };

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
      if (err?.code === "auth/too-many-requests") {
        // Firebase's own rate limiter kicked in — mirror it as a lockout.
        engageLock();
        return;
      }
      const f = fails + 1;
      setFails(f);
      localStorage.setItem("tapmz:adminFails", String(f));
      if (f >= 5) engageLock();
      // Generic message — never reveals whether the email exists.
      else setError("Invalid email or password.");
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

        {notice && (
          <p className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-white/55">
            <Clock className="h-3.5 w-3.5 shrink-0 text-neon-light" />
            {notice}
          </p>
        )}

        {locked && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-3 text-center">
            <p className="flex items-center justify-center gap-2 text-xs font-semibold text-red-300">
              <Lock className="h-3.5 w-3.5" />
              Too many failed attempts — sign-in locked.
            </p>
            <p className="mt-1 font-mono text-lg font-black tracking-widest text-red-200">
              {fmtMMSS(lockLeft)}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/35">
              Retry available after the countdown
            </p>
          </div>
        )}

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
              Locked — {fmtMMSS(lockLeft)}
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
        {locked && (
          <p className="text-center text-[11px] text-white/40">
            Attempts reset automatically after a successful sign-in.
          </p>
        )}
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

function Dashboard({ user, onIdleLogout }) {
  const [orders, setOrders] = useState(null);
  const [feedError, setFeedError] = useState("");
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  /* ---- idle session timeout ---- */
  const [idleWarning, setIdleWarning] = useState(false);
  const [idleLeft, setIdleLeft] = useState(0);
  const [sessionLeft, setSessionLeft] = useState(IDLE_MS);
  const lastActive = useRef(Date.now());
  const timers = useRef({ idle: null, warn: null, tick: null, session: null });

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

  useEffect(() => {
    const markActive = () => {
      lastActive.current = Date.now();
      setIdleWarning(false);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) =>
      window.addEventListener(e, markActive, { passive: true })
    );

    // Shared 1s heartbeat: drives the session pill, the 15-minute idle
    // trigger, and the 60-second grace countdown before auto sign-out.
    timers.current.tick = setInterval(() => {
      const idleFor = Date.now() - lastActive.current;
      setSessionLeft(Math.max(0, IDLE_MS - idleFor));
      if (!idleWarning && idleFor >= IDLE_MS) {
        setIdleWarning(true);
        setIdleLeft(IDLE_GRACE_MS);
      }
      if (idleWarning) {
        const grace = IDLE_MS + IDLE_GRACE_MS - idleFor;
        setIdleLeft(Math.max(0, grace));
        if (grace <= 0) {
          onIdleLogout();
          signOut(auth).catch(() => {});
        }
      }
    }, 1000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, markActive));
      clearInterval(timers.current.tick);
      clearTimeout(timers.current.warn);
      clearTimeout(timers.current.session);
    };
  }, [idleWarning, onIdleLogout]);

  const staySignedIn = () => {
    lastActive.current = Date.now();
    setIdleWarning(false);
  };

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  /* Two-step Sign Out: the button asks for confirmation first. */
  const [confirmOut, setConfirmOut] = useState(false);
  useEffect(() => {
    if (!confirmOut) return;
    const t = setTimeout(() => setConfirmOut(false), 4000);
    return () => clearTimeout(t);
  }, [confirmOut]);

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
            <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] font-semibold text-white/55 sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-neon-light" />
              Session active · {fmtMMSS(sessionLeft)}
            </span>
            <a
              href="/track"
              className="hidden rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 transition-colors hover:border-white/30 hover:text-white sm:block"
            >
              Track Page
            </a>
            <button
              type="button"
              onClick={() => {
                if (confirmOut) signOut(auth).catch(() => {});
                else setConfirmOut(true);
              }}
              onBlur={() => setConfirmOut(false)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                confirmOut
                  ? "border-red-400/60 bg-red-500/30 text-red-100"
                  : "border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              {confirmOut ? "Confirm sign out?" : "Sign Out"}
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

      {/* Idle session warning */}
      {idleWarning && (
        <div className="fixed inset-x-0 bottom-6 z-[60] flex justify-center px-5">
          <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-amber-400/30 bg-matte-800/95 p-4 shadow-card backdrop-blur-xl animate-fade-up sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/10 text-amber-300">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-amber-200">
                  Session expiring soon — click to stay signed in
                </p>
                <p className="mt-0.5 text-xs text-white/50">
                  Auto sign-out in{" "}
                  <span className="font-mono font-bold">
                    {fmtMMSS(idleLeft)}
                  </span>{" "}
                  due to inactivity.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={staySignedIn}
              className="btn-primary !py-2 text-xs"
            >
              Stay Signed In
            </button>
          </div>
        </div>
      )}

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
  const [open, setOpen] = useState(false);
  const next = nextStatus(order);
  const status = order.status || "pending";
  const isNew = status === "pending";
  const isPickup = String(order.delivery?.id || "").startsWith("pickup");
  const phone = order.customer?.phone || "";
  const digits = (order.customer?.phone_digits || phone).replace(/\D/g, "");
  const waHref = digits
    ? `https://wa.me/${digits.length === 10 ? "92" + digits : digits}`
    : `https://wa.me/${WHATSAPP_NUMBER}`;

  return (
    <article className="overflow-hidden rounded-3xl border border-white/[0.08] bg-matte-800/60 transition-colors">
      {/* Collapsed bar — single compact row */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
      >
        <span className="font-mono text-sm font-black text-neon-light">
          #{order.code}
        </span>
        <span className="hidden text-xs text-white/40 sm:inline">
          {dateOf(order.createdAt)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          {order.customer?.name || "—"}
        </span>

        {isNew && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neon/50 bg-neon/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neon-light shadow-[0_0_14px_rgba(30,144,255,0.35)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon-light" />
            New
          </span>
        )}
        <span className="text-sm font-black">
          {formatPKR(order.totals?.total ?? 0)}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
            STATUS_STYLES[status] || STATUS_STYLES.pending
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              STATUS_DOTS[status] || STATUS_DOTS.pending
            }`}
          />
          {statusLabel(status)}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-white/45" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-white/45" />
        )}
      </button>

      {/* Expanded detail */}
      <div
        className={`grid transition-all duration-300 ease-out ${
          open
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] border-t-0 opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-white/10 p-5 sm:p-6">
            {/* Customer */}
            <div className="grid gap-3 rounded-2xl border border-white/[0.08] bg-matte-900 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
                  Customer
                </p>
                <p className="mt-0.5 font-semibold">
                  {order.customer?.name || "—"}
                </p>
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
                {!isPickup &&
                  (order.customer?.address || order.customer?.city) && (
                    <p className="mt-1 flex items-start gap-1.5 text-xs text-white/55">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {order.customer?.address}
                        {order.customer?.city
                          ? `, ${order.customer.city}`
                          : ""}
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
              <StatusSelect
                value={status}
                onChange={(s) => onStatus(order, s)}
              />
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
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Custom dark-luxury status dropdown (replaces the native <select>).
 * Colored status dots, chevron, smooth transitions, click-outside to close.
 */
function StatusSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-xl border border-white/[0.12] bg-matte-900 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:border-white/25 focus:border-neon/50 focus:outline-none focus:ring-2 focus:ring-neon/20"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            STATUS_DOTS[value] || STATUS_DOTS.pending
          }`}
        />
        {statusLabel(value)}
        <ChevronDown
          className={`h-4 w-4 text-white/45 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-30 min-w-[11rem] overflow-hidden rounded-xl border border-white/[0.12] bg-matte-900/95 p-1 shadow-card backdrop-blur-xl animate-fade-up"
        >
          {ORDER_STATUSES.map((s) => {
            const active = s === value;
            return (
              <li key={s}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setOpen(false);
                    onChange(s);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-neon/15 font-semibold text-neon-light"
                      : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${STATUS_DOTS[s]}`} />
                  {statusLabel(s)}
                  {active && <Check className="ml-auto h-3.5 w-3.5" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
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
