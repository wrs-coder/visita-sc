// Regra única de atualização de uma visita pelos modelos (pura, sem rede):
// a visita passa a seguir o modelo novo; o que já foi preenchido em campos que
// continuam no modelo é mantido; linhas e campos fora do modelo novo são descartados.
// Uma área só é governada pelo modelo quando ele traz itens daquela área.

export type Area = "field" | "study" | "meal" | "transport" | "meeting" | "checklist" | "elder";
export type Row = Record<string, unknown> & { id: string };
export type Values = Record<string, unknown>;

/** Uma linha do alerta/confirmação. `what` é a chave do que mudou (coluna ou "row"/"rowNew"). */
export interface PlanItem {
  area: Area;
  date?: string | null;
  slot?: string | null;
  what: string;
  from?: string | null;
  to?: string | null;
  value?: string | null;
}
export interface Op { table: string; kind: "insert" | "update" | "delete"; id?: string; values?: Values }
/** O que já está preenchido na visita (para a exportação antes do descarte). */
export interface FilledItem { area: Area; date?: string | null; slot?: string | null; fields: Array<{ key: string; value: string }> }
export interface AreaPlan { changes: PlanItem[]; discards: PlanItem[]; kept: number; ops: Op[] }

/** Gravações que de fato levam algo à visita (uma linha nova só com o id da visita não conta). */
export function effectiveOps(ops: Op[]): number {
  return ops.filter((o) => o.kind !== "insert" || Object.keys(o.values ?? {}).some((k) => k !== "visit_id")).length;
}
/** Informações adicionais e horários do modelo dos anciãos diferem do que a visita tem? */
export function elderExtrasDiffer(
  tpl: { sections: Array<{ section: string; additional_info: string | null }>; slots: Array<{ label: string }> },
  cur: { sections: Array<{ section: string; additional_info: string | null }>; slots: Array<{ label: string }> },
): boolean {
  const info = (list: Array<{ section: string; additional_info: string | null }>, sec: string) => (list.find((r) => r.section === sec)?.additional_info ?? "").trim();
  if (ELDER_SECTIONS.some((sec) => info(tpl.sections, sec) !== info(cur.sections, sec))) return true;
  return tpl.slots.map((x) => x.label.trim()).join("\u0001") !== cur.slots.map((x) => x.label.trim()).join("\u0001");
}

export const emptyPlan = (): AreaPlan => ({ changes: [], discards: [], kept: 0, ops: [] });
export function mergePlans(plans: AreaPlan[]): AreaPlan {
  const out = emptyPlan();
  for (const p of plans) { out.changes.push(...p.changes); out.discards.push(...p.discards); out.kept += p.kept; out.ops.push(...p.ops); }
  return out;
}

const s = (v: unknown): string => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));
/** Vazio para a regra: nulo, texto em branco ou o traço usado como marcador. */
export const isBlank = (v: unknown): boolean => { const t = s(v); return t === "" || t === "—" || t === "-"; };
const hm = (v: unknown): string => s(v).slice(0, 5);
const orNull = (v: unknown): string | null => (isBlank(v) ? null : s(v));

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

/** Casa linhas da visita com itens do modelo: 1º pela chave exata, depois pela chave ampla, na ordem. */
export function matchRows<V, T>(visit: V[], tpl: T[], vKey: (v: V) => string, tKey: (t: T) => string, vWide?: (v: V) => string, tWide?: (t: T) => string, rank?: (v: V) => number) {
  const pairs: Array<[V, T]> = [];
  // Com duas linhas no mesmo dia e turno, a mais preenchida casa primeiro: a vazia é que sobra.
  let restV = rank ? visit.map((v, i) => ({ v, i })).sort((a, b) => rank(b.v) - rank(a.v) || a.i - b.i).map((x) => x.v) : [...visit];
  let restT = [...tpl];
  const pass = (kv: (v: V) => string, kt: (t: T) => string) => {
    const pool = new Map<string, V[]>();
    for (const v of restV) { const k = kv(v); const a = pool.get(k); if (a) a.push(v); else pool.set(k, [v]); }
    const used = new Set<V>();
    const left: T[] = [];
    for (const t of restT) {
      const hit = pool.get(kt(t))?.shift();
      if (hit) { pairs.push([hit, t]); used.add(hit); } else left.push(t);
    }
    restV = restV.filter((v) => !used.has(v));
    restT = left;
  };
  pass(vKey, tKey);
  if (vWide && tWide) pass(vWide, tWide);
  return { pairs, onlyVisit: restV, onlyTpl: restT };
}

