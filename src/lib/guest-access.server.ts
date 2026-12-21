// Conferência do aparelho no acesso por código (Corpo de Anciãos). Só servidor.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface AccessDevice {
  id: string;
  congregation_id: string;
  first_name: string;
  last_name: string;
  jw_username: string;
  jw_username_key: string;
  revoked_at: string | null;
  approved_at: string | null;
  last_seen_at: string;
}

const COLS = "id,congregation_id,first_name,last_name,jw_username,jw_username_key,revoked_at,approved_at,last_seen_at";
const TOUCH_MS = 60 * 60 * 1000;

export type DeviceCheck = { status: "ok"; device: AccessDevice } | { status: "identify" } | { status: "revoked" } | { status: "blocked" } | { status: "pending" };

/** Usuário do JW Hub desconectado pelo superintendente: fica barrado na congregação até ser liberado. */
export async function isBlockedUser(congregationId: string, jwUsernameKey: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from("congregation_access_blocks").select("id")
    .eq("congregation_id", congregationId).eq("jw_username_key", jwUsernameKey).maybeSingle();
  return !!data;
}

/** O aparelho só vale para a congregação em que se identificou e enquanto não foi desconectado. */
export async function checkGuestDevice(congregationId: string, deviceKey: string | undefined): Promise<DeviceCheck> {
  if (!deviceKey) return { status: "identify" };
  const { data } = await supabaseAdmin.from("congregation_access_devices").select(COLS)
    .eq("key_hash", await sha256Hex(deviceKey)).maybeSingle();
  const row = data as AccessDevice | null;
  if (!row || row.congregation_id !== congregationId) return { status: "identify" };
  if (row.revoked_at) return { status: (await isBlockedUser(congregationId, row.jw_username_key)) ? "blocked" : "revoked" };
  // Identificado, mas o superintendente ainda não aprovou: nada da congregação é entregue.
  if (!row.approved_at) return { status: "pending" };
  if (Date.now() - Date.parse(row.last_seen_at) > TOUCH_MS) {
    await supabaseAdmin.from("congregation_access_devices").update({ last_seen_at: new Date().toISOString() }).eq("id", row.id);
  }
  return { status: "ok", device: row };
}

export const ACCESS_MESSAGES = {
  identify: "Identifique-se para continuar. Se o aplicativo não pedir seus dados, atualize o Visita SC.",
  revoked: "Este aparelho foi desconectado pelo superintendente de circuito.",
  blocked: "Este acesso foi desconectado pelo superintendente de circuito. Peça a ele que libere o seu usuário.",
  pending: "Seu pedido de acesso aguarda a aprovação do superintendente de circuito.",
} as const;

export async function elderCongregation(code: string): Promise<{ id: string; name: string; superintendent_id: string } | null> {
  if (code.endsWith("*")) return null;
  const { data } = await supabaseAdmin.from("congregations").select("id,name,superintendent_id").eq("invite_code", code).maybeSingle();
  return data ?? null;
}

/** Usado pelas funções da Pauta: código + aparelho liberado. Devolve o motivo da recusa. */
export async function guardInvite(code: string, deviceKey: string | undefined): Promise<null | { ok: false; error: string; reason: "identify" | "revoked" | "blocked" | "pending" }> {
  const cong = await elderCongregation(code);
  if (!cong) return null; // código inválido: a função segue e responde como antes
  const check = await checkGuestDevice(cong.id, deviceKey);
  if (check.status === "ok") return null;
  return { ok: false, error: ACCESS_MESSAGES[check.status], reason: check.status };
}
