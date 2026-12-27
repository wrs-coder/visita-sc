// Retorno do link de confirmação do e-mail de recuperação.
// O link sempre volta para a tela de entrada do domínio oficial, com um aviso claro;
// a gravação do e-mail no cadastro é concluída sozinha na próxima entrada.

export const EMAIL_CONFIRM_ORIGIN = "https://visitasc.com.br";
const PARAM = "email";
const VALUE = "confirmado";
const PENDING_KEY = "visitasc.email-confirm-pending";

/** Destino do link: a própria origem no site; o domínio oficial no aplicativo (casca local) ou fora de https. */
export function emailConfirmRedirect(origin: string, native: boolean): string {
  const base = !native && /^https:\/\/(?!localhost\b)/i.test(origin) ? origin.replace(/\/+$/, "") : EMAIL_CONFIRM_ORIGIN;
  return `${base}/?${PARAM}=${VALUE}`;
}

export type EmailConfirmReturn = "none" | "confirmed" | "expired";

/** Lê o endereço da página: o link válido volta com ?email=confirmado; o vencido traz também um erro. */
export function readEmailConfirmReturn(search: string, hash: string): EmailConfirmReturn {
  const q = new URLSearchParams(search.replace(/^\?/, ""));
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const ours = q.get(PARAM) === VALUE;
  const failed = !!(q.get("error") || q.get("error_code") || h.get("error") || h.get("error_code"));
  if (ours) return failed ? "expired" : "confirmed";
  // Destino recusado pelo serviço: ele volta para a página inicial só com o tipo no endereço.
  if (h.get("type") === "email_change" && !failed) return "confirmed";
  return "none";
}

// Capturado ao carregar o arquivo, antes de a autenticação limpar o endereço.
const INITIAL: EmailConfirmReturn =
  typeof window === "undefined" ? "none" : readEmailConfirmReturn(window.location.search, window.location.hash);

export function initialEmailConfirmReturn(): EmailConfirmReturn {
  return INITIAL;
}

export function markEmailConfirmPending(): void {
  try { localStorage.setItem(PENDING_KEY, "1"); } catch { /* sem armazenamento: o Meu Perfil conclui depois */ }
}
export function isEmailConfirmPending(): boolean {
  try { return localStorage.getItem(PENDING_KEY) === "1"; } catch { return false; }
}
export function clearEmailConfirmPending(): void {
  try { localStorage.removeItem(PENDING_KEY); } catch { /* nada a limpar */ }
}
