import { describe, expect, it } from "vitest";
import {
  applyAccessToSnapshot, effectiveDisabled, featureOn, fieldRequested, missingRequested, normalizeDisabled,
  normalizeRequested, toggleFeature, type VisitAccess,
} from "./visit-features";
import { overridesFor } from "@/components/visit-features/VisitFeatureOverridesDialog";

describe("recursos da semana da visita", () => {
  it("sem escolha, tudo aparece", () => {
    expect(featureOn(null, "transport")).toBe(true);
    expect(featureOn([], "pastoral")).toBe(true);
    expect(normalizeDisabled(null)).toEqual([]);
  });

  it("recurso desligado some; os outros continuam", () => {
    expect(featureOn(["transport"], "transport")).toBe(false);
    expect(featureOn(["transport"], "meals")).toBe(true);
  });

  it("desligar o recurso inteiro desliga as partes", () => {
    expect(featureOn(["meetings"], "midweek")).toBe(false);
    expect(featureOn(["elderProgram"], "encouragement")).toBe(false);
  });

  it("desligar só uma parte mantém o recurso e as outras partes", () => {
    const off = toggleFeature([], "encouragement", false);
    expect(featureOn(off, "encouragement")).toBe(false);
    expect(featureOn(off, "pastoral")).toBe(true);
    expect(featureOn(off, "elderProgram")).toBe(true);
  });

  it("religar o recurso inteiro devolve as partes como estavam", () => {
    let off = toggleFeature([], "elders", false);
    off = toggleFeature(off, "meetings", false);
    off = toggleFeature(off, "meetings", true);
    expect(featureOn(off, "midweek")).toBe(true);
    expect(featureOn(off, "elders")).toBe(false);
  });

  it("chaves desconhecidas são ignoradas", () => {
    expect(normalizeDisabled({ disabled: ["transport", "inventado", "transport"] })).toEqual(["transport"]);
  });

  it("exceção da visita liga ou desliga só naquela visita", () => {
    expect(effectiveDisabled(["transport"], { transport: true })).toEqual([]);
    expect(effectiveDisabled(["transport"], { meals: false })).toEqual(["meals", "transport"]);
    expect(effectiveDisabled(["transport"], {})).toEqual(["transport"]);
  });

  it("a exceção guarda só a diferença para a escolha da conta", () => {
    expect(overridesFor(["transport"], [])).toEqual({ transport: true });
    expect(overridesFor(["transport"], ["transport", "meals"])).toEqual({ meals: false });
    expect(overridesFor(["transport"], ["transport"])).toEqual({});
  });
});

describe("o que os anciãos preenchem", () => {
  it("sem escolha, todos os campos aparecem", () => {
    expect(fieldRequested({}, "pastoral", "address", false)).toBe(true);
    expect(fieldRequested(null, "meals", "contact_phone", false)).toBe(true);
  });

  it("os anciãos só veem os campos marcados", () => {
    const rq = normalizeRequested({ pastoral: ["companion", "address"] });
    expect(fieldRequested(rq, "pastoral", "address", false)).toBe(true);
    expect(fieldRequested(rq, "pastoral", "family_members", false)).toBe(false);
    expect(fieldRequested(rq, "pastoral", "spiritual_info", false)).toBe(false);
  });

  it("o superintendente vê tudo", () => {
    const rq = normalizeRequested({ pastoral: ["address"] });
    expect(fieldRequested(rq, "pastoral", "family_members", true)).toBe(true);
  });

  it("campo que identifica o registro fica sempre pedido", () => {
    const rq = normalizeRequested({ pastoral: [], meals: [], encouragement: [] });
    expect(fieldRequested(rq, "pastoral", "family_name", false)).toBe(true);
    expect(fieldRequested(rq, "meals", "host_name", false)).toBe(true);
    expect(fieldRequested(rq, "encouragement", "person_name", false)).toBe(true);
    expect(rq.pastoral).toEqual(["family_name"]);
  });

  it("o que falta preencher conta só os campos pedidos", () => {
    const rq = normalizeRequested({ meals: ["host_name", "location"] });
    expect(missingRequested(rq, "meals", { host_name: "Família Silva", location: "", contact_phone: "" })).toBe(1);
    expect(missingRequested({}, "meals", { host_name: "", location: "", contact_phone: "" })).toBe(3);
  });

  it("um modelo só guarda as partes dele", () => {
    expect(normalizeRequested({ meals: ["host_name"], pastoral: ["address"] }, "program")).toEqual({ meals: ["host_name"] });
  });
});

