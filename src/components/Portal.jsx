import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Renders children into document.body so overlays (modals) escape any parent
 * stacking context and always paint above the rest of the app.
 */
export default function Portal({ children }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
