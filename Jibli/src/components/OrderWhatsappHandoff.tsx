import { MessageCircle } from "lucide-react";
import type { Order } from "../api";
import { useTranslation } from "../i18n/useTranslation";

const COPY = {
  en: {
    saved: "Order saved", next: "Confirm the final price on WhatsApp",
    instructions: "Your request is already in Jibli's dashboard. Open WhatsApp, then tap Send to ask us to confirm availability and the final total before you pay.",
    open: "Open WhatsApp to confirm the price", reminder: "Opening WhatsApp does not send the message. You must tap Send in WhatsApp.",
    request: "New Jibli order request", full: "The full product selection is saved in Jibli's dashboard.",
    question: "Please confirm availability and the final total, including delivery and other fees, before I pay.",
  },
  fr: {
    saved: "Demande enregistrée", next: "Confirmez le prix final sur WhatsApp",
    instructions: "Votre demande est déjà enregistrée chez Jibli. Ouvrez WhatsApp, puis appuyez sur Envoyer pour confirmer la disponibilité et le prix total avant de payer.",
    open: "Ouvrir WhatsApp pour confirmer le prix", reminder: "Ouvrir WhatsApp n'envoie pas le message. Appuyez sur Envoyer dans WhatsApp.",
    request: "Nouvelle demande Jibli", full: "La sélection complète est enregistrée dans le tableau de bord Jibli.",
    question: "Merci de confirmer la disponibilité et le prix total, livraison et autres frais inclus, avant mon paiement.",
  },
  ar: {
    saved: "تم حفظ الطلب", next: "أكد السعر النهائي عبر واتساب",
    instructions: "طلبك محفوظ بالفعل لدى جيبلي. افتح واتساب ثم اضغط إرسال للتأكد من التوفر والسعر الإجمالي قبل الدفع.",
    open: "افتح واتساب لتأكيد السعر", reminder: "فتح واتساب لا يرسل الرسالة. يجب الضغط على إرسال داخل واتساب.",
    request: "طلب جديد لدى جيبلي", full: "قائمة المنتجات الكاملة محفوظة في لوحة جيبلي.",
    question: "يرجى تأكيد التوفر والسعر الإجمالي بما في ذلك التوصيل والرسوم الأخرى قبل الدفع.",
  },
};

export default function OrderWhatsappHandoff({ order }: { order: Order }) {
  const { language } = useTranslation();
  const copy = COPY[language];
  // Always build the message from the order returned by the server, not a draft.
  const items = order.items.slice(0, 3).map((item, index) => [
    `${index + 1}. ${item.product_name || item.shop}`,
    item.product_link,
    `Quantity: ${item.quantity}`,
    ...Object.entries(item.selected_options || {}).filter(([key, value]) => key !== "usd_price" && value != null && String(value).trim())
      .map(([key, value]) => `${key}: ${value}`),
  ].join("\n"));
  const detailedMessage = [copy.request, `Order: ${order.id}`, ...items, copy.full, copy.question].join("\n\n");
  // Very long URLs/options can exceed mobile handoff limits; the saved reference
  // still lets Jibli retrieve the entire selection without truncating links.
  const message = detailedMessage.length <= 1800 ? detailedMessage
    : [copy.request, `Order: ${order.id}`, copy.full, copy.question].join("\n\n");
  const url = `https://wa.me/21692001397?text=${encodeURIComponent(message)}`;

  return <section className="tableCard orderWhatsappHandoff" id="order-whatsapp-handoff" aria-labelledby="order-whatsapp-heading">
    <span className="badge green">{copy.saved} · #{order.id.slice(0, 8).toUpperCase()}</span>
    <h2 id="order-whatsapp-heading">{copy.next}</h2>
    <p>{copy.instructions}</p>
    <a href={url} className="primaryBtn" target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> {copy.open}</a>
    <p className="mutedText">{copy.reminder}</p>
  </section>;
}
