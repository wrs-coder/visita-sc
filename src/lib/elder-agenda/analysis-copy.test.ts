// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copyAnalysisCard } from "./analysis-copy";
import { emptyAgenda, emptyAuto, MAX_CARDS, newBlock, newCard, normalizeAgenda } from "./agenda";
import { readAgendaCache, writeAgendaCache } from "./agenda-cache";
import { __setActionDepsForTests, listActions, registerAction, runOrQueue } from "../action-queue";
const section = { key: "summary", title: "Resumo", congregation: "Teste", period: "6 meses", createdAt: "", pages: [{ label: "Grupo 1", blocks: [{ t: "list" as const, title: "Nomes", items: [{ name: "Aluno teste", detail: "", ref: "aluno" }] }] }],
  s21: { aluno: { name: "Aluno teste", birth: "", baptism: "", appt: "", status: "", cards: [] } } };
function fixture() {
  const p = emptyAgenda();
  p.blocks = [newBlock("Origem", [newCard("analysis", { id: "original", analysis: structuredClone(section), perm: "all", hidden: true })]), newBlock("Destino", [])];
  p.blocks[0]!.id = "source"; p.blocks[1]!.id = "target";
  return p;
}
beforeEach(() => localStorage.clear());
afterEach(() => __setActionDepsForTests(null));
describe("cópia independente do Analisador", () => {
  it("preserva título, páginas, S-21, permissão e ocultação com nova identidade", () => {
    const p = fixture(), next = copyAnalysisCard(p, "source", "original", "target")!;
    const c = next.blocks[1]!.cards[0]!;
    expect(c.id).not.toBe("original"); expect(c.perm).toBe("all"); expect(c.hidden).toBe(true);
    expect(c.analysis).toEqual({ ...section, key: `copy-${c.id}`.slice(0, 30) });
    c.analysis!.s21!["aluno"]!.name = "Outro nome";
    expect(p.blocks[0]!.cards[0]!.analysis!.s21!["aluno"]!.name).toBe("Aluno teste");
    expect(p.blocks[1]!.cards).toHaveLength(0);
    const reopened = normalizeAgenda(next);
    expect(reopened.blocks[1]!.cards[0]!.analysis!.pages).toEqual(section.pages);
  });
  it("não permite o mesmo tópico, destino ausente ou cartão sem análise", () => {
    const p = fixture();
    expect(copyAnalysisCard(p, "source", "original", "source")).toBeNull();
    expect(copyAnalysisCard(p, "source", "original", "missing")).toBeNull();
    expect(copyAnalysisCard(p, "source", "missing", "target")).toBeNull();
    p.blocks[0]!.cards = [newCard("notes", { id: "original" })];
    expect(copyAnalysisCard(p, "source", "original", "target")).toBeNull();
  });
  it("aceita o 12º cartão e recusa o 13º sem retirar nenhum existente", () => {
    const p = fixture(); p.blocks[1]!.cards = Array.from({ length: MAX_CARDS - 1 }, () => newCard("notes"));
    const next = copyAnalysisCard(p, "source", "original", "target")!;
    expect(next.blocks[1]!.cards).toHaveLength(12);
    expect(copyAnalysisCard(next, "source", "original", "target")).toBeNull();
  });
  it("reimportação por chave do original e exclusão da cópia não apagam um ao outro", () => {
    const p = copyAnalysisCard(fixture(), "source", "original", "target")!;
    const copied = p.blocks[1]!.cards[0]!;
    const remaining = p.blocks.flatMap(b => b.cards.filter(c => c.analysis?.key !== "summary"));
    expect(remaining.map(c => c.id)).toContain(copied.id);
    expect(p.blocks.flatMap(b => b.cards.filter(c => c.id !== copied.id)).map(c => c.id)).toContain("original");
  });
  for (const state of ["offline", "cloud-down"]) it(`${state}: cópia e S-21 sobrevivem à fila e à reabertura`, async () => {
    __setActionDepsForTests({ online: () => state !== "offline", probeDown: async () => state === "cloud-down", now: () => 1000 });
    registerAction("test.analysisCopy", async () => { throw new Error("Servidor indisponível"); });
    const p = copyAnalysisCard(fixture(), "source", "original", "target")!;
    const r = await runOrQueue("test.analysisCopy", { payload: p }, { area: "agenda", scope: "test.copy", queuedResult: { ok: true } });
    expect(r).toMatchObject({ ok: true, queued: true }); expect(listActions("test.copy")[0]!.data).toEqual({ payload: p });
    writeAgendaCache("test.copy", { visitId: "test.copy", congregation: "Teste", range: "", role: "sc", payload: p, auto: emptyAuto() });
    expect(readAgendaCache("test.copy")!.payload.blocks[1]!.cards[0]!.analysis).toEqual(p.blocks[1]!.cards[0]!.analysis);
  });
});