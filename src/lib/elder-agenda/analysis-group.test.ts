import { describe, expect, it } from "vitest";
import { groupAnalysisCards } from "./analysis-group";

const c = (id: string, type: string) => ({ id, type });

describe("groupAnalysisCards", () => {
  it("junta 2+ cartões do Analisador do mesmo tópico num só grupo", () => {
    const r = groupAnalysisCards([c("a", "links"), c("b", "analysis"), c("x", "notes"), c("d", "analysis")]);
    expect(r.map((i) => i.kind)).toEqual(["card", "analysisGroup", "card"]);
    expect(r[1].kind === "analysisGroup" && r[1].cards.map((x) => x.id)).toEqual(["b", "d"]);
  });
  it("um só cartão do Analisador fica sozinho", () => {
    const r = groupAnalysisCards([c("a", "links"), c("b", "analysis")]);
    expect(r.map((i) => i.kind)).toEqual(["card", "card"]);
  });
});
