import { describe, expect, it } from "vitest";
import { addDays, diffDays, effectiveOps, elderExtrasDiffer, planChecklist, planElderProgram, planFieldMeetings, planMeetings, planProgram, shiftRows, type Row } from "./plan";

const V = "visit-1";
const START = "2026-12-22"; // terça
const fm = (id: string, date: string, period: string, extra: Record<string, unknown> = {}): Row => ({
  id, event_date: date, period, modality: "casa_em_casa", modality_other: null, meeting_time: "09:00:00", meeting_location: null,
  territory_number: null, territory_location: null, auxiliary_leaders: null, closing_prayer: null, observations: null,
  requested_fields: ["territory_number", "territory_location", "auxiliary_leaders", "closing_prayer"], ...extra,
});
const ALL = ["territory_number", "territory_location", "auxiliary_leaders", "closing_prayer"];

describe("atualização da visita pelo modelo — reuniões de campo", () => {
  it("campo que continua no modelo mantém o que já foi preenchido", () => {
    const rows = [fm("a", "2026-12-23", "Manhã", { territory_number: "12", closing_prayer: "João" })];
    const p = planFieldMeetings(V, START, rows, [{ day_offset: 1, period: "Manhã", modality: "casa_em_casa", meeting_time: "09:00", requested_fields: ALL }]);
    expect(p.discards).toEqual([]);
    expect(p.kept).toBe(2);
    expect(p.ops).toEqual([]);
  });

  it("a estrutura segue o modelo novo: modalidade, horário e campos pedidos", () => {
    const rows = [fm("a", "2026-12-25", "Tarde", { modality: "telefone", meeting_time: "14:00:00" })];
    const p = planFieldMeetings(V, START, rows, [{ day_offset: 3, period: "Tarde", modality: "estudos_revisitas", meeting_time: "15:00", requested_fields: ["closing_prayer"] }]);
    expect(p.changes.map((c) => c.what).sort()).toEqual(["modality", "requested", "time"]);
    expect(p.ops).toEqual([{ table: "field_meetings", kind: "update", id: "a", values: { modality: "estudos_revisitas", modality_other: null, meeting_time: "15:00", requested_fields: ["closing_prayer"] } }]);
  });

  it("campo que saiu do modelo novo é descartado com o que estava preenchido", () => {
    const rows = [fm("a", "2026-12-25", "Tarde", { auxiliary_leaders: "João Silva", closing_prayer: "Pedro" })];
    const p = planFieldMeetings(V, START, rows, [{ day_offset: 3, period: "Tarde", modality: "casa_em_casa", meeting_time: "09:00", requested_fields: ["closing_prayer"] }]);
    expect(p.discards).toEqual([{ area: "field", date: "2026-12-25", slot: "Tarde", what: "auxiliary_leaders", value: "João Silva" }]);
    expect(p.ops[0]?.values).toMatchObject({ auxiliary_leaders: null });
    expect(p.ops[0]?.values).not.toHaveProperty("closing_prayer");
  });

  it("dia e turno fora do modelo novo é descartado; o que falta é incluído", () => {
    const rows = [fm("a", "2026-12-23", "Manhã"), fm("dup", "2026-12-23", "Manhã", { meeting_time: null }), fm("old", "2026-12-24", "Tarde", { territory_number: "7" })];
    const p = planFieldMeetings(V, START, rows, [
      { day_offset: 1, period: "Manhã", modality: "casa_em_casa", meeting_time: "09:00", requested_fields: ALL },
      { day_offset: 4, period: "Manhã", modality: "grupo_de_campo", meeting_time: "09:00", requested_fields: ALL },
    ]);
    expect(p.ops.filter((o) => o.kind === "delete").map((o) => o.id).sort()).toEqual(["dup", "old"]);
    expect(p.discards.find((d) => d.date === "2026-12-24")?.value).toBe("7");
    expect(p.ops.filter((o) => o.kind === "insert").map((o) => o.values?.["event_date"])).toEqual(["2026-12-26"]);
  });

  it("linha duplicada no mesmo dia e turno: fica a preenchida, a vazia é que sai", () => {
    const rows = [fm("vazia", "2026-12-23", "Manhã", { meeting_time: null }), fm("cheia", "2026-12-23", "Manhã", { meeting_location: "Salão", territory_number: "12" })];
    const p = planFieldMeetings(V, START, rows, [{ day_offset: 1, period: "Manhã", modality: "casa_em_casa", meeting_time: "09:00", requested_fields: ALL }]);
    expect(p.ops).toEqual([{ table: "field_meetings", kind: "delete", id: "vazia" }]);
    expect(p.discards).toEqual([{ area: "field", date: "2026-12-23", slot: "Manhã", what: "row", value: null }]);
  });

  it("modelo sem itens de campo não mexe na visita", () => {
    expect(planFieldMeetings(V, START, [fm("a", "2026-12-23", "Manhã", { territory_number: "1" })], []).ops).toEqual([]);
  });
});

