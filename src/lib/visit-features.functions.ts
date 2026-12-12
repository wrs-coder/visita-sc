// Escolhas do superintendente: recursos da semana da visita (conta e exceção
// por visita) e campos pedidos aos anciãos em cada modelo.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readCacheMiddleware } from "@/lib/local-first-fn";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  FEATURE_KEYS, REQUEST_PART_KEYS, TEMPLATE_KINDS, normalizeDisabled, normalizeOverrides, normalizeRequested,
  type TemplateKind,
} from "./visit-features";

const featureKey = z.string().refine((k) => (FEATURE_KEYS as string[]).includes(k), "Recurso desconhecido.");
const TEMPLATE_TABLE = {
  program: "program_templates",
  meetings: "meeting_talk_templates",
  elderProgram: "elder_program_templates",
  checklist: "checklist_templates",
} as const satisfies Record<TemplateKind, string>;

async function isSuperintendent(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "superintendent").limit(1);
  return (data ?? []).length > 0;
}

export const getVisitFeatureSettings = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await supabaseAdmin.from("profiles").select("visit_features").eq("id", context.userId).maybeSingle();
    if (error) return { ok: false as const, error: error.message, disabled: [] as string[] };
    return { ok: true as const, disabled: normalizeDisabled(data?.visit_features) as string[] };
  });

export const setVisitFeatureSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ disabled: z.array(featureKey).max(FEATURE_KEYS.length) }).parse(input))
  .handler(async ({ data, context }) => {
    if (!(await isSuperintendent(context.userId))) return { ok: false as const, error: "Não autorizado." };
    const disabled = normalizeDisabled(data.disabled);
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ visit_features: disabled.length > 0 ? { disabled } : null })
      .eq("id", context.userId);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

export const setVisitFeatureOverrides = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ visitId: z.string().uuid(), overrides: z.record(featureKey, z.boolean()) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: visit } = await supabaseAdmin.from("visits").select("id,congregation_id").eq("id", data.visitId).maybeSingle();
    if (!visit) return { ok: false as const, error: "Visita não encontrada." };
    const { data: cong } = await supabaseAdmin.from("congregations").select("superintendent_id").eq("id", visit.congregation_id).maybeSingle();
    if (!cong || cong.superintendent_id !== context.userId) return { ok: false as const, error: "Não autorizado." };
    const overrides = normalizeOverrides(data.overrides);
    const { error } = await supabaseAdmin
      .from("visit_template_overrides")
      .upsert({ visit_id: data.visitId, feature_overrides: Object.keys(overrides).length > 0 ? overrides : null }, { onConflict: "visit_id" });
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

const templateRef = z.object({ kind: z.enum(TEMPLATE_KINDS as [TemplateKind, ...TemplateKind[]]), templateId: z.string().uuid() });

async function ownsTemplate(kind: TemplateKind, templateId: string, userId: string) {
  const { data } = await supabaseAdmin.from(TEMPLATE_TABLE[kind]).select("id,superintendent_id,requested_fields").eq("id", templateId).maybeSingle();
  if (!data || data.superintendent_id !== userId) return null;
  return data;
}

export const getTemplateRequestedFields = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .inputValidator((input) => templateRef.parse(input))
  .handler(async ({ data, context }) => {
    const row = await ownsTemplate(data.kind, data.templateId, context.userId);
    if (!row) return { ok: false as const, error: "Modelo não encontrado.", requested: {} as Record<string, string[]> };
    return { ok: true as const, requested: normalizeRequested(row.requested_fields, data.kind) as Record<string, string[]> };
  });

export const setTemplateRequestedFields = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    templateRef
      .extend({
        requested: z.record(
          z.string().refine((p) => (REQUEST_PART_KEYS as string[]).includes(p), "Parte desconhecida."),
          z.array(z.string().min(1).max(40)).max(8),
        ),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const row = await ownsTemplate(data.kind, data.templateId, context.userId);
    if (!row) return { ok: false as const, error: "Modelo não encontrado." };
    const requested = normalizeRequested(data.requested, data.kind);
    const { error } = await supabaseAdmin
      .from(TEMPLATE_TABLE[data.kind])
      .update({ requested_fields: Object.keys(requested).length > 0 ? requested : null })
      .eq("id", data.templateId);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });
