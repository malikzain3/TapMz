# TapMz — Setup & Go-Live Guide

Production-ready React + Tailwind landing page and interactive order platform
for TapMz smart NFC cards.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Build for production

```bash
npm run build      # outputs to /dist
npm run preview    # preview the production build
```

## Deploy to Vercel

1. Push this folder to a Git repo.
2. Import the repo in Vercel — it auto-detects Vite (`vercel.json` is included).
3. Deploy. No environment variables required (fully backend-less).

## Go-live checklist — edit `src/config/site.js`

All business-critical values live in one file: `src/config/site.js`.

| Constant                  | What to change                                                  |
| ------------------------- | --------------------------------------------------------------- |
| `WHATSAPP_NUMBER`         | Founder's number in intl format, no `+` (currently 923102922006). |
| `PHONE_DISPLAY`           | Human-readable phone shown in UI.                               |
| `BRAND.email`             | Public contact email (currently tapmzltd@gmail.com).            |
| `PRICE_TABLE` / `MARGINAL_STEP` / `PRICE_FLOOR` | Bulk pricing engine (1=750, 2=1450, floor 500/card). |
| `CUSTOM_CARD_BASE`        | Custom/Blank card price (Rs. 1000).                             |
| `STANDARD_DELIVERY_PRICE` | Flat courier price (Rs. 200). VIP = double + premium (Rs. 500). |
| `PAYMENT_METHODS`         | Bank accounts, IBANs, and wallet numbers/titles.                |
| `PAYMENT_LABEL`           | Payment method shown at checkout (Cash on Delivery / Pickup).   |

## Security

- **`firestore.rules`** (repo root) enforces the order schema, `pending`-only
  creation, capped public list queries (limit ≤ 20), and admin-only
  updates for the verified owner account. Deploy it with:
  `firebase deploy --only firestore:rules`.
- Client-side: inputs are clamped/sanitized in `src/lib/validation.js`,
  order submission has a 60s cooldown + honeypot, admin login locks for 60s
  after 5 failed attempts, and Cloudinary uploads are MIME + extension +
  size (≤ 5 MB) validated.
- `.env` holds only public `VITE_FIREBASE_*` / `VITE_CLOUDINARY_*` keys and
  is git-ignored.
- Recommended: enable **Firebase App Check** (reCAPTCHA v3) to block
  API access from outside the real site.

## How the order flow works

Orders are submitted to **Firebase Firestore** (project `tapmz-bs4363`,
collection `orders`). Optional logo / QR uploads go to **Cloudinary**
(cloud `lallsco2`, unsigned preset `TapMzadmin`) and their URLs are stored on
the order. Customers can track an order at `#/track` by order ID
(`#TMZ-xxxx`) or by the phone number they ordered with.

There are two ways to place an order; both bundle the full customization.

### A. Place Order & Get Receipt (Formspree)

1. Customer works through a 4-step wizard (Card Type, Your Details, Quantity &
   Delivery, Checkout) and can add several cards to one cart.
2. Pricing updates live via `src/lib/pricing.js`. Payment is always Cash on
   Delivery / Pay on Pickup.
3. On the Checkout step they enter name, phone/WhatsApp and (for courier) address.
4. Clicking **Place Order** uploads artwork to Cloudinary and saves the
   order to Firestore (see `src/lib/firebase.js`); the owner is notified
   via the admin dashboard at `/admin`.
5. Because Formspree's free tier does not allow binary file uploads, uploaded
   files are converted to **text metadata** (name, type, size) plus a
   lightweight **Base64 preview** for small images (≤ ~180 KB). This avoids the
   "File Uploads Not Permitted" error while still delivering file details.
6. On a successful response, the success modal appears and a clean, printable
   receipt is generated (`src/lib/receipt.js`). Closing the receipt resets the
   entire form and clears all uploads.

> To change the destination inbox, update `FORMSPREE_ENDPOINT` (or point it at a
> new Formspree form). No server or API key is required. For full-resolution
> files, the customer forwards them via the WhatsApp button.

### B. Place Order via WhatsApp

Builds a clean text payload (`src/lib/whatsapp.js`) and opens `wa.me` pre-filled
to the founder. Uploaded files are referenced by name; the customer attaches the
actual files in the chat.

---

Designed & Built with ❤️ by [Zain Ul Abdin](https://zainulabdin.me)
