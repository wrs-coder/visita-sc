import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

type Month = { month: string; hours: number | null; participated: boolean };
type Card = { id: string; status: string; area: string; serviceYear: string; considerationYear?: number; months: Month[] };
type Goal = { consideration: boolean; done: number; diff: number; shortYear: boolean; prevMissing: number };
const scope: Record<string, unknown> = { console, Date };
const ctx = createContext(scope);
for (const file of ["S21_Export/converter.js", "Analisador/analyzer.js"]) runInContext(readFileSync("public/ferramentas/" + file, "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>) => Card };
const A = scope["Analisador"] as {
  setToday: (d: Date) => void;
  setConfirm: (d: Record<string, Record<string, boolean>>) => void;
  specialConsideration: (c: Card) => boolean;
  pioneerYear: (c: Card[], y: number) => { list: Goal[] };
  analyzeRp: (c: Card[], p: { from: string; to: string }, y: number) => { counts: Record<string, number> };
  monthlyTotals: (c: Card[], p: { from: string; to: string }) => unknown;
};
function card(year: number): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": "Ana Teste", "900_13_Text_C_SanSerif": `${year - 1}/${year}`, "900_10_CheckBox": true });
  p.id = "ana" + year; p.area = "rp";
  p.months.forEach((m) => { m.hours = 40; m.participated = true; });
  return p;
}
const result = (cards: Card[], year: number) => A.analyzeRp(cards, { from: `${year - 1}-09`, to: `${year}-08` }, year).counts;
beforeEach(() => { A.setToday(new Date(2026, 11, 24)); A.setConfirm({}); });
describe("Consideração especial por ano de serviço", () => {
  it("retira somente o ano marcado das duas listas e permite desfazer", () => {
    const c = card(2026);
    expect([result([c], 2026)["below"], result([c], 2026)["short600"]]).toEqual([1, 1]);
    c.considerationYear = 2026;
    expect([result([c], 2026)["below"], result([c], 2026)["short600"]]).toEqual([0, 0]);
    delete c.considerationYear;
    expect([result([c], 2026)["below"], result([c], 2026)["short600"]]).toEqual([1, 1]);
  });
  it("marcar o ano anterior não isenta o ano atual", () => {
    const prev = card(2026), current = card(2027); prev.considerationYear = 2026;
    expect([result([prev, current], 2027)["below"], result([prev, current], 2027)["short600"]]).toEqual([1, 0]);
    expect(A.pioneerYear([prev, current], 2027).list[0]?.prevMissing).toBe(0);
  });
  it("marcar o atual mantém a pendência do ano anterior não marcado", () => {
    const prev = card(2026), current = card(2027); current.considerationYear = 2027;
    expect([result([prev, current], 2027)["below"], result([prev, current], 2027)["short600"]]).toEqual([0, 1]);
    expect(A.pioneerYear([prev, current], 2027).list[0]?.prevMissing).toBe(120);
  });
  it("não reescreve horas, metas ou totais e sobrevive ao backup", () => {
    const c = card(2026), before = JSON.stringify(c.months), totals = JSON.stringify(A.monthlyTotals([c], { from: "2025-09", to: "2026-08" }));
    c.considerationYear = 2026;
    const restored = JSON.parse(JSON.stringify([c])) as Card[];
    expect(A.pioneerYear(restored, 2026).list[0]).toMatchObject({ consideration: true, done: 480, diff: -120, shortYear: true });
    expect(JSON.stringify(c.months)).toBe(before);
    expect(JSON.stringify(A.monthlyTotals(restored, { from: "2025-09", to: "2026-08" }))).toBe(totals);
  });
  it("uma confirmação antiga de atraso não recoloca o ano marcado", () => {
    const c = card(2026); c.considerationYear = 2026; A.setConfirm({ [c.id]: { rpLow: true } });
    expect(result([c], 2026)["below"]).toBe(0);
  });
  it("não transfere a exceção quando muda o ano nem aplica a publicadores comuns", () => {
    const c = card(2027); c.considerationYear = 2026;
    expect(A.specialConsideration(c)).toBe(false);
    expect(result([c], 2027)["below"]).toBe(1);
    c.considerationYear = 2027; c.status = "Baptized Publisher";
    expect(A.specialConsideration(c)).toBe(false);
  });
});
