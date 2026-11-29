// Analisador: "Assistência às reuniões (S-88)" e "Conferência dos totais" só na aba Geral.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const D = join(process.cwd(), "public", "ferramentas", "Analisador");

describe("Analisador: assistência e conferência só no Geral", () => {
  it("o atributo hidden esconde mesmo quando a classe tem regra de display", () => {
    const css = readFileSync(join(D, "style.css"), "utf8");
    expect(css).toMatch(/\[hidden\]\s*\{\s*display:\s*none\s*!important\s*\}/);
  });
  it("as duas caixas só são calculadas quando a aba ativa é Geral", () => {
    const js = readFileSync(join(D, "app.js"), "utf8");
    const fn = js.slice(js.indexOf("function renderExtras"), js.indexOf("function rpYear"));
    expect(fn.length).toBeGreaterThan(100);
    expect(fn).toContain('var geral = state.active === "all"');
    expect(fn).toContain('$("attBox").hidden');
    expect(fn).toContain('$("checkBox").hidden');
  });
});
