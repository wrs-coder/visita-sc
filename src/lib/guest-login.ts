// Entrada por código de acesso compartilhada pelas telas de login.
// Guarda o retrato recebido para o painel abrir sem nova consulta e
// permite entrar sem internet quando o aparelho já tem os dados daquele código.
import { saveGuestSession, setSelectedCongregation } from "./guest-session";
import { loadSnapshot, saveSnapshot } from "./snapshot-cache";
import { accessRefusal, clearGuestAccess, guestDeviceKey, saveBlockedNotice } from "./guest-access";

export function hasLocalGuestData(code: string): boolean {
  if (loadSnapshot("guest", code)) return true;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`visita-sc:snap:guest:${code}:`)) return true;
    }
  } catch { /* noop */ }
  return false;
}

type Fetch = (args: { data: { inviteCode: string; pickCurrent?: boolean; deviceKey?: string } }) => Promise<unknown>;

/** Aparelho desconectado pelo superintendente: apaga daqui a programação guardada daquele código (anotações pessoais ficam). */
export function purgeGuestCopies(code: string): void {
  clearGuestAccess(code);
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k === `visita-sc:snap:guest:${code}` || k.startsWith(`visita-sc:snap:guest:${code}:`) || k === `visita-sc:agenda-cache:code.${code}`)) doomed.push(k);
    }
    doomed.forEach((k) => localStorage.removeItem(k));
  } catch { /* noop */ }
}

/** Acesso desconectado pelo superintendente: some a programação guardada e fica o aviso para a tela de exportação. */
export function markGuestBlocked(code: string, congregationName?: string | null): void {
  purgeGuestCopies(code);
  saveBlockedNotice(code, congregationName);
}

export type GuestLoginResult = "ok" | "invalid" | "network" | "identify" | "revoked" | "blocked" | "pending";

/** Retorna "ok", "invalid" (servidor recusou), "network" (sem rede e sem dados locais), "identify" (o ancião precisa se identificar) ou "revoked" (aparelho desconectado). */
export async function guestLogin(code: string, fetchSnap: Fetch): Promise<GuestLoginResult> {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (!offline) {
    try {
      const deviceKey = guestDeviceKey(code);
      const r = (await fetchSnap({ data: { inviteCode: code, pickCurrent: true, ...(deviceKey ? { deviceKey } : {}) } })) as {
        ok: boolean; selectedCongregationId?: string | null; congregationName?: string;
      };
      const refusal = accessRefusal(r);
      if (refusal === "blocked") { markGuestBlocked(code, r.congregationName); return "blocked"; }
      if (refusal === "revoked") { purgeGuestCopies(code); return "revoked"; }
      if (refusal === "pending") return "pending";
      if (refusal) return "identify";
      if (!r.ok) return "invalid";
      saveGuestSession(code);
      if (r.selectedCongregationId) {
        setSelectedCongregation(r.selectedCongregationId);
        saveSnapshot("guest", `${code}:${r.selectedCongregationId}`, r);
      }
      saveSnapshot("guest", code, r);
      return "ok";
    } catch { /* cai para os dados locais */ }
  }
  if (hasLocalGuestData(code)) {
    saveGuestSession(code);
    return "ok";
  }
  return "network";
}
