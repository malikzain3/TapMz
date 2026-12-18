import { useEffect, useState } from "react";

/**
 * Minimal, dependency-free HTML5 history router.
 * Routes (clean URLs, no hash):
 *   /                     -> "home"
 *   /customize[?card=..]  -> "builder"
 *   /checkout             -> "builder" (alias)
 *   /track[?id=..]        -> "track"
 *   /admin                -> "admin"
 *   anything else         -> "not-found"
 *
 * In-page anchors (#products, #how-it-works) are left to the browser.
 */

export const PATHS = {
  home: "/",
  builder: "/customize",
  track: "/track",
  admin: "/admin",
};

export function parseRoute() {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const path = pathname.replace(/\/+$/, "") || "/";

  let view = "home";
  if (path.startsWith("/customize") || path.startsWith("/checkout"))
    view = "builder";
  else if (path.startsWith("/track")) view = "track";
  else if (path.startsWith("/admin")) view = "admin";
  else if (path !== "/") view = "not-found";

  return {
    view,
    path,
    card: params.get("card") || null,
    id: params.get("id") || null,
  };
}

/** Map a view name to its URL (preserving the card preselect). */
function urlFor(view, card) {
  switch (view) {
    case "builder":
      return card ? `${PATHS.builder}?card=${encodeURIComponent(card)}` : PATHS.builder;
    case "track":
      return PATHS.track;
    case "admin":
      return PATHS.admin;
    default:
      return PATHS.home;
  }
}

/** Navigate programmatically (pushState + popstate so hooks update). */
export function navigate(view, card) {
  const url = urlFor(view, card);
  if (window.location.pathname + window.location.search === url) return;
  window.history.pushState({}, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** One-time redirect for legacy #/customize, #/track, #/admin bookmarks. */
export function migrateLegacyHash() {
  const hash = window.location.hash;
  const m = hash && hash.match(/^#\/(customize|track|admin|checkout)(\?.*)?$/);
  if (m) {
    const rest = m[2] || "";
    window.history.replaceState(
      {},
      "",
      `/${m[1] === "checkout" ? "customize" : m[1]}${rest}`
    );
  } else if (hash === "#/" || hash === "#") {
    window.history.replaceState({}, "", "/");
  }
}
export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute());

  useEffect(() => {
    const onChange = () => setRoute(parseRoute());
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);

  return route;
}
