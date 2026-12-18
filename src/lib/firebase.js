import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export { onAuthStateChanged, signInWithEmailAndPassword, signOut };

const ORDERS = "orders";

/**
 * Order status lifecycle. The customer sees these on the tracking page.
 */
export const ORDER_STATUSES = [
  "pending", // order received
  "confirmed", // verified on WhatsApp
  "printing", // card being produced
  "shipped", // handed to courier / out for delivery
  "ready-for-pickup", // waiting at the pickup point
  "delivered", // received or collected
  "cancelled",
];

const STATUS_LABELS = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  printing: "Printing",
  shipped: "Shipped",
  "ready-for-pickup": "Ready for Pickup",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const statusLabel = (s) => STATUS_LABELS[s] || s;

/**
 * Serialize one cart line for Firestore.
 * `logoUrl` / `qrUrl` are Cloudinary URLs set after upload.
 */
function lineData(line) {
  const it = line.item;
  return {
    productId: it.productId,
    productName: line.product?.name || "",
    frontImage: line.product?.preview?.front || "",
    businessName: it.businessName || "",
    destination: it.destinationUrl || "",
    wifiPassword: it.wifiPassword || "",
    customText: it.customText || "",
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    lineTotal: line.subtotal,
    logoUrl: it.logoUrl || "",
    logoName: it.logoName || "",
    qrUrl: it.qrUrl || "",
    qrName: it.qrName || "",
  };
}

/**
 * Persist a complete order to Firestore. Returns the Firestore doc id.
 * (orderId — the #TMZ-xxxx shown to the customer — is stored as `code`.)
 */
export async function saveOrder({ orderId, order, quote, uploads }) {
  const payload = {
    code: orderId.replace(/^#/, ""),
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    items: quote.lines.map(lineData),
    itemPhotos: uploads || [],
    totals: {
      subtotal: quote.subtotal,
      savings: quote.savings,
      delivery: quote.deliveryPrice,
      total: quote.total,
    },
    delivery: {
      id: quote.delivery?.id || "",
      name: quote.delivery?.name || "",
    },
    customer: {
      name: order.contactName || "",
      phone: order.contactPhone || "",
      phone_digits: (order.contactPhone || "").replace(/\D/g, "").slice(-10),
      address: order.address || "",
      city: order.city || "",
    },
  };
  const ref = await addDoc(collection(db, ORDERS), payload);
  return ref.id;
}

/** Look up an order by its #TMZ-xxxx code (case-insensitive, capped). */
export async function getOrderByCode(code) {
  const clean = String(code || "").trim().replace(/^#/, "").slice(0, 20);
  if (!clean) return null;
  const q = query(
    collection(db, ORDERS),
    where("code", "==", clean.toUpperCase()),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
}

/** Look up recent orders by phone number (last 10, newest first). */
export async function getOrdersByPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  if (digits.length < 7) return [];
  // (No orderBy: avoids a required composite index; sorted below instead.)
  const q = query(
    collection(db, ORDERS),
    where("customer.phone_digits", "==", digits),
    limit(10)
  );
  const snap = await getDocs(q);
  const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  orders.sort((a, b) => {
    const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return tb - ta;
  });
  return orders;
}

/**
 * Real-time orders feed. `onUpdate` fires with a plain array of orders
 * (newest first) on every snapshot. Returns an unsubscribe function.
 */
export function subscribeOrders(onUpdate, onError) {
  const q = query(collection(db, ORDERS), orderBy("createdAt", "desc"), limit(200));
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  );
}

/** Set any status on an order (fully reversible). */
export async function setOrderStatus(id, status) {
  await updateDoc(doc(db, ORDERS, id), {
    status,
    updatedAt: serverTimestamp(),
  });
}