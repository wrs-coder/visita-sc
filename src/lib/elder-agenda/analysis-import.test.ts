import { describe, expect, it } from "vitest";
import { MAX_ANALYSIS_PEOPLE, bestMatch, nameScore, parseAnalysisFile } from "./analysis-import";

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

describe("resumo interativo", () => {
  it("lê pessoas dos cards e os S-21 da seção", () => {
    const sec = { key: "summary", title: "Resumo", s21: { ana: { name: "Ana Souza", sex: "F", group: "Grupo 2", cards: [{ year: 2026, rows: [] }] }, bad: { name: "" } },
      pages: [{ label: "Grupo 2", blocks: [{ t: "tiles", items: [{ label: "Irregulares", value: 1, people: [{ name: "Ana Souza", detail: "2 meses", ref: "ana" }] }] }] }] };
    const f = parseAnalysisFile(file({ sections: [sec] }));
    const t = f.sections[0]?.pages[0]?.blocks[0];
    expect(t?.t === "tiles" && t.items[0]?.people?.[0]?.ref).toBe("ana");
    expect(f.sections[0]?.s21?.["ana"]?.sex).toBe("F");
    expect(f.sections[0]?.s21?.["bad"]).toBeUndefined();
  });
  it("nomes das listas com cartão S-21 guardam a referência; listas antigas ficam como estavam", () => {
    const sec = { key: "pr", title: "Pioneiros", s21: { dina: { name: "Dina Reg", cards: [] } },
      pages: [{ label: "Ano 2026", blocks: [{ t: "list", title: "Ano 2026", items: [{ name: "Dina Reg", detail: "Feitas 330 h", ref: "dina" }, { name: "Sem Cartão", detail: "" }] }] }] };
    const b = parseAnalysisFile(file({ sections: [sec] })).sections[0]?.pages[0]?.blocks[0];
    expect(b?.t === "list" && b.items[0]).toEqual({ name: "Dina Reg", detail: "Feitas 330 h", ref: "dina" });
    expect(b?.t === "list" && b.items[1]).toEqual({ name: "Sem Cartão", detail: "" });
  });
  it("aceita até 300 pessoas num card e 300 cartões S-21 na seção", () => {
    expect(MAX_ANALYSIS_PEOPLE).toBe(300);
    const people = Array.from({ length: 320 }, (_, i) => ({ name: "Pessoa " + i, detail: "", ref: "p" + i }));
    const s21 = Object.fromEntries(people.map((p) => [p.ref, { name: p.name, cards: [] }]));
    const sec = { key: "summary", title: "Resumo", s21, pages: [{ label: "Geral", blocks: [{ t: "tiles", items: [{ label: "Publicadores batizados", value: 320, people }] }] }] };
    const out = parseAnalysisFile(file({ sections: [sec] })).sections[0];
    const t = out?.pages[0]?.blocks[0];
    expect(t?.t === "tiles" && t.items[0]?.people?.length).toBe(300);
    expect(Object.keys(out?.s21 ?? {}).length).toBe(300);
    expect(out?.s21?.["p299"]?.name).toBe("Pessoa 299");
  });
  it("arquivo antigo continua válido, sem pessoas", () => {
    const f = parseAnalysisFile(file());
    const t = f.sections[0]?.pages[0]?.blocks[0];
    expect(t?.t === "tiles" && t.items[0]?.people).toBeUndefined();
    expect(f.sections[0]?.s21).toBeUndefined();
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

import { composeSections, defaultLayout, moveSub } from "./analysis-import";
describe("subcards na importação", () => {
  const f = parseAnalysisFile(JSON.stringify({ app: "visitasc-analise", version: 1, sections: [
    { key: "summary", title: "Resumo", pages: [{ label: "G1", blocks: [{ t: "text", text: "a" }] }, { label: "G2", blocks: [{ t: "text", text: "b" }] }] },
    { key: "monthly", title: "Totais", pages: [{ label: "Geral", blocks: [{ t: "text", text: "c" }] }, { label: "G1", blocks: [{ t: "text", text: "d" }] }] },
    { key: "s88", title: "Assistência", pages: [{ label: "Geral", blocks: [{ t: "text", text: "e" }] }] },
  ], recs: [] }));
  it("subcard desmarcado fica de fora sem tirar dos outros cards", () => {
    const out = composeSections(f, defaultLayout(f), new Set(["monthly:1"]));
    expect(out.find((s) => s.key === "monthly")?.pages.map((p) => p.label)).toEqual(["Geral"]);
    expect(out.find((s) => s.key === "summary")?.pages).toHaveLength(2);
  });
  it("reordena e move subcard para outro card", () => {
    let l = moveSub(defaultLayout(f), "summary", 1, "summary", 0);
    l = moveSub(l, "s88", 0, "monthly");
    const out = composeSections(f, l);
    expect(out.find((s) => s.key === "summary")?.pages.map((p) => p.label)).toEqual(["G2", "G1"]);
    expect(out.find((s) => s.key === "monthly")?.pages.map((p) => p.label)).toEqual(["Geral", "G1", "Assistência · Geral"]);
    expect(out.some((s) => s.key === "s88")).toBe(false);
  });
});

import { analysisTitle, importTitles, renameAnalysis } from "./analysis-import";
describe("títulos das seções na Pauta", () => {
  it("altera somente o título, preservando dados, páginas e referências S-21", () => {
    const original = parseAnalysisFile(file()).sections[0]!;
    original.s21 = { joao: parseAnalysisFile(file()).recs[0]!.s21[0]! };
    const before = structuredClone(original);
    const next = renameAnalysis(original, "Resumo dos grupos");
    expect(next).toEqual({ ...before, title: "Resumo dos grupos" });
    expect(next!.pages).toBe(original.pages); expect(next!.s21).toBe(original.s21);
    expect(original).toEqual(before);
  });
  it("recusa título vazio ou acima de 120 caracteres e aceita texto puro", () => {
    expect(analysisTitle("  ")).toBeNull();
    expect(analysisTitle("<b></b>")).toBeNull();
    expect(analysisTitle("x".repeat(121))).toBeNull();
    expect(analysisTitle("x".repeat(120))).toBe("x".repeat(120));
    expect(analysisTitle(" <b>Resumo dos grupos</b>\u0001 ")).toBe("Resumo dos grupos");
  });
  it("reimportação usa a chave e conserva o nome salvo, sem mudar o arquivo", () => {
    const f = parseAnalysisFile(file()); const before = structuredClone(f);
    const saved = renameAnalysis(f.sections[0]!, "Meu resumo")!;
    const titles = importTitles(f, [saved]);
    expect(titles).toEqual({ summary: "Meu resumo" });
    const chosen = composeSections(f, defaultLayout(f)).map((s) => renameAnalysis(s, titles[s.key]!)!);
    expect(chosen).toHaveLength(1); expect(chosen[0]!.key).toBe("summary");
    expect(chosen[0]!.title).toBe("Meu resumo"); expect(f).toEqual(before);
    expect(importTitles(f, [])).toEqual({ summary: "Resumo" });
  });
  it("renomear após mover partes mantém a ordem, origem e os dados escolhidos", () => {
    const f = parseAnalysisFile(file({ sections: [
      { key: "summary", title: "Resumo", pages: [{ label: "Grupo 1", blocks: [{ t: "text", text: "a" }] }] },
      { key: "progress", title: "Progresso", pages: [{ label: "Visitas", blocks: [{ t: "table", head: ["Visita"], rows: [["2026"]] }] }] },
    ] }));
    const moved = composeSections(f, moveSub(defaultLayout(f), "progress", 0, "summary"))[0]!;
    expect(renameAnalysis(moved, "Resumo e progresso")).toEqual({ ...moved, title: "Resumo e progresso" });
    expect(moved.pages.map((p) => p.label)).toEqual(["Grupo 1", "Progresso · Visitas"]);
  });
});

describe("resumo do Analisador com pares e Potenciais", () => {
  it("lê duplos, subtítulos, lista ligada e um único cartão Potenciais", () => {
    const sec = { key: "summary", title: "Resumo", s21: { ana: { name: "Ana Souza", cards: [] } }, pages: [{ label: "Geral", blocks: [
      { t: "tiles", duo: [["elder", "ms"], ["incompleto"]], items: [
        { key: "elder", label: "Anciãos", value: "1", hint: "1 ancião", people: [{ name: "Ana Souza", detail: "Grupo 1", ref: "ana" }] },
        { key: "ms", label: "Servos ministeriais", value: "0" },
        { key: "studies", label: "Dirigem estudos", value: "1", people: [{ name: "Ana Souza", detail: "Grupo 1", ref: "ana" }], related: { label: "Anciãos e servos sem estudos", people: [{ name: "Ana Souza", detail: "Grupo 1", ref: "ana" }] } },
      ] },
      { t: "potentials", title: "Potenciais designações", data: { total: "2", counts: ["2", "0", "0"], pages: [
        { label: "Pioneiros", blocks: [{ t: "list", title: "Pioneiros regulares", items: [{ name: "Ana Souza", detail: "", ref: "ana" }] }] },
      ] } },
    ] }] };
    const blocks = parseAnalysisFile(file({ sections: [sec] })).sections[0]!.pages[0]!.blocks;
    const tiles = blocks[0];
    expect(tiles?.t === "tiles" && tiles.duo).toEqual([["elder", "ms"]]);
    expect(tiles?.t === "tiles" && tiles.items[0]?.hint).toBe("1 ancião");
    expect(tiles?.t === "tiles" && tiles.items[2]?.related?.label).toBe("Anciãos e servos sem estudos");
    const pot = blocks[1];
    expect(pot?.t === "potentials" && pot.data.total).toBe("2");
    expect(pot?.t === "potentials" && pot.data.pages[0]?.blocks[0]?.t).toBe("list");
  });
});
