import { describe, expect, it } from "vitest";
import type { QueuedAction } from "./action-queue";
import { blankProgramRow, overlayProgram, overlayThreads, pendingAgendaPayload, type ProgramLists } from "./visit-week-pending";

let n = 0;
const act = (action: string, data: unknown): QueuedAction => ({ id: `q${n++}`, action, data, area: "program", createdAt: 1_700_000_000_000 + n, attempts: 0, nextAttemptAt: 0 });
const base = (): ProgramLists => ({
  slots: ["Ter 19:00"],
  pastoral: [], encouragement: [], local: [],
  recommendations: [{ ...blankProgramRow("recommendations", "v1", "r1", 0), full_name: "João" }],
});

describe("programa dos anciãos com mudanças guardadas no aparelho", () => {
  it("card criado sem a nuvem aparece na lista e fica marcado como guardado", () => {
    const { lists, pendingIds } = overlayProgram(base(), [act("program.createRecommendation", { id: "r2", visitId: "v1" })]);
    expect(lists.recommendations.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(lists.recommendations[1]?.sort_order).toBe(1);
    expect(pendingIds.has("r2")).toBe(true);
  });

  it("campo preenchido no card recém-criado aparece mesmo antes de subir", () => {
    const { lists } = overlayProgram(base(), [
      act("program.createRecommendation", { id: "r2", visitId: "v1" }),
      act("program.update", { id: "r2", visitId: "v1", section: "recommendations", patch: { full_name: "Pedro", purpose: "elder" } }),
    ]);
    expect(lists.recommendations[1]).toMatchObject({ full_name: "Pedro", purpose: "elder" });
  });

  it("correção de campo vale sobre a cópia antiga do aparelho", () => {
    const { lists, pendingIds } = overlayProgram(base(), [act("program.update", { id: "r1", visitId: "v1", section: "recommendations", patch: { full_name: "João da Silva" } })]);
    expect(lists.recommendations[0]?.full_name).toBe("João da Silva");
    expect(pendingIds.has("r1")).toBe(true);
  });

  it("card excluído some e horário novo entra na lista", () => {
    const { lists } = overlayProgram(base(), [
      act("program.delete", { id: "r1", visitId: "v1", section: "recommendations" }),
      act("program.addSlot", { visitId: "v1", label: "Qua 15:00" }),
    ]);
    expect(lists.recommendations).toEqual([]);
    expect(lists.slots).toEqual(["Ter 19:00", "Qua 15:00"]);
  });

  it("card que o servidor já devolveu não é duplicado", () => {
    const b = base();
    b.recommendations.push(blankProgramRow("recommendations", "v1", "r2", 1));
    expect(overlayProgram(b, [act("program.createRecommendation", { id: "r2", visitId: "v1" })]).lists.recommendations).toHaveLength(2);
  });
});

describe("recados e pauta guardados no aparelho", () => {
  const root = { id: "m1", superintendent_id: "s1", parent_id: null, author: "wife" as const, title: "Oi", body: "x", read_by_super: false, read_by_wife: true, created_at: "2026-12-10T10:00:00.000Z", updated_at: "2026-12-10T10:00:00.000Z" };

  it("recado novo e resposta aparecem na conversa", () => {
    const { threads, pendingIds } = overlayThreads([{ root, replies: [] }], [
      act("couple.create", { id: "m2", parentId: "m1", body: "Resposta" }),
      act("couple.create", { id: "m3", title: "Novo", body: "Texto" }),
    ], "super");
    expect(threads[0]?.root.id).toBe("m3");
    expect(threads[1]?.replies.map((r) => r.body)).toEqual(["Resposta"]);
    expect([...pendingIds]).toEqual(["m2", "m3"]);
  });

  it("conversa apagada sem a nuvem some da lista", () => {
    expect(overlayThreads([{ root, replies: [] }], [act("couple.delete", { rootId: "m1" })], "super").threads).toEqual([]);
  });

  it("a pauta mostrada é a última versão guardada na fila", () => {
    expect(pendingAgendaPayload([act("agenda.save", { visitId: "v1", payload: { v: 1 } }), act("agenda.publish", { visitId: "v1" }), act("agenda.save", { visitId: "v1", payload: { v: 2 } })])).toEqual({ v: 2 });
    expect(pendingAgendaPayload([act("agenda.publish", { visitId: "v1" })])).toBeNull();
  });
});