describe("atualização da visita pelo modelo — programa", () => {
  const study = (id: string, date: string, extra: Record<string, unknown> = {}): Row => ({ id, event_date: date, period: "Manhã", meeting_time: "10:15:00", meeting_point: null, acompanhante: null, acompanhante_for: "esposa", contact_phone: null, notes: null, ministry_modality: null, ...extra });
  it("companhia: mantém nome e telefone, segue o horário do modelo e descarta o dia que saiu", () => {
    const rows = { studies: [study("a", "2026-12-23", { acompanhante: "Maria", contact_phone: "923" }), study("b", "2026-12-25", { acompanhante: "Ana" })], meals: [], transport: [] };
    const p = planProgram(V, START, rows, [{ kind: "study", day_offset: 1, payload: { period: "Manhã", meeting_time: "10:30", acompanhante_for: "esposa" } }]);
    expect(p.ops).toContainEqual({ table: "field_assignments", kind: "update", id: "a", values: { meeting_time: "10:30" } });
    expect(p.ops).toContainEqual({ table: "field_assignments", kind: "delete", id: "b" });
    expect(p.discards).toEqual([{ area: "study", date: "2026-12-25", slot: "Manhã", what: "row", value: "Ana" }]);
    expect(p.kept).toBe(2);
  });

  it("refeição: o anfitrião preenchido fica mesmo se o tipo mudar no modelo; o traço conta como vazio", () => {
    const rows = { studies: [], transport: [], meals: [
      { id: "m1", meal_date: "2026-12-23", type: "lunch", host_name: "Família Menezes", location: null, contact_phone: null, notes: null, meal_time: null } as Row,
      { id: "m2", meal_date: "2026-12-24", type: "lunch", host_name: "—", location: null, contact_phone: null, notes: null, meal_time: null } as Row,
    ] };
    const p = planProgram(V, START, rows, [
      { kind: "meal", day_offset: 1, payload: { type: "dinner" } },
      { kind: "meal", day_offset: 2, payload: { type: "lunch", host_name: "Família Costa" } },
    ]);
    expect(p.ops).toContainEqual({ table: "meals", kind: "update", id: "m1", values: { type: "dinner" } });
    expect(p.ops).toContainEqual({ table: "meals", kind: "update", id: "m2", values: { host_name: "Família Costa" } });
    expect(p.discards).toEqual([]);
  });

  it("áreas sem itens no modelo (ex.: transporte) ficam como estão", () => {
    const rows = { studies: [], meals: [], transport: [{ id: "t1", event_date: "2026-12-23", driver_name: "José" } as Row] };
    expect(planProgram(V, START, rows, [{ kind: "meal", day_offset: 1, payload: { type: "lunch" } }]).ops.filter((o) => o.table === "transport_schedule")).toEqual([]);
  });
});

