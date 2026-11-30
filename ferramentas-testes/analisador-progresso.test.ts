import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type Month = { participated: boolean; studies: number | null; hours: number | null };
type Card = Record<string, unknown> & { id: string; area: string; status: string; appt: string; months: Month[] };
type Visit = { from: string; to: string; months: number; congregation: string; values: Record<string, number | null> };
type Row = { key: string; values: (number | null)[]; first: number | null; last: number | null; pct: number | null; trend: string; steps: (number | null)[] };

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("visitMetrics" in an ? an : g["Analisador"]) as {
  setToday: (d: string | null) => void;
  visitMetrics: (d: unknown) => Visit | null;
  compareVisits: (v: Visit[]) => { visits: Visit[]; rows: Row[] };
  pctChange: (a: number | null, b: number | null) => number | null;
  visitShort: (v: Visit) => string;
};

function card(id: string, name: string, shared: boolean, studies = 0): Card {
  const S = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_13_Text_C_SanSerif": "2025/2026" }, `${id}.pdf`);
  p.id = id; p.area = "g1";
  for (let i = 0; i < 6; i++) { p.months[i]!.participated = shared; p.months[i]!.studies = shared ? studies : null; }
  return p;
}
function visit(to: string, values: Record<string, number | null>): Visit {
  return { from: to, to, months: 6, congregation: "Central", values };
}

describe("Analisador: Progresso entre visitas", () => {
  it("calcula os números de uma análise salva, separando os inativos", () => {
    A.setToday("2026-03-15");
    const d = { app: "visitasc-analisador", period: { from: "2025-09", to: "2026-02" }, cards: [card("a", "Ana Souza", true, 2), card("b", "Bruno Lima", true, 0), card("c", "Carlos Melo", false)] };
    const m = A.visitMetrics(d)!;
    A.setToday(null);
    expect(m.values["pubs"]).toBe(2);
    expect(m.values["inactive"]).toBe(1);
    expect(m.values["studies"]).toBe(2);
    expect(m.values["reported"]).toBe(2);
    expect(m.values["we"]).toBeNull();
  });

  it("ordena as visitas pela data, mesmo importadas fora de ordem, e calcula a variação", () => {
    const c = A.compareVisits([visit("2026-02", { pubs: 12 }), visit("2025-02", { pubs: 10 })]);
    expect(c.visits.map(A.visitShort)).toEqual(["Fev/25", "Fev/26"]);
    const pubs = c.rows.find((r) => r.key === "pubs")!;
    expect(pubs.pct).toBe(20);
    expect(pubs.trend).toBe("good");
  });

  it("menos irregulares e inativos é bom (verde); mais é ruim (vermelho)", () => {
    const c = A.compareVisits([visit("2025-02", { irregular: 5, inactive: 2 }), visit("2026-02", { irregular: 2, inactive: 3 })]);
    expect(c.rows.find((r) => r.key === "irregular")!.trend).toBe("good");
    expect(c.rows.find((r) => r.key === "irregular")!.pct).toBe(-60);
    expect(c.rows.find((r) => r.key === "inactive")!.trend).toBe("bad");
  });

  it("aceita no máximo 6 visitas e mostra a variação passo a passo", () => {
    const vs = ["2021-02", "2022-02", "2023-02", "2024-02", "2025-02", "2026-02", "2026-08"].map((t, i) => visit(t, { pubs: 10 + i }));
    const c = A.compareVisits(vs);
    expect(c.visits).toHaveLength(6);
    expect(c.visits[0]!.to).toBe("2022-02");
    expect(c.rows[0]!.steps[1]).toBe(A.pctChange(11, 12));
  });

  it("sem base (zero) a porcentagem não é inventada", () => {
    expect(A.pctChange(0, 3)).toBeNull();
    expect(A.pctChange(0, 0)).toBe(0);
  });
});
