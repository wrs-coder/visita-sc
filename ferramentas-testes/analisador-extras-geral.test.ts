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
    const js = readFileSync(join(D, "docs.js"), "utf8");
    const fn = js.slice(js.indexOf("function renderExtras"), js.indexOf("function checkNow"));
    expect(fn.length).toBeGreaterThan(100);
    expect(fn).toContain('var geral = host.state.active === "all"');
    expect(fn).toContain('$("attBox").hidden');
    expect(fn).toContain('$("checkBox").hidden');
  });
});

describe("Analisador: cards do Geral sempre visíveis e topo novo", () => {
  const js = readFileSync(join(D, "app.js"), "utf8");
  const html = readFileSync(join(D, "index.html"), "utf8");
  it("S-88 e Conferência aparecem no Geral mesmo sem dados importados", () => {
    const docs = readFileSync(join(D, "docs.js"), "utf8");
    const fn = docs.slice(docs.indexOf("function renderExtras"), docs.indexOf("function checkNow"));
    expect(fn).toContain('$("attBox").hidden = host.state.active !== "all"');
    expect(fn).toContain('$("checkBox").hidden = host.state.active !== "all"');
    expect(fn).toContain("Nenhum S-88 importado");
    expect(html.indexOf('id="totalsBox"')).toBeLessThan(html.indexOf('id="attBox"'));
    expect(html.indexOf('id="attBox"')).toBeLessThan(html.indexOf('id="checkBox"'));
  });
  it("abrir/atualizar a página (F5) recalcula", () => {
    const boot = js.slice(js.indexOf("(async function boot"));
    expect(boot).toMatch(/fixPeriod\(\); recalc\(\);/);
  });
  it("De/Até só aparecem com 'Outro'", () => {
    expect(js).toContain('$("range").hidden = !ys.length || state.preset !== "custom"');
  });
  it("botões antigos continuam existindo dentro dos menus e sem confirm nativo", () => {
    for (const id of ["importFolder", "importData", "open", "save", "circuitJson", "pdf", "groupsPdf", "recalc", "clear", "pautaOut"]) expect(html).toContain(`id="${id}"`);
    expect(js).not.toContain('confirm("Limpar grupos');
    expect(js).toContain("askConfirm(");
  });
});
