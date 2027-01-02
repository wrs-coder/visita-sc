// Analisador: S-303 da última visita (leitura dos modelos, limites e envio para a Pauta). Dados fictícios.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAnalysisFile } from "../src/lib/elder-agenda/analysis-import";

type Visit = { number: string; dates: string; name: string; city: string; state: string; sc: string; circuit: string; body: string; form: string; links: { text: string; url: string }[] };
type Read = { special: string; ocr?: boolean; data: Visit } | null;
type Item = { text: string; x: number; y: number; w: number; h: number; word?: boolean };
const base = join(process.cwd(), "public/ferramentas");
const file = (f: string) => readFileSync(join(base, f), "utf8");
const scope: Record<string, unknown> = { console, Date, URL };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/s303-reader.js", "Analisador/pauta-export.js"]) runInContext(file(n), ctx);
const R = scope["AnalisadorS303"] as {
  MAX_BODY: number; clean(d: unknown): Visit | null; fromFields(f: Record<string, unknown>): Read; fromPage(p: unknown): Read; fromOcr(d: unknown): Read; otherCong(a: string, b: string): boolean;
};
const plainObj = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const TITLE = "RELATÓRIO SOBRE A VISITA DO SUPERINTENDENTE DE CIRCUITO À CONGREGAÇÃO";
const at = (text: string, x: number, y: number): Item => ({ text, x, y, w: text.length * 5, h: 10 });
/** Folha fictícia: rótulos e valores separados, como nos PDFs de texto. */
const sheet = (): Item[] => [
  at(TITLE, 100, 50),
  at("Número da congregação:", 20, 80), at("12345", 140, 78), at("Datas em que visitou:", 300, 80), at("1 a 6 de junho de 2026", 420, 78),
  at("Nome da congregação:", 20, 100), at("Cidade Nova", 140, 98), at("Cidade:", 300, 100), at("Lagoa,", 345, 98), at("Província ou estado:", 450, 100), at("XY", 560, 98),
  at("Superintendente de Circuito:", 20, 120), at("Nome Fictício", 170, 118), at("Número do circuito:", 300, 120), at("ABC-9", 400, 118),
  at("Descreva brevemente o espírito da congregação e que encorajamento ou conselhos foram dados:", 20, 145),
  at("Primeiro parágrafo com uma linha bem comprida que vai até a margem da folha para", 20, 165), at("continuar aqui embaixo.", 20, 179),
  at("Segundo parágrafo, separado por um espaço maior, também com uma linha comprida.", 20, 207),
  at("* ", 20, 221), at("Artigo oficial", 32, 221), at(" | nota", 102, 221),
  at("(Antes de terminar a visita à congregação no domingo, considere este relatório)", 20, 245),
  at("S-303-T 1/25", 20, 270),
];

describe("S-303: leitura dos modelos", () => {
  it("formulário oficial preenchido: quebra simples continua a frase, linha em branco separa parágrafo", () => {
    const r = R.fromFields({ "900_1_Text_SanSerif": "12345", "900_3_Text_SanSerif": "Central", "900_7_Text_SanSerif": "ABC-9", "900_8_Text_MultiLine_SanSerif": "Uma linha comprida que dobra\rna margem da folha.\r\rOutro parágrafo." });
    expect(r?.data).toMatchObject({ number: "12345", name: "Central", circuit: "ABC-9", body: "Uma linha comprida que dobra na margem da folha.\n\nOutro parágrafo." });
  });
  it("cartão S-21 de uma pessoa não é confundido com S-303", () => {
    expect(R.fromFields({ "900_1_Text_SanSerif": "Fulano", "900_8_CheckBox": true })).toBeNull();
    expect(R.fromPage({ items: [at("REGISTRO DE PUBLICADOR DE CONGREGAÇÃO", 10, 10)] })).toBeNull();
  });
  it("PDF de texto: cada valor vai para o seu campo, mesmo com 'Cidade' no nome da congregação", () => {
    const r = R.fromPage({ items: sheet(), links: [{ x1: 31, x2: 101, y1: 214, y2: 224, url: "https://www.jw.org/artigo" }, { x1: 31, x2: 101, y1: 214, y2: 224, url: "https://exemplo.com/x" }] });
    expect(plainObj(r?.data)).toEqual({ number: "12345", dates: "1 a 6 de junho de 2026", name: "Cidade Nova", city: "Lagoa", state: "XY", sc: "Nome Fictício", circuit: "ABC-9", form: "S-303-T 1/25",
      body: "Primeiro parágrafo com uma linha bem comprida que vai até a margem da folha para continuar aqui embaixo.\n\nSegundo parágrafo, separado por um espaço maior, também com uma linha comprida.\n* Artigo oficial | nota",
      links: [{ text: "Artigo oficial", url: "https://www.jw.org/artigo" }] });
  });
  it("modelo com campos no topo e texto fixo embaixo usa os dois", () => {
    const items = sheet().filter((t) => !["12345", "Cidade Nova"].includes(t.text));
    const d = R.fromPage({ items, fields: { AcroFormField_0: "777", AcroFormField_2: "Rio Claro" } })?.data;
    expect(d).toMatchObject({ number: "777", name: "Rio Claro" });
    expect(d?.body).toContain("Segundo parágrafo");
  });
  it("leitura por imagem vem marcada para conferência reforçada", () => {
    const words = sheet().flatMap((t) => { let x = t.x; return t.text.split(" ").filter(Boolean).map((w) => { const b = { text: w, bbox: { x0: x, x1: x + w.length * 5, y0: t.y - 5, y1: t.y + 5 } }; x += (w.length + 1) * 5; return b; }); });
    const r = R.fromOcr({ text: TITLE, words });
    expect(r?.ocr).toBe(true);
    expect(r?.data).toMatchObject({ number: "12345", name: "Cidade Nova", circuit: "ABC-9" });
  });
  it("avisa congregação diferente e aceita nome parcial", () => {
    expect(R.otherCong("Central", "Jardim")).toBe(true);
    expect(R.otherCong("Central", "Congregação Central")).toBe(false);
    expect(R.otherCong("Central", "")).toBe(false);
  });
});

