/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        matte: {
          DEFAULT: "#0b0b0b",
          900: "#0b0b0b",
          800: "#121214",
          700: "#1a1a1d",
          600: "#232327",
        },
        neon: {
          DEFAULT: "#1e90ff",
          light: "#4da6ff",
          dark: "#0a66c2",
          glow: "#0ea5ff",
        },
        tiktok: {
          cyan: "#25f4ee",
          magenta: "#fe2c55",
        },
        brand: {
          blue: "#2b8bff",
          deep: "#0d6efd",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        // Softened, professional glows (toned down per spec).
        neon: "0 4px 18px -6px rgba(30,144,255,0.25)",
        "neon-strong": "0 6px 24px -8px rgba(30,144,255,0.35)",
        soft: "0 10px 30px -12px rgba(0,0,0,0.6)",
        card: "0 20px 60px -15px rgba(0,0,0,0.8)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(circle at 50% 0%, rgba(30,144,255,0.12), transparent 60%)",
        "brand-gradient":
          "linear-gradient(135deg, #ffffff 0%, #4da6ff 50%, #0a66c2 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        "spin-slow": {
          "0%": { transform: "rotateY(0deg)" },
          "100%": { transform: "rotateY(360deg)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s ease-out forwards",
        "fade-in": "fade-in 0.8s ease-out forwards",
        float: "float 6s ease-in-out infinite",
        "spin-slow": "spin-slow 18s linear infinite",
        "pulse-glow": "pulse-glow 3s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
};