/** Valor preenchido na visita vence; senão entra o do modelo. Conta como "mantido" quando havia algo. */
function keepOr(cur: unknown, tpl: unknown, plan: AreaPlan): string | null {
  if (!isBlank(cur)) { plan.kept++; return s(cur); }
  return orNull(tpl);
}
const filledCount = (cols: string[]) => (row: Row): number => cols.filter((c) => !isBlank(row[c])).length;
function filledSummary(row: Row, cols: string[]): string | null {
  const parts = cols.map((c) => row[c]).filter((v) => !isBlank(v)).map(s);
  return parts.length ? parts.join(" · ") : null;
}
function filledOf(area: Area, row: Row, date: string | null, slot: string | null, cols: string[]): FilledItem | null {
  const fields = cols.filter((c) => !isBlank(row[c])).map((c) => ({ key: c, value: s(row[c]) }));
  return fields.length ? { area, date, slot, fields } : null;
}

// ---------- Reuniões de campo ----------
export const FIELD_OPTIONAL = ["territory_number", "territory_location", "auxiliary_leaders", "closing_prayer"] as const;
const FIELD_FILLED = ["meeting_location", ...FIELD_OPTIONAL];
export interface FieldTplItem { day_offset: number; period?: string | null; modality?: string | null; modality_other?: string | null; meeting_time?: string | null; territory_number?: string | null; territory_location?: string | null; auxiliary_leaders?: string | null; closing_prayer?: string | null; observations?: string | null; requested_fields?: string[] | null }

export function planFieldMeetings(visitId: string, start: string, rows: Row[], items: FieldTplItem[]): AreaPlan {
  const plan = emptyPlan();
  if (!items.length) return plan;
  const per = (p: unknown) => s(p) || "Manhã";
  const tpl = items.map((it) => ({ ...it, date: addDays(start, it.day_offset), period: per(it.period) }));
  const m = matchRows(rows, tpl, (r) => `${s(r["event_date"])}|${per(r["period"])}`, (t) => `${t.date}|${t.period}`, undefined, undefined, filledCount([...FIELD_FILLED, "meeting_time"]));
  for (const [row, t] of m.pairs) {
    const patch: Values = {};
    const base = { area: "field" as const, date: t.date, slot: t.period };
    const modality = t.modality ?? "casa_em_casa";
    if (s(row["modality"]) !== modality || s(row["modality_other"]) !== s(t.modality_other)) {
      plan.changes.push({ ...base, what: "modality", from: modalityKey(row["modality"], row["modality_other"]), to: modalityKey(modality, t.modality_other) });
      patch["modality"] = modality; patch["modality_other"] = orNull(t.modality_other);
    }
    if (!isBlank(t.meeting_time) && hm(row["meeting_time"]) !== hm(t.meeting_time)) {
      plan.changes.push({ ...base, what: "time", from: hm(row["meeting_time"]) || null, to: hm(t.meeting_time) });
      patch["meeting_time"] = s(t.meeting_time);
    }
    if (!isBlank(t.observations) && s(row["observations"]) !== s(t.observations)) {
      plan.changes.push({ ...base, what: "scInfo" });
      patch["observations"] = s(t.observations);
    }
    const req = [...(t.requested_fields ?? [])].sort();
    const cur = Array.isArray(row["requested_fields"]) ? [...(row["requested_fields"] as string[])].sort() : null;
    if (JSON.stringify(cur) !== JSON.stringify(req)) {
      plan.changes.push({ ...base, what: "requested" });
      patch["requested_fields"] = t.requested_fields ?? [];
    }
    if (!isBlank(row["meeting_location"])) plan.kept++;
    for (const f of FIELD_OPTIONAL) {
      if (req.includes(f)) {
        const next = keepOr(row[f], t[f], plan);
        if (isBlank(row[f]) && next) patch[f] = next;
      } else if (!isBlank(row[f])) {
        plan.discards.push({ ...base, what: f, value: s(row[f]) });
        patch[f] = null;
      }
    }
    if (Object.keys(patch).length) plan.ops.push({ table: "field_meetings", kind: "update", id: row.id, values: patch });
  }
  for (const row of m.onlyVisit) {
    plan.discards.push({ area: "field", date: s(row["event_date"]), slot: per(row["period"]), what: "row", value: filledSummary(row, FIELD_FILLED) });
    plan.ops.push({ table: "field_meetings", kind: "delete", id: row.id });
  }
  for (const t of m.onlyTpl) {
    plan.changes.push({ area: "field", date: t.date, slot: t.period, what: "rowNew" });
    plan.ops.push({ table: "field_meetings", kind: "insert", values: {
      visit_id: visitId, is_active: true, event_date: t.date, period: t.period, modality: t.modality ?? "casa_em_casa", modality_other: orNull(t.modality_other),
      meeting_time: orNull(t.meeting_time), territory_number: orNull(t.territory_number), territory_location: orNull(t.territory_location),
      auxiliary_leaders: orNull(t.auxiliary_leaders), closing_prayer: orNull(t.closing_prayer), observations: orNull(t.observations), requested_fields: t.requested_fields ?? [],
    } });
  }
  return plan;
}
const modalityKey = (m: unknown, other: unknown): string => (s(m) === "outro" && !isBlank(other) ? s(other) : s(m));

