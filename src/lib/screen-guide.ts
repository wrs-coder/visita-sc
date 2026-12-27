// Acesso guiado das telas (Início, Painel dos anciãos e Esboços/Estudo/Caderno): passos curtos,
// mostrados uma vez por aparelho (localStorage) e refeitos pela Ajuda ou pelo menu ⋮.
// Só apresentação: nada entra nos dados salvos nem vai à nuvem.
export type ScreenGuideId = "home" | "elderPanel" | "notes";
export interface ScreenGuideStep {
  /** Valor de data-guide do item real destacado; sem alvo = só o cartão explicativo. */ target?: string;
  titleKey: string; textKey: string;
  /** Pulado quando a tela não tem o item (ex.: aba oculta nesta visita). */ optional?: boolean;
}
export const SCREEN_GUIDES: Record<ScreenGuideId, ScreenGuideStep[]> = {
  home: [
    { target: "home-pages", titleKey: "screenGuide.homePagesTitle", textKey: "screenGuide.homePagesText", optional: true },
    { target: "home-days", titleKey: "screenGuide.homeDaysTitle", textKey: "screenGuide.homeDaysText", optional: true },
    { target: "home-sync", titleKey: "screenGuide.homeSyncTitle", textKey: "screenGuide.homeSyncText" },
  ],
  elderPanel: [
    { target: "guest-tabs", titleKey: "screenGuide.panelTabsTitle", textKey: "screenGuide.panelTabsText", optional: true },
    { target: "guest-agenda", titleKey: "screenGuide.panelAgendaTitle", textKey: "screenGuide.panelAgendaText", optional: true },
    { target: "guest-fill", titleKey: "screenGuide.panelFillTitle", textKey: "screenGuide.panelFillText", optional: true },
  ],
  notes: [
    { target: "study-tabs", titleKey: "screenGuide.notesTabsTitle", textKey: "screenGuide.notesTabsText", optional: true },
    { titleKey: "screenGuide.notesVerseTitle", textKey: "screenGuide.notesVerseText" },
    { titleKey: "screenGuide.notesOutlineTitle", textKey: "screenGuide.notesOutlineText" },
  ],
};
/** Passos que valem para a tela aberta: os opcionais só entram se o item existir. */
export function screenGuideSteps(id: ScreenGuideId, has: (target: string) => boolean): ScreenGuideStep[] {
  return SCREEN_GUIDES[id].filter((s) => !s.optional || (!!s.target && has(s.target)));
}

const doneKey = (id: ScreenGuideId) => `screenGuide.done.${id}`;
export const SCREEN_GUIDE_EVENT = "visitasc:screen-guide";
export function screenGuideSeen(id: ScreenGuideId): boolean {
  try { return localStorage.getItem(doneKey(id)) === "1"; } catch { return true; }
}
export function markScreenGuideSeen(id: ScreenGuideId): void {
  try { localStorage.setItem(doneKey(id), "1"); } catch { /* sem espaço: o guia só reaparece */ }
}
/** Refaz o guia: limpa a marca (vale para a próxima abertura da tela) e avisa a tela já aberta. */
export function restartScreenGuide(id: ScreenGuideId): void {
  try { localStorage.removeItem(doneKey(id)); } catch { /* ignore */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SCREEN_GUIDE_EVENT, { detail: id }));
}
