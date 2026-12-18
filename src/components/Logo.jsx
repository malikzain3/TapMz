import { LOGO_SRC, BRAND } from "../config/site.js";

/**
 * TapMz brand logo using the official public/logo.png asset.
 * Used across the navbar, loader, receipts, and footer.
 *
 * The PNG already contains the full "TapMz" wordmark, so `showWordmark`
 * simply controls height/alt — no duplicate text is rendered.
 */
export default function Logo({ className = "h-12", alt = `${BRAND.name} logo` }) {
  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      loading="eager"
      decoding="async"
      className={`${className} w-auto select-none object-contain [image-rendering:auto]`}
      draggable="false"
    />
  );
}