// ---------- Programa: companhia, refeições, transporte ----------
export interface ProgramTplItem { kind: string; day_offset: number; payload: Record<string, unknown> | null }
const bool = (v: unknown, def: boolean): boolean => (typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : def);
const STUDY_FILLED = ["meeting_point", "acompanhante", "contact_phone", "notes"];
const MEAL_FILLED = ["host_name", "location", "contact_phone", "notes"];
const TRANSPORT_FILLED = ["driver_name", "contact_phone", "notes", "description"];

function planStudies(visitId: string, start: string, rows: Row[], items: ProgramTplItem[]): AreaPlan {
  const plan = emptyPlan();
  if (!items.length) return plan;
  const per = (p: unknown) => s(p) || "Manhã";
  const tpl = items.map((it) => ({ p: it.payload ?? {}, date: addDays(start, it.day_offset), period: per((it.payload ?? {})["period"]) }));
  const m = matchRows(rows, tpl, (r) => `${s(r["event_date"])}|${per(r["period"])}`, (t) => `${t.date}|${t.period}`, undefined, undefined, filledCount([...STUDY_FILLED, "meeting_time"]));
  const modality = (p: Record<string, unknown>) => (!isBlank(p["ministry_modality"]) && s(p["ministry_modality"]) !== "outro:" ? s(p["ministry_modality"]) : null);
  for (const [row, t] of m.pairs) {
    const patch: Values = {};
    const base = { area: "study" as const, date: t.date, slot: t.period };
    if (!isBlank(t.p["meeting_time"]) && hm(row["meeting_time"]) !== hm(t.p["meeting_time"])) {
      plan.changes.push({ ...base, what: "time", from: hm(row["meeting_time"]) || null, to: hm(t.p["meeting_time"]) });
      patch["meeting_time"] = s(t.p["meeting_time"]);
    }
    if (!isBlank(t.p["acompanhante_for"]) && s(row["acompanhante_for"]) !== s(t.p["acompanhante_for"])) {
      plan.changes.push({ ...base, what: "companionFor", from: orNull(row["acompanhante_for"]), to: s(t.p["acompanhante_for"]) });
      patch["acompanhante_for"] = s(t.p["acompanhante_for"]);
    }
    const mod = modality(t.p);
    if (mod && s(row["ministry_modality"]) !== mod) {
      plan.changes.push({ ...base, what: "modality", from: orNull(row["ministry_modality"]), to: mod });
      patch["ministry_modality"] = mod;
    }
    for (const f of STUDY_FILLED) {
      const next = keepOr(row[f], t.p[f], plan);
      if (isBlank(row[f]) && next) patch[f] = next;
    }
    if (Object.keys(patch).length) plan.ops.push({ table: "field_assignments", kind: "update", id: row.id, values: patch });
  }
  for (const row of m.onlyVisit) {
    plan.discards.push({ area: "study", date: s(row["event_date"]), slot: per(row["period"]), what: "row", value: filledSummary(row, STUDY_FILLED) });
    plan.ops.push({ table: "field_assignments", kind: "delete", id: row.id });
  }
  for (const t of m.onlyTpl) {
    plan.changes.push({ area: "study", date: t.date, slot: t.period, what: "rowNew" });
    plan.ops.push({ table: "field_assignments", kind: "insert", values: {
      visit_id: visitId, event_date: t.date, period: t.period, meeting_point: orNull(t.p["meeting_point"]), meeting_time: orNull(t.p["meeting_time"]),
      acompanhante: orNull(t.p["acompanhante"]), acompanhante_for: orNull(t.p["acompanhante_for"]), contact_phone: orNull(t.p["contact_phone"]),
      is_active: bool(t.p["is_active"], true), ministry_modality: modality(t.p),
    } });
  }
  return plan;
}

