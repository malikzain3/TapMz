import { MessageCircle } from "lucide-react";
import { WHATSAPP_NUMBER, BRAND } from "../config/site.js";

export default function WhatsAppFab() {
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hi ${BRAND.name}! I'd like to know more about your smart NFC cards.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="group fixed bottom-5 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] to-[#128C7E] shadow-[0_6px_20px_-6px_rgba(37,211,102,0.5)] transition-transform duration-300 hover:scale-110 active:scale-95 print:hidden"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/25 [animation-duration:2.8s]" />
      <MessageCircle className="relative h-7 w-7 text-white" />
    </a>
  );
}
