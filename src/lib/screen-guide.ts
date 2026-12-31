// Acesso guiado das telas (Início, Painel dos anciãos, Esboços/Estudo/Caderno e Circuito): passos curtos,
// mostrados uma vez por aparelho (localStorage) e refeitos pela Ajuda ou pelo menu ⋮.
// Só apresentação: nada entra nos dados salvos nem vai à nuvem.
export type ScreenGuideId = "home" | "elderPanel" | "notes" | "itinerary" | "congregations" | "bigEvents" | "pioneerSchool" | "pioneerSchoolNew";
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
  itinerary: [
    { target: "itin-add", titleKey: "screenGuide.itinImportTitle", textKey: "screenGuide.itinImportText" },
    { target: "itin-code", titleKey: "screenGuide.itinCodeTitle", textKey: "screenGuide.itinCodeText", optional: true },
    { target: "circuit-pills", titleKey: "screenGuide.itinPillsTitle", textKey: "screenGuide.itinPillsText" },
  ],
  // Pedidos e aparelhos ficam dentro do cartão de cada congregação (recolhido): passos só explicativos.
  congregations: [
    { target: "cong-new", titleKey: "screenGuide.congNewTitle", textKey: "screenGuide.congNewText" },
    { titleKey: "screenGuide.congWaitingTitle", textKey: "screenGuide.congWaitingText" },
    { titleKey: "screenGuide.congDevicesTitle", textKey: "screenGuide.congDevicesText" },
  ],
  // Tipo de link e controle de tempo ficam dentro do cartão do evento (recolhido): passos só explicativos.
  bigEvents: [
    { target: "big-import", titleKey: "screenGuide.bigImportTitle", textKey: "screenGuide.bigImportText" },
    { titleKey: "screenGuide.bigLinkTitle", textKey: "screenGuide.bigLinkText" },
    { titleKey: "screenGuide.bigTimerTitle", textKey: "screenGuide.bigTimerText" },
  ],
  // Escola aberta em Grandes Eventos.
  pioneerSchool: [
    { target: "school-classes", titleKey: "screenGuide.schoolClassesTitle", textKey: "screenGuide.schoolClassesText" },
    { target: "school-details", titleKey: "screenGuide.schoolDetailsTitle", textKey: "screenGuide.schoolDetailsText", optional: true },
    { target: "school-import", titleKey: "screenGuide.schoolImportTitle", textKey: "screenGuide.schoolImportText" },
    { target: "school-replies", titleKey: "screenGuide.schoolInvitesTitle", textKey: "screenGuide.schoolInvitesText" },
    { target: "school-tabs", titleKey: "screenGuide.schoolSessionsTitle", textKey: "screenGuide.schoolSessionsText" },
  ],
  // Pedido pela Ajuda quando ainda não há escola.
  pioneerSchoolNew: [
    { target: "big-new", titleKey: "screenGuide.schoolNewTitle", textKey: "screenGuide.schoolNewText" },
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

const SCHOOL_REQUEST = "screenGuide.request.pioneerSchool";
/** A Ajuda pede o guia da Escola: a tela do circuito abre em Grandes Eventos e mostra a escola (ou como criar). */
export function requestSchoolGuide(): void {
  restartScreenGuide("pioneerSchool");
  restartScreenGuide("pioneerSchoolNew");
  try { sessionStorage.setItem(SCHOOL_REQUEST, "1"); localStorage.setItem("visita-sc:circuit-section", "events"); } catch { /* sem espaço: a tela abre normalmente */ }
}
export function schoolGuideRequested(): boolean {
  try { return sessionStorage.getItem(SCHOOL_REQUEST) === "1"; } catch { return false; }
}
export function clearSchoolGuideRequest(): void {
  try { sessionStorage.removeItem(SCHOOL_REQUEST); } catch { /* ignore */ }
}
