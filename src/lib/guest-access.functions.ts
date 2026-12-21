// Acesso do Corpo de Anciãos por código: identificação obrigatória, segundo
// aparelho por código temporário e a lista que o superintendente controla.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_DEVICES_PER_MEMBER, PAIRING_MINUTES, cleanJwUsername, cleanName, jwUsernameKey } from "@/lib/guest-access";

const codeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,12}$/);
const keySchema = z.string().regex(/^[a-f0-9]{48}$/);
const nameSchema = z.string().transform(cleanName).pipe(z.string().min(2).max(60));
const userSchema = z.string().transform(cleanJwUsername).pipe(z.string().regex(/^\S{3,80}$/));
const deviceSchema = { label: z.string().trim().max(80), platform: z.enum(["android", "ios", "web"]) };
const MAX_PER_CONGREGATION = 90;
const MAX_ATTEMPTS = 5;

export const registerGuestAccess = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ inviteCode: codeSchema, firstName: nameSchema, lastName: nameSchema, jwUsername: userSchema, deviceKey: keySchema, ...deviceSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { elderCongregation, sha256Hex } = await import("./guest-access.server");
    const cong = await elderCongregation(data.inviteCode);
    if (!cong) return { ok: false as const, reason: "invalid" as const, error: "Código inválido." };
    const keyHash = await sha256Hex(data.deviceKey);
    const userKey = jwUsernameKey(data.jwUsername);
    const { data: rows } = await supabaseAdmin.from("congregation_access_devices")
      .select("id,key_hash,jw_username_key").eq("congregation_id", cong.id).is("revoked_at", null);
    const active = rows ?? [];
    const own = active.find((r) => r.key_hash === keyHash);
    // Mesmo usuário já liberado em outro aparelho: o segundo aparelho entra pelo código temporário.
    if (active.some((r) => r.jw_username_key === userKey && r.key_hash !== keyHash)) {
      return { ok: false as const, reason: "taken" as const, error: "Este usuário já tem acesso em outro aparelho." };
    }
    if (!own && active.length >= MAX_PER_CONGREGATION) {
      return { ok: false as const, reason: "full" as const, error: "Esta congregação atingiu o limite de aparelhos. Fale com o superintendente de circuito." };
    }
    const { error } = await supabaseAdmin.from("congregation_access_devices").upsert({
      congregation_id: cong.id, first_name: data.firstName, last_name: data.lastName, jw_username: data.jwUsername, jw_username_key: userKey,
      key_hash: keyHash, label: data.label, platform: data.platform, last_seen_at: new Date().toISOString(), revoked_at: null,
    }, { onConflict: "key_hash" });
    if (error) throw new Error("Não foi possível registrar o acesso.");
    return { ok: true as const, congregationName: cong.name };
  });

/** Aparelho já liberado gera o código de 6 dígitos (5 minutos, uso único) para outro aparelho do mesmo ancião. */
export const createGuestPairing = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ inviteCode: codeSchema, deviceKey: keySchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ACCESS_MESSAGES, checkGuestDevice, elderCongregation, sha256Hex } = await import("./guest-access.server");
    const cong = await elderCongregation(data.inviteCode);
    if (!cong) return { ok: false as const, error: "Código inválido." };
    const check = await checkGuestDevice(cong.id, data.deviceKey);
    if (check.status !== "ok") return { ok: false as const, reason: check.status, error: ACCESS_MESSAGES[check.status] };
    const { count } = await supabaseAdmin.from("congregation_access_devices").select("id", { count: "exact", head: true })
      .eq("congregation_id", cong.id).eq("jw_username_key", check.device.jw_username_key).is("revoked_at", null);
    if ((count ?? 0) >= MAX_DEVICES_PER_MEMBER) {
      return { ok: false as const, reason: "limit" as const, error: `Você já usa ${MAX_DEVICES_PER_MEMBER} aparelhos. Peça ao superintendente para desconectar um deles.` };
    }
    await supabaseAdmin.from("congregation_access_pairings").delete().eq("device_id", check.device.id);
    const n = new Uint32Array(1);
    crypto.getRandomValues(n);
    const code = String((n[0] ?? 0) % 1_000_000).padStart(6, "0");
    const expiresAt = new Date(Date.now() + PAIRING_MINUTES * 60_000).toISOString();
    const { error } = await supabaseAdmin.from("congregation_access_pairings")
      .insert({ congregation_id: cong.id, device_id: check.device.id, code_hash: await sha256Hex(`${cong.id}:${code}`), expires_at: expiresAt });
    if (error) throw new Error("Não foi possível gerar o código.");
    return { ok: true as const, code, expiresAt };
  });

