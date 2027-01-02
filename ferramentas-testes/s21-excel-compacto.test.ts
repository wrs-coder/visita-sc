import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as XLSX from "../public/ferramentas/S21_Export/xlsx.full.min.js";

const base = join(process.cwd(), "public/ferramentas");

type Sheet = Record<string, unknown>;
const scope: Record<string, unknown> = { console, Date, URL, XLSX, DOMException, Uint8Array, Int32Array };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "S21_Export/document-reader.js", "S21_Export/excel-compact-reader.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
type Month = { month: string; studies: number | null; hours: number | null; participated: boolean; auxiliary: boolean; comments: string };
type Row = { special?: string; data?: { kind: string; months: Record<string, { count: number | null; studies: number | null; hours: number | null }> }; firstname?: string; lastname?: string; serviceYear?: string; sex?: string; birth?: string; months?: Month[]; readIssues?: string[] };
type Box = { r: number; c: number; co?: number; ro?: number; checked: boolean };
const E = scope["S21Excel"] as { read(b: { wb: { SheetNames: string[]; Sheets: Record<string, Sheet> }; controls: Record<string, Box[]> }, f: string): Row[] };
const enc = (r: number, c: number) => (XLSX as unknown as { utils: { encode_cell(p: { r: number; c: number }): string } }).utils.encode_cell({ r, c });
const MESES = ["Setembro", "Outubro", "Novembro", "Dezembro", "Janeiro ", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto"];
function sheet() { const ws: Sheet = { "!ref": "A1:I80" }; return { ws, put: (r: number, c: number, v: unknown, t?: string) => { ws[enc(r, c)] = { v, t: t ?? (typeof v === "number" ? "n" : "s") }; } }; }
/** Cartão do modelo compacto a partir da linha h: colunas sem título, ano na célula, dois anos. */
function card(put: (r: number, c: number, v: unknown) => void, h: number, name: string, y1: string, y2: string) {
  put(h, 1, "Nome:"); put(h, 2, name); put(h + 1, 1, "Data de nascimento:"); put(h + 1, 2, "04/01/2012"); put(h + 1, 6, "\u00a0   Masculino"); put(h + 1, 7, "   Feminino");
  put(h + 2, 1, "Data de batismo:"); put(h + 3, 1, "  Ancião        Servo ministerial"); put(h + 4, 1, y1); put(h + 4, 6, "Observações");
  MESES.forEach((m, i) => put(h + 5 + i, 1, m)); put(h + 17, 4, "Total"); put(h + 17, 5, 0);
  put(h + 18, 1, y2); MESES.forEach((m, i) => put(h + 19 + i, 1, m));
}
const book = (ws: Sheet, boxes: Box[] = []) => ({ wb: { SheetNames: ["01"], Sheets: { "01": ws } }, controls: { "01": boxes } });

describe("planilha S-21 em modelo compacto (colunas sem título, ano na célula, dois anos por cartão)", () => {
  it("cada ano vira um cartão, lido pela posição; cartão sem nome é ignorado", () => {
    const { ws, put } = sheet();
    card(put, 2, "PESSOA DE TESTE", "Ano de serviço    2026      ", "Ano de serviço  2027  ");
    put(15, 3, 3); put(16, 3, " "); put(11, 6, "INICIO COMO PUBLICADORA"); put(21, 3, 2); put(21, 5, 30);
    card(put, 40, "", "Ano de serviço 2026", "Ano de serviço 2027");
    const boxes: Box[] = [{ r: 3, c: 7, ro: 0, checked: true }, { r: 3, c: 6, ro: 24, checked: true }, { r: 15, c: 2, checked: true }, { r: 21, c: 4, checked: true }];
    const rows = E.read(book(ws, boxes), "g1.xlsx");
    expect(rows.map((r) => r.serviceYear)).toEqual(["2025/2026", "2026/2027"]);
    expect(rows[0]).toMatchObject({ firstname: "PESSOA", lastname: "TESTE", sex: "Female", birth: "2012-01-04" });
    expect(rows[0]?.months?.[8]).toMatchObject({ month: "2026-05", studies: 3, participated: true, auxiliary: false });
    expect(rows[0]?.months?.[9]?.studies).toBeNull();
    expect(rows[0]?.months?.[4]?.comments).toBe("INICIO COMO PUBLICADORA");
    expect(rows[1]?.months?.[0]).toMatchObject({ month: "2026-09", studies: 2, hours: 30, auxiliary: true });
  });
  it("ano em branco ou repetido segue a ordem da folha e avisa para conferir", () => {
    const a = sheet(); card(a.put, 2, "ANO EM BRANCO", "Ano de serviço           ", "Ano de serviço 2027"); a.put(7, 3, 1);
    const b = sheet(); card(b.put, 2, "ANO REPETIDO", "Ano de serviço 2026", "Ano de serviço 2026"); b.put(21, 3, 2);
    const ra = E.read(book(a.ws), "a.xlsx"), rb = E.read(book(b.ws), "b.xlsx");
    expect(ra.map((r) => r.serviceYear)).toEqual(["2025/2026", "2026/2027"]);
    expect(ra[0]?.readIssues?.join(" ")).toContain("em branco");
    expect(rb.map((r) => r.serviceYear)).toEqual(["2025/2026", "2026/2027"]);
    expect(rb[1]?.readIssues?.join(" ")).toContain("repetido");
  });
  it("mantém a leitura antiga com colunas tituladas", () => {
    const ws: Sheet = { "!ref": "A1:AE24" };
    const put = (r: number, c: number, v: unknown) => { ws[enc(r, c)] = { v, t: typeof v === "number" ? "n" : "s" }; };
    put(2, 1, "Nome:"); put(2, 3, "Pessoa Antiga"); put(3, 6, "14/08/1990");
    put(7, 1, "Ano de serviço"); put(7, 5, "Participou no ministério"); put(7, 8, "Estudos bíblicos");
    put(7, 11, "Pioneiro auxiliar"); put(7, 14, "Horas"); put(7, 18, "Observações"); put(9, 1, "2025/2026");
    MESES.forEach((m, i) => put(10 + i, 1, m.trim())); put(10, 8, 3);
    const rows = E.read(book(ws, [{ r: 3, c: 25, checked: true }, { r: 10, c: 6, checked: true }]), "antigo.xlsx");
    expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({ firstname: "Pessoa", lastname: "Antiga", sex: "Female", birth: "1990-08-14" });
    expect(rows[0]?.months?.[0]).toMatchObject({ studies: 3, hours: null, participated: true });
    expect(rows[0]?.months?.[1]?.studies).toBeNull();
  });
  it("recusa totais, inclusive com cartões individuais na mesma folha", () => {
    for (const title of ["TOTAL GERAL DE PUBLICADORES", "TOTAL GERAL DE PIONEIROS AUXILIARES", "Pioneiros regulares e especiais"]) {
      const { ws, put } = sheet(); card(put, 2, title, "Ano de serviço 2026", "Ano de serviço 2027");
      card(put, 40, "PESSOA DE TESTE", "Ano de serviço 2026", "Ano de serviço 2027");
      expect(() => E.read(book(ws), "totais.xlsx")).toThrow("cartões individuais");
    }
  });
  it("S-88 não gera cartões individuais", () => {
    const { ws, put } = sheet(); put(2, 1, "Reunião de fim de semana"); put(3, 1, "Ano de Serviço: 2027");
    MESES.forEach((m, i) => put(4 + i, 1, m)); put(4, 2, 4); put(4, 3, 300);
    expect(E.read(book(ws), "S-88.xlsx")).toEqual([]);
  });
  it("a posição mantém pioneiro regular, ancião e horas na exportação Hourglass", () => {
    const { ws, put } = sheet(); card(put, 2, "PESSOA DE TESTE", "Ano de serviço 2026", "Ano de serviço 2027");
    put(7, 5, 50); put(21, 5, 60);
    const boxes: Box[] = [1, 2, 3, 4, 5].map((c, i) => ({ r: 5, c, checked: i === 0 || i === 2 }));
    const rows = E.read(book(ws, boxes), "modelo.xlsx");
    const S = scope["S21"] as { toRows(cards: Row[]): { contacts: unknown[][]; reports: unknown[][] } };
    const result = S.toRows(rows);
    expect(result.contacts).toHaveLength(2);
    expect(result.contacts[1]?.[16]).toBeNull();
    expect(result.contacts[1]?.[8]).toBe("Elder");
    expect(result.contacts[1]?.[18]).toBe("Regular Pioneer");
    expect(result.reports.find(r => r[1] === "2025-09-01")?.slice(2, 5)).toEqual([50, null, "Regular"]);
    expect(result.reports.find(r => r[1] === "2026-09-01")?.slice(2, 5)).toEqual([60, null, "Regular"]);
  });
  it("página e cópia sem internet carregam o leitor antes da aplicação", () => {
    const html = readFileSync(join(base, "S21_Export/index.html"), "utf8");
    const sw = readFileSync(join(base, "S21_Export/sw.js"), "utf8");
    expect(html.indexOf("excel-compact-reader.js?v=9")).toBeLessThan(html.indexOf("app.js?v=9"));
    expect(sw).toContain("s21-conversor-v10"); expect(sw).toContain("excel-compact-reader.js?v=9"); expect(sw).toContain("app.js?v=9");
    expect(readFileSync(join(base, "S21_Export/app.js"), "utf8")).toContain("excelSpecial: window.S21Excel.read");
  });
  it("PDFs e imagens continuam passando pela leitura anterior sem liberar totais", async () => {
    const app = readFileSync(join(base, "S21_Export/app.js"), "utf8");
    const calls: unknown[] = [];
    const reader = () => [];
    const local = createContext({ window: { S21Review: { read: (_file: unknown, options: unknown) => { calls.push(options); return []; } }, S21Excel: { read: reader } } });
    runInContext((app.match(/async function readPdf\(file\) \{[^\n]+\}/) ?? [])[0] ?? "", local);
    for (const name of ["individual.pdf", "totais.pdf", "imagem.png", "imagem.jpg", "cartao.xlsx"]) await runInContext('readPdf({ name: ' + JSON.stringify(name) + ' })', local);
    expect(calls.slice(0, 4)).toEqual([undefined, undefined, undefined, undefined]);
    expect(calls[4]).toEqual({ excelSpecial: reader });
  });
});
