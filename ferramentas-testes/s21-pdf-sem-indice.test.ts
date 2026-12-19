// PDFs regravados por outros programas trazem os campos só nas anotações da folha (índice do formulário vazio).
import { createRequire } from "node:module";
import * as PDFLib from "pdf-lib";
import { describe, expect, it } from "vitest";

const loaded = createRequire(import.meta.url)("../public/ferramentas/S21_Export/converter.js") as unknown;
const S21 = ((loaded && typeof loaded === "object" && "readFields" in loaded ? loaded : (globalThis as Record<string, unknown>)["S21"]) as {
  readFields: (doc: PDFLib.PDFDocument, lib: typeof PDFLib) => Record<string, string | boolean>;
  fromFields: (f: Record<string, unknown>, file?: string) => { firstname: string; lastname: string; sex: string; serviceYear: string; months: Array<{ month: string; participated: boolean; studies: number | null }> };
});

async function cardPdf(emptyIndex: boolean) {
  const doc = await PDFLib.PDFDocument.create();
  const page = doc.addPage([600, 800]);
  const form = doc.getForm();
  const text = (name: string, value: string, y: number) => {
    const f = form.createTextField(name);
    f.setText(value);
    f.addToPage(page, { x: 20, y, width: 200, height: 16 });
  };
  const box = (name: string, on: boolean, y: number) => {
    const f = form.createCheckBox(name);
    if (on) f.check();
    f.addToPage(page, { x: 300, y, width: 12, height: 12 });
  };
  text("900_1_Text_SanSerif", "Abílio Boa Ventura Sawimbo", 760);
  text("900_2_Text_SanSerif", "10 de Maio de 2005", 740);
  text("900_13_Text_C_SanSerif", "2027", 720);
  box("900_3_CheckBox", true, 760);
  box("900_4_CheckBox", false, 740);
  box("901_20_CheckBox", true, 700);
  box("901_21_CheckBox", false, 680);
  text("902_20_Text_C_SanSerif", "2", 700);
  if (emptyIndex) form.acroForm.dict.set(PDFLib.PDFName.of("Fields"), doc.context.obj([]));
  return PDFLib.PDFDocument.load(await doc.save({ updateFieldAppearances: false }));
}

describe("leitura do S-21 com o índice do formulário vazio", () => {
  it("lê os campos direto na folha", async () => {
    const doc = await cardPdf(true);
    expect(doc.getForm().getFields()).toHaveLength(0);
    const f = S21.readFields(doc, PDFLib);
    expect(f["900_1_Text_SanSerif"]).toBe("Abílio Boa Ventura Sawimbo");
    expect(f["900_2_Text_SanSerif"]).toBe("10 de Maio de 2005");
    expect(f["900_3_CheckBox"]).toBe(true);
    expect(f["900_4_CheckBox"]).toBe(false);
    expect(f["901_21_CheckBox"]).toBe(false);
    const p = S21.fromFields(f, "cartao.pdf");
    expect(p.firstname).toBe("Abílio");
    expect(p.lastname).toBe("Sawimbo");
    expect(p.sex).toBe("Male");
    expect(p.serviceYear).toBe("2027");
    expect(p.months[0]).toMatchObject({ month: "2026-09", participated: true, studies: 2 });
    expect(p.months[1]?.participated).toBe(false);
  });

  it("o cartão comum continua lido igual", async () => {
    const normal = S21.readFields(await cardPdf(false), PDFLib);
    const semIndice = S21.readFields(await cardPdf(true), PDFLib);
    expect(semIndice).toEqual(normal);
  });

  it("PDF sem nenhum campo continua recusado", async () => {
    const doc = await PDFLib.PDFDocument.create();
    doc.addPage();
    expect("900_1_Text_SanSerif" in S21.readFields(await PDFLib.PDFDocument.load(await doc.save()), PDFLib)).toBe(false);
  });
});
