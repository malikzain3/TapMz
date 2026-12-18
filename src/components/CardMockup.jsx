import { useState } from "react";
import { Wifi } from "lucide-react";
import QrCodeGraphic from "./QrCodeGraphic.jsx";

/**
 * Interactive 3D card mockup. DEFAULT view = the Google Review FRONT
 * (logo + "Review us on Google" + stars). Flipping reveals the QR/back side.
 */
function Stars({ className = "", size = "h-6 w-6" }) {
  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={size} aria-hidden="true">
          <path
            d="M12 2l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.8 6.1 20.2l1.2-6.6L2.5 9l6.6-.9z"
            fill="#FFC107"
          />
        </svg>
      ))}
    </div>
  );
}

/** Crisp QR graphic framed by scan brackets. */
function BracketedQR({ size = "h-44 w-44" }) {
  return (
    <div className={`relative ${size}`}>
      {/* Scan brackets */}
      {[
        "top-0 left-0 border-l-2 border-t-2 rounded-tl-xl",
        "top-0 right-0 border-r-2 border-t-2 rounded-tr-xl",
        "bottom-0 left-0 border-l-2 border-b-2 rounded-bl-xl",
        "bottom-0 right-0 border-r-2 border-b-2 rounded-br-xl",
      ].map((pos, i) => (
        <span key={i} className={`absolute h-7 w-7 border-white/70 ${pos}`} />
      ))}
      <div className="absolute inset-3 overflow-hidden rounded-lg bg-white p-1.5 shadow-sm">
        <QrCodeGraphic className="h-full w-full" />
      </div>
    </div>
  );
}

function GoogleG({ className = "" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.6 2.4 30.1 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.2 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.6 7l7.2 5.6c4.2-3.9 6.6-9.6 6.6-16.1z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.4s.3-3 .8-4.4l-7.9-6.1C1 17.1 0 20.4 0 24s1 6.9 2.6 10.2l7.9-5.5z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.1 0 11.2-2 14.9-5.5l-7.2-5.6c-2 1.4-4.6 2.2-7.7 2.2-6.3 0-11.6-3.7-13.5-9.1l-7.9 5.5C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

function PoweredBy() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-white/50">
      powered by
      <span className="font-black">
        <span className="text-white">Tap</span>
        <span className="text-gradient">Mz</span>
      </span>
    </p>
  );
}

/** FRONT = Google Review design (faces forward by default). */
function FrontFace() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between rounded-3xl border border-white/10 bg-matte-900 px-6 pb-7 pt-8 shadow-card backface-hidden">
      <Wifi className="absolute right-5 top-5 h-6 w-6 rotate-45 text-white/70" />
      <div className="flex flex-1 flex-col items-center justify-center">
        <GoogleG className="mb-5 h-20 w-20" />
        <p className="text-base font-medium text-white/85">Review us on</p>
        <p className="mb-4 text-4xl font-bold tracking-tight text-white">
          Google
        </p>
        <Stars />
      </div>
      <div className="pt-4">
        <PoweredBy />
      </div>
    </div>
  );
}

/** BACK = QR / scan design (behind by default). */
function BackFace() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between rounded-3xl border border-white/10 bg-matte-900 px-6 pb-7 pt-8 shadow-card backface-hidden rotate-y-180">
      <div className="flex flex-1 flex-col items-center justify-center">
        <BracketedQR />
        <Stars className="mt-5" size="h-5 w-5" />
        <p className="mt-3 text-sm text-white/80">Tap or scan to review us</p>
      </div>
      <div className="pt-4">
        <PoweredBy />
      </div>
    </div>
  );
}

export default function CardMockup() {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="perspective mx-auto w-full max-w-[290px]">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        onMouseEnter={() => setFlipped(true)}
        onMouseLeave={() => setFlipped(false)}
        className="group relative block w-full animate-float rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-neon/40"
        aria-label="Flip card preview"
      >
        {/* Subtle ambient glow */}
        <span className="pointer-events-none absolute -inset-5 -z-10 rounded-[2rem] bg-neon/10 blur-2xl" />
        <div
          className={`preserve-3d relative aspect-[9/16] w-full transition-transform duration-700 ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          <FrontFace />
          <BackFace />
        </div>
      </button>
    </div>
  );
}
