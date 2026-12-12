import { createRequire } from "node:module";
import { afterEach, describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; hours: number | null };
type Card = Record<string, unknown> & { id: string; area: string; status: string; appt: string; months: Month[] };
type Period = { from: string; to: string };
type Sug = Period & { months: number; missing: number };
type Visit = Period & { months: number; values: Record<string, number | null> };

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("visitMetrics" in an ? an : g["Analisador"]) as {
  setToday: (d: Date | null) => void;
  suggestVisits: (c: Card[], p: Period, max?: number) => Sug[];
  checkVisitPeriod: (o: Period[], from: string, to: string) => string;
  visitMetrics: (d: unknown) => Visit | null;
};

/** Cartão de um ano de serviço; `shared` diz em quais dos 12 meses (set→ago) a pessoa pregou. */
function card(id: string, name: string, year: number, shared: (i: number) => boolean, appt = ""): Card {
  const S = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_13_Text_C_SanSerif": `${year - 1}/${year}` }, `${id}.pdf`);
  p.id = id; p.area = "g1"; if (appt) p.appt = appt;
  p.months.forEach((m, i) => { m.participated = shared(i); });
  return p;
}
const all = () => true;
const current = { from: "2026-06", to: "2026-11" };
afterEach(() => A.setToday(null));

describe("Progresso — períodos sugeridos pelos cartões", () => {
  it("anda para trás em blocos de 6 meses, sem sobreposição", () => {
    A.setToday(new Date(2026, 11, 12));
    const cards = [card("a25", "Ana Silva", 2025, all), card("a26", "Ana Silva", 2026, all), card("a27", "Ana Silva", 2027, (i) => i < 3)];
    const s = A.suggestVisits(cards, current);
    expect(s.slice(0, 3).map((x) => `${x.from}|${x.to}`)).toEqual(["2025-12|2026-05", "2025-06|2025-11", "2024-12|2025-05"]);
    expect(s.slice(0, 3).every((x) => x.months === 6 && x.missing === 0)).toBe(true);
    // set/2024 a nov/2024 só tem 3 de 6 meses → ainda vale (metade); antes disso não há nada.
    expect(s[3]).toMatchObject({ from: "2024-06", to: "2024-11", missing: 3 });
    expect(s).toHaveLength(4);
  });
  it("não sugere período com relatório em menos da metade dos meses", () => {
    A.setToday(new Date(2026, 11, 12));
    const cards = [card("a26", "Ana Silva", 2026, (i) => i >= 10), card("a27", "Ana Silva", 2027, (i) => i < 3)];
    // dez/2025 a mai/2026 não tem nenhum relatório.
    expect(A.suggestVisits(cards, current)).toEqual([]);
  });
  it("respeita o limite de visitas e período inválido", () => {
    A.setToday(new Date(2026, 11, 12));
    const cards = [2023, 2024, 2025, 2026, 2027].map((y) => card("a" + y, "Ana Silva", y, all));
    expect(A.suggestVisits(cards, current)).toHaveLength(5);
    expect(A.suggestVisits(cards, current, 2)).toHaveLength(2);
    expect(A.suggestVisits(cards, { from: "2026-11", to: "2026-06" })).toEqual([]);
  });
  it("recusa período invertido ou que encosta em outra visita", () => {
    const others = [current, { from: "2025-06", to: "2025-11" }];
    expect(A.checkVisitPeriod(others, "2025-12", "2026-05")).toBe("");
    expect(A.checkVisitPeriod(others, "2026-05", "2025-12")).toBe("order");
    expect(A.checkVisitPeriod(others, "2025-11", "2026-05")).toBe("overlap");
    expect(A.checkVisitPeriod(others, "2026-01", "2026-06")).toBe("overlap");
  });
  it("ajustar o período refaz os números e usa só os cartões daquela época", () => {
    A.setToday(new Date(2026, 11, 12));
    const cards = [
      card("a26", "Ana Silva", 2026, all), card("a27", "Ana Silva", 2027, all, "Elder"),
      card("b27", "Bia Souza", 2027, all)
    ];
    const now = A.visitMetrics({ cards, period: current });
    const before = A.visitMetrics({ cards, period: { from: "2025-12", to: "2026-05" }, past: true });
    expect(now?.values["pubs"]).toBe(2);
    expect(now?.values["elder"]).toBe(1);
    // Bia só tem cartão de 2027 e Ana ainda não era anciã no cartão de 2026.
    expect(before?.values["pubs"]).toBe(1);
    expect(before?.values["elder"]).toBe(0);
    expect(A.visitMetrics({ cards, period: { from: "2023-01", to: "2023-06" }, past: true })?.values["pubs"] ?? 0).toBe(0);
  });
  it("confirmações manuais não vazam para o período sugerido", () => {
    A.setToday(new Date(2026, 11, 12));
    const cards = [card("a26", "Ana Silva", 2026, all), card("a27", "Ana Silva", 2027, all)];
    const confirm = { a27: { irregular: true }, a26: { irregular: true } };
    const per = { from: "2025-12", to: "2026-05" };
    expect(A.visitMetrics({ cards, period: current, confirm })?.values["irregular"]).toBe(1);
    expect(A.visitMetrics({ cards, period: per, confirm, past: true })?.values["irregular"]).toBe(0);
  });
});
