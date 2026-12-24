import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import { captionNameDesigns, invitationTextLayouts } from "../invitationTextLayouts";
import type { TextSlot } from "../invitationTextLayouts";
import { invitationInkCleanup } from "../invitationInkCleanup";
import { invitationTypography } from "../invitationTypography";
import { invitationNames, invitationText } from "../invitationContent";

type Props = { image: string; details: Record<string, string>; locale: string; caption?: boolean; personalised?: boolean };

function fieldValue(slot: TextSlot, details: Props["details"], locale: string): string {
  if(slot.field==="schedule")return [fieldValue({...slot,field:"date"},details,locale),fieldValue({...slot,field:"time"},details,locale)].filter(Boolean).join(" · ");
  if (slot.field === "name") {
    const value = invitationText(details.couple || details.name);
    if (slot.part === undefined) return value;
    return invitationNames(value)[slot.part] || "";
  }
  if (slot.field === "contact") return invitationText(details.rsvp || details.contact);
  if (slot.field === "year") {const year=details.date?.slice(0, 4) || "";return slot.part===undefined?year:year.slice(slot.part*2,slot.part*2+2);}
  if (slot.field === "date" && details.date) {
    const date = new Date(`${details.date}T12:00:00+01:00`);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(locale, slot.format === "weekday" ? { weekday: "long", timeZone: "Africa/Tunis" } : slot.format==="month" ? {month:"long",timeZone:"Africa/Tunis"} : slot.format==="day" ? {day:"numeric",timeZone:"Africa/Tunis"} : { day: "numeric", month: slot.format === "short" ? "numeric" : "long", year: slot.format === "short" ? "2-digit" : "numeric", timeZone: "Africa/Tunis" }).format(date) : details.date;
  }
  if (slot.field === "time" && details.time) {
    const time = new Date(`2000-01-01T${details.time.length === 5 ? `${details.time}:00` : details.time}+01:00`);
    return Number.isFinite(time.getTime()) ? new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(time) : details.time;
  }
  return invitationText(details[slot.field]);
}

function FittedText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const box = element?.parentElement;
    if (!element || !box) return;
    let active = true;
    const fit = () => {
      if (!active) return;
      element.style.fontSize = "";
      const maximum = Number.parseFloat(getComputedStyle(element).fontSize);
      const style = getComputedStyle(box);
      const width = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      if (width <= 0 || height <= 0) return;
      const fits = () => element.scrollWidth <= width + .25 && Math.max(element.scrollHeight, element.getBoundingClientRect().height) <= height + .25;
      const report = (size: number) => {
        const cardWidth = box.closest<HTMLElement>(".inviteArtworkText")?.clientWidth || width;
        const minimum = cardWidth * (box.dataset.field === "name" ? .032 : .023);
        box.dataset.textFit = text && (!fits() || size < Math.min(maximum, minimum) - .25) ? "overflow" : "ready";
      };
      if (fits()) { report(maximum); return; }
      // Measure both dimensions, including wrapped lines, at the actual card size.
      let low = 1;
      let high = maximum;
      for (let step = 0; step < 12; step++) {
        const size = (low + high) / 2;
        element.style.fontSize = `${size}px`;
        if (fits()) low = size;
        else high = size;
      }
      element.style.fontSize = `${low}px`;
      report(low);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    fit();
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener("loadingdone", fit);
    return () => { active = false; observer.disconnect(); document.fonts.removeEventListener("loadingdone", fit); };
  }, [text]);
  return <span ref={ref} dir="auto">{text}</span>;
}

/** Live text sits in the original artwork's field positions, above its animation. */
export default function InvitationArtworkText({ image, details, locale, caption = false, personalised = true }: Props) {
  const key = image.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
  const certificate = key.includes("certificate") || key.includes("weekly-star");
  const slots = image.startsWith("/invitations/") ? invitationTextLayouts[key] : undefined;
  const cleanupCanvas=useRef<HTMLCanvasElement>(null);
  const overlay=useRef<HTMLDivElement>(null);
  const typography=invitationTypography[key];

  const captionName = captionNameDesigns.has(key);
  const portraitClearsVenue=key==="cool-kid"&&!!details.birthdayPhoto;
  const cleanupSlots=useMemo(()=> (slots || []).filter(slot=>{
    if(!personalised&&!certificate&&slot.field!=="name"&&slot.field!=="age")return false;
    if(slot.field==="name"&&captionName)return false;
    if(slot.field==="age"&&image.includes("/birthdays/"))return false;
    if(slot.erase===false)return false;
    if(portraitClearsVenue&&slot.field==="venue")return false;
    return true;
  }),[slots,personalised,certificate,captionName,image,portraitClearsVenue]);
  const customPhotoBackground=key==="intimate-vows"&&!!details.couplePhoto;
  useEffect(()=>{
    const canvas=cleanupCanvas.current;
    const element=overlay.current;
    if(caption||!canvas||!element)return;
    let cancelled=false;
    if(!cleanupSlots.length||customPhotoBackground){
      canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
      element.dataset.cleanup="ready";
      return;
    }
    element.dataset.cleanup="loading";
    invitationInkCleanup(image,cleanupSlots).then(cleaned=>{
      if(cancelled)return;
      canvas.width=cleaned.width;canvas.height=cleaned.height;
      canvas.getContext('2d')?.drawImage(cleaned,0,0);
      element.dataset.cleanup="ready";
    }).catch(()=>{if(!cancelled)element.dataset.cleanup="failed";});
    return()=>{cancelled=true;};
  },[image,caption,cleanupSlots,slots,customPhotoBackground]);
  if (caption) {
    const name = invitationText(details.couple || details.name);
    if (!(captionName && name)) return null;
    return <div className="inviteArtworkCaption" dir="auto">
      {captionName && name && <strong>{name}</strong>}
    </div>;
  }

  if (!slots) return null;
  return <div ref={overlay} className="inviteArtworkText">
    <canvas ref={cleanupCanvas} className="inviteInkCleanup" aria-hidden="true"/>
    {slots.map((slot, index) => {
      // Dates and times have dedicated live sections, clear of the printed artwork.
      if (!personalised && !certificate && slot.field !== "name" && slot.field !== "age") return null;
      if ((slot.field === "name" && captionName) || (slot.field === "age" && image.includes("/birthdays/"))) return null;
      const text = slot.eraseOnly ? "" : fieldValue(slot, details, locale);
      const hasName = Boolean(details.couple?.trim() || details.name?.trim());
      if (!text.trim() && !personalised && !(slot.field === "name" && hasName && slot.part !== undefined)) return null;
      const arabic = /[\u0600-\u06ff]/.test(text);
      const requestedFont = slot.font || typography?.font || "serif";
      const font = arabic ? (requestedFont === "sans" ? "sans" : "arabic") : requestedFont === "arabic" ? "serif" : requestedFont;
      const [left, top, width, height] = slot.box;
      const style = { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, "--field-ink": slot.color || typography?.ink || "#45352c", "--field-size": `${slot.size}cqw`, fontWeight:slot.weight ?? typography?.weight, textAlign: slot.align || "center", textShadow:key==="cool-kid"&&slot.field==="venue"?"0 1px 2px #0009":undefined, textTransform: slot.uppercase ? "uppercase" : undefined } as CSSProperties;
      return <div key={index} className={`inviteArtworkField artworkFont-${font}`} style={style} data-field={slot.field} title={text}>
        <FittedText text={text} />
      </div>;
    })}
  </div>;
}
