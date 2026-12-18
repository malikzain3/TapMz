import {
  ShieldCheck,
  Factory,
  Cpu,
  Lock,
  BadgeCheck,
  Headset,
} from "lucide-react";
import Reveal from "./Reveal.jsx";

const PILLARS = [
  {
    icon: Cpu,
    title: "Enterprise Build Standards",
    body: "Industrial-grade NFC chips and durable PVC/metal finishes, tested for thousands of taps.",
  },
  {
    icon: Factory,
    title: "Secure Local Manufacturing",
    body: "Produced in-house in Islamabad — your data and designs never leave trusted hands.",
  },
  {
    icon: Lock,
    title: "Privacy by Design",
    body: "No tracking, no third-party servers. Your links redirect directly, every time.",
  },
  {
    icon: BadgeCheck,
    title: "Verified Payment Workflow",
    body: "Simple Cash on Delivery or pay on pickup, with every order confirmed personally on WhatsApp.",
  },
  {
    icon: Headset,
    title: "Dedicated Human Support",
    body: "Talk to a real person on WhatsApp from order to delivery and setup.",
  },
  {
    icon: ShieldCheck,
    title: "Quality Guaranteed",
    body: "Every card is tested on both NFC tap and QR scan before it ships to you.",
  },
];

export default function TrustSection() {
  return (
    <section id="trust" className="relative scroll-mt-24 py-20 lg:py-28">
      <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-60 w-60 -translate-x-1/2 rounded-full bg-neon/[0.06] blur-[120px]" />
      <div className="container-tapmz">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">
            <ShieldCheck className="h-3.5 w-3.5" />
            Advanced Digital Solutions 2026
          </span>
          <h2 className="heading-xl text-balance">
            Built to enterprise{" "}
            <span className="text-gradient">trust &amp; security.</span>
          </h2>
          <p className="mt-4 text-white/60">
            TapMz is engineered to 2026-grade standards — secure local
            manufacturing, privacy-first architecture, and dependable support at
            every step.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 70}>
              <div className="glass glass-hover h-full rounded-3xl p-6">
                <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-neon/25 bg-neon/10 text-neon-light">
                  <p.icon className="h-6 w-6" />
                </span>
                <h3 className="font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">
                  {p.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-10">
          <div className="glass flex flex-col items-center gap-4 rounded-3xl p-8 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-neon/30 bg-neon/10 text-neon-light">
                <ShieldCheck className="h-7 w-7" />
              </span>
              <div>
                <h3 className="text-lg font-black">
                  Advanced Digital Solutions 2026
                </h3>
                <p className="text-sm text-white/55">
                  Future-ready smart cards, engineered and supported in Pakistan.
                </p>
              </div>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <p className="text-2xl font-black text-white">10k+</p>
                <p className="text-[11px] uppercase tracking-wide text-white/45">
                  Taps tested
                </p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">100%</p>
                <p className="text-[11px] uppercase tracking-wide text-white/45">
                  Local build
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
