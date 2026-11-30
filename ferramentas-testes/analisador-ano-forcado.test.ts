import { describe, it, expect } from "vitest";
// @ts-ignore
import A from "../public/ferramentas/Analisador/analyzer.js";
describe("ano de serviço escolhido na importação", () => {
  it("move S-88/totais para o ano escolhido", () => {
    const r = A.shiftYearKeys({ "2025-09": 1, "2026-08": 2 }, 2027);
    expect(Object.keys(r).sort()).toEqual(["2026-09", "2027-08"]);
  });
  it("sem ano escolhido mantém as chaves", () => {
    expect(A.shiftYearKeys({ "2025-09": 1 }, null)).toEqual({ "2025-09": 1 });
  });
});
