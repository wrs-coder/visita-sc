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
    if (step === null) { localStorage.removeItem(GUIDE_KEY); localStorage.removeItem(AUTO_KEY); }
    else localStorage.setItem(GUIDE_KEY, String(step));
  } catch { /* ignore */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(GUIDE_EVENT));
}
export function startGuide(): void {
  try { localStorage.removeItem(AUTO_KEY); } catch { /* ignore */ }
  setGuideStep(1);
}
export function finishGuide(): void { setGuideStep(null); }

// Quem já tinha conta e atualiza o app: o guia abre uma vez por aparelho, direto no que falta
// (nome completo ou e-mail pessoal) e segue para o Programa da visita. Cadastro completo = não abre.
const AUTO_KEY = "firstRun.guideAuto";
const AUTO_CHECKED_KEY = "firstRun.guideAutoChecked";
const INTERNAL_EMAIL = /@visita-sc\.local$/i;
/** Há um e-mail pessoal? O endereço interno das contas por nome de usuário não conta. */
export function hasPersonalEmail(emails: Array<string | null | undefined>): boolean {
  return emails.some((e) => !!e && !!e.trim() && !INTERNAL_EMAIL.test(e.trim()));
}
/** Passo em que o guia automático começa: 1 falta o nome, 2 falta só o e-mail, null nada falta. */
export function profileGuideEntry(fullName: string | null | undefined, emails: Array<string | null | undefined>): GuideStep | null {
  if (!(fullName ?? "").trim()) return 1;
  return hasPersonalEmail(emails) ? null : 2;
}
/** Depois de salvar o nome: no guia automático, pula o e-mail quando ele já existe. */
export function stepAfterName(emails: Array<string | null | undefined>): GuideStep {
  return isAutoGuide() && hasPersonalEmail(emails) ? 3 : 2;
}
export function isAutoGuide(): boolean {
  try { return localStorage.getItem(AUTO_KEY) === "1"; } catch { return false; }
}
export function startAutoGuide(step: GuideStep): void {
  try { localStorage.setItem(AUTO_KEY, "1"); } catch { /* ignore */ }
  setGuideStep(step);
}
export function autoGuideChecked(): boolean {
  try { return localStorage.getItem(AUTO_CHECKED_KEY) === "1"; } catch { return true; }
}
export function markAutoGuideChecked(): void {
  try { localStorage.setItem(AUTO_CHECKED_KEY, "1"); } catch { /* ignore */ }
}
