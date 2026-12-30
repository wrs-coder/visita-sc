// Pioneiro regular começa sempre no dia 1: com a data do JW Hub, a meta de 600 h conta a partir daquele mês.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Month = { participated: boolean; hours: number | null; auxiliary: boolean };
type Card = Record<string, unknown> & { id: string; months: Month[] };
type Goal = { name: string; start: string; late: boolean; goalYear: number; goalNow: number; done: number; diff: number; shortYear: boolean; prevMissing: number };
type Starts = Record<string, string>;
const ctx = createContext({});
for (const f of ["S21_Export/converter.js", "Analisador/analyzer.js"]) runInContext(readFileSync(`public/ferramentas/${f}`, "utf8"), ctx);
const A = ctx["Analisador"] as {
  setToday: (d: Date) => void;
  rpStarts: (c: Card[], jw: unknown) => Starts;
  pioneerYear: (c: Card[], y: number, upTo?: string | null, noPrev?: boolean, s?: Starts) => { list: Goal[] };
  analyzeRp: (c: Card[], o: { from: string; to: string; starts?: Starts }, y: number) => { counts: Record<string, number> };
};
const S = ctx["S21"] as { fromFields: (f: unknown, file?: string) => Card };
A.setToday(new Date(2026, 11, 30));

let n = 0;
function card(name: string, year: string, hours: (number | null)[]): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_13_Text_C_SanSerif": year, "900_10_CheckBox": true }, "x.pdf");
  Object.assign(p, { id: "p" + ++n, area: "rp" });
  hours.forEach((h, i) => Object.assign(p.months[i]!, { participated: h != null, hours: h }));
  return p;
}
const jw = (name: string, pioneerStart?: string) => ({ rp: { date: "30/12/2026", list: [{ name, ...(pioneerStart ? { pioneerStart } : {}) }] } });
const goals = (c: Card[], y: number, d: unknown) => A.pioneerYear(c, y, null, false, A.rpStarts(c, d)).list;

describe("início do pioneiro regular pela data do JW Hub", () => {
  it("começou no meio do ano: conta a partir do próprio mês e não fica atrasado pelos meses anteriores", () => {
    const c = [card("Ana Lima", "2025/2026", [10, 10, 10, 10, 10, 10, 50, 50, 50, 50, 50, 50])];
    expect(goals(c, 2026, {})[0]).toMatchObject({ start: "2025-09", diff: -240, shortYear: true });
    expect(goals(c, 2026, jw("Lima, Ana", "2026-03-01"))[0]).toMatchObject({ start: "2026-03", late: true, goalYear: 300, goalNow: 300, done: 300, diff: 0, shortYear: false });
  });
  it("começou antes do ano: ano inteiro, 600 h, mesmo que o cartão indicasse início depois", () => {
    const c = [card("Bia Costa", "2025/2026", [0, 0, ...Array(10).fill(50)])];
    expect(goals(c, 2026, {})[0]!.start).toBe("2025-11");
    expect(goals(c, 2026, jw("Bia Costa", "2020-01-01"))[0]).toMatchObject({ start: "2025-09", late: false, goalYear: 600, done: 500, diff: -100, shortYear: true });
  });
  it("sem data ou sem ligação segura: vale a regra do cartão", () => {
    const c = [card("Caio Reis", "2025/2026", [0, 0, ...Array(10).fill(50)])];
    const base = A.pioneerYear(c, 2026).list;
    expect(goals(c, 2026, jw("Caio Reis"))).toEqual(base);
    expect(goals(c, 2026, jw("Outro Nome", "2026-03-01"))).toEqual(base);
  });
  it("ano anterior e “Abaixo da média” respeitam a data", () => {
    const c = [card("Davi Melo", "2025/2026", [10, 10, 10, 10, 10, 10, 50, 50, 50, 50, 50, 50]), card("Davi Melo", "2026/2027", [10, 50, 50])];
    const o = { from: "2026-06", to: "2026-11" };
    const before = A.analyzeRp(c, o, 2027).counts;
    expect([before["short600"], before["below"]]).toEqual([1, 1]);
    const mid = A.analyzeRp(c, { ...o, starts: A.rpStarts(c, jw("Davi Melo", "2026-03-01")) }, 2027).counts;
    expect([mid["short600"], mid["below"]]).toEqual([0, 1]);
    const late = A.analyzeRp(c, { ...o, starts: A.rpStarts(c, jw("Davi Melo", "2026-10-01")) }, 2027).counts;
    expect([late["short600"], late["below"]]).toEqual([0, 0]);
    expect(goals(c, 2026, jw("Davi Melo", "2026-10-01"))).toEqual([]);
  });
});
