import { readCacheMiddleware } from "@/lib/local-first-fn";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { recordTemplateChanged } from "./template-propagation.server";

const MAX_TEMPLATES = 24;

export const FIELD_MODALITIES = [
  "casa_em_casa",
  "estudos_revisitas",
  "telefone",
  "cartas",
  "telefone_cartas",
  "grupo_de_campo",
  "outro",
] as const;

export const FIELD_MODALITY_LABELS: Record<(typeof FIELD_MODALITIES)[number], string> = {
  casa_em_casa: "Pregação de casa em casa",
  estudos_revisitas: "Estudos e revisitas",
  telefone: "Telefone",
  cartas: "Cartas",
  telefone_cartas: "Telefone + Cartas",
  grupo_de_campo: "Grupo de campo",
  outro: "Outro",
};

const modalitySchema = z.enum(FIELD_MODALITIES);
const nameSchema = z.string().trim().min(1).max(120);

const itemSchema = z.object({
  day_offset: z.number().int().min(0).max(30),
  period: z.string().trim().min(1).max(20),
  modality: modalitySchema.default("casa_em_casa"),
  modality_other: z.string().trim().max(80).nullable().optional(),
  meeting_time: z.string().trim().max(8).nullable().optional(),
  territory_number: z.string().trim().max(60).nullable().optional(),
  territory_location: z.string().trim().max(200).nullable().optional(),
  auxiliary_leaders: z.string().trim().max(200).nullable().optional(),
  closing_prayer: z.string().trim().max(200).nullable().optional(),
  observations: z.string().max(4000).nullable().optional(),
  requested_fields: z.array(z.enum(["territory_number", "territory_location", "auxiliary_leaders", "closing_prayer"])).max(4).optional(),
  sort_order: z.number().int().min(0).max(1000).default(0),
});

export const listFieldMeetingTemplates = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: tpls, error } = await supabaseAdmin
      .from("field_meeting_templates")
      .select("id,name,congregation_id,modality,observations,created_at,updated_at")
      .eq("superintendent_id", userId)
      .order("created_at");
    if (error) return { ok: false as const, error: error.message };
    const ids = (tpls ?? []).map((t) => t.id);
    let items: Array<{
      id: string; template_id: string; day_offset: number; period: string;
      meeting_time: string | null; territory_number: string | null;
      territory_location: string | null; auxiliary_leaders: string | null; closing_prayer: string | null;
      observations: string | null; sort_order: number;
    }> = [];
    if (ids.length) {
      const { data } = await supabaseAdmin
        .from("field_meeting_template_items")
        .select("*")
        .in("template_id", ids)
        .order("sort_order");
      items = (data ?? []) as typeof items;
    }
    return { ok: true as const, templates: tpls ?? [], items };
  });

export const getCongregationFieldModality = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .inputValidator((input) => z.object({ congregationId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin
      .from("field_meeting_templates")
      .select("modality")
      .eq("congregation_id", data.congregationId)
      .maybeSingle();
    return { ok: true as const, modality: (row?.modality ?? null) as (typeof FIELD_MODALITIES)[number] | null };
  });

export const createFieldMeetingTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      name: nameSchema,
      modality: modalitySchema.default("casa_em_casa"),
      congregationId: z.string().uuid().nullable().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { count } = await supabaseAdmin
      .from("field_meeting_templates")
      .select("id", { count: "exact", head: true })
      .eq("superintendent_id", userId);
    if ((count ?? 0) >= MAX_TEMPLATES) {
      return { ok: false as const, error: `Limite de ${MAX_TEMPLATES} modelos atingido.` };
    }
    if (data.congregationId) {
      const owns = await supabaseAdmin.from("congregations")
        .select("id").eq("id", data.congregationId).eq("superintendent_id", userId).maybeSingle();
      if (!owns.data) return { ok: false as const, error: "Congregação inválida." };
      const dup = await supabaseAdmin.from("field_meeting_templates")
        .select("id").eq("congregation_id", data.congregationId).maybeSingle();
      if (dup.data) return { ok: false as const, error: "Esta congregação já tem um modelo vinculado." };
    }
    const { data: row, error } = await supabaseAdmin.from("field_meeting_templates")
      .insert({
        superintendent_id: userId,
        name: data.name,
        modality: data.modality,
        congregation_id: data.congregationId ?? null,
      })
      .select("id").single();
    if (error || !row) return { ok: false as const, error: error?.message ?? "Falha ao criar." };
    return { ok: true as const, id: row.id };
  });

export const updateFieldMeetingTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      name: nameSchema.optional(),
      modality: modalitySchema.optional(),
      observations: z.string().max(4000).nullable().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: own } = await supabaseAdmin.from("field_meeting_templates")
      .select("id").eq("id", data.id).eq("superintendent_id", userId).maybeSingle();
    if (!own) return { ok: false as const, error: "Não autorizado." };
    const patch: { name?: string; modality?: (typeof FIELD_MODALITIES)[number]; observations?: string | null } = {};
    if (data.name) patch.name = data.name;
    if (data.modality) patch.modality = data.modality;
    if (data.observations !== undefined) patch.observations = data.observations;
    if (Object.keys(patch).length === 0) return { ok: true as const };
    const { error } = await supabaseAdmin.from("field_meeting_templates").update(patch).eq("id", data.id);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

