import { Heart, Mail, Phone, MapPin, PenTool } from "lucide-react";
import Logo from "./Logo.jsx";
import { BRAND, DESIGNER, PHONE_DISPLAY, WHATSAPP_NUMBER } from "../config/site.js";
import { navigate } from "../lib/router.js";

const SECTIONS = [
  { href: "#products", label: "Products" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#trust", label: "Trust & Security" },
];

function goHomeThenScroll(href) {
  navigate("home");
  setTimeout(() => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 180);
}

function openBuilder() {
  navigate("builder");
}

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/10 bg-matte-900 print:hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon/40 to-transparent" />
      <div className="container-tapmz py-14">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Logo className="h-14 sm:h-16" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/55">
              {BRAND.subtext} Order custom NFC-enabled cards with a seamless,
              conversion-optimized experience.
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm text-white/50">
              <MapPin className="h-4 w-4 text-neon-light" />
              Islamabad, Pakistan
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white/40">
              Explore
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              {SECTIONS.map((l) => (
                <li key={l.href}>
                  <button
                    type="button"
                    onClick={() => goHomeThenScroll(l.href)}
                    className="text-white/60 transition-colors hover:text-white"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openBuilder}
                  className="font-semibold text-neon-light transition-colors hover:text-white"
                >
                  Customize / Order →
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white/40">
              Get in touch
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={`mailto:${BRAND.email}`}
                  className="flex items-center gap-2 break-all text-white/60 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  {BRAND.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/60 transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  {PHONE_DISPLAY}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm text-white/45 sm:flex-row">
          <p>
            © {year} {BRAND.name}. All rights reserved.
          </p>
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-center">
            {/* <PenTool className="h-4 w-4 text-neon-light" /> */}
            Designed &amp; Built {" "}
            {/* <Heart className="h-4 w-4 fill-red-500 text-red-500" /> */}
            by{" "}
            <a
              href={DESIGNER.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white transition-colors hover:text-neon-light"
            >
              {DESIGNER.name}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