function planMeals(visitId: string, start: string, rows: Row[], items: ProgramTplItem[]): AreaPlan {
  const plan = emptyPlan();
  if (!items.length) return plan;
  const type = (v: unknown) => (["lunch", "dinner", "breakfast"].includes(s(v)) ? s(v) : "lunch");
  const tpl = items.map((it) => ({ p: it.payload ?? {}, date: addDays(start, it.day_offset), type: type((it.payload ?? {})["type"]) }));
  const m = matchRows(rows, tpl, (r) => `${s(r["meal_date"])}|${type(r["type"])}`, (t) => `${t.date}|${t.type}`, (r) => s(r["meal_date"]), (t) => t.date, filledCount([...MEAL_FILLED, "meal_time"]));
  for (const [row, t] of m.pairs) {
    const patch: Values = {};
    const base = { area: "meal" as const, date: t.date, slot: t.type };
    if (type(row["type"]) !== t.type) { plan.changes.push({ ...base, what: "mealType", from: type(row["type"]), to: t.type }); patch["type"] = t.type; }
    if (!isBlank(t.p["meal_time"]) && hm(row["meal_time"]) !== hm(t.p["meal_time"])) {
      plan.changes.push({ ...base, what: "time", from: hm(row["meal_time"]) || null, to: hm(t.p["meal_time"]) });
      patch["meal_time"] = s(t.p["meal_time"]);
    }
    for (const f of MEAL_FILLED) {
      const next = keepOr(row[f], t.p[f], plan);
      if (isBlank(row[f]) && next && s(row[f]) !== next) patch[f] = next;
    }
    if (Object.keys(patch).length) plan.ops.push({ table: "meals", kind: "update", id: row.id, values: patch });
  }
  for (const row of m.onlyVisit) {
    plan.discards.push({ area: "meal", date: s(row["meal_date"]), slot: type(row["type"]), what: "row", value: filledSummary(row, MEAL_FILLED) });
    plan.ops.push({ table: "meals", kind: "delete", id: row.id });
  }
  for (const t of m.onlyTpl) {
    plan.changes.push({ area: "meal", date: t.date, slot: t.type, what: "rowNew" });
    plan.ops.push({ table: "meals", kind: "insert", values: {
      visit_id: visitId, meal_date: t.date, type: t.type, host_name: orNull(t.p["host_name"]) ?? "—", location: orNull(t.p["location"]),
      meal_time: orNull(t.p["meal_time"]), notes: orNull(t.p["notes"]), is_active: bool(t.p["is_active"], true),
    } });
  }
  return plan;
}

