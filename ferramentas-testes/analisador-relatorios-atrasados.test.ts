// Prazo do relatório (dia 20), irregulares iguais no cartão e nos totais, início do pioneiro, crédito do Hourglass,
// aviso de cartão do ano e escolha da cópia guardada.
import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string; answered?: boolean; credit?: number };
type Card = Record<string, unknown> & { id?: string; status: string; area: string; months: Month[]; firstname?: string };
type Item = { name: string; detail: string };
type Over = { month: string; due: string; count: number; label: string } | null;
type Totals = { months: string[]; rows: Record<string, Record<string, number>>; overdue: Over };
type Goal = { name: string; start: string; goalYear: number; shortYear: boolean; missing: number; done: number; credit: number };
type Doc = Record<string, Record<string, unknown>>;
const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if (conv && "groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = (an && "analyze" in an ? an : g["Analisador"]) as {
  setToday: (d: Date | null) => void;
  setClosedMonths: (l: string[]) => void;
  docMonths: (t: Record<string, Doc>, s1: Doc) => string[];
  analyze: (c: Card[], o: { from: string; to: string; area?: string }) => { counts: Record<string, number>; lists: Record<string, Item[]>; overdue: Over };
  monthlyTotals: (c: Card[], o: { from: string; to: string; area?: string }) => Totals;
  totalsNote: (t: Totals) => string;
  inactiveMap: (c: Card[], upTo?: string) => Record<string, { inactive: boolean; risk: boolean; streak: number }>;
  pioneerYear: (c: Card[], y: number) => { list: Goal[] };
  pendingState: (p: Card, m: Month) => string;
  fromCircuitJson: (d: unknown, file: string) => { groups: { cards: Card[] }[] };
  noYearCard: (c: Card[], month: string) => Record<string, string>;
  pickCopy: (a: unknown, b: unknown) => unknown;
};
const S21 = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };

let n = 0;
/** v: true = pregou, false = em branco, número = horas de pioneiro. */
function card(name: string, year: string, v: (boolean | number)[], o: { rp?: boolean; area?: string } = {}): Card {
  const p = S21.fromFields({ "900_1_Text_SanSerif": name, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": year, "900_10_CheckBox": !!o.rp }, "x.pdf");
  p.id = "r" + ++n; p.area = o.area ?? "g1";
  v.forEach((x, i) => Object.assign(p.months[i]!, typeof x === "number" ? { participated: true, studies: 0, hours: x } : { participated: x, studies: x ? 0 : null, hours: null }));
  return p;
}
const PER = { from: "2026-09", to: "2026-11" };
const dec = (day: number) => A.setToday(new Date(2026, 11, day));
const base = () => [card("Ana Souza", "2026/2027", [true, true, true]), card("Bruno Lima", "2026/2027", [true, true, false])];
afterEach(() => { A.setToday(null); A.setClosedMonths([]); });

describe("prazo do relatório até o dia 20", () => {
  it("dias 1 a 5: nem atrasado nem irregular", () => {
    dec(3);
    const r = A.analyze(base(), PER), t = A.monthlyTotals(base(), PER);
    expect(r.counts["irregular"]).toBe(0);
    expect(r.lists["overdue"]).toEqual([]);
    expect(r.overdue).toBeNull();
    expect(t.rows["2026-11"]!["irregular"]).toBe(0);
    expect(t.overdue).toBeNull();
  });
  it.each([6, 15, 20])("dia %i: relatório atrasado, não irregular", (day) => {
    dec(day);
    const cards = base(), r = A.analyze(cards, PER), t = A.monthlyTotals(cards, PER);
    expect(r.counts["irregular"]).toBe(0);
    expect(r.lists["overdue"]!.map((x) => x.name)).toEqual(["Bruno Lima"]);
    expect(r.overdue).toMatchObject({ month: "2026-11", due: "20/12", count: 1, label: "1 relatório atrasado" });
    expect(t.rows["2026-11"]!["irregular"]).toBe(0);
    expect(t.rows["2026-11"]!["pubIrregular"]).toBe(0);
    expect(t.overdue).toMatchObject({ count: 1 });
    expect(A.totalsNote(t)).toContain("Nov 2026: 1 relatório atrasado (prazo até 20/12)");
    expect(A.pendingState(cards[1]!, cards[1]!.months[2]!)).toBe("late");
  });
  it("dia 21: vira irregular sozinho", () => {
    dec(21);
    const r = A.analyze(base(), PER), t = A.monthlyTotals(base(), PER);
    expect(r.lists["irregular"]!.map((x) => x.name)).toEqual(["Bruno Lima"]);
    expect(r.overdue).toBeNull();
    expect(t.rows["2026-11"]!["irregular"]).toBe(1);
    expect(t.overdue).toBeNull();
  });
  it("vários atrasados: texto no plural", () => {
    dec(10);
    const r = A.analyze([...base(), card("Caio Reis", "2026/2027", [true, true, false])], PER);
    expect(r.overdue!.label).toBe("2 relatórios atrasados");
  });
  it("meses anteriores ao mês em prazo seguem a regra de sempre", () => {
    dec(10);
    const r = A.analyze([card("Ana Souza", "2026/2027", [true, true, true]), card("Davi Luz", "2026/2027", [true, false, false])], PER);
    expect(r.lists["irregular"]![0]).toMatchObject({ name: "Davi Luz", detail: "Sem pregar: Out 2026" });
    expect(r.lists["overdue"]!.map((x) => x.name)).toEqual(["Davi Luz"]);
  });
  it.each([3, 15, 20])("S-21 de totais ou S-1 do mês fecham o prazo (dia %i): irregular, sem atrasados", (day) => {
    dec(day);
    for (const months of [A.docMonths({ pub: { "2026-11": { count: 1, studies: 0, hours: null } }, aux: {}, rp: {} }, {}), A.docMonths({ pub: {}, aux: {}, rp: {} }, { "2026-11": { pub: { count: 1 } } })]) {
      expect(months).toEqual(["2026-11"]);
      A.setClosedMonths(months);
      const r = A.analyze(base(), PER);
      expect(r.counts["irregular"]).toBe(1);
      expect(r.overdue).toBeNull();
      expect(A.monthlyTotals(base(), PER).rows["2026-11"]!["irregular"]).toBe(1);
    }
  });
  it("totais somados dos relatórios do Hourglass (calc) não fecham o prazo", () => {
    expect(A.docMonths({ pub: { "2026-11": { count: 1, studies: 0, hours: null, calc: true } }, aux: {}, rp: {} }, {})).toEqual([]);
  });
  it("quem respondeu que não pregou, ou deixou observação, continua irregular dentro do prazo", () => {
    dec(15);
    const a = base(); a[1]!.months[2]!.answered = true;
    expect(A.analyze(a, PER).counts["irregular"]).toBe(1);
    const b = base(); b[1]!.months[2]!.comments = "doente";
    expect(A.analyze(b, PER).counts["irregular"]).toBe(1);
    expect(A.analyze(b, PER).overdue).toBeNull();
  });
  it("Hourglass: relatório de 0 minuto dentro do prazo é irregular; sem relatório é atrasado", () => {
    dec(15);
    const pub = (id: number, first: string) => ({ id, firstname: first, lastname: "Teste", sex: "Male", status: "Baptized Publisher", baptism: "2010-01-01" });
    const rep = (id: number, month: number, minutes: number) => ({ user: { id }, year: 2026, month, minutes, studies: 0, pioneer: "", remarks: "", credithours: 0 });
    const d = { publishers: [pub(1, "Um"), pub(2, "Dois"), pub(3, "Tres")], reports: [rep(1, 10, 1), rep(1, 11, 1), rep(2, 10, 1), rep(2, 11, 0), rep(3, 10, 1)] };
    const cards = A.fromCircuitJson(d, "h.json").groups.flatMap((x) => x.cards).map((c, i) => ({ ...c, id: "h" + i, area: "g1" }));
    const r = A.analyze(cards, { from: "2026-10", to: "2026-11" });
    expect(r.lists["irregular"]!.map((x) => x.name)).toEqual(["Dois Teste"]);
    expect(r.lists["overdue"]!.map((x) => x.name)).toEqual(["Tres Teste"]);
  });
  it("mês em prazo não entra na sequência de inativo; depois do dia 20 entra", () => {
    const cards = () => [card("Ana Souza", "2025/2026", Array(12).fill(true)), card("Ana Souza", "2026/2027", [true, true, true]),
      card("Elias Paz", "2025/2026", [...Array(9).fill(true), false, false, false]), card("Elias Paz", "2026/2027", [false, false, false])];
    dec(15);
    let c = cards(), info = A.inactiveMap(c, "2026-11")[c[3]!.id!]!;
    expect(info).toMatchObject({ inactive: false, risk: true, streak: 5 });
    dec(21);
    c = cards(); info = A.inactiveMap(c, "2026-11")[c[3]!.id!]!;
    expect(info).toMatchObject({ inactive: true, streak: 6 });
  });
});

describe("pioneiro que não relatou: cartão e Totais mensais com o mesmo número", () => {
  it("Geral → Irregulares conta o pioneiro; Publicadores → Irregulares não", () => {
    dec(25);
    const cards = [card("Ana Souza", "2026/2027", [true, true, true]), card("Rui Pio", "2026/2027", [50, false, 50], { rp: true, area: "rp" })];
    const r = A.analyze(cards, { ...PER, area: "all" }), t = A.monthlyTotals(cards, { ...PER, area: "all" });
    expect(r.counts["irregular"]).toBe(1);
    expect(t.rows["2026-10"]!["irregular"]).toBe(1);
    expect(t.rows["2026-10"]!["pubIrregular"]).toBe(0);
    expect(t.rows["2026-10"]!["rpReported"]).toBe(0);
  });
});

describe("meta de 600 h: início do pioneiro", () => {
  const today = () => A.setToday(new Date(2026, 10, 25));
  it("setembro em branco conta como mês de pioneiro com 0 h: meta 600 h e falta aparece", () => {
    today();
    const x = A.pioneerYear([card("Lia", "2025/2026", [false, ...Array(11).fill(50)], { rp: true, area: "rp" })], 2026).list[0]!;
    expect(x).toMatchObject({ start: "2025-09", goalYear: 600, shortYear: true, missing: 50 });
  });
  it("setembro como publicador (pregou sem horas): início real em outubro, meta 550 h", () => {
    today();
    const x = A.pioneerYear([card("Mel", "2025/2026", [true, ...Array(11).fill(50)], { rp: true, area: "rp" })], 2026).list[0]!;
    expect(x).toMatchObject({ start: "2025-10", goalYear: 550, shortYear: false });
  });
  it("já era pioneiro regular no ano anterior: começa sempre em setembro", () => {
    today();
    const x = A.pioneerYear([card("Nei", "2024/2025", Array(12).fill(50), { rp: true, area: "rp" }), card("Nei", "2025/2026", [true, ...Array(11).fill(50)], { rp: true, area: "rp" })], 2026).list[0]!;
    expect(x).toMatchObject({ start: "2025-09", goalYear: 600, shortYear: true, missing: 50 });
  });
  it("mês em prazo e em branco não pesa na meta", () => {
    A.setToday(new Date(2026, 11, 15));
    const x = A.pioneerYear([card("Oto", "2026/2027", [50, 50, false], { rp: true, area: "rp" }), card("Ana Souza", "2026/2027", [true, true, true])], 2027).list[0]!;
    expect(x).toMatchObject({ done: 100 });
    expect((x as unknown as { goalNow: number }).goalNow).toBe(100);
  });
  it("Hourglass: horas de crédito somam na meta e aparecem em separado", () => {
    A.setToday(new Date(2026, 11, 25));
    const d = { publishers: [{ id: 1, firstname: "Pio", lastname: "Teste", sex: "Male", status: "Regular Pioneer", baptism: "2010-01-01" }],
      reports: [9, 10, 11].map((month) => ({ user: { id: 1 }, year: 2026, month, minutes: 1800, studies: 0, pioneer: "Regular", remarks: "", credithours: month === 10 ? 20 : 0 })) };
    const cards = A.fromCircuitJson(d, "h.json").groups.flatMap((x) => x.cards).map((c, i) => ({ ...c, id: "c" + i, area: "rp" }));
    const x = A.pioneerYear(cards, 2027).list[0]!;
    expect(x).toMatchObject({ done: 110, credit: 20, start: "2026-09" });
    expect(A.monthlyTotals(cards, PER).rows["2026-10"]!["rpHours"]).toBe(30);
  });
});

describe("avisos e cópia guardada", () => {
  it("avisa quem não tem cartão do ano de serviço do fim do período", () => {
    const cards = [card("Ana Souza", "2026/2027", [true]), card("Bruno Lima", "2025/2026", Array(12).fill(true))];
    expect(A.noYearCard(cards, "2026-11")).toEqual({ [cards[1]!.id!]: "2026/2027" });
    expect(A.noYearCard([cards[1]!], "2026-11")).toEqual({});
  });
  it("abre a cópia mais recente; cópias antigas sem hora seguem a regra anterior", () => {
    const old = { rev: 10, cards: [1, 2, 3] }, fresh = { rev: 20, cards: [1, 2] };
    expect(A.pickCopy(old, fresh)).toBe(fresh);
    expect(A.pickCopy(fresh, old)).toBe(fresh);
    const a = { cards: [1, 2, 3] }, b = { cards: [1] };
    expect(A.pickCopy(a, b)).toBe(a);
    expect(A.pickCopy(b, a)).toBe(a);
    expect(A.pickCopy(null, b)).toBe(b);
    expect(A.pickCopy(a, null)).toBe(a);
  });
});