describe("S-303: envio para a Pauta", () => {
  const visit = { number: "12345", dates: "1 a 6", name: "Central", city: "", state: "", sc: "Nome", circuit: "9", body: "Texto do relatório.", form: "S-303-T 1/25", links: [] };
  const PER = { from: "2026-03", to: "2026-08" };
  function exported(opts: Record<string, unknown>, visits: number, s303: unknown = visit) {
    const row = { key: "a", label: "A", values: [1, 2], first: 1, last: 2, steps: [null, 1], max: 2 };
    const host = { state: { congregation: "Central", cards: [], period: PER, recs: {}, s303 }, view: [], recKey: (s: string) => s, areaName: () => "", areas: () => [], summaryEntries: () => ({ entries: [], model: { r: { lists: {} } } }), a2Tile: () => ({ key: "a2", label: "A-2", value: "—" }), noteOf: () => "", num1: String, rpYear: () => null, hasTotals: () => false, hasS1: () => false,
      progressVisits: () => ({ visits: Array.from({ length: visits }, () => ({ from: PER.from, to: PER.to })), rows: visits > 1 ? [row] : [] }), pFmt: String, pPct: String, stepTrend: () => "", periodLabel: () => "6 meses", P_ICON: {}, P_LEGEND: "" };
    const make = scope["AnalisadorPauta"] as (h: unknown) => { pautaExport(o: unknown): unknown };
    return parseAnalysisFile(JSON.stringify(make(host).pautaExport(opts)));
  }
  it("entra como parte do Progresso das visitas só quando marcado", () => {
    const on = exported({ includeS303: true }, 2).sections.find((s) => s.key === "progress");
    expect(on?.pages.map((p) => p.label)).toEqual(["Resumo", "Gráficos", "Tabela", "S-303"]);
    const b = on?.pages[3]?.blocks[0];
    expect(b).toMatchObject({ t: "text", s303: visit });
    expect(b?.t === "text" && b.text).toContain("Texto do relatório.");
    expect(exported({}, 2).sections.find((s) => s.key === "progress")?.pages).toHaveLength(3);
  });
  it("sem comparação de visitas, vai sozinho num cartão próprio", () => {
    const s = exported({ includeS303: true }, 1).sections.find((x) => x.key === "progress");
    expect(s?.title).toBe("S-303 da última visita");
    expect(s?.pages.map((p) => p.label)).toEqual(["S-303"]);
  });
});

it("nenhuma parte das janelas de menu fica sem fundo", () => {
  const css = file("Analisador/style.css");
  expect(css).toMatch(/\.pautaopt\{[^}]*background:var\(--card\)/);
  expect(css).toMatch(/#considerationDlg \.considerationyears,#considerationDlg>p,#considerationDlg \.confirmbtns\{background:var\(--card\)\}/);
});
