import { useEffect, useRef, useState } from "react";

/** Keep a client from paying for a card whose text only fits at unreadable sizes. */
export default function InvitationFitNotice({ locale }: { locale: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [fields, setFields] = useState<string[]>([]);
  const [failed,setFailed]=useState(false);
  const [cropped,setCropped]=useState(false);
  useEffect(() => {
    const root = ref.current?.closest(".animatedInvite");
    if (!root) return;
    const update = () => {
      setFailed(root.getAttribute("data-preview-error")==="true"||!!root.querySelector('[data-render-error],.inviteArtworkText[data-cleanup="failed"]'));
      setCropped(!!root.querySelector('[data-photo-fit="overflow"]'));
      const next = [...new Set(Array.from(root.querySelectorAll<HTMLElement>('[data-text-fit="overflow"]'), node => node.dataset.field || "text"))];
      setFields(previous => previous.join() === next.join() ? previous : next);
    };
    const observer = new MutationObserver(update);
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-text-fit","data-photo-fit","data-preview-error","data-render-error","data-cleanup"], childList: true });
    update();
    return () => observer.disconnect();
  }, []);
  const labels: Record<string, string[]> = {
    name: ["name", "nom", "الاسم"], venue: ["venue", "lieu", "المكان"], hosts: ["hosts", "hôtes", "المضيفون"],
    note: ["message", "message", "الرسالة"], contact: ["contact", "contact", "رقم الاتصال"], school: ["school", "école", "المدرسة"],
    date: ["date", "date", "التاريخ"], time: ["time", "heure", "الوقت"], schedule: ["date and time", "date et heure", "التاريخ والوقت"],
  };
  const index = locale === "ar" ? 2 : locale === "fr" ? 1 : 0;
  const names = fields.map(field => labels[field]?.[index] || field).join(", ");
  const message = locale === "ar" ? `يرجى اختصار هذه الحقول لتبقى واضحة داخل التصميم: ${names}.` : locale === "fr" ? `Raccourcissez ces champs pour qu’ils restent lisibles dans le modèle : ${names}.` : `Shorten these fields so they remain readable inside the design: ${names}.`;
  const failure=locale==="fr"?"Le modèle ou une photo n’a pas pu être préparé. Vérifiez votre connexion ou choisissez une autre photo, puis réessayez.":locale==="ar"?"تعذر تجهيز التصميم أو إحدى الصور. تحقق من الاتصال أو اختر صورة أخرى ثم أعد المحاولة.":"The artwork or a photo could not be prepared. Check your connection or choose another photo, then try again.";
  const cropMessage=locale==="fr"?"Ajustez la position ou réduisez le zoom de la photo pour garder le visage entièrement visible.":locale==="ar"?"عدّل موضع الصورة أو قلّل التكبير ليظهر الوجه بالكامل.":"Adjust the photo position or reduce the zoom to keep the whole face visible.";
  return <p ref={ref} className="invitationFitNotice" role="status" tabIndex={-1} hidden={!fields.length&&!failed&&!cropped}>{failed?failure:[cropped?cropMessage:"",fields.length?message:""].filter(Boolean).join(" ")}</p>;
}
