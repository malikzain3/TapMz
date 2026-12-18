import { LOGO_SRC, BRAND } from "../config/site.js";

/**
 * Brief branded splash loader shown on first paint, then fades out.
 * Controlled by the `show` prop from App.
 */
export default function Loader({ show }) {
  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-matte transition-opacity duration-500 ${
        show ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!show}
    >
      <div className="pointer-events-none absolute inset-0 bg-grid-fade" />
      <img
        src={LOGO_SRC}
        alt={`${BRAND.name} logo`}
        className="h-20 w-auto animate-pulse-glow object-contain sm:h-24"
        draggable="false"
      />
      <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full w-1/2 animate-[shimmer_1.2s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-neon to-neon-light" />
      </div>
    </div>
  );
}
