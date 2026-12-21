import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as XLSX from "../public/ferramentas/S21_Export/xlsx.full.min.js";

const base = join(process.cwd(), "public/ferramentas");
const D = join(base, "Analisador");
const read = (f: string) => readFileSync(join(D, f), "utf8");

describe("Analisador: uma só versão em todos os arquivos", () => {
  const html = read("index.html"), sw = read("sw.js");
  const build = Number((/var BUILD=(\d+)/.exec(html) ?? [])[1]);
  it("página, funções, aparência, cópia guardada e número publicado concordam", () => {
    expect(build).toBeGreaterThan(40);
    expect(Number((/const BUILD = (\d+)/.exec(sw) ?? [])[1])).toBe(build);
    expect(Number((/window\.ANALISADOR_BUILD = (\d+)/.exec(read("app.js")) ?? [])[1])).toBe(build);
    expect(Number((/api\.BUILD = (\d+)/.exec(read("analyzer.js")) ?? [])[1])).toBe(build);
    expect(Number((/--an-build:(\d+)/.exec(read("style.css")) ?? [])[1])).toBe(build);
    expect(JSON.parse(read("version.json"))).toEqual({ build });
  });
  it("todo arquivo do Analisador na página usa o número da versão, e a cópia guardada tem exatamente os mesmos endereços", () => {
    const refs = [...html.matchAll(/(?:src|href)="(\/ferramentas\/[^"]+\.(?:js|css)(?:\?v=\d+)?)"/g)].map((m) => m[1] ?? "");
    expect(refs.length).toBeGreaterThan(8);
    const cached = [...sw.matchAll(/^\s+"(\/[^"]+)",$/gm)].map((m) => m[1] ?? "");
    for (const r of refs) {
      if (r.startsWith("/ferramentas/Analisador/")) expect(r.endsWith("?v=" + build), r).toBe(true);
      expect(cached, r).toContain(r);
    }
    expect(cached).not.toContain("/ferramentas/Analisador/version.json");
  });
  it("a cópia guardada só entrega a versão exata; outra cópia é reserva sem rede", () => {
    expect(sw).toContain("await c.match(key)");
    expect(sw.indexOf("await c.match(key)")).toBeLessThan(sw.indexOf("ignoreSearch: true })", sw.indexOf("PATHS.includes")));
  });
  it("o aviso atrasado de janela fechada não cancela a etapa seguinte da importação", () => {
    expect(read("app.js")).toContain('if ($("sheet").open) return; clearInterval(dropTimer); dropStopCam(); finishClosedLink(); cancelStaged();');
  });
});

type Sheet = Record<string, unknown>;
const scope: Record<string, unknown> = { console, Date, URL, XLSX, DOMException, Uint8Array, Int32Array };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "S21_Export/document-reader.js", "Analisador/excel-special-reader.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
type Month = { month: string; studies: number | null; hours: number | null; participated: boolean; auxiliary: boolean; comments: string };
type Row = { special?: string; data?: { kind: string; months: Record<string, { count: number | null; studies: number | null; hours: number | null }> }; firstname?: string; lastname?: string; serviceYear?: string; sex?: string; birth?: string; months?: Month[]; readIssues?: string[] };
type Box = { r: number; c: number; co?: number; ro?: number; checked: boolean };
const E = scope["AnalisadorExcel"] as { read(b: { wb: { SheetNames: string[]; Sheets: Record<string, Sheet> }; controls: Record<string, Box[]> }, f: string): Row[]; attendance(b: unknown): Record<string, Record<string, { meetings: number | null; total: number | null; average: number | null }>> };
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
  it("TOTAL GERAL DE … vira totais dos dois anos, nunca pessoa; número sozinho em Observações é quantos relataram", () => {
    const { ws, put } = sheet(); card(put, 3, "TOTAL GERAL DE PIONEIROS AUXILIARES", "Ano de serviço   2026 ", "Ano de serviço 2027");
    put(8, 3, 7); put(8, 5, 78); put(8, 6, "4 PIONEIROS AUXILIARES"); put(22, 3, 2); put(22, 5, 30); put(22, 6, 1);
    const rows = E.read(book(ws), "AUXILIARes.xlsx");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ special: "totals", data: { kind: "aux" } });
    expect(rows[0]?.data?.months["2025-09"]).toMatchObject({ count: 4, studies: 7, hours: 78 });
    expect(rows[0]?.data?.months["2026-09"]).toMatchObject({ count: 1, studies: 2, hours: 30 });
    expect(Object.keys(rows[0]?.data?.months ?? {})).toHaveLength(2);
  });
  it("assistência com o ano no cabeçalho, dois anos lado a lado e erro de fórmula em branco", () => {
    const { ws, put } = sheet();
    for (const [r, title] of [[2, "\nReunião de fim de semana"], [17, "\nReunião de semana"]] as const) {
      put(r, 1, title);
      for (const [c, y] of [[1, 2027], [5, 2028]] as const) { put(r + 1, c, "Ano de Serviço: " + y + "\n"); put(r + 1, c + 1, "Número de\n Reuniões"); put(r + 1, c + 2, "Assistência\n Total"); put(r + 1, c + 3, "Assistência\n Média\nPor Semana"); MESES.forEach((m, i) => { put(r + 2 + i, c, i === 6 ? "Marco\n¸" : m); put(r + 2 + i, c + 3, 7, "e"); }); }
    }
    put(4, 2, 4); put(4, 3, 300); put(4, 4, 75); put(19, 2, 3); put(19, 3, 211); put(19, 4, 70.33); put(10, 2, 4); put(10, 3, 280); put(10, 4, 70);
    const att = E.attendance(book(ws));
    expect(att["2026-09"]).toEqual({ we: { meetings: 4, total: 300, average: 75 }, mw: { meetings: 3, total: 211, average: 70.33 } });
    expect(att["2027-03"]?.we).toEqual({ meetings: 4, total: 280, average: 70 });
    expect(Object.keys(att)).toEqual(["2026-09", "2027-03"]);
  });
});
