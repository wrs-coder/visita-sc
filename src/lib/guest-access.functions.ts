// Acesso do Corpo de Anciãos por código: identificação obrigatória, segundo
// aparelho por código temporário e a lista que o superintendente controla.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_ALLOWED_PER_CONGREGATION, nameKeys, namesMatch } from "@/lib/elder-list";
import { shouldAutoApproveListedDevice, MAX_DEVICES_PER_MEMBER, PAIRING_MINUTES, cleanJwUsername, cleanName, jwUsernameKey } from "@/lib/guest-access";

const codeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,12}$/);
const keySchema = z.string().regex(/^[a-f0-9]{48}$/);
const nameSchema = z.string().transform(cleanName).pipe(z.string().min(2).max(60));
const userSchema = z.string().transform(cleanJwUsername).pipe(z.string().regex(/^\S{3,80}$/));
const deviceSchema = { label: z.string().trim().max(80), platform: z.enum(["android", "ios", "web"]) };
const MAX_PER_CONGREGATION = 90;
const MAX_ATTEMPTS = 5;
const MAX_PENDING_PER_CONGREGATION = 20;

export const registerGuestAccess = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ inviteCode: codeSchema, firstName: nameSchema, lastName: nameSchema, jwUsername: userSchema, deviceKey: keySchema, ...deviceSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ACCESS_MESSAGES, elderCongregation, isBlockedUser, sha256Hex } = await import("./guest-access.server");
    const cong = await elderCongregation(data.inviteCode);
    if (!cong) return { ok: false as const, reason: "invalid" as const, error: "Código inválido." };
    const keyHash = await sha256Hex(data.deviceKey);
    const userKey = jwUsernameKey(data.jwUsername);
    // Desconectado pelo superintendente: não volta com os mesmos dados até ser liberado.
    if (await isBlockedUser(cong.id, userKey)) return { ok: false as const, reason: "blocked" as const, error: ACCESS_MESSAGES.blocked, congregationName: cong.name };
    const { data: rows } = await supabaseAdmin.from("congregation_access_devices")
      .select("id,key_hash,jw_username_key,approved_at").eq("congregation_id", cong.id).is("revoked_at", null);
    const active = rows ?? [];
    const own = active.find((r) => r.key_hash === keyHash);
    const others = active.filter((r) => r.jw_username_key === userKey && r.key_hash !== keyHash);
    const hasOtherApproved = others.some((r) => r.approved_at);
    if (!own && active.length >= MAX_PER_CONGREGATION) {
      return { ok: false as const, reason: "full" as const, error: "Esta congregação atingiu o limite de aparelhos. Fale com o superintendente de circuito." };
    }
    // Um pedido por usuário: o pedido antigo, ainda sem aprovação, dá lugar ao deste aparelho.
    const stale = others.filter((r) => !r.approved_at).map((r) => r.id);
    if (!own?.approved_at && active.filter((r) => !r.approved_at && r.id !== own?.id && !stale.includes(r.id)).length >= MAX_PENDING_PER_CONGREGATION) {
      return { ok: false as const, reason: "full" as const, error: "Há muitos pedidos aguardando nesta congregação. Fale com o superintendente de circuito." };
    }
    if (stale.length) await supabaseAdmin.from("congregation_access_devices").delete().in("id", stale).is("approved_at", null);
    // Lista prévia: usuário e nomes conferem com a lista do superintendente → entra aprovado na hora,
    // a menos que ele exija aprovar todos nesta congregação. Fora disso, o pedido aguarda.
    let byList = false;
    if (!own?.approved_at) {
      const [{ data: listed }, { data: setting }] = await Promise.all([
        supabaseAdmin.from("congregation_access_allowed").select("name_keys").eq("congregation_id", cong.id).eq("jw_username_key", userKey).maybeSingle(),
        supabaseAdmin.from("congregations").select("access_list_needs_approval").eq("id", cong.id).maybeSingle(),
      ]);
      byList = shouldAutoApproveListedDevice(hasOtherApproved,!!setting?.access_list_needs_approval,!!listed && namesMatch(listed.name_keys ?? [], data.firstName, data.lastName));
    }
    const now = new Date().toISOString();
    const { data: savedDevice, error } = await supabaseAdmin.from("congregation_access_devices").upsert({
      congregation_id: cong.id, first_name: data.firstName, last_name: data.lastName, jw_username: data.jwUsername, jw_username_key: userKey,
      key_hash: keyHash, label: data.label, platform: data.platform, last_seen_at: now, revoked_at: null,
      ...(byList ? { approved_at: now, approved_by_list: true } : {}),
    }, { onConflict: "key_hash" }).select("approved_at").single();
    if (error) throw new Error("Não foi possível registrar o acesso.");
    // Sem a lista, a aprovação nunca é gravada aqui: aparelho novo fica aguardando; aparelho já aprovado continua aprovado.
    return { ok: true as const, congregationName: cong.name, pending: !savedDevice?.approved_at };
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
      .eq("congregation_id", cong.id).eq("jw_username_key", check.device.jw_username_key).is("revoked_at", null).not("approved_at", "is", null);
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
    const { ACCESS_MESSAGES, elderCongregation, isBlockedUser, sha256Hex } = await import("./guest-access.server");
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
      .select("first_name,last_name,jw_username,jw_username_key,revoked_at,approved_at").eq("id", hit.device_id).maybeSingle();
    if (!source || source.revoked_at || !source.approved_at) return { ok: false as const, reason: "wrong" as const, error: "Código temporário incorreto ou vencido." };
    if (await isBlockedUser(cong.id, source.jw_username_key)) return { ok: false as const, reason: "blocked" as const, error: ACCESS_MESSAGES.blocked, congregationName: cong.name };
    const { count } = await supabaseAdmin.from("congregation_access_devices").select("id", { count: "exact", head: true })
      .eq("congregation_id", cong.id).eq("jw_username_key", source.jw_username_key).is("revoked_at", null).not("approved_at", "is", null);
    if ((count ?? 0) >= MAX_DEVICES_PER_MEMBER) {
      return { ok: false as const, reason: "limit" as const, error: `Limite de ${MAX_DEVICES_PER_MEMBER} aparelhos por ancião.` };
    }
    const { error } = await supabaseAdmin.from("congregation_access_devices").upsert({
      congregation_id: cong.id, first_name: source.first_name, last_name: source.last_name, jw_username: source.jw_username, jw_username_key: source.jw_username_key,
      key_hash: await sha256Hex(data.deviceKey), label: data.label, platform: data.platform, last_seen_at: now, revoked_at: null,
      // Parte de um aparelho já aprovado do mesmo ancião: entra aprovado.
      approved_at: now,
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
  /** Nulo = pedido aguardando a aprovação do superintendente. */
  approvedAt: string | null;
  /** Entrou sozinho por estar na lista prévia. */
  byList: boolean;
}

export interface CodeAccessAllowed { id: string; congregationId: string; fullName: string; jwUsername: string }

export interface CodeAccessBlock { id: string; congregationId: string; firstName: string; lastName: string; jwUsername: string; blockedAt: string }

export const listCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Lido como o próprio superintendente: a regra do banco só entrega as congregações dele.
    const { data, error } = await context.supabase.from("congregation_access_devices")
      .select("id,congregation_id,first_name,last_name,jw_username,label,platform,last_seen_at,created_at,approved_at,approved_by_list")
      .is("revoked_at", null).order("last_name").order("first_name").order("last_seen_at", { ascending: false }).limit(1000);
    if (error) return { ok: false as const, error: "Não foi possível carregar os acessos.", devices: [] as CodeAccessDevice[], blocks: [] as CodeAccessBlock[], allowed: [] as CodeAccessAllowed[], needsApproval: [] as string[] };
    const { data: blockRows } = await context.supabase.from("congregation_access_blocks")
      .select("id,congregation_id,first_name,last_name,jw_username,created_at").order("last_name").order("first_name").limit(1000);
    const blocks: CodeAccessBlock[] = (blockRows ?? []).map((b) => ({
      id: b.id, congregationId: b.congregation_id, firstName: b.first_name, lastName: b.last_name, jwUsername: b.jw_username, blockedAt: b.created_at,
    }));
    const devices: CodeAccessDevice[] = (data ?? []).map((r) => ({
      id: r.id, congregationId: r.congregation_id, firstName: r.first_name, lastName: r.last_name, jwUsername: r.jw_username,
      label: r.label, kind: r.platform === "web" && !/Android|iPhone|iOS|iPad/.test(r.label) ? "computer" : "phone",
      lastSeenAt: r.last_seen_at, createdAt: r.created_at, approvedAt: r.approved_at, byList: !!r.approved_by_list,
    }));
    const { data: allowRows } = await context.supabase.from("congregation_access_allowed")
      .select("id,congregation_id,full_name,jw_username").order("full_name").limit(2000);
    const allowed: CodeAccessAllowed[] = (allowRows ?? []).map((a) => ({ id: a.id, congregationId: a.congregation_id, fullName: a.full_name, jwUsername: a.jw_username }));
    const { data: strict } = await context.supabase.from("congregations").select("id").eq("superintendent_id", context.userId).eq("access_list_needs_approval", true);
    return { ok: true as const, devices, blocks, allowed, needsApproval: (strict ?? []).map((c) => c.id) };
  });