describe("atualização da visita pelo modelo — reuniões, checklist e anciãos", () => {
  it("reuniões: tema segue o modelo; presidente e oração preenchidos ficam", () => {
    const rows = { midweek: { id: "mw", service_talk_theme: "Antigo", chairman: "Carlos", closing_prayer: null } as Row, weekend: null, pioneer: null, elders: null };
    const p = planMeetings(V, START, "2026-12-27", rows, { themes: [], midweek: { service_talk_theme: "Novo", chairman: "Outro", closing_prayer: "Paulo" } });
    const op = p.ops.find((o) => o.table === "midweek_meetings");
    expect(op).toEqual({ table: "midweek_meetings", kind: "update", id: "mw", values: { service_talk_theme: "Novo", closing_prayer: "Paulo" } });
    expect(p.kept).toBe(1);
  });

  it("reuniões: visita ainda sem reuniões recebe o modelo e a prévia mostra o que será criado", () => {
    const rows = { midweek: null, weekend: null, pioneer: null, elders: null };
    const p = planMeetings(V, START, "2026-12-27", rows, {
      themes: ["Discurso A", "Discurso B"], publicTalkTheme: "Tema público", midweek: { service_talk_theme: "Tema de serviço", chairman: "Carlos" },
      pioneer: { theme: "Pioneiros", weekday: 5, meeting_time: "10:30" }, elders: { theme: "Anciãos" },
    });
    expect(p.changes.map((c) => `${c.slot}:${c.what}:${c.value}`)).toEqual(["midweek:rowNew:Tema de serviço", "weekend:rowNew:Tema público", "pioneer:rowNew:Pioneiros", "elders:rowNew:Anciãos"]);
    expect(p.ops.map((o) => `${o.kind}:${o.table}`)).toEqual(["insert:midweek_meetings", "insert:weekend_meetings", "insert:pioneer_meetings", "insert:elders_servants_meetings"]);
    expect(p.ops[0]?.values).toMatchObject({ visit_id: V, service_talk_theme: "Tema de serviço", chairman: "Carlos" });
    expect(p.ops[1]?.values).toMatchObject({ public_talk_theme: "Tema público", talk_theme_title: "Discurso A" });
    expect(typeof p.ops[2]?.values?.["meeting_at"]).toBe("string");
    expect(p.discards).toEqual([]);
    expect(effectiveOps(p.ops)).toBe(4);
  });

  it("reuniões: modelo sem conteúdo não gera aviso nem gravação que conte", () => {
    const p = planMeetings(V, START, "2026-12-27", { midweek: null, weekend: null, pioneer: null, elders: null }, { themes: [] });
    expect(p.changes).toEqual([]);
    expect(effectiveOps(p.ops)).toBe(0);
  });

  it("reuniões: visita já igual ao modelo continua sem nada a mudar", () => {
    const rows = { midweek: { id: "mw", service_talk_theme: "Novo", chairman: "Carlos", closing_prayer: "Paulo" } as Row, weekend: { id: "we", public_talk_theme: "P", talk_theme_title: "A" } as Row, pioneer: { id: "pi" } as Row, elders: { id: "el" } as Row };
    const p = planMeetings(V, START, "2026-12-27", rows, { themes: ["A"], publicTalkTheme: "P", midweek: { service_talk_theme: "Novo", chairman: "Outro" } });
    expect(p.changes).toEqual([]);
    expect(effectiveOps(p.ops)).toBe(0);
  });

  it("anciãos: informações adicionais ou horários diferentes do modelo pedem gravação", () => {
    const tpl = { sections: [{ section: "pastoral", additional_info: "Levar publicações" }], slots: [{ label: "Ter 15h" }, { label: "Qua 15h" }] };
    expect(elderExtrasDiffer(tpl, { sections: [], slots: [] })).toBe(true);
    expect(elderExtrasDiffer(tpl, { sections: [{ section: "pastoral", additional_info: "Levar publicações" }], slots: [{ label: "Ter 15h" }] })).toBe(true);
    expect(elderExtrasDiffer(tpl, { sections: [{ section: "pastoral", additional_info: " Levar publicações " }, { section: "local", additional_info: null }], slots: [{ label: "Ter 15h" }, { label: "Qua 15h" }] })).toBe(false);
  });

  it("checklist: item fora do modelo novo é descartado, item igual fica", () => {
    const rows = [{ id: "c1", title: "Hospedagem", description: null, sort_order: 10, status: "done" } as Row, { id: "c2", title: "Antigo", description: null, sort_order: 20, status: "pending", link_or_notes: "ok" } as Row];
    const p = planChecklist(V, rows, [{ title: "hospedagem", description: null, sort_order: 10 }, { title: "Novo", sort_order: 20 }]);
    expect(p.ops.map((o) => `${o.kind}:${o.id ?? o.values?.["title"]}`).sort()).toEqual(["delete:c2", "insert:Novo"]);
    expect(p.discards[0]?.value).toBe("ok");
  });

  it("anciãos: linha do modelo que saiu é descartada; o que os anciãos acrescentaram à mão fica", () => {
    const rows = { pastoral: [
      { id: "p1", source: "template", template_event_id: "e-old", family_name: "Família A", slot_label: "Ter 15h", address: null } as Row,
      { id: "p2", source: "manual", template_event_id: null, family_name: "Família B", slot_label: "Qua 15h", address: null } as Row,
    ], encouragement: [], recommendations: [], local: [] };
    const p = planElderProgram(V, rows, [{ id: "e-new", section: "pastoral", family_name: "Família C", slot_label: "Qui 15h", sort_order: 0 }]);
    expect(p.ops.filter((o) => o.kind === "delete").map((o) => o.id)).toEqual(["p1"]);
    expect(p.ops.filter((o) => o.kind === "insert")).toHaveLength(1);
  });
});

describe("troca de data", () => {
  it("o preenchido acompanha a nova semana no mesmo dia da semana", () => {
    const shift = diffDays(START, "2026-12-29");
    expect(shift).toBe(7);
    const rows = shiftRows([fm("a", "2026-12-23", "Manhã", { territory_number: "12" })], "event_date", shift);
    expect(rows[0]?.["event_date"]).toBe(addDays("2026-12-23", 7));
    const p = planFieldMeetings(V, "2026-12-29", rows, [{ day_offset: 1, period: "Manhã", modality: "casa_em_casa", meeting_time: "09:00", requested_fields: ALL }]);
    expect(p.discards).toEqual([]);
    expect(p.ops).toEqual([]);
    expect(p.kept).toBe(1);
  });
});
