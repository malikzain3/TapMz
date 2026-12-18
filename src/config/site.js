/**
 * TapMz — Central configuration.
 * All business-critical constants (contact, products, pricing, delivery,
 * payment accounts) live here so the rest of the app stays declarative.
 */

// Founder WhatsApp number in international format WITHOUT "+" or spaces.
export const WHATSAPP_NUMBER = "923102922006";
export const PHONE_DISPLAY = "+92 310 2922006";

// Formspree endpoint — legacy fallback; orders now go to Firestore.
export const FORMSPREE_ENDPOINT = "https://formspree.io/f/xvkkgnjl";

export const BRAND = {
  name: "TapMz",
  tagline: "Digitize Your Business With a Single Tap",
  subtext:
    "Instant Google Reviews, Social Growth, and Digital Menus for Pakistani Businesses.",
  email: "tapmzltd@gmail.com",
  instagram: "https://instagram.com/tapmz",
  currency: "Rs.",
};

export const DESIGNER = {
  name: "Zain ul abdin",
  url: "https://zainulabdin.me",
};

export const LOGO_SRC = "/logo.png";

/**
 * Premium build qualities shown as badges across product sections.
 */
export const QUALITY_HIGHLIGHTS = [
  "Waterproof & Scratch-Resistant",
  "Ultra-Durable PVC CR80",
  "High-Precision UV Print",
];

/**
 * Product catalog — the 6-card lineup.
 * Pricing is centralized in QUANTITY_PRICING below; `basePrice` here is only
 * the per-card display price at quantity 1 (overridable for custom cards).
 */
export const PRODUCTS = [
  {
    id: "google-reviews",
    preview: { front: "/googlefront.png", back: "/googleback.png" },
    name: "Google Reviews Card",
    short: "Google",
    tag: "Top Rated",
    accent: "google",
    icon: "star",
    custom: false,
    description: "Boost 5-star Google reviews with one tap.",
    features: ["Direct review link", "NFC + QR backup"],
    urlLabel: "Google Review Link",
    urlPlaceholder: "https://g.page/r/your-business/review",
  },
  {
    id: "social-growth",
    preview: { front: "/instafront.png", back: "/instaback.png" },
    name: "Social Media Growth Card",
    short: "Social",
    tag: "Best Seller",
    accent: "tiktok",
    icon: "share",
    custom: false,
    description: "Turn visitors into followers instantly.",
    features: ["Instagram, TikTok & Facebook", "One-tap profile open"],
    urlLabel: "Instagram / TikTok / Facebook Profile Link",
    urlPlaceholder: "https://instagram.com/yourhandle",
  },
  {
    id: "whatsapp-chat",
    preview: { front: "/whatsappfront.png", back: "/whatsappback.png" },
    name: "WhatsApp & Direct Chat Card",
    short: "WhatsApp",
    tag: "Popular",
    accent: "neon",
    icon: "message",
    custom: false,
    description: "Instant WhatsApp chats, no number saving.",
    features: ["Pre-filled chat message", "Fast sales & support"],
    urlLabel: "WhatsApp Number",
    urlPlaceholder: "e.g. 923XXXXXXXXX",
  },
  {
    id: "website-portfolio",
    preview: { front: "/websitefront.png", back: "/websiteback.png" },
    name: "Custom Website / Portfolio Card",
    short: "Portfolio",
    tag: "Pro",
    accent: "white",
    icon: "globe",
    custom: false,
    description: "Share your portfolio or site in one tap.",
    features: ["Any URL or landing page", "Custom branded print"],
    urlLabel: "Website / Portfolio URL",
    urlPlaceholder: "https://yourwebsite.com",
  },
  {
    id: "restaurant-menu",
    preview: { front: "/restaurantfront.png", back: "/restaurantback.png" },
    name: "Restaurant Digital Menu Card",
    short: "Menu",
    tag: "For Dining",
    accent: "neon",
    icon: "menu",
    custom: false,
    description: "Contactless digital menu, editable anytime.",
    features: ["Edit menu anytime", "Zero reprinting cost"],
    urlLabel: "Digital Menu Link",
    urlPlaceholder: "https://yourmenu.com/menu.pdf",
  },
  {
    id: "wifi-connect",
    preview: { front: "/wififront.png", back: "/wifiback.png" },
    name: "Wi-Fi Quick Connect Card",
    short: "Wi-Fi",
    tag: "Handy",
    accent: "google",
    icon: "wifi",
    custom: false,
    description: "One-tap guest Wi-Fi, no passwords to type.",
    features: ["One-tap Wi-Fi join", "Ideal for cafés & offices"],
    urlLabel: "Wi-Fi Network Name (SSID)",
    urlPlaceholder: "e.g. CafeAroma",
    wifi: true,
  },
  {
    id: "nfc-desk-stand",
    preview: { front: "/nfcdesk.png", back: "/nfcdesk.png" },
    name: "NFC Desk Stand",
    short: "Desk Stand",
    tag: "New",
    accent: "white",
    icon: "sparkles",
    custom: false,
    deskStand: true,
    unit: "stand",
    description: "Countertop tap & QR display for cafés & desks.",
    features: [
      "Heavy-duty matte acrylic stand",
      "Instant NFC tap + QR backup",
    ],
    urlLabel: "Destination URL / Action Link",
    urlPlaceholder: "https://g.page/r/your-business/review",
  },
  {
    id: "custom-blank",
    preview: { front: "/customfront.png", back: "/customback.png" },
    name: "Custom URL / Blank Card",
    short: "Custom",
    tag: "Premium",
    accent: "white",
    icon: "link",
    custom: true, // uses CUSTOM_CARD_BASE pricing
    description: "Fully custom-designed NFC card for any link.",
    features: ["Your logo & artwork", "Works with any link"],
    urlLabel: "Destination URL",
    urlPlaceholder: "https://yourlink.com",
  },
];

