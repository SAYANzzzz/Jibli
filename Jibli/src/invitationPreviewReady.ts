/** Reveal and measure the actual card before accepting an order or publication. */
export async function invitationPreviewReady(root: Element | null): Promise<boolean> {
  const preview = root?.querySelector<HTMLElement>(".animatedInvite");
  if (!preview) return true;
  delete preview.dataset.previewError;
  if (!preview.classList.contains("isOpen")) preview.querySelector<HTMLButtonElement>(".inviteEnvelope")?.click();
  await document.fonts.ready;
  const deadline = performance.now() + 8000;
  while (performance.now() < deadline) {
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (!preview.isConnected) return false;
    if (preview.querySelector('[data-render-error],.inviteArtworkText[data-cleanup="failed"]')) {
      preview.dataset.previewError="true";
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      preview.querySelector<HTMLElement>(".invitationFitNotice:not([hidden])")?.focus();
      return false;
    }
    const fields = Array.from(preview.querySelectorAll<HTMLElement>(".inviteArtworkField"));
    const preparing=preview.querySelector('.birthdayPersonalisedArtwork[aria-busy="true"],[data-couple-slot][aria-busy="true"],.inviteArtworkText[data-cleanup="loading"]');
    if (!preparing && preview.classList.contains("isOpen") && !preview.querySelector(".inviteEnvelope") && fields.every(field => !!field.dataset.textFit)) {
      if (!fields.some(field => field.dataset.textFit === "overflow")&&!preview.querySelector('[data-photo-fit="overflow"]')) return true;
      preview.querySelector<HTMLElement>(".invitationFitNotice:not([hidden])")?.focus();
      return false;
    }
  }
  preview.dataset.previewError="true";
  return false;
}
