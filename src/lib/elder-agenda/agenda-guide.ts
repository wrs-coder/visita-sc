// Acesso guiado da Pauta: passos curtos por papel, mostrados uma vez por aparelho (localStorage)
// e refeitos pelo botão "?" da Pauta. Só apresentação: nada entra na pauta salva nem vai à nuvem.
export type AgendaGuideRole = "sc" | "elder";
export interface AgendaGuideStep {
  /** Valor de data-guide do item real destacado na tela. */ target: string;
  titleKey: string; textKey: string;
  /** Pulado quando a pauta não tem o item (ex.: nenhum anexo nesta semana). */ optional: boolean;
}
export const AGENDA_GUIDE_STEPS: Record<AgendaGuideRole, AgendaGuideStep[]> = {
  elder: [
    { target: "attach", titleKey: "agendaGuide.elderAttachTitle", textKey: "agendaGuide.elderAttachText", optional: true },
    { target: "analysis", titleKey: "agendaGuide.elderAnalysisTitle", textKey: "agendaGuide.elderAnalysisText", optional: true },
    { target: "respond", titleKey: "agendaGuide.elderRespondTitle", textKey: "agendaGuide.elderRespondText", optional: true },
  ],
  sc: [
    { target: "attach-add", titleKey: "agendaGuide.scAttachTitle", textKey: "agendaGuide.scAttachText", optional: false },
    { target: "analysis-import", titleKey: "agendaGuide.scAnalysisTitle", textKey: "agendaGuide.scAnalysisText", optional: false },
    { target: "publish", titleKey: "agendaGuide.scPublishTitle", textKey: "agendaGuide.scPublishText", optional: false },
  ],
};
/** Passos que valem para esta pauta: os opcionais só entram se o item existir na tela. */
export function guideStepsFor(role: AgendaGuideRole, has: (target: string) => boolean): AgendaGuideStep[] {
  return AGENDA_GUIDE_STEPS[role].filter((s) => !s.optional || has(s.target));
}

const doneKey = (role: AgendaGuideRole) => `agendaGuide.done.${role}`;
export const AGENDA_GUIDE_EVENT = "visitasc:agenda-guide";
export function agendaGuideSeen(role: AgendaGuideRole): boolean {
  try { return localStorage.getItem(doneKey(role)) === "1"; } catch { return true; }
}
export function markAgendaGuideSeen(role: AgendaGuideRole): void {
  try { localStorage.setItem(doneKey(role), "1"); } catch { /* sem espaço: o guia só reaparece */ }
}
/** Refaz o guia (botão "?" da Pauta). */
export function restartAgendaGuide(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AGENDA_GUIDE_EVENT));
}
