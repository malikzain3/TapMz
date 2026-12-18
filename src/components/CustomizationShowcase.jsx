import {
  Palette,
  Image as ImageIcon,
  QrCode,
  Layers,
  ArrowRight,
} from "lucide-react";
import Reveal from "./Reveal.jsx";

const STEPS = [
  {
    icon: Layers,
    title: "Pick your card",
    body: "Choose from six smart templates built for your exact goal.",
  },
  {
    icon: Palette,
    title: "Add your details",
    body: "Business name, destination link, and any custom text on the card.",
  },
  {
    icon: ImageIcon,
    title: "Upload your logo",
    body: "Add your brand logo for a fully personalised finish.",
  },
  {
    icon: QrCode,
    title: "Upload a QR (optional)",
    body: "Have your own QR? Drop it in — or we'll generate one for you.",
  },
];

import { navigate } from "../lib/router.js";

function openBuilder() {
  navigate("builder");
}

export default function CustomizationShowcase() {
  return (
    <section id="customize" className="relative scroll-mt-24 py-20 lg:py-28">
      <div className="container-tapmz">
        <div className="glass relative overflow-hidden rounded-[2rem] p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-neon/[0.06] blur-3xl" />
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <span className="section-eyebrow">Make It Yours</span>
              <h2 className="heading-xl text-balance">
                Design your card in{" "}
                <span className="text-gradient">under a minute.</span>
              </h2>
              <p className="mt-4 max-w-md text-white/60">
                Our dedicated order builder walks you through every step — pick a
                template, add your branding, upload a logo and QR, choose
                quantity, and see live pricing instantly.
              </p>
              <button
                type="button"
                onClick={openBuilder}
                className="btn-primary mt-8"
              >
                Open Order Builder
                <ArrowRight className="h-4 w-4" />
              </button>
            </Reveal>

            <Reveal delay={120}>
              <div className="grid gap-4 sm:grid-cols-2">
                {STEPS.map((s, i) => (
                  <div
                    key={s.title}
                    className="rounded-2xl border border-white/10 bg-matte-800 p-5"
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-neon/25 bg-neon/10 text-neon-light">
                        <s.icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="text-xs font-black text-white/30">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold">{s.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-white/50">
                      {s.body}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
