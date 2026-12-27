// Atualização de uma visita pelos modelos (e troca de data): carrega a visita e os
// modelos, monta o plano com a regra pura de plan.ts e, quando pedido, aplica.
// A prévia nunca grava nada.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  ELDER_SECTIONS, ELDER_TABLE, addDays, diffDays, effectiveOps, elderExtrasDiffer, filledItems, mergePlans, planChecklist, planElderProgram, planFieldMeetings,
  planMeetings, planProgram, shiftRows,
  type AreaPlan, type ElderSection, type FieldTplItem, type MeetingRows, type Op, type ProgramTplItem, type Row,
} from "./plan";
import { TEMPLATE_COLUMN, type UpdateTemplateType, type VisitUpdateInput, type VisitUpdateResult } from "./types";

// Tabelas escolhidas em tempo de execução: o cliente tipado não aceita o nome como texto.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (table: string): any => (supabaseAdmin as unknown as { from: (t: string) => unknown }).from(table);

const TEMPLATE_OWNER_TABLE: Record<UpdateTemplateType, string> = {
  program: "program_templates", field_meeting: "field_meeting_templates", meeting_talk: "meeting_talk_templates",
  checklist: "checklist_templates", elder_program: "elder_program_templates",
};

type Fail = { ok: false; error: string };

