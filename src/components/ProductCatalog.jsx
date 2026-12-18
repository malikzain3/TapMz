import { useCallback, useEffect, useRef, useState } from "react";
import {
  Share2,
  Star,
  MessageCircle,
  Globe,
  QrCode,
  Wifi,
  Link2,
  Sparkles,
  Check,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import Reveal from "./Reveal.jsx";
import InteractiveCardPreview from "./InteractiveCardPreview.jsx";
import {
  PRODUCTS,
  PRICE_TABLE,
  CUSTOM_CARD_BASE,
  DESK_STAND_PRICE,
  QUALITY_HIGHLIGHTS,
} from "../config/site.js";
import { formatPKR } from "../lib/pricing.js";
import { navigate } from "../lib/router.js";

const ICONS = {
  star: Star,
  share: Share2,
  message: MessageCircle,
  globe: Globe,
  menu: QrCode,
  wifi: Wifi,
  link: Link2,
  sparkles: Sparkles,
};

const ACCENTS = {
  google: {
    ring: "hover:border-[#4285F4]/40",
    glow: "bg-[#4285F4]/10",
    chip: "bg-[#4285F4]/12 text-[#8ab4f8] border-[#4285F4]/25",
    icon: "text-[#4285F4]",
  },
  tiktok: {
    ring: "hover:border-tiktok-cyan/40",
    glow: "bg-tiktok-magenta/10",
    chip: "bg-tiktok-magenta/12 text-tiktok-cyan border-tiktok-cyan/25",
    icon: "text-tiktok-cyan",
  },
  neon: {
    ring: "hover:border-neon/40",
    glow: "bg-neon/10",
    chip: "bg-neon/12 text-neon-light border-neon/25",
    icon: "text-neon-light",
  },
  white: {
    ring: "hover:border-white/30",
    glow: "bg-white/[0.06]",
    chip: "bg-white/10 text-white/80 border-white/20",
    icon: "text-white",
  },
};

/**
 * Mobile-only highlight for the centred card. Transform and opacity are driven
 * continuously from the scroll position (see the effect above).
 */
function slideStyle(i, active) {
  return i === active
    ? "max-md:border-blue-500/40 max-md:shadow-[0_12px_40px_rgba(30,136,229,0.18)]"
    : "";
}

function customize(productId) {
  navigate("builder", productId);
}

export default function ProductCatalog() {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);

  // Mobile 3D coverflow. Scroll events only update each card's *target*
  // offset; a rAF loop eases the rendered offset toward it (lerp 0.18) so the
  // rotation/scale/depth glide and settle with inertia, even after the finger
  // lifts. Transforms are written straight to the DOM (no React re-render).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const GAP = 16; // matches gap-4
    const LERP = 0.18;
    const n = track.children.length;
    const current = new Array(n).fill(0);
    const target = new Array(n).fill(0);
    let raf = 0;
    let snap = true; // jump (no easing) on first paint / resize

    const apply = (card, offset) => {
      const abs = Math.abs(offset);
      card.style.transform = `translate3d(0, 0, 0) perspective(1000px) rotateY(${
        offset * -18
      }deg) scale(${1 - abs * 0.12}) translateZ(${-abs * 40}px)`;
      card.style.opacity = String(1 - abs * 0.45);
    };

    // Read layout once per scroll event and update the targets + active dot.
    const measure = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      Array.from(track.children).forEach((el, i) => {
        const dist = el.offsetLeft + el.offsetWidth / 2 - mid;
        if (Math.abs(dist) < bestDist) {
          bestDist = Math.abs(dist);
          best = i;
        }
        // -1 (left) .. +1 (right); +/-1 = one full card pitch from centre.
        target[i] = Math.max(-1, Math.min(1, dist / (el.offsetWidth + GAP)));
      });
      setActive(best);
    };

    const render = () => {
      raf = 0;
      if (!mq.matches) {
        Array.from(track.children).forEach((el) => {
          const card = el.firstElementChild;
          if (card) {
            card.style.transform = "";
            card.style.opacity = "";
          }
        });
        snap = true;
        return;
      }
      let moving = false;
      Array.from(track.children).forEach((el, i) => {
        const card = el.firstElementChild;
        if (!card) return;
        const diff = target[i] - current[i];
        if (snap || Math.abs(diff) < 0.0005) {
          current[i] = target[i];
        } else {
          current[i] += diff * LERP;
          moving = true;
        }
        apply(card, current[i]);
      });
      snap = false;
      if (moving) raf = requestAnimationFrame(render);
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    const onScroll = () => {
      measure();
      kick();
    };
    const onResize = () => {
      snap = true;
      measure();
      kick();
    };

    measure();
    kick();
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  const scrollToCard = useCallback((i) => {
    const track = trackRef.current;
    const el = track?.children[i];
    if (!el) return;
    track.scrollTo({
      left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, []);

  return (
    <section id="products" className="relative scroll-mt-24 py-20 lg:py-28">
      <div className="container-tapmz">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow">The Collection</span>
          <h2 className="heading-xl text-balance">
            Smart cards. <span className="text-gradient">One tap each.</span>
          </h2>
          <p className="mt-4 text-white/60">
            Pick the smart card built for your goal — social growth, chat, menus,
            Wi-Fi, or a fully custom identity.
          </p>
        </Reveal>

        {/* Quality highlight badges */}
        <Reveal delay={80}>
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-2.5">
            {QUALITY_HIGHLIGHTS.map((q) => (
              <span
                key={q}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-white/70"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-neon-light" />
                {q}
              </span>
            ))}
          </div>
        </Reveal>

        {/* Scalable, uniform grid — auto-fills any number of products */}
        <div
          ref={trackRef}
          style={{
            WebkitOverflowScrolling: "touch",
            overscrollBehaviorX: "contain",
          }}
          className="no-scrollbar relative mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[12vw] pb-4 pt-2 md:grid md:auto-rows-fr md:snap-none md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 md:pt-0 lg:grid-cols-3"
        >
          {PRODUCTS.map((p, i) => {
            const Icon = ICONS[p.icon] || Link2;
            const a = ACCENTS[p.accent] || ACCENTS.neon;
            const startPrice = p.deskStand
              ? DESK_STAND_PRICE
              : p.custom
              ? CUSTOM_CARD_BASE
              : PRICE_TABLE[1];
            return (
              <Reveal
                key={p.id}
                delay={(i % 3) * 90}
                className="h-full w-[76vw] max-w-[320px] shrink-0 snap-center max-md:!translate-x-0 max-md:!translate-y-0 max-md:!opacity-100 md:w-auto md:max-w-none md:shrink md:snap-align-none"
              >
                <article
                  onClickCapture={(e) => {
                    // On mobile, tapping a peeking card brings it to the centre
                    // instead of triggering its buttons.
                    if (
                      i !== active &&
                      window.matchMedia("(max-width: 767px)").matches
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      scrollToCard(i);
                    }
                  }}
                  className={`glass group relative flex h-full flex-col overflow-hidden rounded-3xl p-5 ease-out max-md:transition-[border-color,box-shadow] max-md:duration-300 max-md:will-change-[transform,opacity] max-md:[backface-visibility:hidden] md:transition-all md:duration-300 ${a.ring} md:hover:-translate-y-1 ${slideStyle(i, active)}`}
                >
                  <span
                    className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full ${a.glow} blur-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                  />
                  {/* Badge row */}
                  <div className="mb-4 flex h-7 items-center justify-end">
                    {p.tag && (
                      <span
                        className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${a.chip}`}
                      >
                        {p.tag}
                      </span>
                    )}
                  </div>

                  {/* Interactive 3D card preview */}
                  <div className="mb-5">
                    {p.preview ? (
                      <InteractiveCardPreview
                        frontSrc={p.preview.front}
                        backSrc={p.preview.back}
                        alt={p.name}
                        className="w-36 sm:w-40"
                      />
                    ) : (
                      <span
                        className={`mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-matte-800 ${a.icon}`}
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                    )}
                  </div>

                  {/* Title — reserve two lines for uniformity */}
                  <h3 className="text-lg font-bold leading-tight">
                    {p.name}
                  </h3>

                  {/* Description — natural height; the footer pins to the bottom */}
                  <p className="mt-2 text-sm leading-relaxed text-white/55">
                    {p.description}
                  </p>

                  <ul className="mt-3 space-y-2 pb-4">
                    {p.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2 text-xs text-white/70"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-neon-light" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {/* Price row — pinned to the bottom of the uniform box */}
                  <div className="mt-auto flex items-end justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-white/40">
                        Starting at
                      </p>
                      <p className="text-xl font-black">
                        {formatPKR(startPrice)}
                        <span className="text-xs font-normal text-white/40">
                          {" "}
                          / {p.unit || "card"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => customize(p.id)}
                    className="btn-ghost mt-4 w-full group-hover:border-white/30"
                  >
                    Customize
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </article>
              </Reveal>
            );
          })}
        </div>

        {/* Mobile pagination */}
        <div className="mt-2 flex flex-col items-center gap-3 md:hidden">
          <div className="flex items-center gap-2" role="tablist" aria-label="Product cards">
            {PRODUCTS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show ${p.name}`}
                onClick={() => scrollToCard(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
                  i === active ? "w-6 bg-blue-500" : "w-1.5 bg-white/25"
                }`}
              />
            ))}
          </div>
          <p className="text-xs tracking-wide text-white/40">
            {active + 1} / {PRODUCTS.length} &nbsp;·&nbsp; ← Swipe →
          </p>
        </div>
      </div>
    </section>
  );
}
