// Analisador: todo card com lista leva nomes e cartões S-21 para a Pauta (até 300 pessoas da congregação),
// e o botão "Buscar atualização" responde dentro do próprio menu.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id: string; area: string; months: Month[] };
type Item = { key?: string; label?: string; value?: string; name?: string; ref?: string; people?: { name: string; ref: string }[] };
type Block = { t: string; title?: string; items?: Item[] };
type Section = { key: string; pages: { label: string; blocks: Block[] }[]; s21?: Record<string, { name: string; cards: unknown[] }> };

const base = join(process.cwd(), "public/ferramentas");
const read = (f: string) => readFileSync(join(base, "Analisador", f), "utf8");
const scope: Record<string, unknown> = { console, Date };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/pauta-export.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
const A = scope["Analisador"] as {
  TILES: { key: string; list?: boolean }[]; RP_TILES: { key: string; list?: boolean }[];
  analyze: (c: Card[], o: Record<string, unknown>) => { counts: Record<string, number>; lists: Record<string, { name: string }[]> };
  analyzeRp: (c: Card[], o: Record<string, unknown>, y: number) => { counts: Record<string, number>; lists: Record<string, { name: string }[]> };
  inactiveMap: (c: Card[], to: string, o: Record<string, boolean>) => Record<string, unknown>;
  designations: (...a: unknown[]) => unknown; desigDefaults: () => unknown; label: (k: string) => string;
};
const PER = { from: "2026-03", to: "2026-08" };
const num1 = (n: unknown) => String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ",");
function card(name: string, o: { rp?: boolean; elder?: boolean; area?: string; hours?: number } = {}): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_3_CheckBox": true, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", "900_10_CheckBox": !!o.rp, "900_8_CheckBox": !!o.elder }, "x.pdf");
  p.id = name; p.area = o.area ?? "g1";
  [6, 7, 8, 9, 10, 11].forEach((i) => Object.assign(p.months[i]!, { participated: true, studies: 1, ...(o.hours ? { hours: o.hours } : {}) }));
  return p;
}
function makeHost(cards: Card[]) {
  const opts = { from: PER.from, to: PER.to, studyRule: "last" };
  const state = { congregation: "Teste", period: PER, cards, recs: {}, desigFilters: A.desigDefaults(), totals: {}, s88: {}, s1: {} };
  const host: Record<string, unknown> = {
    state, view: cards, INFO: A.inactiveMap(cards, PER.to, {}),
    analysis: (id: string) => (id === "rp" ? A.analyzeRp(cards, opts, 2026) : A.analyze(cards, { ...opts, area: id || "all" })),
    periodLabel: () => "período", areas: () => [{ id: "g1", name: "Grupo 1" }, { id: "rp", name: "Pioneiros regulares" }],
    areaName: (id: string) => (id === "rp" ? "Pioneiros regulares" : id === "g1" ? "Grupo 1" : ""),
    noteOf: () => "", rpYear: () => 2026, num1, dash: String, recKey: (n: string) => n.toLowerCase(),
    desigData: () => A.designations(cards, host["INFO"], state.desigFilters, { pr: {}, ms: {}, el: {} }, opts),
    hasTotals: () => false, hasS1: () => false, checkNow: () => ({ rows: [] }), checkMark: () => "", progressVisits: () => ({ visits: [], rows: [] }),
    pFmt: String, pPct: String, stepTrend: () => "", ST: {}, IN_TILES: [], DESIG_NAMES: { pr: "Pioneiros regulares", ms: "Servos ministeriais", el: "Anciãos" }, P_ICON: {}, P_LEGEND: "",
  };
  return host;
}
const pauta = (cards: Card[]) => (scope["AnalisadorPauta"] as (h: unknown) => { pautaExport: () => { sections: Section[] } })(makeHost(cards)).pautaExport().sections;
const small = () => [card("Ana Pub"), card("Beto Anciao", { elder: true }), card("Caio Pub"), card("Dina Reg", { rp: true, area: "rp", hours: 55 })];

