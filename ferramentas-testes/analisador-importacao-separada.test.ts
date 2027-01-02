// Analisador: a importação (leitura + conferência) fica em arquivo próprio e só prepara; quem aplica é o principal.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Card = Record<string, unknown> & { id: string; area: string; special?: string; months: Record<string, unknown>[] };
type Stage = { cards: { p: Card; area: string }[]; specials: unknown[]; bad: { name: string; why: string }[] };
type Job = { st: Stage; items: { kind: string; card: Card; area: string; use: boolean }[] };
type Api = {
  cardKey: (p: Card) => string; newStage: () => Stage; pendingObs: (t: unknown) => number;
  stageFiles: (files: unknown[], area: string, inactive: boolean, st: Stage) => Promise<void>;
  reviewImport: (st: Stage, always: boolean) => void; cancelStaged: () => void; takeStaged: () => Job | null;
  onClick: (el: { closest: (s: string) => unknown }) => boolean;
};

const base = join(process.cwd(), "public/ferramentas");
const read = (f: string) => readFileSync(join(base, "Analisador", f), "utf8");
const el: Record<string, unknown> = { addEventListener() {}, querySelector: () => ({ textContent: "" }), classList: { add() {}, remove() {} }, innerHTML: "", textContent: "", open: false, close() {}, click() {} };
const scope: Record<string, unknown> = { console: { warn() {}, log() {} }, Date, document: { createElement: () => ({}), addEventListener() {} },
  S21Review: { read: async (file: { rows?: unknown[] }) => { if (!file.rows) throw new Error("Arquivo ilegível"); return file.rows; } }, AnalisadorExcel: {}, AnalisadorA2: {}, AnalisadorS1: {} };