/** Novo aparelho entra com o código temporário e herda a identificação do aparelho que gerou o código. */
export const redeemGuestPairing = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ inviteCode: codeSchema, pairingCode: z.string().regex(/^\d{6}$/), deviceKey: keySchema, ...deviceSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { elderCongregation, sha256Hex } = await import("./guest-access.server");
    const cong = await elderCongregation(data.inviteCode);
    if (!cong) return { ok: false as const, reason: "invalid" as const, error: "Código inválido." };
    const now = new Date().toISOString();
    const { data: open } = await supabaseAdmin.from("congregation_access_pairings").select("id,device_id,code_hash,attempts")
      .eq("congregation_id", cong.id).is("used_at", null).gt("expires_at", now).lt("attempts", MAX_ATTEMPTS);
    const hash = await sha256Hex(`${cong.id}:${data.pairingCode}`);
    const hit = (open ?? []).find((p) => p.code_hash === hash);
    if (!hit) {
      // Cada erro gasta uma tentativa de todos os códigos abertos da congregação.
      await Promise.all((open ?? []).map((p) => supabaseAdmin.from("congregation_access_pairings").update({ attempts: p.attempts + 1 }).eq("id", p.id)));
      return { ok: false as const, reason: "wrong" as const, error: "Código temporário incorreto ou vencido." };
    }
    // Uso único: só segue quem conseguir marcar o código como usado.
    const { data: taken } = await supabaseAdmin.from("congregation_access_pairings").update({ used_at: now }).eq("id", hit.id).is("used_at", null).select("id");
    if (!taken?.length) return { ok: false as const, reason: "wrong" as const, error: "Código temporário incorreto ou vencido." };
    const { data: source } = await supabaseAdmin.from("congregation_access_devices")
      .select("first_name,last_name,jw_username,jw_username_key,revoked_at").eq("id", hit.device_id).maybeSingle();
    if (!source || source.revoked_at) return { ok: false as const, reason: "wrong" as const, error: "Código temporário incorreto ou vencido." };
    const { count } = await supabaseAdmin.from("congregation_access_devices").select("id", { count: "exact", head: true })
      .eq("congregation_id", cong.id).eq("jw_username_key", source.jw_username_key).is("revoked_at", null);
    if ((count ?? 0) >= MAX_DEVICES_PER_MEMBER) {
      return { ok: false as const, reason: "limit" as const, error: `Limite de ${MAX_DEVICES_PER_MEMBER} aparelhos por ancião.` };
    }
    const { error } = await supabaseAdmin.from("congregation_access_devices").upsert({
      congregation_id: cong.id, first_name: source.first_name, last_name: source.last_name, jw_username: source.jw_username, jw_username_key: source.jw_username_key,
      key_hash: await sha256Hex(data.deviceKey), label: data.label, platform: data.platform, last_seen_at: now, revoked_at: null,
    }, { onConflict: "key_hash" });
    if (error) throw new Error("Não foi possível liberar este aparelho.");
    return { ok: true as const, congregationName: cong.name, firstName: source.first_name, lastName: source.last_name, jwUsername: source.jw_username };
  });

// ---- Superintendente: lista "Acessos por código" em Congregações ----
export interface CodeAccessDevice {
  id: string;
  congregationId: string;
  firstName: string;
  lastName: string;
  jwUsername: string;
  label: string;
  kind: "phone" | "computer";
  lastSeenAt: string;
  createdAt: string;
}

export const listCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Lido como o próprio superintendente: a regra do banco só entrega as congregações dele.
    const { data, error } = await context.supabase.from("congregation_access_devices")
      .select("id,congregation_id,first_name,last_name,jw_username,label,platform,last_seen_at,created_at")
      .is("revoked_at", null).order("last_name").order("first_name").order("last_seen_at", { ascending: false }).limit(1000);
    if (error) return { ok: false as const, error: "Não foi possível carregar os acessos.", devices: [] as CodeAccessDevice[] };
    const devices: CodeAccessDevice[] = (data ?? []).map((r) => ({
      id: r.id, congregationId: r.congregation_id, firstName: r.first_name, lastName: r.last_name, jwUsername: r.jw_username,
      label: r.label, kind: r.platform === "web" && !/Android|iPhone|iOS|iPad/.test(r.label) ? "computer" : "phone",
      lastSeenAt: r.last_seen_at, createdAt: r.created_at,
    }));
    return { ok: true as const, devices };
  });

export const revokeCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ deviceIds: z.array(z.string().uuid()).min(1).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    // Só desconecta o que o superintendente consegue ver (congregações dele).
    const { data: mine } = await context.supabase.from("congregation_access_devices").select("id,congregation_id").in("id", data.deviceIds);
    const ids = (mine ?? []).map((r) => r.id);
    if (!ids.length) return { ok: false as const, error: "Acesso não encontrado." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("congregation_access_devices").update({ revoked_at: new Date().toISOString() }).in("id", ids);
    if (error) return { ok: false as const, error: "Não foi possível desconectar." };
    await supabaseAdmin.from("congregation_access_pairings").delete().in("device_id", ids);
    // Registros desconectados há mais de 30 dias saem de vez (o aviso ao aparelho já não é necessário).
    const congIds = [...new Set((mine ?? []).map((r) => r.congregation_id))];
    await supabaseAdmin.from("congregation_access_devices").delete().in("congregation_id", congIds)
      .lt("revoked_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    return { ok: true as const, count: ids.length };
  });