/** O ancião toca em "Verificar agora": responde só o estado do pedido deste aparelho. */
export const checkGuestApproval = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ inviteCode: codeSchema, deviceKey: keySchema }).parse(input))
  .handler(async ({ data }) => {
    const { checkGuestDevice, elderCongregation } = await import("./guest-access.server");
    const cong = await elderCongregation(data.inviteCode);
    if (!cong) return { ok: false as const, status: "invalid" as const };
    const check = await checkGuestDevice(cong.id, data.deviceKey);
    // Sem registro = o superintendente recusou (o pedido foi apagado).
    return { ok: true as const, status: check.status === "identify" ? "refused" as const : check.status, congregationName: cong.name };
  });

/** Superintendente aprova ou recusa pedidos que aguardam. Recusar apaga o pedido; o ancião pode pedir de novo. */
export const decideCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ deviceIds: z.array(z.string().uuid()).min(1).max(200), approve: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Só os pedidos que o próprio superintendente enxerga (regra do banco) podem ser decididos.
    const { data: mine } = await context.supabase.from("congregation_access_devices").select("id").in("id", data.deviceIds).is("approved_at", null).is("revoked_at", null);
    const ids = (mine ?? []).map((r) => r.id);
    if (!ids.length) return { ok: true as const, count: 0 };
    if (!data.approve) {
      const {error} = await supabaseAdmin.from("congregation_access_devices").delete().in("id",ids).is("approved_at",null);
      return error ? {ok:false as const,error:"Não foi possível recusar.",count:0} : {ok:true as const,count:ids.length};
    }
    let count=0, skipped=0;
    for(const id of ids){
      const {error} = await supabaseAdmin.from("congregation_access_devices").update({approved_at:new Date().toISOString()}).eq("id",id).is("approved_at",null);
      if(error){console.error("[Acessos] aprovação:",error.message);skipped++;}else count++;
    }
    return {ok:true as const,count,skipped};
  });

