import { ArrowRight, Zap } from "lucide-react";
import CardMockup from "./CardMockup.jsx";
import { BRAND } from "../config/site.js";
import { navigate } from "../lib/router.js";

function openBuilder() {
  navigate("builder");
}

function scrollTo(href) {
  const el = document.querySelector(href);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

const STATS = [
  { value: "1-Tap", label: "Instant action" },
  { value: "100%", label: "Uptime, no app" },
  { value: "48h", label: "Islamabad delivery" },
];

export default function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden pb-16 pt-32 sm:pt-36 lg:pb-24 lg:pt-40"
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-grid-fade" />
      <div className="pointer-events-none absolute -left-32 top-16 -z-10 h-96 w-96 rounded-full bg-neon/[0.07] blur-[130px]" />
      <div className="pointer-events-none absolute -right-32 top-32 -z-10 h-96 w-96 rounded-full bg-brand-deep/[0.07] blur-[130px]" />

      <div className="container-tapmz grid items-center gap-10 lg:grid-cols-2">
        {/* Copy */}
        <div className="animate-fade-up text-center lg:text-left">
          <h1 className="heading-xl text-balance">
            {BRAND.tagline.split("Single Tap")[0]}
            <span className="text-gradient"> Single Tap</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-white/60 sm:text-lg lg:mx-0">
            {BRAND.subtext}
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:items-start lg:justify-start">
            <button
              type="button"
              onClick={openBuilder}
              className="btn-primary w-full sm:w-auto"
            >
              <Zap className="h-4 w-4" />
              Order Now
            </button>
            <button
              type="button"
              onClick={() => scrollTo("#products")}
              className="btn-ghost w-full sm:w-auto"
            >
              Explore Collection
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 lg:mx-0">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="glass rounded-2xl px-3 py-4 text-center"
              >
                <dt className="text-xl font-black text-white sm:text-2xl">
                  {s.value}
                </dt>
                <dd className="mt-1 text-[11px] uppercase tracking-wide text-white/45">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Visual */}
        <div className="mt-2 animate-fade-in [animation-delay:200ms] lg:mt-0">
          <CardMockup />
        </div>
      </div>
    </section>
  );
}
