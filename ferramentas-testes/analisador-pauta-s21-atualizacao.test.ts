// Analisador: todo card com lista leva nomes e cartões S-21 para a Pauta (até 300 pessoas da congregação).
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id: string; area: string; months: Month[] };
type Item = { key?: string; label?: string; value?: string; name?: string; ref?: string; people?: { name: string; ref: string }[] };
type Block = { t: string; title?: string; items?: Item[]; duo?: string[][]; data?: { total: string; counts: string[]; pages: { label: string; blocks: Block[] }[] } };
type Section = { key: string; pages: { label: string; blocks: Block[] }[]; s21?: Record<string, { name: string; cards: unknown[] }> };

const base = join(process.cwd(), "public/ferramentas");
const read = (f: string) => readFileSync(join(base, "Analisador", f), "utf8");
const scope: Record<string, unknown> = { console, Date };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/pauta-export.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
const A = scope["Analisador"] as {
  TILES: { key: string; label: string; list?: boolean }[]; RP_TILES: { key: string; label: string; list?: boolean }[];
  analyze: (c: Card[], o: Record<string, unknown>) => { counts: Record<string, number>; lists: Record<string, { name: string }[]> };
  analyzeRp: (c: Card[], o: Record<string, unknown>, y: number) => { counts: Record<string, number>; lists: Record<string, { name: string }[]> };
  inactiveMap: (c: Card[], to: string, o: Record<string, boolean>) => Record<string, unknown>;
  designations: (...a: unknown[]) => unknown; desigDefaults: () => unknown; label: (k: string) => string;
  rpSummary: (c: Card[], o: Record<string, unknown>) => { count: number; sub: string; list: { id: string; name: string; area: string; detail: string }[] };
  apptSub: (l: { detail?: string }[]) => string;
};
const PER = { from: "2026-03", to: "2026-08" };
const num1 = (n: unknown) => String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ",");
function card(name: string, o: { rp?: boolean; elder?: boolean; area?: string; hours?: number } = {}): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_3_CheckBox": true, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", "900_10_CheckBox": !!o.rp, "900_8_CheckBox": !!o.elder }, "x.pdf");
  p.id = name; p.area = o.area ?? "g1";
  [6, 7, 8, 9, 10, 11].forEach((i) => Object.assign(p.months[i]!, { participated: true, studies: 1, ...(o.hours ? { hours: o.hours } : {}) }));
  return p;
}
function summaryFor(host: Record<string, unknown>, scope: string, forPauta: boolean) {
  const cards = host["view"] as Card[];
  const r = (host["analysis"] as (id: string) => { counts: Record<string, number>; lists: Record<string, { id: string; name: string; area: string; detail?: string }[]> })(scope);
  const base = scope === "rp" ? A.RP_TILES : scope === "in" ? [] : A.TILES;
  const byKey: Record<string, { key: string; label: string; list?: boolean }> = Object.fromEntries(base.map((t) => [t.key, t]));
  const cnt: Record<string, number> = Object.fromEntries(base.map((t) => [t.key, r.counts[t.key] ?? 0]));
  const hints: Record<string, string> = {};
  const lists: Record<string, { id: string; name: string; area: string; detail?: string }[]> = { ...r.lists };
  if (byKey["aux"]) hints["aux"] = A.apptSub(lists["apptAux"] ?? []);
  if (byKey["studies"]) { const ns = A.apptSub(lists["apptNoStudies"] ?? []); hints["studies"] = ns ? "Sem estudos: " + ns : ""; }
  if (scope !== "in") {
    if (scope === "all") {
      const rs = A.rpSummary(cards, { ...PER, studyRule: "last" });
      byKey["rpAll"] = { key: "rpAll", label: "Pioneiros regulares", list: true }; cnt["rpAll"] = rs.count; hints["rpAll"] = rs.sub; lists["rpAll"] = rs.list;
    }
    const info = host["INFO"] as Record<string, { inactive?: boolean; reason?: string }>;
    const inactive = cards.filter((p) => info[p.id]?.inactive).map((p) => ({ id: p.id, name: p.id, area: p.area, detail: info[p.id]?.reason ?? "" }));
    if (scope !== "rp") { byKey["inactive"] = { key: "inactive", label: "Inativos", list: true }; cnt["inactive"] = inactive.length; lists["inactive"] = inactive; }
  }
  const tile = (key: string) => ({ key, label: byKey[key]!.label, value: String(cnt[key] ?? 0), hint: hints[key] ?? "", tap: true, list: lists[key] ?? [] });
  const used: Record<string, number> = { apptAux: 1, apptNoStudies: 1, rpAll: 1, inactive: 1 };
  const entries: { duo?: [ReturnType<typeof tile>, ReturnType<typeof tile>]; tile?: ReturnType<typeof tile> }[] = [];
  const DUO = [["elder", "ms"], ["bap", "unbap"], ["newBap", "newUnbap"], ["aux", "rpAll"], ["irregular", "inactive"], ["elderRp", "msRp"]];
  for (const d of DUO) {
    if (forPauta && scope === "rp" && d.includes("irregular")) { used[d[0]!] = used[d[1]!] = 1; continue; }
    if (!byKey[d[0]!] || !byKey[d[1]!]) continue;
    used[d[0]!] = used[d[1]!] = 1; entries.push({ duo: [tile(d[0]!), tile(d[1]!)] });
  }
  for (const t of base) if (!used[t.key]) entries.push({ tile: tile(t.key) });
  return { entries, model: { r } };
}

