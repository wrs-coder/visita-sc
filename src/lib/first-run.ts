// Primeira entrada de uma conta nova de superintendente: abre "Meu Perfil"
// com um aviso de boas-vindas. Estado só no aparelho (localStorage).
const KEY = "firstRun.welcome";

export function markFirstRun(): void {
  try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
}
export function isFirstRunPending(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function finishFirstRun(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
/** Rota de destino após criar a conta de superintendente. */
export function afterSuperSignupRoute(): "/perfil" {
  markFirstRun();
  return "/perfil";
}

// Acesso guiado da comissão de serviço (conta nova de ancião): 1 nome, 2 e-mail, 3 Programa da visita.
// Só no aparelho; pode ser pulado e reaberto pela Ajuda.
const GUIDE_KEY = "firstRun.guide";
export const GUIDE_EVENT = "visitasc:guide-step";
export type GuideStep = 1 | 2 | 3;

export function guideStep(): GuideStep | null {
  try {
    const v = localStorage.getItem(GUIDE_KEY);
    return v === "1" ? 1 : v === "2" ? 2 : v === "3" ? 3 : null;
  } catch { return null; }
}
export function setGuideStep(step: GuideStep | null): void {
  try {
    if (step === null) localStorage.removeItem(GUIDE_KEY);
    else localStorage.setItem(GUIDE_KEY, String(step));
  } catch { /* ignore */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GUIDE_EVENT));
}
export function startGuide(): void { setGuideStep(1); }
export function finishGuide(): void { setGuideStep(null); }