export async function runVisitUpdate(userId: string, input: VisitUpdateInput, execute: boolean): Promise<({ ok: true } & VisitUpdateResult) | Fail> {
  const { data: visit } = await supabaseAdmin.from("visits")
    .select("id,title,start_date,end_date,congregation_id,template_id,field_meeting_template_id,meeting_talk_template_id,checklist_template_id,elder_program_template_id")
    .eq("id", input.visitId).maybeSingle();
  if (!visit) return { ok: false, error: "Visita não encontrada." };
  const { data: cong } = await supabaseAdmin.from("congregations").select("name,superintendent_id").eq("id", visit.congregation_id).maybeSingle();
  if (!cong || cong.superintendent_id !== userId) return { ok: false, error: "Não autorizado." };

  const ids: Record<UpdateTemplateType, string | null> = {
    program: input.templates?.program ?? visit.template_id,
    field_meeting: input.templates?.field_meeting ?? visit.field_meeting_template_id,
    meeting_talk: input.templates?.meeting_talk ?? visit.meeting_talk_template_id,
    checklist: input.templates?.checklist ?? visit.checklist_template_id,
    elder_program: input.templates?.elder_program ?? visit.elder_program_template_id,
  };
  for (const type of Object.keys(ids) as UpdateTemplateType[]) {
    const id = input.templates?.[type];
    if (!id) continue;
    const { data: own } = await from(TEMPLATE_OWNER_TABLE[type]).select("id").eq("id", id).eq("superintendent_id", userId).maybeSingle();
    if (!own) return { ok: false, error: "Modelo não encontrado." };
  }

  const newStart = input.startDate ?? visit.start_date;
  const newEnd = input.endDate ?? addDays(visit.end_date, diffDays(visit.start_date, newStart));
  if (newEnd < newStart) return { ok: false, error: "A data final não pode ser anterior à inicial." };
  const shiftDays = diffDays(visit.start_date, newStart);
  const vid = visit.id;

  if (execute) {
    const { error } = await supabaseAdmin.from("visits").update({
      start_date: newStart, end_date: newEnd, template_id: ids.program, field_meeting_template_id: ids.field_meeting,
      meeting_talk_template_id: ids.meeting_talk, checklist_template_id: ids.checklist, elder_program_template_id: ids.elder_program,
    }).eq("id", vid);
    if (error) return { ok: false, error: error.message };
    if (shiftDays !== 0) {
      const { error: shiftError } = await supabaseAdmin.rpc("shift_visit_dates", { _visit_id: vid, _days: shiftDays });
      if (shiftError) return { ok: false, error: shiftError.message };
    }
  }
  // Na prévia as datas são deslocadas só em memória; na aplicação já vêm deslocadas do banco.
  const memShift = execute ? 0 : shiftDays;
  const rowsOf = async (table: string, dateCol?: string): Promise<Row[]> => {
    const { data } = await from(table).select("*").eq("visit_id", vid);
    const rows = (data ?? []) as Row[];
    return dateCol ? shiftRows(rows, dateCol, memShift) : rows;
  };
  const oneOf = async (table: string): Promise<Row | null> => {
    const { data } = await from(table).select("*").eq("visit_id", vid).maybeSingle();
    if (!data) return null;
    const row = data as Row;
    if (!memShift) return row;
    const moved: Row = { ...row };
    for (const c of ["meeting_at", "super_meeting_at"]) {
      if (typeof row[c] === "string") moved[c] = new Date(Date.parse(row[c] as string) + memShift * 86_400_000).toISOString();
    }
    return moved;
  };
  const sortBy = (rows: Row[], ...cols: string[]) => [...rows].sort((a, b) => cols.map((c) => String(a[c] ?? "").localeCompare(String(b[c] ?? ""))).find((n) => n !== 0) ?? 0);

  const [field, studies, meals, transport, checklist, midweek, weekend, pioneer, elders] = await Promise.all([
    rowsOf("field_meetings", "event_date"), rowsOf("field_assignments", "event_date"), rowsOf("meals", "meal_date"), rowsOf("transport_schedule", "event_date"),
    rowsOf("checklist_items"), oneOf("midweek_meetings"), oneOf("weekend_meetings"), oneOf("pioneer_meetings"), oneOf("elders_servants_meetings"),
  ]);
  const elder = {} as Record<ElderSection, Row[]>;
  for (const sec of ELDER_SECTIONS) elder[sec] = sortBy(await rowsOf(ELDER_TABLE[sec]), "sort_order", "created_at");
  const meetings: MeetingRows = { midweek, weekend, pioneer, elders };
  const visitRows = {
    field: sortBy(field, "event_date", "period", "meeting_time", "created_at"),
    studies: sortBy(studies, "event_date", "period", "meeting_time", "created_at"),
    meals: sortBy(meals, "meal_date", "meal_time", "created_at"),
    transport: sortBy(transport, "event_date", "departure_time", "created_at"),
    meetings, checklist: sortBy(checklist, "sort_order", "created_at"), elder,
  };
  const filled = filledItems(visitRows);

  const plans: AreaPlan[] = [];
  let mealNotes: Record<string, string> = {};
  let elderExtras: { sections: Array<{ section: string; additional_info: string | null }>; slots: Array<{ label: string; sort_order: number | null }> } | null = null;

  if (ids.program) {
    const [{ data: tpl }, { data: items }] = await Promise.all([
      supabaseAdmin.from("program_templates").select("meal_day_notes").eq("id", ids.program).maybeSingle(),
      supabaseAdmin.from("program_template_items").select("kind,day_offset,payload,sort_order").eq("template_id", ids.program).order("sort_order"),
    ]);
    mealNotes = (tpl?.meal_day_notes ?? {}) as Record<string, string>;
    plans.push(planProgram(vid, newStart, visitRows, (items ?? []) as unknown as ProgramTplItem[]));
  }
  if (ids.field_meeting) {
    const { data: items } = await supabaseAdmin.from("field_meeting_template_items").select("*").eq("template_id", ids.field_meeting).order("sort_order");
    plans.push(planFieldMeetings(vid, newStart, visitRows.field, (items ?? []) as unknown as FieldTplItem[]));
  }
  if (ids.meeting_talk) {
    const [tpl, mid, themes, pio, eld] = await Promise.all([
      supabaseAdmin.from("meeting_talk_templates").select("weekend_public_talk_theme").eq("id", ids.meeting_talk).maybeSingle(),
      supabaseAdmin.from("meeting_talk_template_midweek").select("*").eq("template_id", ids.meeting_talk).maybeSingle(),
      supabaseAdmin.from("meeting_talk_template_weekend_themes").select("title,sort_order").eq("template_id", ids.meeting_talk).order("sort_order"),
      supabaseAdmin.from("meeting_talk_template_pioneer").select("*").eq("template_id", ids.meeting_talk).maybeSingle(),
      supabaseAdmin.from("meeting_talk_template_elders").select("*").eq("template_id", ids.meeting_talk).maybeSingle(),
    ]);
    plans.push(planMeetings(vid, newStart, newEnd, meetings, {
      publicTalkTheme: tpl.data?.weekend_public_talk_theme ?? null, themes: (themes.data ?? []).map((t) => t.title),
      midweek: mid.data as Record<string, unknown> | null, pioneer: pio.data as Record<string, unknown> | null, elders: eld.data as Record<string, unknown> | null,
    }));
  }
  if (ids.checklist) {
    const { data: items } = await supabaseAdmin.from("checklist_template_items").select("title,description,sort_order").eq("template_id", ids.checklist).order("sort_order");
    plans.push(planChecklist(vid, visitRows.checklist, items ?? []));
  }
  if (ids.elder_program) {
    const [secs, slots, events] = await Promise.all([
      supabaseAdmin.from("elder_program_template_sections").select("section,additional_info").eq("template_id", ids.elder_program),
      supabaseAdmin.from("elder_program_template_slots").select("label,sort_order").eq("template_id", ids.elder_program).order("sort_order"),
      supabaseAdmin.from("elder_program_template_events").select("*").eq("template_id", ids.elder_program).order("section").order("sort_order"),
    ]);
    elderExtras = { sections: secs.data ?? [], slots: slots.data ?? [] };
    plans.push(planElderProgram(vid, elder, (events.data ?? []) as unknown as Array<Record<string, unknown> & { id: string; section: ElderSection }>));
  }
  const plan = mergePlans(plans);
  let pending = effectiveOps(plan.ops);
  for (const type of Object.keys(ids) as UpdateTemplateType[]) {
    if (input.templates?.[type] && input.templates[type] !== visit[TEMPLATE_COLUMN[type]]) pending++;
  }
  if (elderExtras) {
    const [curSecs, curSlots] = await Promise.all([
      supabaseAdmin.from("elder_program_visit_sections").select("section,additional_info").eq("visit_id", vid),
      supabaseAdmin.from("elder_program_visit_slots").select("label,sort_order").eq("visit_id", vid).order("sort_order"),
    ]);
    if (elderExtrasDiffer(elderExtras, { sections: curSecs.data ?? [], slots: curSlots.data ?? [] })) pending++;
  }

  if (execute) {
    const failed = await applyOps(plan.ops);
    if (failed) return { ok: false, error: failed };
    const noteRows = Object.entries(mealNotes).filter(([, v]) => typeof v === "string" && v.trim().length > 0)
      .map(([offset, notes]) => ({ visit_id: vid, meal_date: addDays(newStart, Number(offset)), notes }));
    if (noteRows.length) await supabaseAdmin.from("meal_day_notes").upsert(noteRows, { onConflict: "visit_id,meal_date" });
    if (elderExtras) {
      const sectionRows = ELDER_SECTIONS.map((sec) => ({ visit_id: vid, section: sec, additional_info: elderExtras?.sections.find((r) => r.section === sec)?.additional_info ?? "" }));
      await supabaseAdmin.from("elder_program_visit_sections").upsert(sectionRows, { onConflict: "visit_id,section" });
      await supabaseAdmin.from("elder_program_visit_slots").delete().eq("visit_id", vid);
      if (elderExtras.slots.length) {
        await supabaseAdmin.from("elder_program_visit_slots").insert(elderExtras.slots.map((sl, i) => ({ visit_id: vid, label: sl.label, sort_order: sl.sort_order ?? i })));
      }
    }
    const now = new Date().toISOString();
    await supabaseAdmin.from("visits").update({ last_applied_at: now }).eq("id", vid);
    await supabaseAdmin.from("visit_pending_updates").update({ resolved_at: now, resolved_by: userId }).eq("visit_id", vid).is("resolved_at", null);
  }

  return {
    ok: true,
    visit: { id: vid, title: visit.title, congregation: cong.name, startDate: visit.start_date, endDate: visit.end_date, newStartDate: newStart, newEndDate: newEnd },
    shiftDays, changes: plan.changes, discards: plan.discards, kept: plan.kept, pending, filled,
  };
}