function makeHost(cards: Card[]) {
  const opts = { from: PER.from, to: PER.to, studyRule: "last" };
  const state = { congregation: "Teste", period: PER, cards, recs: {}, desigFilters: A.desigDefaults(), totals: {}, s88: {}, s1: {} };
  const host: Record<string, unknown> = {
    state, view: cards, INFO: A.inactiveMap(cards, PER.to, {}),
    analysis: (id: string) => (id === "rp" ? A.analyzeRp(cards, opts, 2026) : A.analyze(cards, { ...opts, area: id || "all" })),
    periodLabel: () => "período", areas: () => [{ id: "g1", name: "Grupo 1" }, { id: "rp", name: "Pioneiros regulares" }],
    areaName: (id: string) => (id === "rp" ? "Pioneiros regulares" : id === "g1" ? "Grupo 1" : ""),
    noteOf: () => "", rpYear: () => 2026, pioneerGoals(this: { view: unknown }, y: number) { return A.pioneerYear(this.view as never, y); }, num1, dash: String, recKey: (n: string) => n.toLowerCase(),
    desigData: () => A.designations(cards, host["INFO"], state.desigFilters, { pr: {}, ms: {}, el: {} }, opts),
    summaryEntries: (id: string, forPauta: boolean) => summaryFor(host, id, forPauta),
    a2Tile: () => ({ key: "a2", label: "Petição A-2", value: "—", hint: "Importe a lista do JW Hub", tap: true, list: [] }),
    hasTotals: () => false, hasS1: () => false, checkNow: () => ({ rows: [] }), checkMark: () => "", progressVisits: () => ({ visits: [], rows: [] }),
    pFmt: String, pPct: String, stepTrend: () => "", ST: {}, IN_TILES: [], DESIG_NAMES: { pr: "Pioneiros regulares", ms: "Servos ministeriais", el: "Anciãos" }, P_ICON: {}, P_LEGEND: "",
  };
  return host;
}
const pauta = (cards: Card[], includeDesig = false) => (scope["AnalisadorPauta"] as (h: unknown) => { pautaExport: (o?: { includeDesig?: boolean }) => { sections: Section[] } })(makeHost(cards)).pautaExport({ includeDesig }).sections;
const small = () => [card("Ana Pub"), card("Beto Anciao", { elder: true }), card("Caio Pub"), card("Dina Reg", { rp: true, area: "rp", hours: 55 })];

describe("Analisador — cartões S-21 em todos os cards do arquivo da Pauta", () => {
  it("todo card com lista leva os nomes, e cada nome aponta para um cartão S-21 da seção", () => {
    const cards = small(), sum = pauta(cards).find((s) => s.key === "summary")!;
    const an = A.analyze(cards, { ...PER, studyRule: "last", area: "all" });
    const tiles = sum.pages[0]!.blocks[0]!.items!;
    let withPeople = 0;
    for (const t of A.TILES.filter((x) => x.key !== "apptAux" && x.key !== "apptNoStudies")) {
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
    const secs = pauta(small(), true), pr = secs.find((s) => s.key === "pr")!, sum = secs.find((s) => s.key === "summary")!;
    const dg = sum.pages[0]!.blocks.find((b) => b.t === "potentials")!.data!;
    const prItem = pr.pages[0]!.blocks[0]!.items![0]!;
    expect(prItem.name).toBe("Dina Reg");
    expect(pr.s21![prItem.ref!]?.name).toBe("Dina Reg");
    const dgItems = dg.pages.flatMap((p) => p.blocks).filter((b) => b.t === "list").flatMap((b) => b.items!);
    expect(dgItems.length).toBeGreaterThan(0);
    for (const x of dgItems) expect(sum.s21![x.ref!]?.name, x.name).toBe(x.name);
    expect(secs.some((s) => s.key === "desig")).toBe(false);
    expect(pauta(small()).find((s) => s.key === "summary")!.pages[0]!.blocks.some((b) => b.t === "potentials")).toBe(false);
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