/** Abre um item de transporte do modelo nas linhas que a visita recebe (mesma regra da aplicação inicial). */
export function transportRowsOf(it: ProgramTplItem, date: string): Values[] {
  const p = it.payload ?? {};
  const allDay = bool(p["all_day"], false);
  const shared = { event_date: date, weekday: new Date(`${date}T00:00:00Z`).getUTCDay(), all_day: allDay, is_active: bool(p["is_active"], true) };
  let events: Array<Record<string, unknown>> = [];
  const ej = p["events_json"];
  if (typeof ej === "string" && ej.trim()) {
    try { const parsed: unknown = JSON.parse(ej); if (Array.isArray(parsed)) events = parsed as Array<Record<string, unknown>>; } catch { /* modelo antigo */ }
  }
  if (!events.length && (p["event_type"] || p["direction"] || p["departure_time"] || p["return_time"] || p["driver_name"])) events = [p];
  if (!events.length) return [{ ...shared, event_type: null, direction: null, departure_time: null, return_time: null, driver_name: orNull(p["driver_name"]) ?? "—", contact_phone: orNull(p["contact_phone"]), notes: orNull(p["notes"]) }];
  const first = events[0] ?? {};
  const firstDriver = orNull(first["driver_name"]) ?? orNull(p["driver_name"]) ?? "—";
  const firstPhone = orNull(first["contact_phone"]) ?? orNull(p["contact_phone"]);
  const firstNotes = orNull(first["notes"]) ?? orNull(p["notes"]);
  return events.map((ev) => ({
    ...shared,
    event_type: s(ev["event_type"]) === "other" ? (orNull(ev["event_type_other"]) ?? "other") : orNull(ev["event_type"]),
    direction: orNull(ev["direction"]), departure_time: orNull(ev["departure_time"]), return_time: orNull(ev["return_time"]),
    driver_name: allDay ? firstDriver : (orNull(ev["driver_name"]) ?? "—"),
    contact_phone: allDay ? firstPhone : orNull(ev["contact_phone"]),
    notes: allDay ? firstNotes : orNull(ev["notes"]),
  }));
}

function planTransport(visitId: string, start: string, rows: Row[], items: ProgramTplItem[]): AreaPlan {
  const plan = emptyPlan();
  if (!items.length) return plan;
  const tpl = items.flatMap((it) => { const date = addDays(start, it.day_offset); return transportRowsOf(it, date).map((v) => ({ v, date })); });
  const sig = (o: Values | Row) => `${s(o["event_date"])}|${s(o["event_type"])}|${s(o["direction"])}`;
  const m = matchRows(rows, tpl, sig, (t) => sig(t.v), (r) => s(r["event_date"]), (t) => t.date, filledCount(TRANSPORT_FILLED));
  const STRUCT = ["event_type", "direction", "departure_time", "return_time", "all_day", "weekday"];
  for (const [row, t] of m.pairs) {
    const patch: Values = {};
    let changed = false;
    for (const c of STRUCT) {
      const a = row[c] ?? null; const b = t.v[c] ?? null;
      const same = c.endsWith("_time") ? hm(a) === hm(b) : a === b || s(a) === s(b);
      if (!same) { patch[c] = b; if (c !== "weekday") changed = true; }
    }
    if (changed) plan.changes.push({ area: "transport", date: t.date, slot: orNull(t.v["event_type"]), what: "transport" });
    for (const f of TRANSPORT_FILLED) {
      const next = keepOr(row[f], t.v[f], plan);
      if (isBlank(row[f]) && next && s(row[f]) !== next) patch[f] = next;
    }
    if (Object.keys(patch).length) plan.ops.push({ table: "transport_schedule", kind: "update", id: row.id, values: patch });
  }
  for (const row of m.onlyVisit) {
    plan.discards.push({ area: "transport", date: orNull(row["event_date"]), slot: orNull(row["event_type"]), what: "row", value: filledSummary(row, TRANSPORT_FILLED) });
    plan.ops.push({ table: "transport_schedule", kind: "delete", id: row.id });
  }
  for (const t of m.onlyTpl) {
    plan.changes.push({ area: "transport", date: t.date, slot: orNull(t.v["event_type"]), what: "rowNew" });
    plan.ops.push({ table: "transport_schedule", kind: "insert", values: { visit_id: visitId, ...t.v } });
  }
  return plan;
}

