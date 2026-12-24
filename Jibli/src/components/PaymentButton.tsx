import { resolveInvitationImage, invitationIsCertificate } from "../invitationTemplates";
import { startPayment } from "../payments";
import type { InvitationData } from "../invitationData";
import { useTranslation } from "../i18n/useTranslation";
import { invitationPreviewReady } from "../invitationPreviewReady";

export default function PaymentButton({ productKey, requestUrl, orderId, invitation }: { productKey: string; requestUrl?: string; orderId?: string; invitation?: InvitationData }) {
  const { language } = useTranslation();
  return <button type="button" className="primaryBtn invitationWhatsappBtn" onClick={async (event) => {
    const button=event.currentTarget;
    const form = event.currentTarget.closest("form");
    const previewRoot = form?.closest(".weddingOrderGrid") || form;
    if (form?.querySelector(".venuePhotoUpload:disabled")) return;
    form?.querySelectorAll<HTMLInputElement>('input[required]:not([type=date]):not([type=time]):not([type=number])').forEach((input) => {
      input.setCustomValidity(input.value.trim() ? "" : language === "fr" ? "Veuillez remplir ce champ." : language === "ar" ? "يرجى ملء هذا الحقل." : "Please fill in this field.");
      input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
    });
    if (form && !form.reportValidity()) return;
    if (invitation) {
      button.disabled=true;
      try { if (!await invitationPreviewReady(previewRoot || null)) return; }
      finally { button.disabled=false; }
    }
    const details = requestUrl ? new URL(requestUrl, window.location.origin).searchParams.get("text") ?? "" : "";
    const collection = invitation?.image.split("/")[2];
    const mood = invitation?.mood || (collection === "birthdays" ? "confetti" : collection === "family" ? "garden" : collection === "openings" || collection === "graduations" ? "midnight" : "champagne");
    startPayment(productKey, invitation ? JSON.stringify({ request: `${details}\nColour mood: ${mood}`, invitation: { ...invitation, image: resolveInvitationImage(invitation, productKey), certificate: invitationIsCertificate(resolveInvitationImage(invitation, productKey), invitation.certificate), mood } }) : details, orderId);
  }}>{language === "fr" ? "Continuer au paiement D17" : language === "ar" ? "متابعة الدفع عبر D17" : "Continue to D17 payment"}</button>;
}
