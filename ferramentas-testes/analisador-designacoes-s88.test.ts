// Analisador: potenciais designações (PR, servo, ancião), S-21 de totais e S-88 — valores dos cartões reais enviados.
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import fx from "./fixtures-totais-s88.json";

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if (conv && "groupPeople" in conv) g["S21"] = conv;
const S = (conv && "fromFields" in conv ? conv : g["S21"]) as { fromFields: (f: unknown, n: string) => Card };
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A = (an && "designations" in an ? an : g["Analisador"]) as any;
type M = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = { id: string; firstname: string; middlename?: string; lastname: string; status: string; area: string; sex: string; birth: string; baptism: string; appt: string; serviceYear: string; months: M[] };
const F = fx as Record<string, Record<string, unknown>>;

const mk = (id: string, name: string, o: Partial<Card> = {}, m: Partial<M> = {}): Card => ({
  id, firstname: name, lastname: "Silva", status: "Baptized Publisher", area: "g1", sex: "Male", birth: "1990-01-01", baptism: "2010-01-01", appt: "", serviceYear: "2025-2026",
  months: Array.from({ length: 12 }, (_, i) => ({ month: (i < 4 ? "2025-" + String(9 + i).padStart(2, "0") : "2026-" + String(i - 3).padStart(2, "0")), participated: true, studies: 1, auxiliary: false, hours: null, comments: "", ...m })),
  ...o,
});
const opts = { from: "2026-03", to: "2026-08", studyRule: "last" };
A.setToday("2026-11-15");

describe("S-21 de totais", () => {
  it("P. Auxiliar set/2025: 18 relataram, 423 h, 34 estudos", () => {
    const t = A.totalsFromCard(S.fromFields(F["P.AUXILIAR_2025-2026"], "x.pdf"));
    expect(t.kind).toBe("aux");
    expect(t.months["2025-09"]).toMatchObject({ count: 18, studies: 34, hours: 423 });
  });
  it("Publicadores out/2026: 101 relataram, 73 estudos, sem horas", () => {
    const t = A.totalsFromCard(S.fromFields(F["PUBLICADORES_2026_-2027"], "x.pdf"));
    expect(t.kind).toBe("pub");
    expect(t.months["2026-10"]).toMatchObject({ count: 101, studies: 73, hours: null });
  });
  it("cartão de pessoa não é cartão de totais", () => { expect(A.totalsFromCard(mk("1", "Ana"))).toBeNull(); });
  it("conferência mostra diferença entre cartão e soma", () => {
    const cards = [mk("1", "Ana"), mk("2", "Bia")];
    const r = A.totalsCheck(cards, { pub: { "2026-08": { count: 3, studies: 2, hours: null } } }, opts);
    const rep = r.rows.find((x: { label: string }) => x.label === "Publicadores relataram");
    expect(rep).toMatchObject({ card: 3, sum: 2, diff: -1 });
    expect(r.rows.find((x: { label: string }) => x.label === "Publicadores · estudos").diff).toBe(0);
  });
});

describe("S-88", () => {
  it("quadro de cima = fim de semana, de baixo = meio de semana (set/2026)", () => {
    expect(A.isS88(F["S-88_REGISTO_DE_ASSISTENCIA_2026_-2027"])).toBe(true);
    const s = A.parseS88(F["S-88_REGISTO_DE_ASSISTENCIA_2026_-2027"]);
    expect(s["2026-09"].we).toEqual({ meetings: 3, total: 629, average: 210 });
    expect(s["2026-09"].mw.average).toBe(195);
    expect(s["2026-10"].we.average).toBe(182);
  });
  it("média do período ignora meses sem dado", () => {
    const a = A.attendance({ "2026-09": { we: { average: 210 } }, "2026-10": { we: { average: 182 } } }, [], { from: "2026-08", to: "2026-10" });
    expect(a.avg.we).toBe(196);
    expect(a.rows[0].we).toBeNull();
  });
});