describe("retrato enviado aos anciãos", () => {
  const snap = {
    meals: [{ id: "m1", host_name: "Família Silva", location: "Rua A", contact_phone: "99" }],
    mealDayNotes: [{ meal_date: "2026-12-08", notes: "x" }],
    transport: [{ id: "t1", driver_name: "João", contact_phone: "88", notes: "carro" }],
    field: [{ id: "f1", acompanhante: "Pedro", meeting_point: "Salão", contact_phone: "77" }],
    fieldMeetings: [{ id: "fm1" }],
    checklist: [{ id: "c1", title: "Pergunta", link_or_notes: "resposta" }],
    midweek: [{ id: "mw", chairman: "A", closing_prayer: "B" }],
    weekend: [{ id: "we", chairman: "C" }],
    pioneer: [{ id: "pi", opening_prayer: "D", closing_prayer: "E", location: "Salão" }],
    elders: [{ id: "el", opening_prayer: "F", closing_prayer: "G", location: "Salão" }],
    elderProgram: {
      sections: { pastoral: "obs", encouragement: "obs2", recommendations: "", local: "" },
      slots: [],
      pastoral: [{ id: "p1", family_name: "Souza", address: "Rua B", family_members: "4", spiritual_info: "bem" }],
      encouragement: [{ id: "e1", person_name: "Ana" }],
      recommendations: [],
      local: [],
    },
  };
  const access = (over: Partial<VisitAccess>): VisitAccess => ({ disabled: [], overrides: {}, requested: {}, ...over });

  it("sem escolha, o retrato não muda", () => {
    expect(applyAccessToSnapshot(snap, access({}), { stripFields: true })).toEqual(snap);
  });

  it("Transporte desligado não é enviado; o resto continua", () => {
    const out = applyAccessToSnapshot(snap, access({ disabled: ["transport"] }), { stripFields: true });
    expect(out.transport).toEqual([]);
    expect(out.meals).toEqual(snap.meals);
  });

  it("parte desligada do Programa dos anciãos não é enviada", () => {
    const out = applyAccessToSnapshot(snap, access({ disabled: ["encouragement"] }), { stripFields: true });
    expect(out.elderProgram.encouragement).toEqual([]);
    expect(out.elderProgram.sections.encouragement).toBe("");
    expect(out.elderProgram.pastoral).toHaveLength(1);
  });

  it("campos não pedidos não chegam aos anciãos, mas chegam ao superintendente", () => {
    const a = access({ requested: normalizeRequested({ pastoral: ["address"], meals: [] }) });
    const elder = applyAccessToSnapshot(snap, a, { stripFields: true });
    expect(elder.elderProgram.pastoral[0]).toMatchObject({ family_name: "Souza", address: "Rua B", family_members: null, spiritual_info: null });
    expect(elder.meals[0]).toMatchObject({ host_name: "Família Silva", location: null, contact_phone: null });
    const sc = applyAccessToSnapshot(snap, a, { stripFields: false });
    expect(sc.elderProgram.pastoral[0]).toMatchObject({ family_members: "4", spiritual_info: "bem" });
  });

  it("ocultar não altera o retrato original", () => {
    applyAccessToSnapshot(snap, access({ disabled: ["meals"], requested: { pastoral: ["family_name"] } }), { stripFields: true });
    expect(snap.meals).toHaveLength(1);
    expect(snap.elderProgram.pastoral[0]?.address).toBe("Rua B");
  });
});
