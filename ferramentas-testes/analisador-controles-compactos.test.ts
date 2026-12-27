import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
const base = "public/ferramentas/";
const scope: Record<string, unknown> = { console, Date };
const ctx = createContext(scope);
for (const file of ["S21_Export/converter.js", "Analisador/analyzer.js"]) runInContext(readFileSync(base + file, "utf8"), ctx);
runInContext("var A = Analisador;", ctx);
const source = readFileSync(base + "Analisador/app.js", "utf8");
function load(name: string) {
  const start = source.indexOf("  function " + name + "(");
  const end = source.indexOf("\n  }", start) + 4;
  if (start < 0 || end < 4) throw new Error("Função ausente: " + name);
  runInContext(source.slice(start, end), ctx);
}
// confirmChoice é uma função de uma linha.
runInContext(source.split("\n").filter((line) => line.startsWith("  function confirmChoice(")).join("\n"), ctx);
for (const name of ["considerationCards", "applyConsiderationSelection"]) {
  if (name === "considerationCards") runInContext(source.split("\n").filter((line) => line.startsWith("  function considerationCards(")).join("\n"), ctx);
  else load(name);
}
type Card = { id: string; status: string; serviceYear: string; considerationYear?: number; months: unknown[] };
const choose = scope["confirmChoice"] as (v: boolean | undefined, automatic: boolean) => string;
const apply = scope["applyConsiderationSelection"] as (cards: Card[], ids: string[]) => void;
const card = (year: number, status = "Regular Pioneer"): Card => ({ id: "p" + year, status, serviceYear: `${year - 1}/${year}`, months: [{ hours: 40 }] });
describe("Controles compactos preservam as regras S-21", () => {
  it.each([true, false])("seleciona Sim/Não pelo automático sem criar confirmação (%s)", (automatic) => {
    const entry: Record<string, boolean> = {};
    expect(choose(entry["irregular"], automatic)).toBe(automatic ? "1" : "0");
    expect(entry).toEqual({});
  });
  it("prioriza a escolha manual, inclusive Não, sobre o cálculo", () => {
    expect(choose(true, false)).toBe("1");
    expect(choose(false, true)).toBe("0");
  });
  it("aplica um ano ou ambos e desmarca apenas os anos não selecionados", () => {
    const a = card(2026), b = card(2027), cards = [a, b];
    apply(cards, [a.id]); expect(a.considerationYear).toBe(2026); expect(b.considerationYear).toBeUndefined();
    apply(cards, [a.id, b.id]); expect([a.considerationYear, b.considerationYear]).toEqual([2026, 2027]);
    apply(cards, [b.id]); expect(a.considerationYear).toBeUndefined(); expect(b.considerationYear).toBe(2027);
  });
  it("preserva meses e outros campos, ignora ano inexistente e não marca publicador comum", () => {
    const a = card(2026), b = card(2027, "Baptized Publisher"), before = JSON.stringify([a.months, b]);
    apply([a, b], [a.id, b.id, "inexistente"]);
    expect(a.considerationYear).toBe(2026); expect(b.considerationYear).toBeUndefined();
    expect(JSON.stringify([a.months, b])).toBe(before);
  });
});