export function planProgram(visitId: string, start: string, rows: { studies: Row[]; meals: Row[]; transport: Row[] }, items: ProgramTplItem[]): AreaPlan {
  const of = (k: string) => items.filter((i) => i.kind === k);
  return mergePlans([
    planStudies(visitId, start, rows.studies, of("study")),
    planMeals(visitId, start, rows.meals, of("meal")),
    planTransport(visitId, start, rows.transport, of("transport")),
  ]);
}

// ---------- Reuniões e discursos (uma linha por visita em cada tabela) ----------
export interface MeetingTpl {
  publicTalkTheme?: string | null; themes: string[];
  midweek?: Record<string, unknown> | null; pioneer?: Record<string, unknown> | null; elders?: Record<string, unknown> | null;
}
export interface MeetingRows { midweek: Row | null; weekend: Row | null; pioneer: Row | null; elders: Row | null }

/** Dia da semana do modelo (0 = segunda … 6 = domingo) + hora → instante dentro da visita. */
export function resolveMeetingAt(start: string, end: string, weekday: unknown, time: unknown): string | null {
  if (weekday === null || weekday === undefined || isBlank(time)) return null;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7 === Number(weekday)) return new Date(`${d}T${s(time)}`).toISOString();
  }
  return null;
}

export function planMeetings(visitId: string, start: string, end: string, rows: MeetingRows, tpl: MeetingTpl): AreaPlan {
  const plan = emptyPlan();
  const one = (table: string, slot: string, row: Row | null, owned: Values, filled: Values) => {
    const patch: Values = {};
    for (const [col, next] of Object.entries(owned)) {
      if (next === null || isBlank(next)) continue;
      const cur = row?.[col] ?? null;
      const same = col.endsWith("_at") ? (cur ? Date.parse(s(cur)) === Date.parse(s(next)) : false) : s(cur) === s(next);
      if (same) continue;
      patch[col] = next;
      if (row && col !== "super_meeting_at") plan.changes.push({ area: "meeting", slot, what: col, from: col.endsWith("_at") ? null : orNull(cur), to: col.endsWith("_at") ? null : s(next) });
    }
    for (const [col, next] of Object.entries(filled)) {
      const v = keepOr(row?.[col], next, plan);
      if (isBlank(row?.[col]) && v) patch[col] = v;
    }
    if (!row) {
      // Reunião que ainda não existe na visita: aparece na prévia como nova, para a gravação nunca ser pulada.
      if (Object.keys(patch).length) plan.changes.push({ area: "meeting", slot, what: "rowNew", value: orNull(patch["service_talk_theme"] ?? patch["public_talk_theme"] ?? patch["talk_theme_title"] ?? patch["theme"]) });
      plan.ops.push({ table, kind: "insert", values: { visit_id: visitId, ...patch } });
      return;
    }
    if (Object.keys(patch).length) plan.ops.push({ table, kind: "update", id: row.id, values: patch });
  };
  const mid = tpl.midweek ?? {};
  one("midweek_meetings", "midweek", rows.midweek, { service_talk_theme: mid["service_talk_theme"] ?? null }, { chairman: mid["chairman"], closing_prayer: mid["closing_prayer"] });
  const curTitle = orNull(rows.weekend?.["talk_theme_title"]);
  const title = curTitle && (tpl.themes.length === 0 || tpl.themes.includes(curTitle)) ? null : (tpl.themes[0] ?? null);
  if (curTitle && title === null) plan.kept++;
  one("weekend_meetings", "weekend", rows.weekend, { public_talk_theme: tpl.publicTalkTheme ?? null, talk_theme_title: title }, {});
  const pio = tpl.pioneer ?? {};
  const pioAt = resolveMeetingAt(start, end, pio["weekday"], pio["meeting_time"]);
  one("pioneer_meetings", "pioneer", rows.pioneer, { theme: pio["theme"] ?? null, meeting_at: pioAt, super_meeting_at: pioAt }, { opening_prayer: pio["opening_prayer"], closing_prayer: pio["closing_prayer"], location: pio["location"] });
  const eld = tpl.elders ?? {};
  one("elders_servants_meetings", "elders", rows.elders, { theme: eld["theme"] ?? null, meeting_at: resolveMeetingAt(start, end, eld["weekday"], eld["meeting_time"]) }, { opening_prayer: eld["opening_prayer"], closing_prayer: eld["closing_prayer"] });
  return plan;
}

