import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const req = createRequire(import.meta.url);
const mod = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const g = globalThis as Record<string, unknown>;
const A = ("inPeriod" in mod ? mod : g["Analisador"]) as {
  inPeriod: (month: string, period: { from: string; to: string }) => boolean;
};

describe("destaque do período avaliado", () => {
  const period = { from: "2026-05", to: "2026-10" };

  it("inclui o primeiro e o último mês escolhidos", () => {
    expect(A.inPeriod("2026-05", period)).toBe(true);
    expect(A.inPeriod("2026-10", period)).toBe(true);
  });

  it("destaca todos os meses entre as duas pontas", () => {
    expect(A.inPeriod("2026-06", period)).toBe(true);
    expect(A.inPeriod("2026-09", period)).toBe(true);
  });

  it("não destaca os meses anteriores nem posteriores, sem apagá-los", () => {
    expect(A.inPeriod("2026-04", period)).toBe(false);
    expect(A.inPeriod("2025-11", period)).toBe(false);
    expect(A.inPeriod("2026-11", period)).toBe(false);
  });

  it("atravessa a virada do ano de serviço", () => {
    const crossing = { from: "2025-11", to: "2026-04" };
    expect(A.inPeriod("2025-12", crossing)).toBe(true);
    expect(A.inPeriod("2026-01", crossing)).toBe(true);
    expect(A.inPeriod("2025-10", crossing)).toBe(false);
    expect(A.inPeriod("2026-05", crossing)).toBe(false);
  });

  it("sem período válido, nenhum mês existente perde destaque", () => {
    expect(A.inPeriod("2026-05", { from: "", to: "" })).toBe(true);
  });
});
