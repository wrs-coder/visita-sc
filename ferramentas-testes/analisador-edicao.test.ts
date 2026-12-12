import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";
const req = createRequire(import.meta.url);
const globals = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
const S = ("fromFields" in conv ? conv : globals["S21"]) as {
  fromFields: (f: Record<string, unknown>) => Card;
  toCircuit: (c: Card[]) => { reports: { remarks: string; minutes: number }[] };
};
(globalThis as Record<string, unknown>)["S21"] = S;
type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = { id: string; area: string; status: string; months: Month[] };
type Result = { counts: Record<string, number>; lists: Record<string, { id: string }[]> };
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("analyze" in an ? an : globals["Analisador"]) as {
  setToday: (d: Date | null) => void;
  setConfirm: (c: Record<string, Record<string, boolean>>) => void;
  analyze: (c: Card[], p: { from: string; to: string }) => Result;
  analyzeRp: (c: Card[], p: { from: string; to: string }, y: number) => Result;
  monthlyTotals: (c: Card[], p: { from: string; to: string }) => { rows: Record<string, Record<string, number>> };
  visitMetrics: (d: { cards: Card[]; period: typeof period; confirm?: Record<string, Record<string, boolean>> }) => { values: Record<string, number> } | null;
  cardNav: (ids: string[], id: string) => { prev: string | null; next: string | null; pos: number };
  alertLine: (name: string, text: string) => string;
};
const period = { from: "2026-09", to: "2026-10" };
function card(rp = false): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": "Ana Silva", "900_13_Text_C_SanSerif": "2026/2027", "900_10_CheckBox": rp });
  p.id = "ana"; p.area = rp ? "rp" : "g1";
  p.months.forEach((m, i) => { m.participated = i < 2; m.hours = rp && i < 2 ? 40 : null; });
  return p;
}
afterEach(() => { A.setConfirm({}); A.setToday(null); });
describe("Correção e confirmação S-21", () => {
  it.each(["irregular", "newBap", "newUnbap", "rpLow"])("confirma %s sem reescrever os relatórios", (key) => {
    const p = card(), before = JSON.stringify(p.months);
    expect(A.analyze([p], period).counts[key]).toBe(0);
    A.setConfirm({ ana: { [key]: true } });
    expect(A.analyze([p], period).counts[key]).toBe(1);
    A.setConfirm({ ana: { [key]: false } });
    expect(A.analyze([p], period).counts[key]).toBe(0);
    A.setConfirm({});
    expect(A.analyze([p], period).counts[key]).toBe(0);
    expect(JSON.stringify(p.months)).toBe(before);
  });
  it("corrigir relatório remove irregular e recalcula estudos", () => {
    const p = card(), other = card(); other.id = "beto";
    Object.assign(other, { firstname: "Beto", lastname: "Lima" });
    const m = p.months[1]; if (!m) throw new Error("Mês ausente");
    m.participated = false;
    expect(A.analyze([p, other], period).counts["irregular"]).toBe(1);
    m.participated = true; m.studies = 4;
    expect(A.analyze([p, other], period).counts["irregular"]).toBe(0);
    expect(A.monthlyTotals([p, other], period).rows["2026-10"]?.["studies"]).toBe(4);
  });
  it("observações e horas corrigidas entram na exportação", () => {
    const p = card(true), m = p.months[0]; if (!m) throw new Error("Mês ausente");
    m.hours = 55; m.comments = "Cirurgia; crédito de 15h";
    const r = S.toCircuit([p]).reports;
    expect(r.some((x) => x.remarks === "Cirurgia; crédito de 15h" && x.minutes === 3300)).toBe(true);
  });
  it("confirmação do atraso também vale no resumo de pioneiros sem alterar a meta", () => {
    A.setToday(new Date(2026, 10, 15));
    const p = card(true);
    expect(A.analyzeRp([p], period, 2027).counts["below"]).toBe(1);
    A.setConfirm({ ana: { rpLow: false } });
    expect(A.analyzeRp([p], period, 2027).counts["below"]).toBe(0);
    A.setConfirm({});
    expect(A.analyzeRp([p], period, 2027).counts["below"]).toBe(1);
  });
  it("confirmar na visita atual não altera o progresso de backups antigos", () => {
    const p = card();
    A.setConfirm({ ana: { irregular: true } });
    expect(A.visitMetrics({ cards: [p], period })?.values["irregular"]).toBe(0);
    expect(A.visitMetrics({ cards: [p], period, confirm: { ana: { irregular: true } } })?.values["irregular"]).toBe(1);
    expect(A.analyze([p], period).counts["irregular"]).toBe(1);
  });
  it("setas respeitam início, fim e ordem da lista", () => {
    expect(A.cardNav(["ana", "beto"], "ana")).toMatchObject({ pos: 1, prev: null, next: "beto" });
    expect(A.cardNav(["ana", "beto"], "beto")).toMatchObject({ pos: 2, prev: "ana", next: null });
  });
  it("alerta leva o nome da pessoa e preserva seu texto", () => {
    expect(A.alertLine("Ana Silva", "  Visitar na terça  ")).toBe("• Ana Silva: Visitar na terça");
    expect(A.alertLine("Ana Silva", "  ")).toBe("");
  });
});
