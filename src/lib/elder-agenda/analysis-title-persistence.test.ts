// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from "vitest";
import { __setActionDepsForTests, listActions, registerAction, runOrQueue } from "../action-queue";
import { writeAgendaCache, readAgendaCache } from "./agenda-cache";
import { emptyAgenda, emptyAuto, newCard } from "./agenda";
import { renameAnalysis } from "./analysis-import";

beforeEach(() => localStorage.clear());
afterEach(() => __setActionDepsForTests(null));
for (const state of ["offline", "cloud-down"]) {
  it(`${state}: a fila e a cópia da Pauta preservam título e dados`, async () => {
    __setActionDepsForTests({ online: () => state !== "offline", probeDown: async () => state === "cloud-down", now: () => 1000 });
    registerAction("test.analysisTitle", async () => { throw new Error("Servidor indisponível"); });
    const original = { key: "summary", title: "Resumo", congregation: "Teste", period: "6 meses", createdAt: "", pages: [{ label: "Grupo 1", blocks: [{ t: "text" as const, title: "", text: "42" }] }] };
    const analysis = renameAnalysis(original, "Resumo offline")!;
    const p = emptyAgenda(); p.blocks[0]!.cards.push(newCard("analysis", { id: "analise", analysis }));
    const result = await runOrQueue("test.analysisTitle", { payload: p }, { area: "agenda", scope: "test.title", queuedResult: { ok: true } });
    expect(result).toMatchObject({ ok: true, queued: true });
    expect(listActions("test.title")[0]!.data).toEqual({ payload: p });
    writeAgendaCache("test", { visitId: "test", congregation: "Teste", range: "27/12", role: "sc", payload: p, auto: emptyAuto() });
    const reopened = readAgendaCache("test")!.payload.blocks[0]!.cards.find((c) => c.id === "analise")!;
    expect(reopened.analysis).toEqual({ ...original, title: "Resumo offline" });
  });
}
