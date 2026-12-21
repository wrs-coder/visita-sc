import { describe, expect, it } from "vitest";
import { detailTextLines, fieldMeetingDetailRows, mealDetailRows, meetingDetailRows, meetingInput, scheduleDetailRows, studyDetailRows, toDetails, transportDetailRows } from "./visit-details";
import pt from "@/i18n/locales/pt.json";

// Mesmo comportamento do t(chave, { defaultValue }): texto do pt.json ou o reserva.
const L = (key: string, fallback: string) => {
  const v = key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], pt);
  return typeof v === "string" ? v : fallback;
};
const text = (rows: Parameters<typeof toDetails>[0]) => toDetails(rows).map((d) => `${d.label}: ${d.value}`);

describe("lista única de detalhes da semana", () => {
  it("designação de campo mostra o acompanhante e quem ele acompanha, por extenso", () => {
    const out = text(studyDetailRows(L, { meeting_point: "Rua A, 120", acompanhante: "Carlos", acompanhante_for: "esposa", contact_phone: "(11) 90000-0000", notes: "Levar tablet" }));
    expect(out).toContain("Acompanhante para: Esposa do superintendente");
    expect(out.some((l) => l.endsWith(": Carlos"))).toBe(true);
    expect(out.some((l) => l.endsWith(": Rua A, 120"))).toBe(true);
    expect(out.some((l) => l.endsWith(": Levar tablet"))).toBe(true);
    expect(out.join("\n")).not.toContain("esposa_sc");
    expect(text(studyDetailRows(L, { acompanhante_for: "esposa_sc_substituto" }))).toEqual(["Acompanhante para: Esposa do S.C Substituto"]);
  });
  it("linhas vazias não aparecem", () => {
    expect(text(studyDetailRows(L, { acompanhante: "  ", meeting_point: null }))).toEqual([]);
    expect(text(mealDetailRows(L, { host_name: "Ana" }))).toHaveLength(1);
  });
  it("reunião de campo traz local, território, dirigentes e oração", () => {
    expect(toDetails(fieldMeetingDetailRows(L, { meeting_location: "Salão", territory_number: "12", territory_location: "Centro", auxiliary_leaders: "João", closing_prayer: "Pedro" })).map((d) => d.value))
      .toEqual(["Salão", "12", "Centro", "João", "Pedro"]);
  });
  it("transporte mostra só hora e minuto", () => {
    const d = toDetails(transportDetailRows(L, { driver_name: "Paulo", departure_time: "08:30:00", return_time: "12:00:00" })).map((x) => x.value);
    expect(d).toEqual(["Paulo", "08:30", "12:00"]);
  });
  it("cada tipo de reunião tem as suas linhas", () => {
    expect(toDetails(meetingDetailRows(L, { kind: "weekend", public_talk_theme: "Tema A", final_talk: "Tema B", opening_song: "10" })).map((d) => d.value)).toEqual(["10", "Tema A", "Tema B"]);
    expect(toDetails(meetingDetailRows(L, { kind: "midweek", chairman: "José", theme: "Serviço" })).map((d) => d.value)).toEqual(["José", "Serviço"]);
    expect(toDetails(meetingDetailRows(L, { kind: "pioneer", theme: "Zelo", opening_prayer: "A" })).map((d) => d.value)).toEqual(["Zelo", "A"]);
  });
  it("nenhum campo preenchido das reuniões fica de fora", () => {
    const ex = {
      midweek: { final_song: "c-final-meio", observations: "obs-meio" },
      weekend: { opening_song: "c-abertura", closing_song: "c-final-fim", observations: "obs-fim" },
      pioneer: { observations: "obs-pioneiros" }, elders: { observations: "obs-anciaos" },
    };
    const values = (kind: Parameters<typeof meetingInput>[0], row: Parameters<typeof meetingInput>[1]) => toDetails(meetingDetailRows(L, meetingInput(kind, row, ex))).map((d) => d.value).sort();
    expect(values("midweek", { chairman: "pres", service_talk_theme: "tema", closing_prayer: "oracao" })).toEqual(["c-final-meio", "obs-meio", "oracao", "pres", "tema"]);
    expect(values("weekend", { chairman: "pres", public_talk_theme: "publico", talk_theme_title: "final" })).toEqual(["c-abertura", "c-final-fim", "final", "obs-fim", "pres", "publico"]);
    expect(values("pioneer", { theme: "tema", location: "local", opening_prayer: "o1", closing_prayer: "o2" })).toEqual(["local", "o1", "o2", "obs-pioneiros", "tema"]);
    expect(values("elders", { theme: "tema", location: "local", opening_prayer: "o1", closing_prayer: "o2" })).toEqual(["local", "o1", "o2", "obs-anciaos", "tema"]);
    expect(values("midweek", {}).length).toBe(2);
  });
  it("reunião de campo mostra a modalidade por extenso, o texto de Outro e as informações do superintendente", () => {
    expect(text(fieldMeetingDetailRows(L, { modality: "casa_em_casa", observations: "Levar mapas" }))).toEqual(["Modalidade: Casa em casa", "Informações adicionais do superintendente: Levar mapas"]);
    expect(text(fieldMeetingDetailRows(L, { modality: "outro", modality_other: "Carrinho" }))).toEqual(["Modalidade: Carrinho"]);
  });
});