export const linkFieldMeetingTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), congregationId: z.string().uuid().nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: own } = await supabaseAdmin.from("field_meeting_templates")
      .select("id").eq("id", data.id).eq("superintendent_id", userId).maybeSingle();
    if (!own) return { ok: false as const, error: "Não autorizado." };
    if (data.congregationId) {
      const ownsCong = await supabaseAdmin.from("congregations")
        .select("id").eq("id", data.congregationId).eq("superintendent_id", userId).maybeSingle();
      if (!ownsCong.data) return { ok: false as const, error: "Congregação inválida." };
      const dup = await supabaseAdmin.from("field_meeting_templates")
        .select("id").eq("congregation_id", data.congregationId).neq("id", data.id).maybeSingle();
      if (dup.data) return { ok: false as const, error: "Esta congregação já tem um modelo vinculado." };
    }
    const { error } = await supabaseAdmin.from("field_meeting_templates")
      .update({ congregation_id: data.congregationId }).eq("id", data.id);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

export const duplicateFieldMeetingTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), name: nameSchema }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: src } = await supabaseAdmin.from("field_meeting_templates")
      .select("id,superintendent_id,modality").eq("id", data.id).maybeSingle();
    if (!src || src.superintendent_id !== userId) return { ok: false as const, error: "Não autorizado." };
    const { count } = await supabaseAdmin
      .from("field_meeting_templates")
      .select("id", { count: "exact", head: true })
      .eq("superintendent_id", userId);
    if ((count ?? 0) >= MAX_TEMPLATES) {
      return { ok: false as const, error: `Limite de ${MAX_TEMPLATES} modelos atingido.` };
    }
    const { data: row, error } = await supabaseAdmin.from("field_meeting_templates")
      .insert({ superintendent_id: userId, name: data.name, modality: src.modality, congregation_id: null })
      .select("id").single();
    if (error || !row) return { ok: false as const, error: error?.message ?? "Falha." };
    const { data: srcItems } = await supabaseAdmin
      .from("field_meeting_template_items").select("*").eq("template_id", data.id);
    if (srcItems && srcItems.length) {
      await supabaseAdmin.from("field_meeting_template_items").insert(
        srcItems.map((it) => ({
          template_id: row.id,
          day_offset: it.day_offset,
          period: it.period,
          modality: ((it as { modality?: (typeof FIELD_MODALITIES)[number] }).modality) ?? "casa_em_casa",
          modality_other: (it as { modality_other?: string | null }).modality_other ?? null,
          meeting_time: it.meeting_time,
          territory_number: it.territory_number,
          territory_location: it.territory_location,
          auxiliary_leaders: (it as { auxiliary_leaders?: string | null }).auxiliary_leaders ?? null,
          closing_prayer: it.closing_prayer,
          observations: (it as { observations?: string | null }).observations ?? null,
          requested_fields: (it as { requested_fields?: string[] | null }).requested_fields ?? [],
          sort_order: it.sort_order,
        })),
      );
    }
    return { ok: true as const, id: row.id };
  });

export const deleteFieldMeetingTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: own } = await supabaseAdmin.from("field_meeting_templates")
      .select("id").eq("id", data.id).eq("superintendent_id", userId).maybeSingle();
    if (!own) return { ok: false as const, error: "Não autorizado." };
    const { error } = await supabaseAdmin.from("field_meeting_templates").delete().eq("id", data.id);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

export const replaceFieldMeetingTemplateItems = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      templateId: z.string().uuid(),
      items: z.array(itemSchema),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: own } = await supabaseAdmin.from("field_meeting_templates")
      .select("id").eq("id", data.templateId).eq("superintendent_id", userId).maybeSingle();
    if (!own) return { ok: false as const, error: "Não autorizado." };
    await supabaseAdmin.from("field_meeting_template_items").delete().eq("template_id", data.templateId);
    if (data.items.length) {
      const rows = data.items.map((it, i) => ({
        template_id: data.templateId,
        day_offset: it.day_offset,
        period: it.period,
        modality: it.modality,
        modality_other: it.modality === "outro" ? (it.modality_other || null) : null,
        meeting_time: it.meeting_time || null,
        territory_number: it.territory_number || null,
        territory_location: it.territory_location || null,
        auxiliary_leaders: it.auxiliary_leaders || null,
        closing_prayer: it.closing_prayer || null,
        observations: it.observations ?? null,
        requested_fields: it.requested_fields ?? [],
        sort_order: it.sort_order ?? i,
      }));
      const { error } = await supabaseAdmin.from("field_meeting_template_items").insert(rows);
      if (error) return { ok: false as const, error: error.message };
    }
    await recordTemplateChanged("field_meeting", data.templateId);
    return { ok: true as const };
  });

