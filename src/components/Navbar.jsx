import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo.jsx";
import { navigate } from "../lib/router.js";

const SECTIONS = [
  { href: "#products", label: "Products" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#trust", label: "Trust & Security" },
];

const TRACK_HREF = "/track";

function openBuilder(productId) {
  navigate("builder", productId || null);
}

function goHome() {
  navigate("home");
}

export default function Navbar({ view = "home" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNav = (e, href) => {
    e.preventDefault();
    setOpen(false);
    const scroll = () => {
      const el = document.querySelector(href);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    if (view !== "home") {
      // Return home first, then scroll after the view swaps in.
      goHome();
      setTimeout(scroll, 180);
      return;
    }
    scroll();
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-matte-900/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <nav className="container-tapmz flex h-20 items-center justify-between sm:h-24">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            goHome();
          }}
          className="shrink-0"
          aria-label="TapMz home"
        >
          <Logo className="h-11 sm:h-14" />
        </button>

        <div className="hidden items-center gap-8 md:flex">
          {SECTIONS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNav(e, link.href)}
              className="text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
          <a
            key={TRACK_HREF}
            href={TRACK_HREF}
            className="text-sm font-medium text-white/70 transition-colors hover:text-white"
          >
            Track Order
          </a>
          <button
            type="button"
            onClick={() => openBuilder()}
            className={`text-sm font-medium transition-colors ${
              view === "builder"
                ? "text-neon-light"
                : "text-white/70 hover:text-white"
            }`}
          >
            Customize
          </button>
          <button
            type="button"
            onClick={() => openBuilder()}
            className="btn-primary !px-5 !py-2.5"
          >
            Order Now
          </button>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-white/10 p-2 text-white md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-t border-white/10 bg-matte-900/95 backdrop-blur-xl transition-all duration-300 md:hidden ${
          open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="container-tapmz flex flex-col gap-1 py-4">
          {SECTIONS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNav(e, link.href)}
              className="rounded-lg px-3 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </a>
          ))}
          <a
            href={TRACK_HREF}
            className="rounded-lg px-3 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
          >
            Track Order
          </a>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openBuilder();
            }}
            className="rounded-lg px-3 py-3 text-left text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
          >
            Customize
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openBuilder();
            }}
            className="btn-primary mt-2"
          >
            Order Now
          </button>
        </div>
      </div>
    </header>
  );
}