describe("regra: tudo o que foi preenchido aparece nas telas de consulta", () => {
  const P = (_k: string, d: string) => d;
  it("companhia sem nome ainda mostra quem é acompanhado, o telefone e as observações", () => {
    const d = toDetails(studyDetailRows(P, { acompanhante_for: "esposa", contact_phone: "934542091", notes: "Quadra 3", meeting_point: "Praça" })).map((x) => x.value);
    expect(d).toContain("934542091");
    expect(d).toContain("Quadra 3");
    expect(d).toContain("Praça");
    expect(d).toHaveLength(4);
  });
  it("refeição e transporte mostram telefone, descrição, tipo e observações", () => {
    expect(toDetails(mealDetailRows(P, { host_name: "Lima", location: "Rua 5", contact_phone: "923", notes: "Sem carne" })).map((x) => x.value)).toEqual(["Lima", "Rua 5", "923", "Sem carne"]);
    const tr = toDetails(transportDetailRows(P, { driver_name: "Paulo", event_type: "aeroporto", direction: "ida", all_day: true, contact_phone: "911", description: "Carro azul", notes: "Buscar às 8" })).map((x) => x.value);
    expect(tr).toEqual(["Paulo", "aeroporto", "ida", "Sim", "911", "Carro azul", "Buscar às 8"]);
  });
  it("evento do cronograma mostra local, acompanhante e observações", () => {
    expect(toDetails(scheduleDetailRows(P, { location: "Salão", companion: "João", notes: "Levar projetor" })).map((x) => x.value)).toEqual(["Salão", "João", "Levar projetor"]);
  });
  it("informações adicionais do superintendente vêm marcadas para começar recolhidas, e só elas", () => {
    const field = toDetails(fieldMeetingDetailRows(P, { modality: "casa_em_casa", closing_prayer: "Silva", observations: "Levar folhetos" }));
    expect(field.filter((x) => x.sc).map((x) => x.value)).toEqual(["Levar folhetos"]);
    for (const kind of ["midweek", "weekend", "pioneer", "elders"] as const) {
      const rows = toDetails(meetingDetailRows(P, { kind, chairman: "Pres", theme: "Tema", public_talk_theme: "Pub", location: "Salão", observations: "Info SC" }));
      expect(rows.filter((x) => x.sc).map((x) => x.value)).toEqual(["Info SC"]);
      expect(rows.some((x) => x.value === "Salão")).toBe(true);
    }
    expect(toDetails(meetingDetailRows(P, { kind: "weekend", chairman: "Pres" })).map((x) => x.value)).toEqual(["Pres"]);
  });
  it("texto de compartilhar traz uma linha por campo preenchido, inclusive as informações do superintendente", () => {
    expect(detailTextLines(fieldMeetingDetailRows(P, { modality: "casa_em_casa", territory_number: "14", observations: "Levar folhetos" }))).toHaveLength(3);
    expect(detailTextLines(mealDetailRows(P, { host_name: " " }))).toEqual([]);
  });
});

import { elderInfoMissing, fieldMeetingInfoMissing } from "./visit-details";
describe("aviso discreto de informações não fornecidas", () => {
  it("campo pedido vazio conta; campo não pedido não conta", () => {
    expect(elderInfoMissing("studies", { acompanhante: "Maria", meeting_point: "", contact_phone: "" }, { studies: ["acompanhante"] })).toBe(false);
    expect(elderInfoMissing("studies", { acompanhante: "Maria", meeting_point: "", contact_phone: "9" }, {})).toBe(true);
    expect(elderInfoMissing("meals", { host_name: "—", location: "x", contact_phone: "9" })).toBe(true);
  });
  it("reunião de campo: local e campos pedidos da linha", () => {
    expect(fieldMeetingInfoMissing({ meeting_location: "Salão", closing_prayer: "João", requested_fields: ["closing_prayer"] })).toBe(false);
    expect(fieldMeetingInfoMissing({ meeting_location: "Salão", closing_prayer: "João", requested_fields: null })).toBe(true);
  });
});
