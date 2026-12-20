// Pioneiros especiais/missionários (contam como pioneiros regulares, fora dos totais) e leitura de PDFs protegidos.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id: string; status: string; special: string; area: string; months: Month[] };
const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if (conv && "groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
type Totals = { months: string[]; rows: Record<string, Record<string, number>> };
const A = (an && "analyze" in an ? an : g["Analisador"]) as {
  isDoc: (x: unknown) => boolean;
  outOfTotals: (x: unknown) => boolean;
  monthlyTotals: (c: Card[], o: { from: string; to: string }) => Totals;
  analyze: (c: Card[], o: { from: string; to: string }) => { lists: Record<string, { name: string }[]> };
  rpSummary: (c: Card[], o: { from: string; to: string }) => { count: number; list: { name: string; detail: string }[] };
};
req("../public/ferramentas/S21_Export/document-reader.js");
const R = g["S21Reader"] as { annotationFields: (l: unknown[]) => Record<string, string | boolean>; isLocked: (e: unknown) => boolean };
const S21 = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };

function card(id: string, name: string, boxes: Record<string, boolean>): Card {
  const p = S21.fromFields({ "900_1_Text_SanSerif": name, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", ...boxes }, "x.pdf");
  p.id = id; p.area = "rp";
  p.months.forEach((m) => { m.participated = true; m.hours = 100; m.studies = 2; });
  return p;
}
const per = { from: "2025-09", to: "2026-08" };
const sum = (t: Totals, k: string) => t.months.reduce((n, m) => n + (t.rows[m]?.[k] ?? 0), 0);

describe("Analisador — pioneiros especiais e missionários", () => {
  const rp = card("a", "Ana Regular", { "900_10_CheckBox": true });
  const sp = card("b", "Beto Especial", { "900_11_CheckBox": true });
  const fm = card("c", "Caio Missionario", { "900_12_CheckBox": true });

  it("cartão marcado como especial ou missionário é pessoa, nunca documento de totais", () => {
    expect([sp.special, fm.special]).toEqual(["sp", "fm"]);
    expect([A.isDoc(sp), A.isDoc(fm), A.isDoc({ special: "totals" }), A.isDoc({ special: "s88" })]).toEqual([false, false, true, true]);
  });
  it("contam e aparecem entre os pioneiros regulares", () => {
    const r = A.rpSummary([rp, sp, fm], per);
    expect(r.count).toBe(3);
    expect(r.list.find((x) => x.name === "Beto Especial")?.detail).toContain("Pioneiro especial");
    expect(r.list.find((x) => x.name === "Caio Missionario")?.detail).toContain("Missionário");
  });
  it("os números dos seus S-21 ficam fora dos totais e das listas calculadas", () => {
    const only = A.monthlyTotals([rp], per), all = A.monthlyTotals([rp, sp, fm], per);
    expect(only.months).toHaveLength(12);
    for (const k of ["rpReported", "rpHours", "rpStudies", "studies"]) expect(sum(all, k)).toBe(sum(only, k));
    expect(sum(all, "rpHours")).toBe(1200);
    expect(A.analyze([rp, sp, fm], per).lists["studies"]?.map((x) => x.name)).toEqual(["Ana Regular"]);
  });
});

describe("leitura de PDF S-21 protegido", () => {
  it("reconhece o erro de arquivo protegido do leitor de formulário", () => {
    expect(R.isLocked(new Error("Input document to `PDFDocument.load` is encrypted."))).toBe(true);
    expect(R.isLocked(new Error("Failed to parse PDF"))).toBe(false);
  });
  it("lê texto e caixas dos campos decifrados", () => {
    const f = R.annotationFields([
      { fieldName: "900_1_Text_SanSerif", fieldType: "Tx", fieldValue: "Maria Silva" },
      { fieldName: "900_3_CheckBox", fieldType: "Btn", checkBox: true, fieldValue: "Off", exportValue: "Yes" },
      { fieldName: "900_4_CheckBox", fieldType: "Btn", checkBox: true, fieldValue: "Yes", exportValue: "Yes" },
      { fieldName: "902_20_Text_C_SanSerif", fieldType: "Tx", fieldValue: null },
      { subtype: "Link" },
    ]);
    expect(f).toEqual({ "900_1_Text_SanSerif": "Maria Silva", "900_3_CheckBox": false, "900_4_CheckBox": true, "902_20_Text_C_SanSerif": "" });
  });
  it("o leitor não recusa mais o arquivo protegido e pede senha só quando o arquivo exige", () => {
    const src = readFileSync(join(process.cwd(), "public/ferramentas/S21_Export/document-reader.js"), "utf8");
    expect(src).toContain("lockedFieldPages(buffer, file.name, opts)");
    expect(src).toContain("loading.onPassword");
  });
});