// ---------- Checklist ----------
export function planChecklist(visitId: string, rows: Row[], items: Array<{ title: string; description?: string | null; sort_order?: number | null }>): AreaPlan {
  const plan = emptyPlan();
  if (!items.length) return plan;
  const key = (v: unknown) => s(v).toLowerCase();
  const m = matchRows(rows, items, (r) => key(r["title"]), (t) => key(t.title));
  for (const [row, t] of m.pairs) {
    const patch: Values = {};
    if (s(row["description"]) !== s(t.description)) patch["description"] = orNull(t.description);
    if (typeof t.sort_order === "number" && row["sort_order"] !== t.sort_order) patch["sort_order"] = t.sort_order;
    if (row["status"] === "done" || !isBlank(row["link_or_notes"])) plan.kept++;
    if (Object.keys(patch).length) plan.ops.push({ table: "checklist_items", kind: "update", id: row.id, values: patch });
  }
  for (const row of m.onlyVisit) {
    plan.discards.push({ area: "checklist", slot: s(row["title"]), what: "row", value: filledSummary(row, ["link_or_notes"]) });
    plan.ops.push({ table: "checklist_items", kind: "delete", id: row.id });
  }
  for (const t of m.onlyTpl) {
    plan.changes.push({ area: "checklist", slot: t.title, what: "rowNew" });
    plan.ops.push({ table: "checklist_items", kind: "insert", values: { visit_id: visitId, title: t.title, description: orNull(t.description), sort_order: t.sort_order ?? 0, status: "pending" } });
  }
  return plan;
}

// ---------- Programa dos anciãos ----------
export const ELDER_SECTIONS = ["pastoral", "encouragement", "recommendations", "local"] as const;
export type ElderSection = (typeof ELDER_SECTIONS)[number];
export const ELDER_TABLE: Record<ElderSection, string> = { pastoral: "elder_pastoral_visits", encouragement: "elder_encouragements", recommendations: "elder_recommendations", local: "elder_local_matters" };
export const ELDER_FIELDS: Record<ElderSection, string[]> = {
  pastoral: ["slot_label", "companion", "family_name", "address", "family_members", "spiritual_info"],
  encouragement: ["category", "person_name", "address", "contact", "health_info", "spiritual_info"],
  recommendations: ["purpose", "full_name", "family_members", "field_group", "info"],
  local: ["suggested_by", "subject", "sources", "info"],
};
const ELDER_SIG: Record<ElderSection, string[]> = {
  pastoral: ["slot_label", "family_name", "address"], encouragement: ["category", "person_name", "address"],
  recommendations: ["purpose", "full_name", "field_group"], local: ["subject", "suggested_by"],
};
export const elderSignature = (section: ElderSection, r: Record<string, unknown>): string => `${section}|${ELDER_SIG[section].map((c) => s(r[c]).toLowerCase()).join("|")}`;
const elderTitle = (section: ElderSection, r: Record<string, unknown>): string | null =>
  orNull(section === "pastoral" ? r["family_name"] ?? r["slot_label"] : section === "encouragement" ? r["person_name"] : section === "recommendations" ? r["full_name"] : r["subject"]);

