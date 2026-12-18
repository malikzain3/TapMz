import { useEffect, useRef, useState } from "react";

const MAX_TILT = 8; // degrees, desktop cursor-tracking tilt
const DAMPING = 0.15; // per-frame easing factor for the tilt

/**
 * Interactive 3D flipping CR80 card preview.
 * - Desktop: hover flips to the back; click locks/toggles the flip.
 *   The card also tilts (max ±8°) toward the cursor.
 * - Touch: tap toggles front/back.
 * - A diagonal glossy sheen sweeps across the card on hover and on flip.
 */
export default function InteractiveCardPreview({
  frontSrc,
  backSrc,
  alt,
  className = "w-40",
}) {
  const [locked, setLocked] = useState(false); // toggled by click/tap
  const [hovered, setHovered] = useState(false); // desktop hover only
  const [sheen, setSheen] = useState(0); // bumps to restart the sweep
  const tiltRef = useRef(null);
  const flipped = locked !== hovered; // hover flips; lock inverts the base state

  const canTilt = (e) =>
    e.pointerType === "mouse" &&
    window.matchMedia("(min-width: 768px)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tilt is eased toward the cursor in a rAF loop (damping 0.15) so mouse
  // movement never produces micro-jitter.
  const tilt = useRef({ cx: 0, cy: 0, tx: 0, ty: 0, raf: 0 });

  useEffect(() => {
    const t = tilt.current;
    return () => cancelAnimationFrame(t.raf);
  }, []);

  const step = () => {
    const t = tilt.current;
    const el = tiltRef.current;
    t.raf = 0;
    if (!el) return;
    t.cx += (t.tx - t.cx) * DAMPING;
    t.cy += (t.ty - t.cy) * DAMPING;
    el.style.transform = `translate3d(0,0,0) rotateX(${t.cx.toFixed(
      3
    )}deg) rotateY(${t.cy.toFixed(3)}deg)`;
    if (Math.abs(t.tx - t.cx) > 0.01 || Math.abs(t.ty - t.cy) > 0.01) {
      t.raf = requestAnimationFrame(step);
    }
  };

  const handleMove = (e) => {
    const el = tiltRef.current;
    if (!el || !canTilt(e)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width - 0.5) * 2; // -1..1
    const py = ((e.clientY - r.top) / r.height - 0.5) * 2; // -1..1
    const clamp = (v) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v));
    const t = tilt.current;
    t.tx = clamp(-py * MAX_TILT);
    t.ty = clamp(px * MAX_TILT);
    el.style.transition = "none"; // the rAF loop does the easing
    if (!t.raf) t.raf = requestAnimationFrame(step);
  };

  const resetTilt = () => {
    const el = tiltRef.current;
    const t = tilt.current;
    cancelAnimationFrame(t.raf);
    t.raf = 0;
    t.tx = t.ty = t.cx = t.cy = 0;
    if (!el) return;
    el.style.transition = "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "translate3d(0,0,0) rotateX(0deg) rotateY(0deg)";
  };
  return (
    <div className={`mx-auto flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={() => {
          setLocked((v) => !v);
          setSheen((s) => s + 1);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          setHovered(true);
          setSheen((s) => s + 1);
        }}
        onPointerMove={handleMove}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          setHovered(false);
          resetTilt();
        }}
        aria-pressed={flipped}
        aria-label={`${alt} — ${flipped ? "showing QR back" : "showing front"}. Activate to flip.`}
        className="group/card w-full rounded-xl outline-none [perspective:1000px] focus-visible:ring-2 focus-visible:ring-neon/50"
      >
        {/* Tilt layer (cursor tracking) */}
        <div
          ref={tiltRef}
          className="w-full will-change-transform [transform-style:preserve-3d]"
        >
          {/* Flip layer */}
          <div
            className={`relative aspect-[1/1.58] w-full transition-transform duration-700 will-change-transform [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d] ${
              flipped ? "[transform:rotateY(180deg)]" : ""
            }`}
          >
            <Face src={frontSrc} alt={`${alt} front`} sheen={sheen} />
            <Face src={backSrc} alt={`${alt} QR back`} sheen={sheen} back />
          </div>
        </div>
      </button>
    </div>
  );
}

function Face({ src, alt, sheen, back = false }) {
  return (
    <div
      className={`absolute inset-0 overflow-hidden rounded-xl border border-white/15 bg-matte-900 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.14)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden] ${
        back ? "[transform:rotateY(180deg)]" : ""
      }`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable="false"
        className="h-full w-full select-none object-contain"
      />
      {/* PVC edge: thin bevel highlight on top, shade on the bottom */}
      <span className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(0,0,0,0.45),inset_1px_0_0_rgba(255,255,255,0.08)]" />
      {/* Static soft gloss */}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.07] via-transparent to-transparent" />
      {/* Diagonal glossy sweep; remounts on each hover/flip to replay */}
      {sheen > 0 && (
        <span
          key={sheen}
          className="animate-card-sheen pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.3)_50%,transparent_65%)]"
        />
      )}
    </div>
  );
}
