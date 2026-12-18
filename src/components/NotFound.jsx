import { Radio, ArrowLeft, PackageSearch } from "lucide-react";

/**
 * Branded 404 — dark luxury, matching the store aesthetic.
 */
export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-matte px-5">
      {/* Ambient radial glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon/[0.05] blur-[130px]" />

      <div className="relative max-w-lg text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-neon-light shadow-card">
          <Radio className="h-9 w-9" />
        </span>

        <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.32em] text-zinc-500">
          404 — Page Not Found
        </p>
        <h1 className="mt-4 text-4xl font-black text-balance sm:text-5xl">
          This tap didn&apos;t lead{" "}
          <span className="text-gradient">anywhere.</span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">
          The link you followed may be broken, or the page may have moved.
          Let&apos;s get you back on signal.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" />
            Back to Store
          </a>
          <a href="/track" className="btn-ghost">
            <PackageSearch className="h-4 w-4" />
            Track Your Order
          </a>
        </div>
      </div>
    </main>
  );
}
