// Analisador: regras próprias do arquivo do Hourglass (.json), sem mudar o TSWin nem os outros leitores.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id?: string; status: string; area: string; serviceYear: string; firstname: string; months: Month[] };
type Grp = { key: string; name: string | null; rp: boolean; cards: Card[] };
type Tot = Record<string, Record<string, { count: number; studies: number; hours: number | null }>>;
type Read = { people: number; groups: Grp[]; totals: Tot; issues: { name: string; why: string; note?: boolean }[] };
const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if (conv && "groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = (an && "analyze" in an ? an : g["Analisador"]) as {
  fromCircuitJson: (d: unknown, f: string) => Read;
  fromTswinXml: (t: string, f: string) => { groups: Grp[] };
  inactiveMap: (c: Card[], upTo: string, o: Record<string, unknown>) => Record<string, { inactive: boolean }>;
  monthlyTotals: (c: Card[], o: { from: string; to: string }) => { rows: Record<string, Record<string, number>> };
  pioneerYear: (c: Card[], y: number, upTo?: string) => { list: { start: string; goalYear: number; goalNow: number; done: number }[] };
  totalsCheck: (c: Card[], t: Tot, o: { from: string; to: string }, s1: Record<string, unknown>) => { rows: { bad: boolean }[] };
};
const S21 = g["S21"] as { toCircuit: (c: Card[], o: Record<string, unknown>) => unknown };

type Rep = { user: { id: number }; year: number; month: number; minutes: number; studies?: number | null; pioneer?: string | null; submitted_month?: string };
const pub = (id: number, name: string, status = "Baptized Publisher", group: number | null = 7) => ({ id, firstname: name, lastname: "Teste", sex: "Female", baptism: status === "Unbaptized Publisher" ? null : "2015-05-10", status, group_id: group });
const rep = (id: number, year: number, month: number, minutes: number, pioneer: string | null = null, studies: number | null = null): Rep => ({ user: { id }, year, month, minutes, pioneer, studies });
const fsGroups = [{ id: 7, name: "Grupo 1" }];
const file = (publishers: unknown[], reports: Rep[], extra: Record<string, unknown> = {}) => ({ publishers, reports, fsGroups, ...extra });
const cardsOf = (r: Read) => r.groups.flatMap((x) => x.cards.map((c, i) => { c.area = x.rp ? "rp" : "g1"; c.id = `${x.key}-${i}-${c.firstname}-${c.serviceYear}`; return c; }));
const monthOf = (r: Read, k: string) => cardsOf(r).flatMap((c) => c.months).find((m) => m.month === k)!;