export const revokeCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ deviceIds: z.array(z.string().uuid()).min(1).max(200), block: z.boolean().default(false) }).parse(input))
  .handler(async ({ data, context }) => {
    // Só desconecta o que o superintendente consegue ver (congregações dele).
    const { data: mine } = await context.supabase.from("congregation_access_devices").select("id,congregation_id,first_name,last_name,jw_username").in("id", data.deviceIds);
    let ids = (mine ?? []).map((r) => r.id);
    if (!ids.length) return { ok: false as const, error: "Acesso não encontrado." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.block) {
      // Desconectar o ancião: o usuário entra na lista de bloqueados e todos os aparelhos dele saem.
      const people = new Map<string, { congregation_id: string; jw_username: string; jw_username_key: string; first_name: string; last_name: string }>();
      for (const r of mine ?? []) {
        const key = jwUsernameKey(r.jw_username);
        people.set(`${r.congregation_id}:${key}`, { congregation_id: r.congregation_id, jw_username: r.jw_username, jw_username_key: key, first_name: r.first_name, last_name: r.last_name });
      }
      const { error: blockError } = await supabaseAdmin.from("congregation_access_blocks").upsert([...people.values()], { onConflict: "congregation_id,jw_username_key" });
      if (blockError) return { ok: false as const, error: "Não foi possível desconectar." };
      const all = new Set(ids);
      for (const p of people.values()) {
        const { data: same } = await supabaseAdmin.from("congregation_access_devices").select("id")
          .eq("congregation_id", p.congregation_id).eq("jw_username_key", p.jw_username_key).is("revoked_at", null);
        (same ?? []).forEach((r) => all.add(r.id));
      }
      ids = [...all];
    }
    const { error } = await supabaseAdmin.from("congregation_access_devices").update({ revoked_at: new Date().toISOString() }).in("id", ids);
    if (error) return { ok: false as const, error: "Não foi possível desconectar." };
    await supabaseAdmin.from("congregation_access_pairings").delete().in("device_id", ids);
    // Registros desconectados há mais de 30 dias saem de vez (o aviso ao aparelho já não é necessário).
    const congIds = [...new Set((mine ?? []).map((r) => r.congregation_id))];
    await supabaseAdmin.from("congregation_access_devices").delete().in("congregation_id", congIds)
      .lt("revoked_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    return { ok: true as const, count: ids.length };
  });

/** Libera de novo um usuário do JW Hub bloqueado: depois disso o ancião se identifica normalmente. */
export const unblockCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ congregationId: z.string().uuid(), jwUsername: userSchema }).parse(input))
  .handler(async ({ data, context }) => {
    // Lido como o próprio superintendente: só acha bloqueios das congregações dele.
    const { data: row } = await context.supabase.from("congregation_access_blocks").select("id")
      .eq("congregation_id", data.congregationId).eq("jw_username_key", jwUsernameKey(data.jwUsername)).maybeSingle();
    if (!row) return { ok: false as const, reason: "notFound" as const, error: "Este usuário não está bloqueado nesta congregação." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("congregation_access_blocks").delete().eq("id", row.id);
    if (error) return { ok: false as const, reason: "fail" as const, error: "Não foi possível liberar." };
    return { ok: true as const };
  });

// ---- Lista prévia de anciãos ----
const listedSchema = z.object({ fullName: z.string().transform((v) => v.replace(/\s+/g, " ").trim().slice(0, 120)).pipe(z.string().min(2)), jwUsername: userSchema });

async function ownCongregations(userId: string, ids: string[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("congregations").select("id,access_list_needs_approval").eq("superintendent_id", userId).in("id", ids);
  return data ?? [];
}

/** Salva a lista (importada ou digitada), remove quem o superintendente tirou e aprova os pedidos que conferem. */
export const saveAccessList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    groups: z.array(z.object({
      congregationId: z.string().uuid(),
      elders: z.array(listedSchema).max(MAX_ALLOWED_PER_CONGREGATION).default([]),
      removeIds: z.array(z.string().uuid()).max(200).default([]),
      disconnectRemoved: z.boolean().default(false),
    })).min(1).max(100),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const mine = new Map((await ownCongregations(context.userId, data.groups.map((g) => g.congregationId))).map((c) => [c.id, c]));
    let saved = 0, removed = 0, approved = 0, disconnected = 0;
    const now = new Date().toISOString();
    for (const g of data.groups) {
      const cong = mine.get(g.congregationId);
      if (!cong) continue;
      if (g.removeIds.length) {
        const { data: gone } = await supabaseAdmin.from("congregation_access_allowed").delete().eq("congregation_id", cong.id).in("id", g.removeIds).select("jw_username_key");
        removed += gone?.length ?? 0;
        const keys = (gone ?? []).map((r) => r.jw_username_key);
        if (g.disconnectRemoved && keys.length) {
          const { data: off } = await supabaseAdmin.from("congregation_access_devices").update({ revoked_at: now })
            .eq("congregation_id", cong.id).in("jw_username_key", keys).is("revoked_at", null).select("id");
          disconnected += off?.length ?? 0;
          if (off?.length) await supabaseAdmin.from("congregation_access_pairings").delete().in("device_id", off.map((r) => r.id));
        }
      }
      const rows = new Map<string, { congregation_id: string; full_name: string; name_keys: string[]; jw_username: string; jw_username_key: string }>();
      for (const e of g.elders) {
        const key = jwUsernameKey(e.jwUsername);
        rows.set(key, { congregation_id: cong.id, full_name: e.fullName, name_keys: nameKeys(e.fullName), jw_username: e.jwUsername, jw_username_key: key });
      }
      if (!rows.size) continue;
      const { data: current } = await supabaseAdmin.from("congregation_access_allowed").select("jw_username_key").eq("congregation_id", cong.id);
      const total = new Set([...(current ?? []).map((r) => r.jw_username_key), ...rows.keys()]).size;
      if (total > MAX_ALLOWED_PER_CONGREGATION) return { ok: false as const, error: `A lista de uma congregação pode ter no máximo ${MAX_ALLOWED_PER_CONGREGATION} nomes.` };
      const { error } = await supabaseAdmin.from("congregation_access_allowed").upsert([...rows.values()], { onConflict: "congregation_id,jw_username_key" });
      if (error) return { ok: false as const, error: "Não foi possível salvar a lista." };
      saved += rows.size;
      if (cong.access_list_needs_approval) continue;
      // Pedidos que já aguardavam e conferem com a lista entram aprovados (nunca um usuário bloqueado).
      const { data: waiting } = await supabaseAdmin.from("congregation_access_devices").select("id,first_name,last_name,jw_username_key")
        .eq("congregation_id", cong.id).is("approved_at", null).is("revoked_at", null).in("jw_username_key", [...rows.keys()]);
      const { data: blocked } = await supabaseAdmin.from("congregation_access_blocks").select("jw_username_key").eq("congregation_id", cong.id);
      const barred = new Set((blocked ?? []).map((b) => b.jw_username_key));
      const {data: approvedDevices,error: approvedError}=await supabaseAdmin.from("congregation_access_devices").select("jw_username_key").eq("congregation_id",cong.id).is("revoked_at",null).not("approved_at","is",null);
      if(approvedError) return {ok:false as const,error:"Não foi possível conferir os aparelhos."};
      const alreadyApproved=new Set((approvedDevices??[]).map(d=>d.jw_username_key));
      const seen=new Set<string>();
      const ids = (waiting ?? []).filter((w) => { if(alreadyApproved.has(w.jw_username_key)||seen.has(w.jw_username_key))return false;seen.add(w.jw_username_key);return true; }).filter((w) => !barred.has(w.jw_username_key) && namesMatch(rows.get(w.jw_username_key)?.name_keys ?? [], w.first_name, w.last_name)).map((w) => w.id);
      if (ids.length) {
        const { data: done } = await supabaseAdmin.from("congregation_access_devices").update({ approved_at: now, approved_by_list: true }).in("id", ids).is("approved_at", null).select("id");
        approved += done?.length ?? 0;
      }
    }
    return { ok: true as const, saved, removed, approved, disconnected };
  });