const ctx = createContext(scope);
for (const n of ["S21_Export/converter.js", "Analisador/analyzer.js", "Analisador/import.js"]) runInContext(readFileSync(join(base, n), "utf8"), ctx);
const S = scope["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };

function card(name: string, boxes: Record<string, boolean> = {}): Card {
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", ...boxes }, name + ".pdf");
  Object.assign(p.months[6]!, { participated: true, studies: 1 });
  return p;
}
function setup(existing: Card[] = []) {
  existing.forEach((p, i) => { p.id = "c" + i; p.area = "g1"; });
  const state = { period: { from: "2026-03", to: "2026-08" }, active: "all", cards: existing, groups: [{ id: "g1", name: "Grupo 1" }], totals: {}, s1: {}, s88: {}, obsChoice: {}, importIssues: null };
  const log: string[] = [];
  const host = { $: () => el, esc: String, say: (t: string) => { if (t) log.push("say:" + t); }, showSheet: () => { log.push("sheet"); }, dash: String, areaName: (id: string) => (id === "g1" ? "Grupo 1" : ""),
    groupByName: () => undefined, noteIssues: () => { log.push("issues"); }, render: () => { log.push("render"); }, clearList() {}, applyImport: () => { log.push("apply"); }, state };
  const I = (scope["AnalisadorImport"] as (h: unknown) => Api)(host);
  return { I, state, log };
}

describe("Analisador — importação em arquivo próprio", () => {
  it("cancelar a conferência deixa a análise idêntica e não entrega lote nenhum", async () => {
    const { I, state, log } = setup([card("Ana")]);
    const before = JSON.stringify(state), st = I.newStage();
    await I.stageFiles([{ name: "a.pdf", rows: [card("Bia"), card("Ana")] }, { name: "ruim.pdf" }], "g1", false, st);
    I.reviewImport(st, true);
    expect(log).toContain("sheet");
    I.cancelStaged();
    expect(JSON.stringify(state)).toBe(before);
    expect(I.takeStaged()).toBeNull();
    expect(log).not.toContain("apply");
    expect(log).toContain("say:Importação cancelada. Nada foi alterado.");
  });
  it("o mesmo lote de novo aparece como igual: nada é duplicado", async () => {
    const { I, state } = setup([card("Ana"), card("Bia")]);
    const st = I.newStage();
    await I.stageFiles([{ name: "a.pdf", rows: [card("Ana"), card("Bia")] }], "g1", false, st);
    I.reviewImport(st, true);
    const job = I.takeStaged()!;
    expect(job.items.map((x) => x.kind)).toEqual(["same", "same"]);
    expect(state.cards).toHaveLength(2);
    const apply = read("app.js"), fn = apply.slice(apply.indexOf("function applyImport()"), apply.indexOf("function replaceCard("));
    expect(fn).toContain('if (it.kind === "same") { same++; return; }');
    expect(fn).toContain("Import.takeStaged()");
    expect(fn.indexOf('protect("importação")')).toBeGreaterThan(-1);
    expect(fn.indexOf('protect("importação")')).toBeLessThan(fn.indexOf("placeCard("));
  });
  it("cartão novo vai direto para o principal aplicar; arquivo não lido abre a conferência", async () => {
    const a = setup([card("Ana")]), st = a.I.newStage();
    await a.I.stageFiles([{ name: "b.pdf", rows: [card("Bia")] }], "g1", false, st);
    a.I.reviewImport(st, false);
    expect(a.log).toEqual(["apply"]);
    expect(a.I.takeStaged()!.items[0]!.kind).toBe("new");
    const b = setup([card("Ana")]), st2 = b.I.newStage();
    await b.I.stageFiles([{ name: "b.pdf", rows: [card("Bia")] }, { name: "ruim.pdf" }], "g1", false, st2);
    expect(st2.bad).toEqual([{ name: "ruim.pdf", why: "Arquivo ilegível" }]);
    b.I.reviewImport(st2, false);
    expect(b.log).toEqual(["sheet"]);
  });
  it("pioneiro especial continua sendo pessoa, na pasta dos pioneiros regulares", async () => {
    const { I } = setup(), st = I.newStage();
    await I.stageFiles([{ name: "e.pdf", rows: [card("Beto Especial", { "900_11_CheckBox": true }), card("Caio")] }], "g1", false, st);
    expect(st.specials).toHaveLength(0);
    expect(st.cards.map((x) => x.area)).toEqual(["rp", "g1"]);
  });
  it("mesma pessoa, nascimento e ano dão a mesma chave, com qualquer grafia de maiúsculas", () => {
    const { I } = setup();
    expect(I.cardKey(card("Ana Silva"))).toBe(I.cardKey(card("ANA SILVA")));
    expect(I.cardKey(card("Ana Silva"))).not.toBe(I.cardKey(card("Ana Souza")));
  });
  it("import.js só prepara: não grava na análise, não salva e não faz a cópia de recuperação", () => {
    const js = read("import.js");
    expect(js).not.toMatch(/host\.state(\.[A-Za-z0-9_]+)+\s*=[^=]/);
    expect(js).not.toMatch(/host\.state\.(cards|groups)\.(push|splice)\(/);
    expect(js).not.toMatch(/\b(touch|recalc|protect|scheduleSave|localStorage|indexedDB)\b/);
    const app = read("app.js");
    for (const name of ["function reviewImport(", "function renderStaged(", "function stageFiles(", "function previewImport(", "function runImport(", "function readPdf("]) expect(app, name).not.toContain(name);
    for (const name of ["function placeCard(", "function placeSpecial(", "function applyImport(", "function replaceCard(", "function noteIssues("]) expect(app, name).toContain(name);
    expect(app).toContain("window.AnalisadorImport(impHost)");
  });
});

describe("Analisador — análise só com documentos também é protegida", () => {
  const app = read("app.js");
  it("a cópia de recuperação e os avisos usam a mesma regra de 'tem trabalho'", () => {
    expect(app).toContain("function noData() { return !state.cards.length && !hasTotals() && !hasS1() && !a2Has() && !state.s303 && !Object.keys(state.s88 || {}).length; }");
    const protect = app.slice(app.indexOf("function protect(reason)"), app.indexOf("function readRecovery("));
    expect(protect).toContain("if (noData()) return;");
    expect(app).toContain('if (dirty && !noData()) { askConfirm("Abrir outra análise?');
  });
  it("restaurar a cópia guarda antes a análise aberta, mesmo sem cartões de pessoas", () => {
    expect(app).toContain('var had = !noData();\n        if (had) protect("restauração");');
    expect(app).not.toContain("var had = state.cards.length;");
  });
});