describe("Hourglass — pioneiro regular pela situação ou pelo período", () => {
  it("1 ou 2 meses soltos marcados Regular viram P.A., a pessoa fica no grupo e sai aviso", () => {
    const r = A.fromCircuitJson(file([pub(1, "Ana")], [rep(1, 2026, 1, 1), rep(1, 2026, 2, 1), rep(1, 2026, 3, 1800, "Regular"), rep(1, 2026, 4, 900, "Regular"), rep(1, 2026, 5, 1)]), "h.json");
    expect(r.groups.map((x) => [x.name, x.rp])).toEqual([["Grupo 1", false]]);
    expect(r.groups[0]!.cards[0]!.status).toBe("Baptized Publisher");
    expect(monthOf(r, "2026-03")).toMatchObject({ participated: true, auxiliary: true, hours: 30 });
    expect(monthOf(r, "2026-04")).toMatchObject({ auxiliary: true, hours: 15 });
    expect(monthOf(r, "2026-02")).toMatchObject({ participated: true, auxiliary: false, hours: null });
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0]).toMatchObject({ note: true, name: "Ana Teste" });
    expect(r.issues[0]!.why).toContain("Mar 2026, Abr 2026");
  });
  it("3 meses seguidos marcados Regular contam como pioneiro regular naquele ano, sem aviso", () => {
    const r = A.fromCircuitJson(file([pub(1, "Bia")], [rep(1, 2026, 1, 3000, "Regular"), rep(1, 2026, 2, 3000, "Regular"), rep(1, 2026, 3, 3000, "Regular"), rep(1, 2026, 4, 1)]), "h.json");
    expect(r.groups[0]).toMatchObject({ rp: true, name: "Pioneiros regulares" });
    expect(r.groups[0]!.cards[0]!.status).toBe("Regular Pioneer");
    expect(r.issues).toEqual([]);
  });
  it("sequência que cruza a virada do ano de serviço vale para os dois anos", () => {
    const r = A.fromCircuitJson(file([pub(1, "Cris")], [rep(1, 2026, 7, 3000, "Regular"), rep(1, 2026, 8, 3000, "Regular"), rep(1, 2026, 9, 3000, "Regular")]), "h.json");
    expect(cardsOf(r).map((c) => [c.serviceYear, c.status])).toEqual([["2025/2026", "Regular Pioneer"], ["2026/2027", "Regular Pioneer"]]);
  });
  it("quem deixou de ser pioneiro mantém o histórico e volta ao grupo pelo cartão mais recente", () => {
    const reps: Rep[] = [];
    for (let m = 9; m <= 12; m++) reps.push(rep(1, 2025, m, 3000, "Regular"));
    for (let m = 1; m <= 8; m++) reps.push(rep(1, 2026, m, 3000, "Regular"));
    reps.push(rep(1, 2026, 9, 1), rep(1, 2026, 10, 1));
    const r = A.fromCircuitJson(file([pub(1, "Dora")], reps), "h.json");
    expect(r.groups.map((x) => [x.name, x.rp, x.cards.map((c) => `${c.serviceYear} ${c.status}`)])).toEqual([["Grupo 1", false, ["2025/2026 Regular Pioneer", "2026/2027 Baptized Publisher"]]]);
    expect(A.pioneerYear(cardsOf(r), 2026).list.map((x) => x.start)).toEqual(["2025-09"]);
  });
  it("pioneiro novo: anos anteriores ao início contam como publicador ou P.A., os cartões ficam em Pioneiros regulares e a meta começa no mês certo", () => {
    const reps: Rep[] = [];
    for (let m = 9; m <= 12; m++) reps.push(rep(1, 2024, m, 1));
    for (let m = 1; m <= 8; m++) reps.push(rep(1, 2025, m, m === 3 ? 1800 : 1, m === 3 ? "Auxiliary" : null));
    for (let m = 9; m <= 12; m++) reps.push(rep(1, 2025, m, m === 12 ? 1800 : 1, m === 12 ? "Auxiliary" : null));
    for (let m = 1; m <= 6; m++) reps.push(rep(1, 2026, m, 3000, "Regular"));
    const r = A.fromCircuitJson(file([pub(1, "Nora", "Regular Pioneer")], reps), "h.json");
    expect(r.groups.map((x) => [x.name, x.rp, x.cards.map((c) => `${c.serviceYear} ${c.status}`)])).toEqual([["Pioneiros regulares", true, ["2024/2025 Baptized Publisher", "2025/2026 Regular Pioneer"]]]);
    expect(r.issues).toEqual([]);
    const cards = cardsOf(r);
    expect(A.pioneerYear(cards, 2025).list).toEqual([]);
    const goal = A.pioneerYear(cards, 2026, "2026-06").list;
    expect(goal).toHaveLength(1);
    expect(goal[0]).toMatchObject({ start: "2026-01", goalYear: 400, goalNow: 300, done: 300 });
    expect(r.totals["rp"]?.["2025-03"]).toBeUndefined();
    expect(r.totals["aux"]?.["2025-03"]).toEqual({ count: 1, studies: 0, hours: 30, calc: true });
    expect(r.totals["pub"]?.["2024-10"]).toEqual({ count: 1, studies: 0, hours: null, calc: true });
    expect(r.totals["rp"]?.["2026-02"]).toEqual({ count: 1, studies: 0, hours: 50, calc: true });
  });
  it("situação de pioneiro sem nenhum mês marcado continua pioneiro em todos os anos", () => {
    const r = A.fromCircuitJson(file([pub(1, "Olga", "Regular Pioneer")], [rep(1, 2025, 3, 3000), rep(1, 2026, 3, 3000)]), "h.json");
    expect(cardsOf(r).map((c) => c.status)).toEqual(["Regular Pioneer", "Regular Pioneer"]);
  });
  it("situação de pioneiro no cadastro continua pioneiro regular mesmo com marca vazia", () => {
    const r = A.fromCircuitJson(file([pub(1, "Eva", "Regular Pioneer")], [rep(1, 2026, 3, 3000), rep(1, 2026, 4, 3300, "Regular")]), "h.json");
    expect(r.groups[0]!.rp).toBe(true);
    expect(monthOf(r, "2026-03")).toMatchObject({ hours: 50, auxiliary: false });
    expect(r.issues).toEqual([]);
  });
  it("reconhece a marca Especial do mês e o pioneiro especial fica fora dos totais", () => {
    const r = A.fromCircuitJson(file([pub(1, "Fabi", "Special Pioneer"), pub(2, "Gil")], [rep(1, 2026, 3, 5700, "Special"), rep(2, 2026, 3, 1)]), "h.json");
    expect(cardsOf(r).find((c) => c.firstname === "Fabi")).toMatchObject({ status: "Regular Pioneer", special: "sp" });
    expect(r.totals["rp"]).toEqual({});
    expect(r.totals["pub"]).toEqual({ "2026-03": { count: 1, studies: 0, hours: null, calc: true } });
  });
  it("mês marcado Auxiliar continua P.A. como antes", () => {
    const r = A.fromCircuitJson(file([pub(1, "Hana")], [rep(1, 2026, 3, 1800, "Auxiliary", 2)]), "h.json");
    expect(monthOf(r, "2026-03")).toMatchObject({ auxiliary: true, hours: 30, studies: 2 });
    expect(r.issues).toEqual([]);
  });
  it("TSWin com um único mês de pioneiro regular continua como antes", () => {
    const xml = `<PUBLIST><Active><Pub><fname>Ivo</fname><lname>Lima</lname><gender>Male</gender><bapdate>2020-01-01</bapdate><group>2</group>
      <Jan Year="2026"><Hours>1</Hours><BiSt.>0</BiSt.><Remark/><Pio/></Jan><Feb Year="2026"><Hours>50</Hours><BiSt.>1</BiSt.><Remark/><Pio>Reg</Pio></Feb></Pub></Active></PUBLIST>`;
    const now = A.fromTswinXml(xml, "a.xml").groups;
    const before = JSON.parse(readFileSync(new URL("./fixtures-tswin-regular.json", import.meta.url), "utf8")) as unknown;
    expect(JSON.parse(JSON.stringify(now))).toEqual(before);
  });
});

