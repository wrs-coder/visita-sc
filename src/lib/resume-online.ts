// Retomada da conta depois de uma entrada por PIN sem servidor.
//
// Ao reiniciar o aparelho, a entrada é pelo PIN; se o servidor não confirma
// a conta em poucos segundos, o app liga o "Modo Offline". Antes, só o botão
// "Sair" desligava esse modo — a sincronização ficava parada mesmo com a
// internet de volta. Aqui o modo é provisório: quando há sinal, o app renova
// a conta em silêncio com a chave mais nova guardada no aparelho e volta ao
// normal. Nada é apagado quando o servidor recusa: só um aviso fino aparece.

import { readStoredSession, storedSessionKey } from "@/lib/auth-attach-safe";
import { isUnavailableStatus, noteCloudFailure, noteCloudOk } from "@/lib/cloud-status";
import { readSessionBackup, saveSessionBackup } from "@/lib/session-backup";

export const RESUME_REFUSED_EVENT = "visita-sc:resume-refused";
export const RESUME_OK_EVENT = "visita-sc:resume-ok";
const RESUME_TIMEOUT_MS = 8000;
const RESUME_GAP_MS = 60_000;

export type SessionLike = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number | null;
  user?: { id?: string } | null;
};

export type ResumeResult = "ok" | "skip" | "offline" | "down" | "refused";

/**
 * Entre as cópias da sessão guardadas no aparelho, devolve a mais nova que
 * ainda pode ser renovada. A do cofre do PIN costuma ser a mais velha, e
 * usar uma chave velha faz o servidor recusar a conta.
 */
export function pickFreshestSession(candidates: Array<SessionLike | null | undefined>, userId?: string | null): SessionLike | null {
  let best: SessionLike | null = null;
  for (const c of candidates) {
    if (!c?.access_token || !c.refresh_token) continue;
    if (userId && c.user?.id && c.user.id !== userId) continue;
    if (!best || (c.expires_at ?? 0) > (best.expires_at ?? 0)) best = c;
  }
  return best;
}

/** Recusa definitiva do servidor (chave revogada ou conta sem acesso). */
export function isRefusedRefresh(status: number, body: unknown): boolean {
  if (status !== 400 && status !== 401 && status !== 403) return false;
  const b = (body ?? {}) as { error?: unknown; error_code?: unknown; code?: unknown; msg?: unknown; error_description?: unknown };
  const text = [b.error, b.error_code, b.code, b.msg, b.error_description].filter((x) => typeof x === "string").join(" ").toLowerCase();
  return /invalid_grant|refresh_token|session_not_found|user_not_found|user_banned|invalid refresh/.test(text);
}

export type ResumeDeps = {
  isOfflineMode: () => boolean;
  online: () => boolean;
  candidates: () => Array<SessionLike | null>;
  fetcher: (url: string, init: RequestInit) => Promise<Response>;
  baseUrl: string;
  apiKey: string;
  /** Guarda a sessão nova, volta ao modo normal e entrega a sessão ao app. */
  apply: (session: SessionLike & Record<string, unknown>) => Promise<void>;
  onRefused: () => void;
  now?: () => number;
};

let lastTry = 0;
let inflight: Promise<ResumeResult> | null = null;

export function resumeOnlineWith(deps: ResumeDeps, force = false): Promise<ResumeResult> {
  if (!deps.isOfflineMode()) return Promise.resolve("skip");
  if (!deps.online()) return Promise.resolve("offline");
  const now = (deps.now ?? Date.now)();
  if (!force && now - lastTry < RESUME_GAP_MS) return Promise.resolve("skip");
  if (inflight) return inflight;
  lastTry = now;
  inflight = (async (): Promise<ResumeResult> => {
    const best = pickFreshestSession(deps.candidates());
    if (!best?.refresh_token) { deps.onRefused(); return "refused"; }
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl?.abort(), RESUME_TIMEOUT_MS);
    try {
      const res = await deps.fetcher(`${deps.baseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: deps.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: best.refresh_token }),
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      let body: unknown = null;
      try { body = await res.json(); } catch { /* página de erro sem JSON */ }
      if (res.ok) {
        const s = body as (SessionLike & Record<string, unknown>) | null;
        if (!s?.access_token || !s.refresh_token) return "down";
        noteCloudOk();
        await deps.apply(s);
        return "ok";
      }
      if (isRefusedRefresh(res.status, body)) { deps.onRefused(); return "refused"; }
      if (isUnavailableStatus(res.status)) noteCloudFailure();
      return "down";
    } catch {
      return "offline";
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => { inflight = null; });
  return inflight;
}

/** Tenta voltar ao modo normal; só age quando o Modo Offline está ligado. */
export async function resumeOnline(force = false): Promise<ResumeResult> {
  if (typeof window === "undefined") return "skip";
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  if (!base || !key) return "skip";
  const mode = await import("@/lib/connection-mode");
  return resumeOnlineWith({
    isOfflineMode: mode.isOfflineMode,
    online: () => typeof navigator === "undefined" || navigator.onLine !== false,
    candidates: () => [readStoredSession() as SessionLike | null, readSessionBackup() as SessionLike | null],
    fetcher: (u, i) => mode.rawFetch(u, i),
    baseUrl: base,
    apiKey: key,
    apply: async (s) => {
      if (!s.expires_at && typeof s["expires_in"] === "number") s.expires_at = Math.floor(Date.now() / 1000) + (s["expires_in"] as number);
      saveSessionBackup(s);
      const k = storedSessionKey();
      try { if (k) localStorage.setItem(k, JSON.stringify(s)); } catch { /* sem espaço: a segunda cópia já tem */ }
      mode.setMode("online");
      const { clearOfflineSession } = await import("@/lib/offline-session");
      clearOfflineSession();
      const { supabase } = await import("@/integrations/supabase/client");
      try {
        await Promise.race([
          supabase.auth.setSession({ access_token: s.access_token as string, refresh_token: s.refresh_token as string }),
          new Promise((r) => setTimeout(r, 6000)),
        ]);
      } catch { /* a sessão já está guardada; o app a lê na próxima chamada */ }
      window.dispatchEvent(new CustomEvent(RESUME_OK_EVENT));
      const { flushQueue } = await import("@/lib/offline-queue");
      void flushQueue().catch(() => undefined);
    },
    onRefused: () => window.dispatchEvent(new CustomEvent(RESUME_REFUSED_EVENT)),
  }, force);
}

/** Apenas para testes. */
export function __resetResumeForTests() {
  lastTry = 0;
  inflight = null;
}
