// Analisador: PDFs, arquivo da Pauta e envio sem fio ficam em arquivos próprios; os Totais mensais usam uma só regra.
import { readFileSync, readdirSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id: string; area: string; months: Month[] };
type Sec = { key: string; label: string; rows: [string, string][] };
type Totals = { months: string[]; rows: Record<string, Record<string, number>> };
type Item = { key?: string; label?: string; name?: string; related?: { label: string; people: unknown[] } };
type Block = { t: string; title?: string; head?: string[]; rows?: string[][]; items?: Item[]; duo?: string[][] };
type Section = { key: string; title: string; pages: { label: string; blocks: Block[] }[] };
type Host = Record<string, unknown> & { state: Record<string, unknown> & { cards: Card[] }; view: Card[] };

const base = join(process.cwd(), "public/ferramentas");
const D = join(base, "Analisador");
const read = (f: string) => readFileSync(join(D, f), "utf8");
const saved: Record<string, string> = {};
const localStorage = { getItem: (k: string) => saved[k] ?? null, setItem: (k: string, v: string) => { saved[k] = v; } };
// A biblioteca de PDF roda dentro do mesmo ambiente das partes, como na página.
const scope: Record<string, unknown> = { console, Date, localStorage, Blob, setTimeout, clearInterval, location: { search: "", origin: "" } };
const ctx = createContext(scope);
for (const n of ["S21_Export/pdf-lib.min.js", "S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/pdf-export.js", "Analisador/pauta-export.js", "Analisador/drop.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
const A = scope["Analisador"] as {
  TILES: { key: string; label: string }[]; RP_TILES: { key: string; label: string }[]; TOTAL_SECTIONS: Sec[];
  totalsSecs: (id: string) => Sec[];
  monthlyTotals: (c: Card[], o: { from: string; to: string; area: string }) => Totals;
  totalOf: (t: Totals, key: string) => number | string;
  analyze: (c: Card[], o: Record<string, unknown>) => unknown;
  analyzeRp: (c: Card[], o: Record<string, unknown>, y: number) => unknown;
  rpSummary: (c: Card[], o: Record<string, unknown>) => { count: number; sub: string; list: { id: string; name: string; area: string; detail: string }[] };
  apptSub: (l: { detail?: string }[]) => string;
  inactiveMap: (c: Card[], to: string, o: Record<string, boolean>) => Record<string, unknown>;
  designations: (...a: unknown[]) => unknown;
  desigDefaults: () => unknown;
  label: (k: string) => string;
  yearOfMonth: (k: string) => number;
  setToday?: (d: Date) => void;
};

function card(name: string, o: { rp?: boolean; elder?: boolean; area?: string; m?: Record<number, Partial<Month>> } = {}): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_3_CheckBox": true, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", "900_10_CheckBox": !!o.rp, "900_8_CheckBox": !!o.elder }, "x.pdf");
  p.id = name; p.area = o.area ?? "g1";
  Object.entries(o.m ?? {}).forEach(([i, v]) => Object.assign(p.months[Number(i)]!, v));
  return p;
}
const every = (v: Partial<Month>) => Object.fromEntries([6, 7, 8, 9, 10, 11].map((i) => [i, v]));
const PER = { from: "2026-03", to: "2026-08" };
const num1 = (n: unknown) => String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ",");

