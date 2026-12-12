// Segunda cópia da sessão de quem entrou neste aparelho.
//
// A biblioteca de login apaga a sessão guardada quando o servidor recusa a
// renovação por um erro que não é de rede (servidor parado/pausado). Sem
// esta cópia, o app abriria na tela de login — que não funciona com o
// servidor fora. A cópia só é apagada pelo botão "Sair".

import { storedSessionKey } from "@/lib/auth-attach-safe";

const KEY = "visita-sc:session-backup";
const RESTORE_GAP_MS = 5 * 60_000;

export type BackupSession = {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  user: { id: string; email?: string } & Record<string, unknown>;
} & Record<string, unknown>;

export function saveSessionBackup(session: unknown): void {
  if (typeof window === "undefined") return;
  const s = session as Partial<BackupSession> | null;
  if (!s?.access_token || !s.user?.id) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* quota */
  }
}

export function readSessionBackup(): BackupSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<BackupSession>;
    return s?.access_token && s.user?.id ? (s as BackupSession) : null;
  } catch {
    return null;
  }
}

export function clearSessionBackup(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

let lastRestore = 0;

/**
 * Devolve a sessão ao lugar onde a biblioteca de login a procura, para que
 * ela tente renovar de novo quando o servidor voltar. Fora de uma queda
 * confirmada (`force`), no máximo uma vez a cada 5 minutos.
 */
export function restoreStoredSession(force = false, now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  const key = storedSessionKey();
  const backup = readSessionBackup();
  if (!key || !backup) return false;
  try {
    if (localStorage.getItem(key)) return false;
    if (!force && now - lastRestore < RESTORE_GAP_MS) return false;
    lastRestore = now;
    localStorage.setItem(key, JSON.stringify(backup));
    return true;
  } catch {
    return false;
  }
}

/** Apenas para testes. */
export function __resetSessionBackupForTests() {
  lastRestore = 0;
}
