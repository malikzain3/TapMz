import { Smartphone, ScanLine, Nfc, Zap } from "lucide-react";
import Reveal from "./Reveal.jsx";

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-24 py-20 lg:py-28">
      <div className="container-tapmz">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">How It Works</span>
          <h2 className="heading-xl text-balance">
            Tap or scan. <span className="text-gradient">It just works.</span>
          </h2>
          <p className="mt-4 text-white/60">
            TapMz cards work on every phone — a quick NFC tap on modern devices,
            and a QR scan fallback for older ones.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {/* NFC */}
          <Reveal className="glass glass-hover rounded-3xl p-8">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-neon/25 bg-neon/10 text-neon-light">
                <Nfc className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neon-light">
                  For NFC-enabled smartphones
                </p>
                <h3 className="text-lg font-bold">One-Tap NFC</h3>
              </div>
            </div>
            <ol className="space-y-4">
              {[
                {
                  icon: Smartphone,
                  t: "Hold near the phone",
                  d: "Bring the card close to the back of any NFC-enabled smartphone.",
                },
                {
                  icon: Zap,
                  t: "Instant redirect",
                  d: "The phone reads the embedded chip and opens your link automatically.",
                },
                {
                  icon: Nfc,
                  t: "No app required",
                  d: "NFC is built into modern iOS and Android — zero setup for your customers.",
                },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-matte-800 text-neon-light">
                    <s.icon className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="font-semibold">
                      {i + 1}. {s.t}
                    </p>
                    <p className="mt-0.5 text-sm text-white/55">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          {/* QR fallback */}
          <Reveal delay={100} className="glass glass-hover rounded-3xl p-8">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-matte-800 text-white">
                <ScanLine className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                  For older / non-NFC devices
                </p>
                <h3 className="text-lg font-bold">QR Code Fallback</h3>
              </div>
            </div>
            <ol className="space-y-4">
              {[
                {
                  icon: Smartphone,
                  t: "Open the camera",
                  d: "Any phone camera or QR scanner app works — no NFC needed.",
                },
                {
                  icon: ScanLine,
                  t: "Point at the QR",
                  d: "The printed QR on the card is read instantly in good light.",
                },
                {
                  icon: Zap,
                  t: "Same destination",
                  d: "Customers land on the exact same link as the NFC tap.",
                },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-matte-800 text-white/80">
                    <s.icon className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="font-semibold">
                      {i + 1}. {s.t}
                    </p>
                    <p className="mt-0.5 text-sm text-white/55">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
