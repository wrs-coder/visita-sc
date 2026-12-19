// Aparelhos conectados à conta: cada aparelho se identifica ao entrar e o
// dono pode encerrar a conta nos outros. Tudo passa pelo servidor.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deviceLabelFromUA } from "@/lib/device-label";

const keySchema = z.string().regex(/^[a-f0-9]{48}$/);
const sessionOf = (claims: unknown): string | null => {
  const sid = (claims as { session_id?: unknown } | null)?.session_id;
  return typeof sid === "string" ? sid : null;
};

export interface AccountDevice {
  sessionId: string;
  label: string;
  kind: "phone" | "computer";
  lastUsedAt: string | null;
  current: boolean;
}

export const registerDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ deviceKey: keySchema, label: z.string().trim().max(80), platform: z.enum(["android", "ios", "web"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const sessionId = sessionOf(context.claims);
    const { data: row } = await supabaseAdmin.from("account_devices")
      .select("user_id,session_id,revoked_at").eq("device_key", data.deviceKey).maybeSingle();
    // Desconectado por outro aparelho e ainda com a entrada antiga: avisa para sair.
    if (row?.revoked_at && row.user_id === userId && row.session_id === sessionId) return { ok: true as const, revoked: true };
    const { error } = await supabaseAdmin.from("account_devices").upsert({
      device_key: data.deviceKey, user_id: userId, session_id: sessionId,
      label: data.label, platform: data.platform, last_seen_at: new Date().toISOString(), revoked_at: null,
    }, { onConflict: "device_key" });
    if (error) return { ok: false as const, revoked: false };
    return { ok: true as const, revoked: false };
  });

/** Sem conta: o aparelho só pergunta, pela própria chave secreta, se foi desconectado. */
export const deviceStatus = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ deviceKey: keySchema }).parse(input))
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin.from("account_devices").select("revoked_at").eq("device_key", data.deviceKey).maybeSingle();
    return { revoked: !!row?.revoked_at };
  });

export const listDevices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const current = sessionOf(context.claims);
    const [{ data: sessions, error }, { data: rows }] = await Promise.all([
      supabaseAdmin.rpc("account_sessions", { _user_id: userId }),
      supabaseAdmin.from("account_devices").select("id,session_id,label,platform,last_seen_at,revoked_at").eq("user_id", userId),
    ]);
    if (error) return { ok: false as const, error: "Não foi possível carregar os aparelhos.", devices: [] as AccountDevice[] };
    const live = new Set((sessions ?? []).map((s) => s.id));
    const bySession = new Map((rows ?? []).filter((r) => r.session_id && !r.revoked_at).map((r) => [r.session_id as string, r]));
    const devices: AccountDevice[] = (sessions ?? []).map((s) => {
      const row = bySession.get(s.id);
      const ua = deviceLabelFromUA(s.user_agent);
      const seen = [s.last_used_at, row?.last_seen_at].filter((x): x is string => !!x).sort().pop() ?? null;
      return {
        sessionId: s.id,
        label: row?.label || ua.label,
        kind: row ? (row.platform === "web" ? ua.kind : "phone") : ua.kind,
        lastUsedAt: seen,
        current: s.id === current,
      };
    }).sort((a, b) => Number(b.current) - Number(a.current) || (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? ""));
    // Registros de entradas que já não existem deixam de valer.
    const stale = (rows ?? []).filter((r) => !r.revoked_at && (!r.session_id || !live.has(r.session_id))).map((r) => r.id);
    if (stale.length) await supabaseAdmin.from("account_devices").delete().in("id", stale);
    return { ok: true as const, devices };
  });

async function revoke(userId: string, sessionIds: string[]): Promise<boolean> {
  if (!sessionIds.length) return true;
  const { error } = await supabaseAdmin.rpc("revoke_account_sessions", { _user_id: userId, _session_ids: sessionIds });
  if (error) { console.error("[revoke]", error.message); return false; }
  await supabaseAdmin.from("account_devices").update({ revoked_at: new Date().toISOString() }).eq("user_id", userId).in("session_id", sessionIds);
  return true;
}

export const revokeDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ sessionId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.sessionId === sessionOf(context.claims)) return { ok: false as const, error: "Para sair deste aparelho, use o botão Sair." };
    return (await revoke(context.userId, [data.sessionId])) ? { ok: true as const } : { ok: false as const, error: "Não foi possível desconectar." };
  });

export const revokeOtherDevices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const current = sessionOf(context.claims);
    if (!current) return { ok: false as const, error: "Não foi possível identificar este aparelho." };
    const { data: sessions, error } = await supabaseAdmin.rpc("account_sessions", { _user_id: context.userId });
    if (error) return { ok: false as const, error: "Não foi possível desconectar." };
    const others = (sessions ?? []).map((s) => s.id).filter((id) => id !== current);
    return (await revoke(context.userId, others)) ? { ok: true as const, count: others.length } : { ok: false as const, error: "Não foi possível desconectar." };
  });