describe("Analisador — cartões S-21 em todos os cards do arquivo da Pauta", () => {
  it("todo card com lista leva os nomes, e cada nome aponta para um cartão S-21 da seção", () => {
    const cards = small(), sum = pauta(cards).find((s) => s.key === "summary")!;
    const an = A.analyze(cards, { ...PER, studyRule: "last", area: "all" });
    const tiles = sum.pages[0]!.blocks[0]!.items!;
    let withPeople = 0;
    for (const t of A.TILES) {
      const tile = tiles.find((x) => x.key === t.key)!, list = an.lists[t.key] ?? [];
      expect(tile.value, t.key).toBe(String(an.counts[t.key] ?? 0));
      if (!list.length) { expect(tile.people, t.key).toBeUndefined(); continue; }
      withPeople++;
      expect(tile.people!.map((p) => p.name), t.key).toEqual(list.map((x) => x.name));
      for (const p of tile.people!) expect(sum.s21![p.ref]?.name, t.key + " " + p.name).toBe(p.name);
    }
    expect(withPeople).toBeGreaterThanOrEqual(3);
    expect(tiles.find((x) => x.key === "elder")!.people!.map((p) => p.name)).toEqual(["Beto Anciao"]);
    expect(tiles.find((x) => x.key === "bap")!.people!.length).toBe(an.counts["bap"]);
  });
  it("cada pessoa entra uma só vez nos cartões da seção, mesmo aparecendo em vários cards e grupos", () => {
    const sum = pauta(small()).find((s) => s.key === "summary")!;
    expect(Object.keys(sum.s21!).sort()).toEqual(["ana pub", "beto anciao", "caio pub", "dina reg"]);
  });
  it("as listas de Pioneiros regulares e de Potenciais designações levam o cartão de cada nome", () => {
    const secs = pauta(small()), pr = secs.find((s) => s.key === "pr")!, dg = secs.find((s) => s.key === "desig")!;
    const prItem = pr.pages[0]!.blocks[0]!.items![0]!;
    expect(prItem.name).toBe("Dina Reg");
    expect(pr.s21![prItem.ref!]?.name).toBe("Dina Reg");
    const dgItems = dg.pages.flatMap((p) => p.blocks).filter((b) => b.t === "list").flatMap((b) => b.items!);
    expect(dgItems.length).toBeGreaterThan(0);
    for (const x of dgItems) expect(dg.s21![x.ref!]?.name, x.name).toBe(x.name);
  });
  it("o limite é de 300 pessoas da congregação inteira; além dele o nome continua na lista, sem cartão", () => {
    const pad = (i: number) => String(i).padStart(3, "0");
    const cards = Array.from({ length: 305 }, (_, i) => card("Pessoa " + pad(i + 1)));
    const sum = pauta(cards).find((s) => s.key === "summary")!;
    expect(Object.keys(sum.s21!).length).toBe(300);
    const bap = sum.pages[0]!.blocks[0]!.items!.find((x) => x.key === "bap")!;
    expect(bap.value).toBe("305");
    expect(bap.people!.length).toBe(300);
    expect(bap.people!.every((p) => p.ref)).toBe(true);
    expect(JSON.stringify(sum).length).toBeLessThan(3 * 1024 * 1024);
    expect(read("pauta-export.js")).toContain("var MAX_S21 = 300;");
  });
});

describe("Analisador — Buscar atualização responde dentro do menu", () => {
  const html = read("index.html");
  const guard = /<script>\s*(\(function\(\)\{ \/\/ guarda de versão[\s\S]*?\}\)\(\);)\s*<\/script>/.exec(html)![1]!;
  const build = Number((/var BUILD=(\d+)/.exec(guard) ?? [])[1]);
  type El = { textContent: string; hidden: boolean; disabled: boolean; className: string; onclick: (() => void) | null; handlers: (() => void)[]; addEventListener: (n: string, f: () => void) => void; click: () => void };
  const el = (): El => { const e: El = { textContent: "", hidden: true, disabled: false, className: "", onclick: null, handlers: [], addEventListener: (_n, f) => { e.handlers.push(f); }, click: () => { e.onclick?.(); e.handlers.forEach((f) => f()); } }; return e; };
  /** Roda a guarda da página com a resposta do site simulada: número publicado, ou null para "sem internet". */
  async function run(published: number | null) {
    const els: Record<string, El> = { updBar: el(), updText: el(), updGo: el(), buildInfo: el(), updNow: el(), updCheck: el() };
    const said: string[] = [];
    const win: Record<string, unknown> = { ANALISADOR_BUILD: build, Analisador: { BUILD: build }, AnalisadorApp: { empty: () => false, say: (t: string) => said.push(t), flush: () => Promise.resolve() } };
    const sandbox: Record<string, unknown> = {
      window: win, Date, Promise, Number, String, parseInt, setTimeout, clearTimeout, navigator: {}, location: { reload() {} },
      sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      getComputedStyle: () => ({ getPropertyValue: () => String(build) }),
      document: { documentElement: {}, visibilityState: "visible", getElementById: (id: string) => els[id] ?? null, addEventListener() {} },
      fetch: () => (published == null ? Promise.reject(new Error("offline")) : Promise.resolve({ ok: true, json: () => Promise.resolve({ build: published }) })),
    };
    runInContext(guard, createContext(sandbox));
    await new Promise((r) => setTimeout(r, 5));
    els["updCheck"]!.click();
    const during = els["buildInfo"]!.textContent;
    await new Promise((r) => setTimeout(r, 5));
    return { els, said, during };
  }
  it("mostra que está procurando e depois diz que já é a versão mais recente", async () => {
    const r = await run(build);
    expect(r.during).toBe("Procurando…");
    expect(r.els["buildInfo"]!.textContent).toBe("✓ Você já está na versão mais recente (" + build + ")");
    expect(r.els["updNow"]!.hidden).toBe(true);
    expect(r.els["updBar"]!.hidden).toBe(true);
    expect(r.said).toEqual([]);
  });
  it("sem internet avisa no botão que a versão atual continua funcionando", async () => {
    const r = await run(null);
    expect(r.els["buildInfo"]!.textContent).toBe("⚠ Sem internet agora. Versão " + build + " continua funcionando");
    expect(r.els["updNow"]!.hidden).toBe(true);
  });
  it("com versão nova mostra o número e oferece Atualizar agora, que usa a mesma atualização da faixa", async () => {
    const r = await run(build + 1);
    expect(r.els["buildInfo"]!.textContent).toBe("⟳ Nova versão " + (build + 1) + " disponível");
    expect(r.els["updNow"]!.hidden).toBe(false);
    expect(r.els["updBar"]!.hidden).toBe(false);
    r.els["updNow"]!.click();
    expect(r.els["updGo"]!.textContent).toBe("Atualizando…");
  });
  it("o menu fica aberto ao tocar em Buscar atualização e a faixa de versão nova fica presa no alto", () => {
    expect(html).toMatch(/<button class="mitem" id="updCheck" type="button" data-keep/);
    expect(read("app.js")).toContain('!b.hasAttribute("data-keep")');
    expect(/\.updbar\{[^}]*position:sticky;top:0/.test(read("style.css"))).toBe(true);
  });
});