describe("Potenciais servos ministeriais e anciãos", () => {
  it("regras fixas do servo: batizado, 18+, masculino, sem designação", () => {
    const cards = [mk("1", "Ana", { sex: "Female" }), mk("2", "Bruno"), mk("3", "Caio", { birth: "2012-01-01" }), mk("4", "Davi", { appt: "MS" }), mk("5", "Edu", { baptism: "", status: "Unbaptized Publisher" })];
    expect(A.designations(cards, {}, null, {}, opts).ms.map((x: { name: string }) => x.name)).toEqual(["Bruno Silva"]);
  });
  it("sem data de nascimento não é excluído: vem marcado", () => {
    const r = A.designations([mk("1", "Bruno", { birth: "" })], {}, null, {}, opts).ms;
    expect(r[0].flags).toContain("sem data de nascimento");
  });
  it("filtro de idade máxima exclui quem passa", () => {
    expect(A.designations([mk("1", "Bruno")], {}, { ms: { ageMax: "30" } }, {}, opts).ms.length).toBe(0);
  });
  it("filtro P.A. 6 meses exige mês como auxiliar", () => {
    expect(A.designations([mk("1", "Bruno")], {}, { ms: { aux: "6" } }, {}, opts).ms.length).toBe(0);
    expect(A.designations([mk("1", "Bruno", {}, { auxiliary: true })], {}, { ms: { aux: "6" } }, {}, opts).ms.length).toBe(1);
  });
  it("filtro dirige estudos usa a regra escolhida", () => {
    expect(A.designations([mk("1", "Bruno", {}, { studies: 0 })], {}, { ms: { studies: true } }, {}, opts).ms.length).toBe(0);
  });
  it("ancião: só servo ministerial masculino", () => {
    const cards = [mk("1", "Bruno", { appt: "MS" }), mk("2", "Caio", { appt: "Elder" }), mk("3", "Davi")];
    expect(A.designations(cards, {}, null, {}, opts).el.map((x: { name: string }) => x.name)).toEqual(["Bruno Silva"]);
  });
  it("inativo e ignorado não aparecem", () => {
    expect(A.designations([mk("1", "Bruno")], { "1": { inactive: true } }, null, {}, opts).ms.length).toBe(0);
    expect(A.designations([mk("1", "Bruno")], {}, null, { ms: { "bruno silva": "ign" } }, opts).ms.length).toBe(0);
  });
  it("PR: filtro de anos de batismo", () => {
    const c = mk("1", "Ana", { sex: "Female" }, { hours: 40 });
    expect(A.designations([c], {}, null, {}, opts).pr.length).toBe(1);
    expect(A.designations([c], {}, { pr: { bapMax: "5" } }, {}, opts).pr.length).toBe(0);
  });
});

describe("S-88: a reunião de cada quadro vem do título impresso", () => {
  const fields = [1, 2, 3, 4].map((q) => ({ page: 1, name: "Service Year_" + q, y: q <= 2 ? 737 : 388 }));
  const layout = (top: string[], bottom: string[]) => ({
    fields,
    texts: [
      ...top.map((str, i) => ({ page: 1, str, x: 21 + i * 40, y: 757 })),
      ...bottom.map((str, i) => ({ page: 1, str, x: 21 + i * 40, y: 408 })),
      { page: 1, str: "Ano de serviço Quantidade de reuniões Assistência total Assistência média por semana Ano de serviço", x: 20, y: 724 },
    ],
  });
  const f = { "Service Year_1": "2027", "1-Meeting_1": "4", "1-Attendance_1": "400", "Service Year_3": "2027", "3-Meeting_1": "4", "3-Attendance_1": "800" };

  it("modelo com fim de semana em cima", () => {
    const sides = A.s88Sides(layout(["Reunião de fim de semana"], ["Reunião de semana"]));
    expect(sides).toEqual({ 1: "we", 2: "we", 3: "mw", 4: "mw" });
    const s = A.parseS88(f, sides);
    expect(s["2026-09"].we.average).toBe(100);
    expect(s["2026-09"].mw.average).toBe(200);
  });
  it("modelo com meio de semana em cima: os dados não se invertem", () => {
    const sides = A.s88Sides(layout(["Reuni", "˜ao do meio de semana"], ["Reunião do fim de semana"]));
    expect(sides).toEqual({ 1: "mw", 2: "mw", 3: "we", 4: "we" });
    const s = A.parseS88(f, sides);
    expect(s["2026-09"].mw.average).toBe(100);
    expect(s["2026-09"].we.average).toBe(200);
  });
  it("título ilegível ou repetido mantém o padrão anterior", () => {
    expect(A.s88Sides(null)).toBeNull();
    expect(A.s88Sides(layout(["Registro"], ["Assistência"]))).toBeNull();
    expect(A.s88Sides(layout(["Reunião do fim de semana"], ["Reunião do fim de semana"]))).toBeNull();
    expect(A.parseS88(f, null)["2026-09"].we.average).toBe(100);
  });
});
