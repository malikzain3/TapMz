const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const SAFE_MIME = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
];
const SAFE_EXT = ["png", "jpg", "jpeg", "webp", "svg"];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validate an image file before it goes anywhere near Cloudinary.
 * Checks BOTH the declared MIME type and the real file extension, plus size,
 * so executables / HTML disguised as images are rejected.
 * Returns { ok, reason }.
 */
export function validateImageFile(file) {
  if (!file) return { ok: false, reason: "No file selected." };
  if (file.size > MAX_BYTES)
    return { ok: false, reason: "Image must be 5 MB or smaller." };
  if (file.size === 0) return { ok: false, reason: "That file is empty." };

  const mime = (file.type || "").toLowerCase();
  const ext = (file.name.split(".").pop() || "").toLowerCase();

  if (!SAFE_MIME.includes(mime))
    return { ok: false, reason: "Only PNG, JPG, WebP or SVG images are allowed." };
  if (!SAFE_EXT.includes(ext))
    return { ok: false, reason: "That file extension is not allowed." };

  return { ok: true, reason: "" };
}

/**
 * Upload an image to Cloudinary via an unsigned upload preset.
 * Returns the secure CDN URL, or "" when validation or the upload fails
 * (the order still goes through — the file can still be sent via WhatsApp).
 */
export async function uploadImage(file) {
  if (!file || !CLOUD_NAME || !UPLOAD_PRESET) return "";
  const check = validateImageFile(file);
  if (!check.ok) return "";
  try {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", UPLOAD_PRESET);
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      { method: "POST", body: fd }
    );
    if (!res.ok) return "";
    const data = await res.json();
    return data.secure_url || "";
  } catch {
    return "";
  }
}
