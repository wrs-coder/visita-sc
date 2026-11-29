import { describe, expect, it } from "vitest";
import { bestMatch, nameScore, parseAnalysisFile } from "./analysis-import";

const file = (extra: Record<string, unknown> = {}) => JSON.stringify({
  app: "visitasc-analise", version: 1, congregation: "Nova Jacareí", period: "set 2025 a ago 2026",
  sections: [{ key: "summary", title: "Resumo", pages: [{ label: "Grupo 1", blocks: [{ t: "tiles", items: [{ label: "Irregulares", value: 3 }] }, { t: "list", title: "<b>X</b>", items: [{ name: "Ana<script>", detail: "2 meses" }] }] }] }],
  recs: [{ name: "João Silva", purpose: "ministerial_servant", family: ["Maria Silva"], s21: [{ name: "João Silva", cards: [{ year: 2026, rows: [["Setembro", true, "1", false, "", ""]] }] }] }],
  ...extra,
});

describe("arquivo do Analisador para a Pauta", () => {
  it("lê seções e recomendados como texto puro", () => {
    const f = parseAnalysisFile(file());
    expect(f.sections[0]?.pages[0]?.blocks[0]).toEqual({ t: "tiles", items: [{ label: "Irregulares", value: "3" }] });
    const list = f.sections[0]?.pages[0]?.blocks[1];
    expect(list?.t === "list" && list.title).toBe("X");
    expect(list?.t === "list" && list.items[0]?.name).toBe("Ana");
    expect(f.recs[0]?.purpose).toBe("ministerial_servant");
    expect(f.recs[0]?.s21[0]?.cards[0]?.rows[0]).toEqual({ m: "Setembro", p: true, s: "1", a: false, h: "", c: "" });
  });
  it("recusa arquivo de outro tipo", () => {
    expect(() => parseAnalysisFile(JSON.stringify({ app: "visitasc-analisador" }))).toThrow();
    expect(() => parseAnalysisFile("não é json")).toThrow();
  });
  it("vincula nomes sem acento e sem ordem", () => {
    expect(nameScore("João Pedro Silva", "joao silva")).toBe(1);
    expect(bestMatch("João Silva", [{ id: "a", name: "Pedro Lima" }, { id: "b", name: "João P. da Silva" }])).toBe("b");
    expect(bestMatch("Carlos Souza", [{ id: "a", name: "Pedro Lima" }])).toBeNull();
  });
});

describe("cartão da análise na pauta", () => {
  it("mantém a seção e os S-21 ao normalizar a pauta", async () => {
    const { normalizeCard } = await import("./agenda");
    const f = parseAnalysisFile(file());
    const c = normalizeCard({ id: "c1", type: "analysis", analysis: f.sections[0] });
    expect(c.type).toBe("analysis");
    expect(c.analysis?.pages[0]?.label).toBe("Grupo 1");
    const r = normalizeCard({ id: "c2", type: "recs", recInfo: { r1: { family: "", fieldGroup: "", info: "", s21: f.recs[0]?.s21 } } });
    expect(r.recInfo["r1"]?.s21?.[0]?.name).toBe("João Silva");
  });
});
