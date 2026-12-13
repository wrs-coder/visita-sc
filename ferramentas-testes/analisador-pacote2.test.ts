import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: unknown; hours: unknown; comments: string; auxiliary: boolean };
type Card = Record<string, unknown> & { id: string; area: string; birth: string; months: Month[] };
type Person = { name: string; main: Card; cards: Card[] };
type PlanItem = { kind: "new" | "upd" | "same"; card: Card; old: Card | null; diff: { label: string; from: string; to: string }[]; index: number };
type Route = { key: string; name: string; status: string; note: string }[];
type Cov = { month: string; reported: number; zero: number; blank: number; noCard: number; totals: boolean; s88: boolean; ok: boolean };

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("importPlan" in an ? an : g["Analisador"]) as {
  people: (cards: Card[]) => Person[];
  fullName: (p: Card) => string;
  importPlan: (existing: Card[], incoming: Card[], keyOf: (p: Card) => string) => PlanItem[];
  cardDiff: (a: Card, b: Card) => { label: string; from: string; to: string }[];
  coverage: (cards: Card[], totals: unknown, s88: unknown, from: string, to: string) => Cov[];
  routeAdd: (list: Route, h: Person) => Route;
  routeRemove: (list: Route, key: string) => Route;
  routeClean: (list: unknown) => Route;
  reviewKey: (h: Person) => string;
  visitMetrics: (d: unknown) => { months: number; span: number; people: number; values: Record<string, number | null> } | null;
  progressCoverage: (v: unknown[]) => { rows: { span: number | null; months: number | null; people: number | null; partial: boolean }[]; differentSpan: boolean; partial: boolean; unknown: boolean };
  compareVisits: (v: unknown[]) => { rows: { key: string; diff: number | null; pct: number | null }[] };
};

function card(id: string, name: string, area = "g1"): Card {
  const S = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_2_Text_SanSerif": "07/04/1985", "900_13_Text_C_SanSerif": "2026" }, `${id}.pdf`);
  p.id = id; p.area = area; p.months[0]!.participated = true;
  return p;
}
const keyOf = (p: Card) => [A.fullName(p).toLowerCase(), p.birth || "", String(p["serviceYear"])].join("|");
const APP = readFileSync(join(process.cwd(), "public/ferramentas/Analisador/app.js"), "utf8");