describe("Hourglass — irregulares, sem relatório e totais pelo mês trabalhado", () => {
  it("relatório com 0 minuto e sem estudos conta como mês sem pregar", () => {
    const r = A.fromCircuitJson(file([pub(1, "Julia"), pub(2, "Zeca")], [rep(1, 2026, 1, 1), rep(1, 2026, 2, 0), rep(1, 2026, 3, 0, null, 1), rep(1, 2026, 4, 1), rep(2, 2026, 2, 1)]), "h.json");
    expect(monthOf(r, "2026-01").participated).toBe(true);
    expect(monthOf(r, "2026-02").participated).toBe(false);
    expect(monthOf(r, "2026-03")).toMatchObject({ participated: true, studies: 1 });
    expect(A.monthlyTotals(cardsOf(r), { from: "2026-01", to: "2026-04" }).rows["2026-02"]!["pubIrregular"]).toBe(1);
  });
  it("publicador sem nenhum relatório entra com cartão em branco e aparece como inativo; quem não é publicador fica de fora", () => {
    const reps: Rep[] = [];
    for (let m = 1; m <= 12; m++) reps.push(rep(1, 2026, m, 1));
    const r = A.fromCircuitJson(file([pub(1, "Katia"), pub(2, "Lia"), pub(3, "Mia", "Unbaptized Publisher"), pub(4, "Nina", "StudentOnly"), { ...pub(5, "Olga"), status: null }], reps), "h.json");
    expect(r.people).toBe(3);
    const cards = cardsOf(r), lia = cards.filter((c) => c.firstname === "Lia");
    expect(lia.map((c) => c.serviceYear)).toEqual(["2025/2026", "2026/2027"]);
    expect(cards.find((c) => c.firstname === "Mia")!.status).toBe("Unbaptized Publisher");
    expect(cards.some((c) => c.firstname === "Nina" || c.firstname === "Olga")).toBe(false);
    const info = A.inactiveMap(cards, "2026-12", {});
    expect(info[lia[1]!.id!]!.inactive).toBe(true);
    expect(info[cards.find((c) => c.firstname === "Katia")!.id!]!.inactive).toBe(false);
    expect(r.issues.filter((i) => /Sem nenhum relatório/.test(i.why)).map((i) => i.name)).toEqual(["Lia Teste", "Mia Teste"]);
  });
  it("totais mensais saem pelo mês trabalhado, não pelo mês em que foi lançado, e batem com a soma dos cartões", () => {
    const late = (x: Rep): Rep => ({ ...x, submitted_month: "2026-04" });
    const reps = [late(rep(1, 2025, 11, 1, null, 2)), late(rep(2, 2025, 11, 1)), late(rep(3, 2025, 11, 1800, "Auxiliary")), late(rep(4, 2025, 11, 3000, "Regular", 3)), rep(1, 2026, 4, 1), rep(2, 2026, 4, 0)];
    const monthlyTotals = [{ month: "2025-11", pub: { count: 0 }, aux: { count: 0 }, reg: { count: 0 } }, { month: "2026-04", pub: { count: 4, studies: 2 }, aux: { count: 1, hours: 30 }, reg: { count: 1, hours: 50, studies: 3 } }];
    const r = A.fromCircuitJson(file([pub(1, "Pam"), pub(2, "Rita"), pub(3, "Sara"), pub(4, "Tina", "Regular Pioneer")], reps, { monthlyTotals }), "h.json");
    expect(r.totals["pub"]).toEqual({ "2025-11": { count: 2, studies: 2, hours: null, calc: true }, "2026-04": { count: 1, studies: 0, hours: null, calc: true } });
    expect(r.totals["aux"]).toEqual({ "2025-11": { count: 1, studies: 0, hours: 30, calc: true } });
    expect(r.totals["rp"]).toEqual({ "2025-11": { count: 1, studies: 3, hours: 50, calc: true } });
    const chk = A.totalsCheck(cardsOf(r), r.totals, { from: "2025-09", to: "2026-04" }, {});
    expect(chk.rows.length).toBeGreaterThan(0);
    expect(chk.rows.some((x) => x.bad)).toBe(false);
  });
  it("arquivo exportado pelo próprio Analisador volta igual", () => {
    const src = A.fromCircuitJson(file([pub(1, "Uma"), pub(2, "Vera", "Regular Pioneer", null)], [rep(1, 2026, 1, 60), rep(1, 2026, 2, 1800, "Auxiliary", 1), rep(2, 2026, 1, 3000, "Regular", 2), rep(2, 2026, 2, 3300, "Regular")]), "a.json");
    const first = cardsOf(src);
    const again = A.fromCircuitJson(S21.toCircuit(first, { name: "Teste", number: 1, country: "BR", today: new Date(2026, 5, 10), groupOf: (c: Card) => (c.area === "rp" ? "" : "Grupo 1") }), "a.json");
    const slim = (c: Card) => ({ n: c.firstname, y: c.serviceYear, s: c.status, m: c.months.filter((m) => m.participated).map((m) => [m.month, m.auxiliary, m.hours, m.studies]) });
    expect(cardsOf(again).map(slim).sort((a, b) => a.n.localeCompare(b.n))).toEqual(first.map(slim).sort((a, b) => a.n.localeCompare(b.n)));
    expect(again.issues).toEqual([]);
  });
});
