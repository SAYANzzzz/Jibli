import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiFetch, getProfile } from "../api";
import { getCurrentSession } from "../auth";
import { requestWhatsappUrl } from "../customerRequests";
import type { CustomerRequest } from "../customerRequests";
import { useTranslation } from "../i18n/useTranslation";

const COPY = {
  en: { title: "Save your request", intro: "Your request will appear in Jibli's dashboard before you open WhatsApp. This does not confirm a price or payment.", name: "Your name", phone: "Your WhatsApp number", save: "Save request", busy: "Saving…", close: "Close", open: "Open WhatsApp", saved: "Request saved", track: "View my requests", login: "Sign in to save your request" },
  fr: { title: "Enregistrer votre demande", intro: "Votre demande apparaîtra dans le tableau de bord Jibli avant l’ouverture de WhatsApp. Le prix et le paiement restent à confirmer.", name: "Votre nom", phone: "Votre numéro WhatsApp", save: "Enregistrer la demande", busy: "Enregistrement…", close: "Fermer", open: "Ouvrir WhatsApp", saved: "Demande enregistrée", track: "Voir mes demandes", login: "Connectez-vous pour enregistrer votre demande" },
  ar: { title: "حفظ طلبك", intro: "سيظهر طلبك في لوحة جيبلي قبل فتح واتساب. يبقى السعر والدفع قيد التأكيد.", name: "اسمك", phone: "رقم واتساب", save: "حفظ الطلب", busy: "جارٍ الحفظ…", close: "إغلاق", open: "فتح واتساب", saved: "تم حفظ الطلب", track: "عرض طلباتي", login: "سجّل الدخول لحفظ طلبك" },
};

export default function SavedWhatsappRequest({ title, details, children, className = "primaryBtn", kind = "gaming" }: {
  title: string; details: string; children: React.ReactNode; className?: string; kind?: "gaming" | "inquiry";
}) {
  const { language } = useTranslation();
  const copy = COPY[language];
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(details);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<CustomerRequest | null>(null);
  const [savedKey, setSavedKey] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  async function begin() {
    setError("");
    setBusy(true);
    try {
      const session = await getCurrentSession();
      if (!session) {
        navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        return;
      }
      const profile = await getProfile();
      setName(profile.full_name ?? ""); setPhone(profile.phone ?? ""); setOpen(true);
    } catch (e) { setError(e instanceof Error ? e.message : copy.login); }
    finally { setBusy(false); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const session = await getCurrentSession();
      if (!session) throw new Error(copy.login);
      const payload = { kind, title, details: message.trim(), customer_name: name.trim(), phone: phone.replace(/[\s()-]/g, "") };
      const bytes = new TextEncoder().encode(JSON.stringify([session.user.id, payload]));
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) => v.toString(16).padStart(2, "0")).join("");
      const key = `jibli-request-${hash}`;
      const id = localStorage.getItem(key) || crypto.randomUUID();
      // Keep the ID before sending, so an interrupted response can be retried.
      localStorage.setItem(key, id);
      const response = await apiFetch("/requests", { method: "POST", body: JSON.stringify({ id, ...payload }) });
      if (!response.request?.id) throw new Error("Could not confirm that your request was saved. Please try again.");
      setSaved(response.request);
      setSavedKey(key);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save request."); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className={className} disabled={busy} onClick={() => { if (saved) setOpen(true); else void begin(); }}>{busy ? copy.busy : children}</button>
    {error && !open && <p role="alert">{error}</p>}
    {open && <dialog ref={dialog} className="modalCard savedRequestDialog" aria-labelledby={headingId} onCancel={(e) => { if (busy) e.preventDefault(); else setOpen(false); }}>
      <h2 id={headingId}>{saved ? copy.saved : copy.title}</h2>
      {saved ? <>
        <p>#{saved.id.slice(0, 8).toUpperCase()} — {saved.title}</p>
        <a className="primaryBtn" href={requestWhatsappUrl(saved)} target="_blank" rel="noopener noreferrer">{copy.open}</a>
        <p>{language === "fr" ? "Votre demande est enregistrée. Appuyez sur Envoyer dans WhatsApp : ouvrir l'application n'envoie pas le message." : language === "ar" ? "طلبك محفوظ. اضغط على إرسال داخل واتساب، ففتح التطبيق لا يرسل الرسالة." : "Your request is saved. Tap Send inside WhatsApp; opening the app does not send the message."}</p>
        <button className="outlineBtn" type="button" onClick={() => navigate("/tracking#website-requests")}>{copy.track}</button>
        <button className="outlineBtn" type="button" onClick={() => {
          try { localStorage.removeItem(savedKey); } catch { /* A new UUID will be generated when storage is available. */ }
          setSaved(null);
        }}>{language === "fr" ? "Créer une autre demande" : language === "ar" ? "إنشاء طلب آخر" : "Start another request"}</button>
      </> : <form onSubmit={save} className="invitationForm">
        <p>{copy.intro}</p>
        <label>{language === "fr" ? "Détails de la demande" : language === "ar" ? "تفاصيل الطلب" : "Request details"}<textarea required maxLength={12000} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        <label>{copy.name}<input autoFocus required maxLength={150} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>{copy.phone}<input required type="tel" inputMode="tel" pattern="(?:\+?216)?[2459][0-9]{7}" title="Tunisian phone number, for example +21692123456" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[\s()-]/g, ""))} /></label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="primaryBtn" disabled={busy}>{busy ? copy.busy : copy.save}</button>
      </form>}
      <button className="outlineBtn" type="button" disabled={busy} onClick={() => setOpen(false)}>{copy.close}</button>
    </dialog>}
  </>;
}
