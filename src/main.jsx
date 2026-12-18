import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { migrateLegacyHash } from "./lib/router.js";

// Convert legacy #/customize, #/track, #/admin URLs to clean paths.
migrateLegacyHash();

// Always start at the very top on load/refresh (mobile browsers otherwise
// restore a previous scroll offset, landing the user mid-page).
if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}
const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
toTop();
// Re-apply once layout settles (fonts/images) and on back/forward cache restores,
// but only if the user hasn't started scrolling yet.
let userScrolled = false;
const markScrolled = () => (userScrolled = true);
window.addEventListener("touchstart", markScrolled, { once: true, passive: true });
window.addEventListener("wheel", markScrolled, { once: true, passive: true });
window.addEventListener("load", () => {
  if (!userScrolled) toTop();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) toTop();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