function summaryFor(host: Host, scope: string, forPauta: boolean) {
  const cards = host.view;
  const r = (host["analysis"] as (id: string) => { counts: Record<string, number>; lists: Record<string, { id: string; name: string; area: string; detail?: string }[]> })(scope);
  const base = scope === "rp" ? A.RP_TILES : scope === "in" ? [] : A.TILES;
  const byKey: Record<string, { key: string; label: string }> = Object.fromEntries(base.map((t) => [t.key, t]));
  const cnt: Record<string, number> = Object.fromEntries(base.map((t) => [t.key, r.counts[t.key] ?? 0]));
  const hints: Record<string, string> = {};
  const lists: Record<string, { id: string; name: string; area: string; detail?: string }[]> = { ...r.lists };
  if (byKey["aux"]) hints["aux"] = A.apptSub(lists["apptAux"] ?? []);
  if (byKey["studies"]) { const ns = A.apptSub(lists["apptNoStudies"] ?? []); hints["studies"] = ns ? "Sem estudos: " + ns : ""; }
  if (scope !== "in") {
    if (scope === "all") {
      const rs = A.rpSummary(cards, { ...PER, studyRule: "last" });
      byKey["rpAll"] = { key: "rpAll", label: "Pioneiros regulares" }; cnt["rpAll"] = rs.count; hints["rpAll"] = rs.sub; lists["rpAll"] = rs.list;
    }
    const info = host["INFO"] as Record<string, { inactive?: boolean; reason?: string }>;
    const inactive = cards.filter((p) => info[p.id]?.inactive).map((p) => ({ id: p.id, name: p.id, area: p.area, detail: info[p.id]?.reason ?? "" }));
    if (scope !== "rp") { byKey["inactive"] = { key: "inactive", label: "Inativos" }; cnt["inactive"] = inactive.length; lists["inactive"] = inactive; }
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

function makeHost(): Host {
  const cards = [
    card("Ana Pub", { m: every({ participated: true, studies: 2 }) }),
    card("Beto Anciao", { elder: true, m: every({ participated: true }) }),
    card("Caio Aux", { m: { ...every({ participated: true }), 11: { participated: true, auxiliary: true, hours: 30, studies: 1 } } }),
    card("Dina Reg", { rp: true, area: "rp", m: every({ participated: true, hours: 55, studies: 3 }) }),
  ];
  const state = { congregation: "Teste", period: PER, studyRule: "last", preset: "6m", year: null, cards, groups: [{ id: "g1", name: "Grupo 1", note: "" }], notes: "", pioneersNote: "", recs: {}, desigFilters: A.desigDefaults(), totals: {}, s88: {}, s1: {} };
  const opts = { from: PER.from, to: PER.to, studyRule: "last" };
  const el = { addEventListener() {} };
  const host: Host = {
    state, view: cards, INFO: A.inactiveMap(cards, PER.to, {}),
    $: () => el, esc: String, say() {}, showSheet() {}, sheetOpen() {}, download() {}, slug: String, today: () => "2026-09-01", clearList() {},
    analysis: (id: string) => (id === "rp" ? A.analyzeRp(cards, opts, 2026) : A.analyze(cards, { ...opts, area: id || "all" })),
    periodLabel: () => A.label(PER.from) + " a " + A.label(PER.to),
    areas: () => [{ id: "g1", name: "Grupo 1" }, { id: "rp", name: "Pioneiros regulares" }],
    areaName: (id: string) => (id === "rp" ? "Pioneiros regulares" : id === "g1" ? "Grupo 1" : ""),
    noteOf: () => "", rpYear: () => 2026, pioneerGoals(this: { view: unknown }, y: number) { return A.pioneerYear(this.view as never, y); }, hrs: (n: number) => num1(n) + " h", num1, dash: (v: unknown) => (v == null ? "—" : String(v)), recKey: (n: string) => n.toLowerCase(),
    desigData: () => A.designations(cards, host["INFO"], state.desigFilters, { pr: {}, ms: {}, el: {} }, opts),
    summaryEntries: (id: string, forPauta: boolean) => summaryFor(host, id, forPauta),
    a2Tile: () => ({ key: "a2", label: "Petição A-2", value: "—", hint: "Importe a lista do JW Hub", tap: true, list: [] }),
    hasTotals: () => false, hasS1: () => false, checkNow: () => ({ rows: [] }), checkMark: () => "", progressVisits: () => ({ visits: [], rows: [] }),
    pFmt: String, pPct: String, stepTrend: () => "", ST: {}, IN_TILES: [], DESIG_NAMES: { pr: "Pioneiros regulares", ms: "Servos ministeriais", el: "Anciãos" }, P_ICON: {}, P_LEGEND: "",
    dropPayload: () => "{}", openReceived() {},
  };
  return host;
}
/** O que a tela "Totais mensais" mostra para uma área: mesma seleção de seções, mesmos números. */
function screenRows(view: Card[], id: string): string[][] {
  const t = A.monthlyTotals(view, { ...PER, area: id }), rows: string[][] = [];
  A.totalsSecs(id).forEach((s) => { rows.push([s.label]); s.rows.forEach((r) => { const tv = A.totalOf(t, r[0]); rows.push([r[1], ...t.months.map((k) => num1(t.rows[k]![r[0]])), tv === "" ? "" : num1(tv)]); }); });
  return rows;
}
const pauta = (host: Host) => (scope["AnalisadorPauta"] as (h: Host) => { pautaExport: () => { sections: Section[] } })(host).pautaExport();

describe("Analisador — Totais mensais com uma só regra", () => {
  it("Geral mostra todas as seções; grupo não mostra Pioneiros regulares; Pioneiros mostra só a deles", () => {
    expect(A.totalsSecs("all").map((s) => s.key)).toEqual(A.TOTAL_SECTIONS.map((s) => s.key));
    expect(A.totalsSecs("g1").map((s) => s.key)).toEqual(["pub", "aux", "all"]);
    expect(A.totalsSecs("rp").map((s) => s.key)).toEqual(["rp"]);
  });
  it("tela, PDFs e arquivo da Pauta pedem as seções ao mesmo lugar", () => {
    expect(read("app.js")).toContain("var secs = A.totalsSecs(state.active);");
    expect(read("pdf-export.js")).toContain('A.totalsSecs("all").forEach(');
    expect(read("pdf-export.js")).toContain("A.totalsSecs(id).forEach(");
    expect(read("pauta-export.js")).toContain("A.totalsSecs(a.id).forEach(");
    for (const f of ["app.js", "pdf-export.js", "pauta-export.js"]) expect(read(f), f).not.toContain("TOTAL_SECTIONS");
  });
  it("o arquivo da Pauta leva as mesmas linhas e números da tela, em Geral, grupo e Pioneiros", () => {
    const host = makeHost(), out = pauta(host);
    const monthly = out.sections.find((s) => s.key === "monthly")!, summary = out.sections.find((s) => s.key === "summary")!;
    for (const [label, id] of [["Geral", "all"], ["Grupo 1", "g1"], ["Pioneiros", "rp"]] as const) {
      const want = screenRows(host.view, id);
      expect(want.length, label).toBeGreaterThan(2);
      expect(monthly.pages.find((p) => p.label === label)!.blocks[0]!.rows, label).toEqual(want);
      expect(summary.pages.find((p) => p.label === label)!.blocks.find((b) => b.t === "table")!.rows, label).toEqual(want);
    }
    const geral = monthly.pages.find((p) => p.label === "Geral")!.blocks[0]!.rows!;
    expect(geral.some((r) => r.length === 1 && r[0] === "Pioneiros regulares")).toBe(true);
    expect(geral.find((r) => r[0] === "Horas" && r[1] === "55")).toBeTruthy();
  });
});

describe("Analisador — a escolha do PDF não muda o arquivo da Pauta", () => {
  beforeEach(() => { Object.keys(saved).forEach((k) => delete saved[k]); });
  const noStudies = (host: Host) => pauta(host).sections.find((s) => s.key === "summary")!.pages.map((p) => {
    const tiles = p.blocks.find((b) => b.t === "tiles");
    return !!tiles?.items?.find((t) => t.key === "studies")?.related;
  });
  it("desmarcar “Anciãos e servos sem estudos” no PDF mantém o card na Pauta", () => {
    const host = makeHost(), before = JSON.stringify(pauta(host).sections);
    expect(noStudies(host).slice(0, 2)).toEqual([true, true]);
    saved["analisador.pdfParts"] = JSON.stringify({ apptNoStudies: false });
    expect(noStudies(host).slice(0, 2)).toEqual([true, true]);
    expect(JSON.stringify(pauta(host).sections)).toBe(before);
    const geral = pauta(host).sections.find((s) => s.key === "summary")!.pages[0]!;
    expect(geral.blocks.some((b) => b.t === "tiles" && b.items?.some((t) => t.key === "studies" && t.related))).toBe(true);
  });
  it("o arquivo da Pauta não lê preferências guardadas no aparelho", () => {
    const src = read("pauta-export.js");
    for (const word of ["pdfParts", "pdfPrefs", "localStorage"]) expect(src, word).not.toContain(word);
  });
  it("a escolha continua valendo só para os PDFs", async () => {
    saved["analisador.pdfParts"] = JSON.stringify({ apptNoStudies: false });
    const pdf = (scope["AnalisadorPdf"] as (h: Host) => { pdfPrefs: () => Record<string, boolean>; buildPdf: (o: Record<string, boolean>) => Promise<Uint8Array>; buildAreaPdf: (ids: string[], notes: boolean, noStudies: boolean) => Promise<Uint8Array> })(makeHost());
    expect(pdf.pdfPrefs()["apptNoStudies"]).toBe(false);
    expect(pdf.pdfPrefs()["totals"]).toBe(true);
    const head = (b: Uint8Array) => String.fromCharCode(...b.slice(0, 4));
    expect(head(await pdf.buildPdf({ ...pdf.pdfPrefs(), lists: true }))).toBe("%PDF");
    expect(head(await pdf.buildAreaPdf(["g1", "rp"], true, false))).toBe("%PDF");
  });
});

describe("Analisador — arquivos separados continuam na página e no modo sem internet", () => {
  const html = read("index.html"), sw = read("sw.js"), app = read("app.js");
  const build = Number((/var BUILD=(\d+)/.exec(html) ?? [])[1]);
  const parts = ["pdf-export.js", "pauta-export.js", "drop.js", "progress.js", "docs.js", "import.js"];
  it("os arquivos separados entram na página antes do principal, com a versão atual, e na cópia guardada", () => {
    for (const f of parts) {
      const ref = "/ferramentas/Analisador/" + f + "?v=" + build;
      expect(html.indexOf('src="' + ref + '"'), f).toBeGreaterThan(0);
      expect(html.indexOf('src="' + ref + '"'), f).toBeLessThan(html.indexOf('src="/ferramentas/Analisador/app.js?v=' + build + '"'));
      expect(sw, f).toContain('  "' + ref + '",\n');
    }
  });
  it("todo arquivo de programa da pasta está na página e na cópia guardada", () => {
    for (const f of readdirSync(D).filter((n) => n.endsWith(".js") && n !== "sw.js")) {
      expect(html, f).toContain('src="/ferramentas/Analisador/' + f + "?v=" + build + '"');
      expect(sw, f).toContain('"/ferramentas/Analisador/' + f + "?v=" + build + '"');
    }
  });
  it("o principal só chama as partes; PDFs, Pauta e envio sem fio não voltam para dentro dele", () => {
    for (const name of ["function buildPdf(", "function buildAreaPdf(", "function pautaExport(", "function sendDrop(", "function receiveDrop("]) expect(app, name).not.toContain(name);
    expect(app).toContain("window.AnalisadorPauta(host).pautaExport");
    expect(app).toContain("window.AnalisadorPdf(host);");
    expect(app).toContain("window.AnalisadorDrop(host);");
  });
  it("as partes leem a análise na hora, sem guardar cópia antiga", () => {
    const host = makeHost(), api = (scope["AnalisadorPauta"] as (h: Host) => { pautaExport: () => { congregation: string } })(host);
    host.state = { ...host.state, congregation: "Outra" };
    expect(api.pautaExport().congregation).toBe("Outra");
  });
  it("o envio sem fio aceita o código com ou sem espaço", () => {
    const drop = (scope["AnalisadorDrop"] as (h: Host) => { dropCode: (s: string) => string | null })(makeHost());
    expect(drop.dropCode("123 456")).toBe("123456");
    expect(drop.dropCode("12")).toBeNull();
  });
});