/** Liga ou desliga "exigir minha aprovação mesmo para quem está na lista" em uma congregação. Não desconecta ninguém. */
export const setAccessListApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ congregationId: z.string().uuid(), needsApproval: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: done, error } = await supabaseAdmin.from("congregations").update({ access_list_needs_approval: data.needsApproval })
      .eq("id", data.congregationId).eq("superintendent_id", context.userId).select("id");
    if (error || !done?.length) return { ok: false as const, error: "Não foi possível salvar a opção." };
    return { ok: true as const };
  });

/** "Vincular": o pedido passa a ser da pessoa da lista e fica aprovado, sem criar duplicado. */
export const linkCodeAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ deviceId: z.string().uuid(), allowedId: z.string().uuid(), keep: z.enum(["list", "typed"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Lidos como o próprio superintendente: só acha pedido e lista das congregações dele.
    const [{ data: dev }, { data: entry }] = await Promise.all([
      context.supabase.from("congregation_access_devices").select("id,congregation_id,jw_username,approved_at,revoked_at").eq("id", data.deviceId).maybeSingle(),
      context.supabase.from("congregation_access_allowed").select("id,congregation_id,jw_username").eq("id", data.allowedId).maybeSingle(),
    ]);
    if (!dev || !entry || dev.congregation_id !== entry.congregation_id || dev.approved_at || dev.revoked_at) return { ok: false as const, error: "Pedido não encontrado. Atualize a lista." };
    const username = data.keep === "list" ? entry.jw_username : dev.jw_username;
    const key = jwUsernameKey(username);
    const { isBlockedUser } = await import("./guest-access.server");
    if (await isBlockedUser(dev.congregation_id, key)) return { ok: false as const, error: "Este usuário está bloqueado. Libere-o antes de vincular." };
    const { data: same } = await supabaseAdmin.from("congregation_access_devices").select("id,approved_at")
      .eq("congregation_id", dev.congregation_id).eq("jw_username_key", key).is("revoked_at", null).neq("id", dev.id);
    if ((same ?? []).filter((r) => r.approved_at).length >= MAX_DEVICES_PER_MEMBER) return { ok: false as const, error: `Este ancião já usa ${MAX_DEVICES_PER_MEMBER} aparelhos.` };
    if (data.keep === "typed" && jwUsernameKey(entry.jw_username) !== key) {
      const { error: listError } = await supabaseAdmin.from("congregation_access_allowed").update({ jw_username: username, jw_username_key: key }).eq("id", entry.id);
      if (listError) return { ok: false as const, error: "Outro nome da lista já usa este usuário." };
    }
    // Outros pedidos pendentes do mesmo usuário dão lugar a este.
    const stale = (same ?? []).filter((r) => !r.approved_at).map((r) => r.id);
    if (stale.length) await supabaseAdmin.from("congregation_access_devices").delete().in("id", stale).is("approved_at", null);
    const { data: done, error } = await supabaseAdmin.from("congregation_access_devices")
      .update({ jw_username: username, jw_username_key: key, approved_at: new Date().toISOString() }).eq("id", dev.id).is("approved_at", null).select("id");
    if (error || !done?.length) return { ok: false as const, error: "Não foi possível vincular." };
    return { ok: true as const };
  });
