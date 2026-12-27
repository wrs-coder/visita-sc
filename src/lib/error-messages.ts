// Tradutor único de erros: nenhuma tela mostra o texto técnico cru (quase sempre em inglês).
// Erros conhecidos viram frases no idioma do aplicativo; os demais erros de serviço viram
// uma frase simples. Mensagens escritas pelo próprio aplicativo (Error comum) são mantidas.
import i18n from "@/i18n";

export type ErrorKind =
  | "network" | "timeout" | "session" | "permission" | "rateLimit" | "duplicate" | "inUse"
  | "emailInvalid" | "emailTaken" | "passwordWeak" | "passwordSame" | "credentials" | "codeInvalid"
  | "generic";

type Loose = { message?: unknown; code?: unknown; status?: unknown; name?: unknown; details?: unknown; hint?: unknown; __isAuthError?: unknown };

function parts(e: unknown): { msg: string; code: string; status: number; name: string; service: boolean } {
  if (typeof e === "string") return { msg: e, code: "", status: 0, name: "", service: false };
  const o = (e && typeof e === "object" ? e : {}) as Loose;
  const msg = typeof o.message === "string" ? o.message : "";
  const code = typeof o.code === "string" ? o.code : "";
  const status = typeof o.status === "number" ? o.status : 0;
  const name = typeof o.name === "string" ? o.name : "";
  const service = !!code || !!status || o.__isAuthError === true || "details" in o || "hint" in o
    || /AuthError|AuthApiError|PostgrestError|StorageError|FunctionsError/.test(name);
  return { msg, code, status, name, service };
}

/** Tipo do erro; null quando é uma mensagem escrita pelo próprio aplicativo. */
export function classifyError(e: unknown): ErrorKind | null {
  const { msg, code, status, name, service } = parts(e);
  if (/failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(msg)) return "network";
  if (name === "AbortError" || /timed? ?out|timeout/i.test(msg)) return "timeout";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || status === 429
    || /rate limit|too many requests|for security purposes, you can only request/i.test(msg)) return "rateLimit";
  if (code === "email_exists" || /already (been )?registered|email.*already (in use|exists)/i.test(msg)) return "emailTaken";
  if (code === "email_address_invalid" || code === "email_address_not_authorized"
    || /email address.*(invalid|not allowed|not authorized)|invalid email|unable to validate email/i.test(msg)) return "emailInvalid";
  if (code === "same_password" || /different from the old password/i.test(msg)) return "passwordSame";
  if (code === "weak_password" || /password should|weak password|pwned|password.*at least/i.test(msg)) return "passwordWeak";
  if (code === "invalid_credentials" || /invalid login credentials/i.test(msg)) return "credentials";
  if (code === "otp_expired" || /token has expired or is invalid|invalid otp/i.test(msg)) return "codeInvalid";
  if (code === "23505" || /duplicate key/i.test(msg)) return "duplicate";
  if (code === "23503" || /violates foreign key/i.test(msg)) return "inUse";
  if (code === "42501" || status === 403 || /row-level security|permission denied|not authorized/i.test(msg)) return "permission";
  if (code === "PGRST301" || status === 401 || /jwt expired|invalid jwt|session (missing|expired|not found)|refresh token|^unauthorized/i.test(msg)) return "session";
  if (service) return "generic";
  return null;
}

/** Frase para mostrar ao usuário, no idioma escolhido no aplicativo. */
export function describeError(e: unknown, fallback?: string): string {
  const kind = classifyError(e);
  if (kind) {
    if (kind === "generic") console.error("[erro]", e);
    return i18n.t(`errors.${kind}`);
  }
  const { msg } = parts(e);
  if (msg.trim()) return msg;
  return fallback ?? i18n.t("errors.generic");
}
