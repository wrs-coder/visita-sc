// Analisador: Progresso e a pasta base (S-21 Totais, S-1 e S-88) ficam em arquivos próprios e nunca gravam na análise sozinhos.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null };
type Card = Record<string, unknown> & { id: string; area: string; months: Month[] };
type Visit = { from: string; to: string; months: number; congregation: string; values: Record<string, number | null>; current?: boolean };
type Compare = { visits: Visit[]; rows: { key: string; values: (number | null)[]; pct: number | null }[] };
type Cell = Record<string, number | null>;

const base = join(process.cwd(), "public/ferramentas");
const D = join(base, "Analisador");
const read = (f: string) => readFileSync(join(D, f), "utf8");
const scope: Record<string, unknown> = { console, Date };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/progress.js", "Analisador/docs.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
const A = scope["Analisador"] as {
  visitMetrics: (d: unknown) => Visit | null;
  compareVisits: (v: Visit[]) => Compare;
  totalsCheck: (...a: unknown[]) => unknown;
  pruneTotals: (d: unknown) => Record<string, Record<string, Cell>>;
  pruneS88: (d: unknown) => Record<string, unknown>;
  MAX_VISITS: number; PROGRESS_METRICS: { key: string }[];
};
const PER = { from: "2026-03", to: "2026-08" };
function card(name: string): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_3_CheckBox": true, "900_13_Text_C_SanSerif": "2025/2026" }, name + ".pdf");
  p.id = name; p.area = "g1";
  [6, 7, 8, 9, 10, 11].forEach((i) => Object.assign(p.months[i]!, { participated: true, studies: 2 }));
  return p;
}
const el = { addEventListener() {} };
const num1 = (n: unknown) => String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ",");

describe("Analisador — Progresso em arquivo próprio", () => {
  const cards = [card("Ana"), card("Beto")];
  const past: Visit = { congregation: "Teste", from: "2025-09", to: "2026-02", months: 6, values: { publishers: 3, studies: 1 } };
  const state: Record<string, unknown> = { congregation: "Teste", period: PER, studyRule: "last", cards, groups: [{ id: "g1", name: "Grupo 1" }], progress: [past], progressAuto: { periods: [] } };
  const snapshot = () => ({ app: "visitasc-analisador", version: 1, ...state });
  const calls: string[] = [];
  const host = { $: () => el, esc: String, num1, sheetOpen() {}, snapshot, render() {}, state,
    setProgress(list: Visit[], changed: boolean) { calls.push("progress:" + list.length + ":" + changed); },
    setProgressAuto() { calls.push("auto"); } };
  const P = (scope["AnalisadorProgress"] as (h: unknown) => {
    progressVisits: () => Compare; cleanProgress: (l: unknown) => Visit[]; cleanAuto: (a: unknown) => { periods: unknown[] | null };
    addProgressFiles: (f: { text: () => Promise<string> }[]) => Promise<void>; pPct: (n: number | null) => string; stepTrend: (r: { up: boolean }, st: number | null) => string;
  })(host);

  it("devolve exatamente os números da regra única: Back-up + visita atual", () => {
    const cur = A.visitMetrics(snapshot())!;
    const direct = A.compareVisits([past, { ...cur, current: true }]);
    const got = P.progressVisits();
    expect(got.visits.map((v) => v.from + "|" + v.to)).toEqual(["2025-09|2026-02", "2026-03|2026-08"]);
    expect(JSON.parse(JSON.stringify(got.rows))).toEqual(JSON.parse(JSON.stringify(direct.rows)));
  });
  it("lê a análise na hora: outra análise aberta muda a comparação", () => {
    const before = P.progressVisits().visits.length;
    host.state = { ...state, progress: [] };
    expect(P.progressVisits().visits.length).toBe(before - 1);
    host.state = state;
  });
  it("Back-up antigo ou inválido é limpo sem inventar números", () => {
    const key = A.PROGRESS_METRICS[0]!.key;
    const list = P.cleanProgress([past, { from: "x", to: "y", values: {} }, null, { ...past, values: { [key]: "7" } }]);
    expect(list).toHaveLength(2);
    expect(list[1]!.values[key]).toBeNull();
    expect(P.cleanProgress(Array.from({ length: 12 }, () => past)).length).toBe(A.MAX_VISITS - 1);
    expect(P.cleanAuto(undefined).periods).toBeNull();
  });
  it("adicionar uma visita anterior pede a gravação ao principal, sem gravar sozinho", async () => {
    const other = { ...snapshot(), period: { from: "2025-03", to: "2025-08" } };
    await P.addProgressFiles([{ text: async () => JSON.stringify(other) }, { text: async () => "não é json" }]);
    expect(calls).toEqual(["progress:2:true"]);
    expect((state["progress"] as Visit[]).length).toBe(1);
  });
  it("sinais e tendência continuam iguais", () => {
    expect(P.pPct(null)).toBe("—");
    expect(P.pPct(12.5)).toBe("+12,5%");
    expect(P.stepTrend({ up: false }, -3)).toBe("good");
    expect(P.stepTrend({ up: true }, 0)).toBe("same");
  });
});