/**
 * Pricing engine configuration.
 * - 1 card = Rs. 750, 2 cards = Rs. 1450 (explicit tiers).
 * - 3+ cards: previous total grows by a per-card step that shrinks with volume,
 *   but the effective per-card price NEVER drops below PRICE_FLOOR.
 * - Custom/Blank card uses CUSTOM_CARD_BASE as its single-card price.
 */
export const PRICE_FLOOR = 500; // minimum per-card price in PKR
export const CUSTOM_CARD_BASE = 1000; // custom/blank single-card price
export const DESK_STAND_PRICE = 1000; // NFC Desk Stand per-unit price

// Explicit totals for the first quantities; beyond this we extrapolate.
export const PRICE_TABLE = {
  1: 750,
  2: 1450,
};
// Marginal cost added per additional card beyond the explicit table (standard cards).
export const MARGINAL_STEP = 650; // step for the 3rd card onward, floored at PRICE_FLOOR

export const QUICK_QUANTITIES = [1, 2, 5, 10, 25, 50];

/**
 * Delivery options. `price` in PKR.
 */
export const STANDARD_DELIVERY_PRICE = 200; // flat courier fee
export const VIP_DELIVERY_PRICE = STANDARD_DELIVERY_PRICE * 2 + 100; // double + founder premium => 500

export const DELIVERY_OPTIONS = [
  {
    id: "pickup-bhara-kahu",
    name: "Self-Pickup — Bhara Kahu",
    badge: "FREE",
    price: 0,
    islamabadOnly: true,
    description: "Collect from our Home Base in Bhara Kahu, Islamabad.",
    icon: "home",
  },
  {
    id: "pickup-iiui",
    name: "Self-Pickup — IIUI",
    badge: "FREE",
    price: 0,
    islamabadOnly: true,
    description:
      "Collect from International Islamic University Islamabad (IIUI Base).",
    icon: "building",
  },
  {
    id: "standard-courier",
    name: "Standard Courier Delivery",
    badge: null,
    price: STANDARD_DELIVERY_PRICE,
    islamabadOnly: false,
    description: "Reliable flat-rate shipping across Pakistan via local courier.",
    icon: "truck",
  },
  {
    id: "vip-founder",
    name: "VIP Founder Delivery (Islamabad Only)",
    badge: "BOSS LEVEL SERVICE",
    price: VIP_DELIVERY_PRICE,
    islamabadOnly: true,
    description:
      "Hand-delivered with personal tech support by the founder himself.",
    note: "Only applicable in Islamabad — premium white-glove service.",
    icon: "crown",
  },
];

/**
 * Payment accounts — real credentials.
 */
export const PAYMENT_METHODS = {
  banks: [
    {
      id: "meezan",
      name: "Meezan Bank",
      type: "Bank (IBFT)",
      title: "Muhammad Zain ul abdin",
      account: "00300116181845",
      iban: "PK87MEZN0000300116181845",
    },
    {
      id: "askari",
      name: "Askari Bank",
      type: "Bank (IBFT)",
      title: "Muhammad Zain ul abdin",
      account: "01503230037598",
      iban: null,
    },
  ],
  wallets: [
    {
      id: "easypaisa",
      name: "EasyPaisa",
      title: "Muhammad Zain ul abdin",
      account: "03102922006",
    },
    {
      id: "nayapay",
      name: "NayaPay",
      title: "Muhammad Zain ul abdin",
      account: "03102922006",
    },
  ],
};

export const PAYMENT_LABEL = "Cash on Delivery / Pay on Pickup";