/** Atualiza e inclui primeiro; só depois descarta, para uma falha no meio nunca apagar antes de gravar. */
async function applyOps(ops: Op[]): Promise<string | null> {
  const order = { update: 0, insert: 1, delete: 2 } as const;
  for (const op of [...ops].sort((a, b) => order[a.kind] - order[b.kind])) {
    const q = from(op.table);
    const res = op.kind === "insert" ? await q.insert(op.values) : op.kind === "update" ? await q.update(op.values).eq("id", op.id) : await q.delete().eq("id", op.id);
    if (res.error) return (res.error as { message: string }).message;
  }
  return null;
}

/** Visitas não encerradas do superintendente que usam o modelo. */
export async function visitsUsingTemplate(userId: string, type: UpdateTemplateType, templateId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: visits } = await from("visits").select("id,title,start_date,end_date,congregation_id").eq(TEMPLATE_COLUMN[type], templateId).gte("end_date", today).order("start_date");
  const rows = (visits ?? []) as Array<{ id: string; title: string; start_date: string; end_date: string; congregation_id: string }>;
  if (!rows.length) return [];
  const { data: congs } = await supabaseAdmin.from("congregations").select("id,name").eq("superintendent_id", userId).in("id", rows.map((v) => v.congregation_id));
  const names = new Map((congs ?? []).map((c) => [c.id, c.name]));
  return rows.filter((v) => names.has(v.congregation_id)).map((v) => ({ id: v.id, title: v.title, congregation: names.get(v.congregation_id) ?? "", startDate: v.start_date, endDate: v.end_date }));
}

/** Visitas não encerradas do superintendente com modelo alterado e ainda não aplicado. */
export async function pendingVisitIds(userId: string): Promise<string[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data: congs } = await supabaseAdmin.from("congregations").select("id").eq("superintendent_id", userId);
  const congIds = (congs ?? []).map((c) => c.id);
  if (!congIds.length) return [];
  const { data: visits } = await supabaseAdmin.from("visits").select("id").in("congregation_id", congIds).gte("end_date", today);
  const ids = (visits ?? []).map((v) => v.id);
  if (!ids.length) return [];
  const { data: rows } = await supabaseAdmin.from("visit_pending_updates").select("visit_id").in("visit_id", ids).is("resolved_at", null);
  return [...new Set((rows ?? []).map((r) => r.visit_id))];
}
