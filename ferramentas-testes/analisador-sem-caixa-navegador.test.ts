import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
const app = readFileSync("public/ferramentas/Analisador/app.js", "utf8");
describe("Analisador: caixas próprias e decisões reversíveis", () => {
  it("não usa confirm/prompt/alert do navegador", () => {
    expect(app).not.toMatch(/(^|[^\w.])(window\.)?(confirm|prompt|alert)\s*\(/m);
  });
  it("decisões têm Desfazer", () => {
    expect(app).toContain("function undoDecision");
    expect(app).toContain("data-undo");
  });
  it("topo ignora rolagem logo após recolher/abrir (evita piscar)", () => {
    expect(app).toContain("lockUntil");
  });
});