describe("Analisador — pasta base e conferência em arquivo próprio", () => {
  const state = { period: PER, active: "all", cards: [] as Card[], totals: { pub: { "2026-03": { count: 10, studies: null, hours: null } } } as Record<string, Record<string, Cell>>, s1: {}, s88: {} };
  const host = { $: () => el, esc: String, shortM: String, dash: String, hasTotals: () => true, hasS1: () => false, pendingObs: () => 0, obsAsk: () => "", periodMark: () => "", periodClass: () => "inp", showSheet() {}, DOCS_NAME: "S-21 Totais, S-1 e S-88",
    clearList() {}, addFiles() {}, saveDoc() {}, state, view: [] as Card[] };
  const Dc = (scope["AnalisadorDocs"] as (h: unknown) => {
    docMonths: (doc: string, data?: unknown) => string[]; docCell: (doc: string, data: Record<string, unknown>, tab: string, k: string, create: boolean) => Cell | null; checkNow: () => unknown;
  })(host);

  it("a conferência usa a regra única com os dados da análise", () => {
    expect(JSON.stringify(Dc.checkNow())).toBe(JSON.stringify(A.totalsCheck([], state.totals, { from: PER.from, to: PER.to, s88: state.s88 }, state.s1)));
  });
  it("abrir espaço para digitar cria campos vazios, nunca zeros", () => {
    const draft: Record<string, unknown> = {};
    expect(Dc.docCell("totals", draft, "aux", "2026-04", false)).toBeNull();
    expect(Dc.docCell("totals", draft, "aux", "2026-04", true)).toEqual({ count: null, studies: null, hours: null });
    expect(Dc.docCell("s88", draft, "we", "2026-04", true)).toEqual({ meetings: null, total: null, average: null });
    expect(Dc.docMonths("totals")).toEqual(["2026-03"]);
  });
  it("salvar descarta meses vazios sem transformar vazio em zero e sem criar pessoas ou grupos", () => {
    const kept = A.pruneTotals({ pub: { "2026-03": { count: 10, studies: null, hours: null }, "2026-04": { count: null, studies: null, hours: null } }, aux: {}, rp: {} });
    expect(Object.keys(kept["pub"]!)).toEqual(["2026-03"]);
    expect(kept["pub"]!["2026-03"]!["studies"]).toBeNull();
    expect(Object.keys(A.pruneS88({ "2026-04": { we: { meetings: null, total: null, average: null } } }))).toEqual([]);
    const app = read("app.js"), save = app.slice(app.indexOf("function saveDoc(e, title)"), app.indexOf("data-opendocs"));
    expect(save).toContain("state.totals = A.pruneTotals(e.data)");
    expect(save).toContain("state.s1 = A.pruneS1(e.data)");
    expect(save).toContain("state.s88 = A.pruneS88(e.data)");
    expect(save).not.toMatch(/state\.(cards|groups)\b/);
  });
});

describe("Analisador — as partes novas só leem a análise", () => {
  it("progress.js e docs.js não gravam na análise nem chamam o salvamento", () => {
    for (const f of ["progress.js", "docs.js"]) {
      const js = read(f);
      expect(js, f).not.toMatch(/host\.state(\.[A-Za-z0-9_]+)+\s*=[^=]/);
      expect(js, f).not.toMatch(/\b(touch|recalc|scheduleSave|localStorage|indexedDB)\b/);
    }
  });
  it("o principal não guarda mais essas telas", () => {
    const app = read("app.js");
    for (const name of ["function progressHtml(", "function progressVisits(", "function renderDoc(", "function docsHtml(", "function renderExtras("]) expect(app, name).not.toContain(name);
    expect(app).toContain("window.AnalisadorProgress(progHost)");
    expect(app).toContain("window.AnalisadorDocs(docsHost)");
  });
});