// Aplica um modelo de reunião de campo a uma visita específica. Aceita templateId
// explícito (padronizado com Programação). Se omitido, mantém o comportamento
// legado de procurar o template vinculado à congregação (compat).
export const applyFieldMeetingTemplateForVisit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      visitId: z.string().uuid(),
      templateId: z.string().uuid().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: visit } = await supabaseAdmin
      .from("visits").select("id,start_date,congregation_id").eq("id", data.visitId).maybeSingle();
    if (!visit) return { ok: false as const, error: "Visita não encontrada." };
    const { data: cong } = await supabaseAdmin
      .from("congregations").select("superintendent_id").eq("id", visit.congregation_id).maybeSingle();
    if (!cong || cong.superintendent_id !== userId) return { ok: false as const, error: "Não autorizado." };

    let templateId = data.templateId ?? null;
    if (templateId) {
      const own = await supabaseAdmin.from("field_meeting_templates")
        .select("id").eq("id", templateId).eq("superintendent_id", userId).maybeSingle();
      if (!own.data) return { ok: false as const, error: "Modelo não encontrado." };
    } else {
      const { data: tpl } = await supabaseAdmin
        .from("field_meeting_templates").select("id").eq("congregation_id", visit.congregation_id).maybeSingle();
      templateId = tpl?.id ?? null;
    }
    if (!templateId) return { ok: true as const, applied: 0, skipped: 0 };

    await supabaseAdmin.from("visits").update({ field_meeting_template_id: templateId }).eq("id", data.visitId);

    const { data: items } = await supabaseAdmin
      .from("field_meeting_template_items").select("*").eq("template_id", templateId).order("sort_order");
    if (!items?.length) {
      const now = new Date().toISOString();
      await supabaseAdmin.from("visits").update({ last_applied_at: now }).eq("id", data.visitId);
      return { ok: true as const, applied: 0, skipped: 0, lastAppliedAt: now };
    }
    const start = new Date(visit.start_date + "T00:00:00");
    const dateAt = (off: number) => {
      const d = new Date(start); d.setDate(d.getDate() + off);
      return d.toISOString().slice(0, 10);
    };

    // Merge NÃO-DESTRUTIVO por (event_date, period).
    const { data: existing } = await supabaseAdmin
      .from("field_meetings")
      .select("id,event_date,period,observations,requested_fields")
      .eq("visit_id", data.visitId);
    const existingByKey = new Map(
      (existing ?? []).map((r) => [`${r.event_date}|${r.period ?? ""}`, r]),
    );

    const templateRows = items.map((it) => ({
      event_date: dateAt(it.day_offset),
      period: it.period || "Manhã",
      modality: ((it as { modality?: (typeof FIELD_MODALITIES)[number] }).modality) ?? "casa_em_casa",
      modality_other: (it as { modality_other?: string | null }).modality_other ?? null,
      meeting_time: it.meeting_time,
      territory_number: it.territory_number,
      territory_location: it.territory_location,
      auxiliary_leaders: (it as { auxiliary_leaders?: string | null }).auxiliary_leaders ?? null,
      closing_prayer: it.closing_prayer,
      observations: (it as { observations?: string | null }).observations ?? null,
      requested_fields: (it as { requested_fields?: string[] | null }).requested_fields ?? [],
    }));

    const rows = templateRows
      .filter((r) => !existingByKey.has(`${r.event_date}|${r.period}`))
      .map((r) => ({ ...r, visit_id: data.visitId, is_active: true }));
    const skipped = items.length - rows.length;
    if (rows.length) {
      const { error } = await supabaseAdmin.from("field_meetings").insert(rows);
      if (error) return { ok: false as const, error: error.message };
    }

    // Backfill NÃO-DESTRUTIVO de observações em linhas já existentes:
    // só preenche quando a linha atual está sem observações e o modelo traz texto.
    for (const tr of templateRows) {
      const cur = existingByKey.get(`${tr.event_date}|${tr.period}`);
      if (!cur) continue;
      const curObs = (cur as { observations?: string | null }).observations;
      // Itens solicitados: o modelo atual define o que os anciãos veem.
      await supabaseAdmin.from("field_meetings")
        .update({ requested_fields: tr.requested_fields })
        .eq("id", (cur as { id: string }).id);
      if (tr.observations && tr.observations.trim() && (!curObs || !curObs.trim())) {
        await supabaseAdmin
          .from("field_meetings")
          .update({ observations: tr.observations })
          .eq("id", (cur as { id: string }).id);
      }
    }

    const now = new Date().toISOString();
    await supabaseAdmin.from("visits").update({ last_applied_at: now }).eq("id", data.visitId);
    return { ok: true as const, applied: rows.length, skipped, lastAppliedAt: now };
  });