describe("Analisador — importação com conferência", () => {
  it("separa novos, atualizados e iguais sem alterar a análise", () => {
    const cur = [card("a", "Ana Lima"), card("b", "Beto Souza")];
    const before = JSON.stringify(cur);
    const same = card("x1", "Ana Lima", "outro"); same["file"] = "outro-nome.pdf";
    const upd = card("x2", "Beto Souza"); upd.months[1]!.participated = true; upd.months[1]!.studies = 2;
    const plan = A.importPlan(cur, [same, upd, card("x3", "Caio Reis")], keyOf);
    expect(plan.map((i) => i.kind)).toEqual(["same", "upd", "new"]);
    expect(plan[1]!.old!.id).toBe("b");
    expect(JSON.stringify(cur)).toBe(before);
  });
  it("mostra a diferença mês a mês do cartão atualizado", () => {
    const old = card("b", "Beto Souza"); old.months[1]!.studies = 1;
    const neu = card("n", "Beto Souza"); neu.months[1]!.studies = 2;
    const d = A.cardDiff(old, neu);
    expect(d.length).toBe(1);
    expect(d[0]!.label).toMatch(/^Estudos · Out 2025$/);
    expect([d[0]!.from, d[0]!.to]).toEqual(["1", "2"]);
  });
  it("arquivo repetido no mesmo lote conta uma vez só (vale o último)", () => {
    const first = card("p", "Dora Paz"), second = card("q", "Dora Paz"); second.months[2]!.participated = true;
    const plan = A.importPlan([], [first, second], keyOf);
    expect(plan.length).toBe(1);
    expect(plan[0]!.card.id).toBe("q");
  });
  it("a análise só muda ao confirmar, depois da cópia de recuperação; cancelar não altera nada", () => {
    const stage = APP.slice(APP.indexOf("async function stageFiles"), APP.indexOf("function cleanIssues"));
    expect(stage).not.toMatch(/state\.cards|placeCard|placeSpecial|touch\(/);
    const apply = APP.slice(APP.indexOf("function applyImport"), APP.indexOf("function cancelStaged"));
    expect(apply.indexOf('protect("importação")')).toBeGreaterThan(-1);
    expect(apply.indexOf('protect("importação")')).toBeLessThan(apply.indexOf("placeCard("));
    const cancel = APP.slice(APP.indexOf("function cancelStaged"), APP.indexOf("async function addFiles"));
    expect(cancel).not.toMatch(/placeCard|touch\(/);
  });
});

describe("Analisador — cobertura do período", () => {
  it("mês em branco não vira zero nem relatório", () => {
    const a = card("a", "Ana Lima"), b = card("b", "Beto Souza");
    b.months[0]!.participated = false; b.months[1]!.studies = 0;
    const cov = A.coverage([a, b], { pub: { "2025-09": { x: 1 } } }, {}, "2025-09", "2025-11");
    expect(cov.map((c) => c.month)).toEqual(["2025-09", "2025-10", "2025-11"]);
    expect(cov[0]).toMatchObject({ reported: 1, zero: 0, blank: 1, totals: true, s88: false, ok: true });
    expect(cov[1]).toMatchObject({ reported: 0, zero: 1, blank: 1, ok: true });
    expect(cov[2]).toMatchObject({ reported: 0, zero: 0, blank: 2, ok: false });
  });
  it("mês fora do ano do cartão conta como sem cartão", () => {
    const cov = A.coverage([card("a", "Ana Lima")], {}, {}, "2026-09", "2026-09");
    expect(cov[0]).toMatchObject({ noCard: 1, reported: 0, blank: 0, ok: false });
  });
});

describe("Analisador — seções abertas durante a edição", () => {
  const source = APP.slice(APP.indexOf("function foldOpen("), APP.indexOf("function foldBox("));
  const resolveOpen = runInNewContext("(" + source.trim() + ")", { foldState: () => ({ route: 0, cov: 1 }) }) as (box: { querySelector: () => { open: boolean } | null }, key: string) => boolean;
  it("preserva roteiro aberto mesmo antes de o toggle salvar a preferência", () => {
    expect(resolveOpen({ querySelector: () => ({ open: true }) }, "route")).toBe(true);
  });
  it("preserva seção fechada mesmo quando a preferência antiga diz aberta", () => {
    expect(resolveOpen({ querySelector: () => ({ open: false }) }, "cov")).toBe(false);
  });
  it("usa a preferência do aparelho quando a seção ainda não existe", () => {
    expect(resolveOpen({ querySelector: () => null }, "cov")).toBe(true);
    expect(resolveOpen({ querySelector: () => null }, "route")).toBe(false);
  });
});

describe("Analisador — roteiro da visita", () => {
  it("adiciona a pessoa uma vez só e remove sem tocar nos cartões", () => {
    const cards = [card("a", "Ana Lima")], before = JSON.stringify(cards);
    const h = A.people(cards)[0]!;
    let r = A.routeAdd([], h); r = A.routeAdd(r, h);
    expect(r).toEqual([{ key: A.reviewKey(h), name: "Ana Lima", status: "check", note: "" }]);
    expect(A.routeRemove(r, A.reviewKey(h))).toEqual([]);
    expect(JSON.stringify(cards)).toBe(before);
  });
  it("Back-up antigo sem roteiro abre vazio e situação desconhecida vira “A conferir”", () => {
    expect(A.routeClean(undefined)).toEqual([]);
    expect(A.routeClean([{ key: "k", name: "X", status: "???", note: 5 }, null, { key: "k" }])).toEqual([{ key: "k", name: "X", status: "check", note: "5" }]);
  });
});

describe("Analisador — Progresso mais claro", () => {
  it("guarda duração e pessoas da visita e mantém os números", () => {
    const a = card("a", "Ana Lima"); a.months[1]!.participated = true;
    const m = A.visitMetrics({ cards: [a], period: { from: "2025-09", to: "2025-12" }, s88: {} })!;
    expect(m.span).toBe(4);
    expect(m.months).toBe(2);
    expect(m.people).toBe(1);
    expect(m.values["pubs"]).toBe(1);
  });
  it("avisa cobertura parcial e duração diferente; Back-up antigo fica não disponível", () => {
    const pc = A.progressCoverage([{ from: "2025-03", to: "2025-08", months: 6 }, { from: "2025-09", to: "2025-12", months: 2, span: 4, people: 80 }, { from: "2026-01", to: "2026-06", months: 6, span: 6, people: 84 }]);
    expect(pc.rows[0]).toMatchObject({ span: null, months: null, people: null, partial: false });
    expect(pc.rows[1]!.partial).toBe(true);
    expect(pc).toMatchObject({ differentSpan: true, partial: true, unknown: true });
  });
  it("diferença absoluta acompanha o percentual; base zero fica sem percentual", () => {
    const v = (to: string, pubs: number, rp: number) => ({ from: to, to, months: 1, values: { pubs, rp } });
    const rows = A.compareVisits([v("2025-08", 80, 0), v("2026-02", 84, 2)]).rows;
    expect(rows.find((r) => r.key === "pubs")).toMatchObject({ diff: 4, pct: 5 });
    expect(rows.find((r) => r.key === "rp")).toMatchObject({ diff: 2, pct: null });
  });
});
