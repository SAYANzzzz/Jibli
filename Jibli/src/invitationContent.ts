/** Preserve client text while removing accidental spacing from pasted form values. */
export function invitationText(value = ""): string {
  return value.normalize("NFC").replace(/\s+/gu, " ").trim();
}

export function invitationNames(value: string): string[] {
  const names = invitationText(value).split(/\s*[&＆]\s*|\s+(?:and|et|و)\s+/iu);
  // Only two partners are printed; never silently discard the rest of a name.
  return names.length > 2 ? [names[0], names.slice(1).join(" & ")] : names;
}

export function invitationAge(value = ""): string {
  const digits = value.trim().replace(/[٠-٩۰-۹]/gu, digit =>
    String(digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0)));
  return /^\d{1,3}$/.test(digits) ? String(Number(digits)) : "";
}
