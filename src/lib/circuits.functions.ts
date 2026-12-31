// Circuitos do superintendente e as exclusões de circuito e de conta.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readCacheMiddleware } from "@/lib/local-first-fn";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { elderIdsOf, isSuperintendent, passwordMatches, purgeCongregations, purgeOwnerData } from "./account-deletion.server";

const MAX_CIRCUITS = 12;
const nameSchema = z.string().trim().min(1).max(60);

async function circuitsOf(userId: string) {
  const { data } = await supabaseAdmin.from("circuits").select("id,name,sort_order,created_at")
    .eq("superintendent_id", userId).order("sort_order").order("created_at");
  return data ?? [];
}

export const listMyCircuits = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    if (!(await isSuperintendent(userId))) return { ok: true as const, circuits: [], congCircuit: {} as Record<string, string> };
    let rows = await circuitsOf(userId);
    if (!rows.length) {
      // Conta nova: o circuito do perfil vira o primeiro da lista.
      const { data: p } = await supabaseAdmin.from("profiles").select("circuit").eq("id", userId).maybeSingle();
      await supabaseAdmin.from("circuits").insert({ superintendent_id: userId, name: p?.circuit?.trim() ?? "" });
      rows = await circuitsOf(userId);
    }
    const { data: congs } = await supabaseAdmin.from("congregations").select("id,circuit_id").eq("superintendent_id", userId);
    const congCircuit: Record<string, string> = {};
    for (const c of congs ?? []) if (c.circuit_id) congCircuit[c.id] = c.circuit_id;
    return { ok: true as const, circuits: rows.map((r) => ({ id: r.id, name: r.name, sort_order: r.sort_order })), congCircuit };
  });

export const createCircuit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ name: nameSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!(await isSuperintendent(userId))) return { ok: false as const, error: "Não autorizado." };
    const rows = await circuitsOf(userId);
    if (rows.length >= MAX_CIRCUITS) return { ok: false as const, error: "Número máximo de circuitos atingido." };
    if (rows.some((r) => r.name.trim().toLowerCase() === data.name.toLowerCase())) return { ok: false as const, error: "Já existe um circuito com este nome." };
    const next = rows.reduce((m, r) => Math.max(m, r.sort_order), -1) + 1;
    const { data: row, error } = await supabaseAdmin.from("circuits")
      .insert({ superintendent_id: userId, name: data.name, sort_order: next }).select("id,name,sort_order").single();
    if (error || !row) return { ok: false as const, error: error?.message ?? "Falha ao criar." };
    return { ok: true as const, circuit: row };
  });

export const renameCircuit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid(), name: nameSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const rows = await circuitsOf(userId);
    if (!rows.some((r) => r.id === data.id)) return { ok: false as const, error: "Não autorizado." };
    if (rows.some((r) => r.id !== data.id && r.name.trim().toLowerCase() === data.name.toLowerCase())) return { ok: false as const, error: "Já existe um circuito com este nome." };
    const { error } = await supabaseAdmin.from("circuits").update({ name: data.name }).eq("id", data.id).eq("superintendent_id", userId);
    if (error) return { ok: false as const, error: error.message };
    // O perfil guarda o nome do primeiro circuito (telas e versões antigas).
    if (rows[0]?.id === data.id) await supabaseAdmin.from("profiles").update({ circuit: data.name }).eq("id", userId);
    return { ok: true as const };
  });

/** Quantas congregações e anciãos uma exclusão apaga (circuito ou a conta toda). */
export const deletionPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ circuitId: z.string().uuid().optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    let q = supabaseAdmin.from("congregations").select("id").eq("superintendent_id", userId);
    if (data.circuitId) q = q.eq("circuit_id", data.circuitId);
    const { data: congs, error } = await q;
    if (error) return { ok: false as const, error: error.message };
    const ids = (congs ?? []).map((c) => c.id);
    const elders = (await elderIdsOf(ids)).filter((id) => id !== userId).length;
    return { ok: true as const, congregations: ids.length, elders };
  });

const passwordSchema = z.string().min(1).max(200);

export const deleteCircuit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ circuitId: z.string().uuid(), password: passwordSchema, confirm: z.string().trim().min(1).max(80) }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!(await isSuperintendent(userId))) return { ok: false as const, error: "Não autorizado." };
    const rows = await circuitsOf(userId);
    const target = rows.find((r) => r.id === data.circuitId);
    if (!target) return { ok: false as const, error: "Circuito não encontrado." };
    const expected = target.name.trim() || "EXCLUIR";
    if (data.confirm.toLowerCase() !== expected.toLowerCase()) return { ok: false as const, error: "O nome digitado não confere." };
    if (!(await passwordMatches(userId, data.password))) return { ok: false as const, error: "Senha incorreta." };
    try {
      const { data: congs } = await supabaseAdmin.from("congregations").select("id").eq("superintendent_id", userId).eq("circuit_id", target.id);
      const done = await purgeCongregations(userId, (congs ?? []).map((c) => c.id), true);
      for (const table of ["itinerary_weeks", "circuit_schedule_events", "circuit_big_events", "pioneer_schools"] as const) {
        const { error } = await supabaseAdmin.from(table).delete().eq("superintendent_id", userId).eq("circuit_id", target.id);
        if (error) throw new Error(error.message);
      }
      // O único circuito continua existindo, vazio.
      if (rows.length > 1) {
        const { error } = await supabaseAdmin.from("circuits").delete().eq("id", target.id).eq("superintendent_id", userId);
        if (error) throw new Error(error.message);
        const first = rows.find((r) => r.id !== target.id);
        if (rows[0]?.id === target.id && first) await supabaseAdmin.from("profiles").update({ circuit: first.name || null }).eq("id", userId);
      }
      return { ok: true as const, removedCircuit: rows.length > 1, ...done };
    } catch (e) {
      console.error("[deleteCircuit]", e);
      return { ok: false as const, error: "Não foi possível concluir a exclusão. Tente de novo." };
    }
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ password: passwordSchema, confirm: z.literal("EXCLUIR") }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!(await isSuperintendent(userId))) return { ok: false as const, error: "Não autorizado." };
    if (!(await passwordMatches(userId, data.password))) return { ok: false as const, error: "Senha incorreta." };
    try {
      const { data: congs } = await supabaseAdmin.from("congregations").select("id").eq("superintendent_id", userId);
      await purgeCongregations(userId, (congs ?? []).map((c) => c.id), false);
      await purgeOwnerData(userId);
      // Perfil, papéis, esboços e anotações saem junto com a conta.
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) throw new Error(error.message);
      return { ok: true as const };
    } catch (e) {
      console.error("[deleteMyAccount]", e);
      return { ok: false as const, error: "Não foi possível concluir a exclusão. Tente de novo." };
    }
  });