/** Linhas vindas do modelo que saíram dele são descartadas; o que os anciãos acrescentaram à mão fica. */
export function planElderProgram(visitId: string, rows: Record<ElderSection, Row[]>, events: Array<Record<string, unknown> & { id: string; section: ElderSection }>): AreaPlan {
  const plan = emptyPlan();
  if (!events.length) return plan;
  for (const section of ELDER_SECTIONS) {
    const table = ELDER_TABLE[section];
    const evs = events.filter((e) => e.section === section);
    const all = rows[section] ?? [];
    const used = new Set<string>();
    const left: typeof evs = [];
    for (const ev of evs) {
      const hit = all.find((r) => !used.has(r.id) && r["template_event_id"] === ev.id)
        ?? all.find((r) => !used.has(r.id) && elderSignature(section, r) === elderSignature(section, ev) && ELDER_SIG[section].some((c) => !isBlank(ev[c])));
      if (!hit) { left.push(ev); continue; }
      used.add(hit.id);
      const patch: Values = {};
      for (const f of ELDER_FIELDS[section]) {
        if (!isBlank(hit[f])) plan.kept++;
        else if (!isBlank(ev[f])) patch[f] = ev[f];
      }
      if (hit["template_event_id"] !== ev.id) patch["template_event_id"] = ev.id;
      if (hit["source"] !== "template") patch["source"] = "template";
      if (Object.keys(patch).length) plan.ops.push({ table, kind: "update", id: hit.id, values: patch });
    }
    for (const r of all) {
      if (used.has(r.id) || r["source"] !== "template") continue;
      plan.discards.push({ area: "elder", slot: section, what: "row", value: elderTitle(section, r) });
      plan.ops.push({ table, kind: "delete", id: r.id });
    }
    for (const ev of left) {
      plan.changes.push({ area: "elder", slot: section, what: "rowNew", value: elderTitle(section, ev) });
      const values: Values = { visit_id: visitId, source: "template", template_event_id: ev.id, sort_order: typeof ev["sort_order"] === "number" ? ev["sort_order"] : 0 };
      for (const f of ELDER_FIELDS[section]) values[f] = ev[f] ?? null;
      plan.ops.push({ table, kind: "insert", values });
    }
  }
  return plan;
}

// ---------- Exportação do que já foi preenchido ----------
export function filledItems(rows: { field: Row[]; studies: Row[]; meals: Row[]; transport: Row[]; meetings: MeetingRows; checklist: Row[]; elder: Record<ElderSection, Row[]> }): FilledItem[] {
  const out: Array<FilledItem | null> = [
    ...rows.field.map((r) => filledOf("field", r, orNull(r["event_date"]), orNull(r["period"]), FIELD_FILLED)),
    ...rows.studies.map((r) => filledOf("study", r, orNull(r["event_date"]), orNull(r["period"]), STUDY_FILLED)),
    ...rows.meals.map((r) => filledOf("meal", r, orNull(r["meal_date"]), orNull(r["type"]), MEAL_FILLED)),
    ...rows.transport.map((r) => filledOf("transport", r, orNull(r["event_date"]), orNull(r["event_type"]), TRANSPORT_FILLED)),
    rows.meetings.midweek ? filledOf("meeting", rows.meetings.midweek, null, "midweek", ["chairman", "closing_prayer"]) : null,
    rows.meetings.weekend ? filledOf("meeting", rows.meetings.weekend, null, "weekend", ["chairman", "talk_theme_title"]) : null,
    rows.meetings.pioneer ? filledOf("meeting", rows.meetings.pioneer, null, "pioneer", ["opening_prayer", "closing_prayer", "location"]) : null,
    rows.meetings.elders ? filledOf("meeting", rows.meetings.elders, null, "elders", ["opening_prayer", "closing_prayer", "location"]) : null,
    ...rows.checklist.map((r) => filledOf("checklist", r, null, orNull(r["title"]), ["link_or_notes"])),
    ...ELDER_SECTIONS.flatMap((sec) => (rows.elder[sec] ?? []).map((r) => filledOf("elder", r, null, sec, ELDER_FIELDS[sec]))),
  ];
  return out.filter((x): x is FilledItem => x !== null);
}

/** Desloca, só em memória, as datas das linhas (prévia de uma troca de data). */
export function shiftRows(rows: Row[], col: string, days: number): Row[] {
  if (!days) return rows;
  return rows.map((r) => (typeof r[col] === "string" && r[col] ? { ...r, [col]: addDays((r[col] as string).slice(0, 10), days) } : r));
}
