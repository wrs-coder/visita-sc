// Analisador: pasta automática de grupo, pasta "S-21 Totais, S-1 e S-88", observações dos totais, S-1 e Total por pessoa.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: number | null; auxiliary: boolean; hours: number | null; comments: string };
type Card = Record<string, unknown> & { id: string; area: string; status: string; months: Month[] };
type TMonth = { count: number | null; studies: number | null; hours: number | null; note?: string; options?: number[]; pick?: number | "none" };
type Row = { month: string; label: string; card: number | null; s1: number | null; sum: number | null; diff: number | null; bad: boolean };
type S1 = Record<string, { active?: number; weekend?: number; pub?: TMonth; aux?: TMonth; rp?: TMonth }>;

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("countFromObs" in an ? an : g["Analisador"]) as {
  setToday: (d: string) => void;
  countFromObs: (t: string) => { count: number | null; options: number[] | null };
  obsPending: (m: TMonth) => boolean;
  obsKey: (kind: string, month: string, note: string) => string;
  totalsKind: (n: string) => string;
  totalsFromCard: (p: Card) => { kind: string; months: Record<string, TMonth> } | null;
  totalsCheck: (c: Card[], t: unknown, o: { from: string; to: string; s88?: unknown }, s1?: S1) => { months: string[]; rows: Row[]; hasS1: boolean };
  monthlyTotals: (c: Card[], o: { from: string; to: string; area?: string }) => { months: string[]; rows: Record<string, Record<string, number>>; distinct: Record<string, number> };
  totalOf: (tt: unknown, key: string) => number | "";
  TOTAL_SECTIONS: { key: string; rows: [string, string][] }[];
  sameGroupName: (a: string, b: string) => boolean;
  nextGroupName: (gs: { name: string }[]) => string;
  autoEmptyGroup: (gr: unknown, cards: { area: string }[], done: Record<string, unknown>) => boolean;
  numIn: (v: unknown) => number | null;
  serviceMonths: (y: number) => string[];
  pruneTotals: (t: unknown) => Record<string, Record<string, TMonth>>;
  pruneS88: (t: unknown) => Record<string, unknown>;
  pruneS1: (t: unknown) => S1;
};
const s1mod = req("../public/ferramentas/Analisador/s1-reader.js") as Record<string, unknown>;
const S1R = ("parse" in s1mod ? s1mod : g["AnalisadorS1"]) as { parse: (l: string[]) => S1; isS1: (l: string[]) => boolean; fromLines: (l: string[]) => { special: string; data: S1 } | null };
const S21 = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
const APP = readFileSync(join(process.cwd(), "public/ferramentas/Analisador/app.js"), "utf8");
A.setToday("2026-11-15");

function card(name: string, m: Record<number, Partial<Month>> = {}, extra: Record<string, unknown> = {}): Card {
  const p = S21.fromFields({ "900_1_Text_SanSerif": name, "900_5_Text_SanSerif": "01/01/2010", "900_13_Text_C_SanSerif": "2025/2026", ...extra }, "x.pdf");
  p.id = name; p.area = "g1";
  Object.entries(m).forEach(([i, v]) => Object.assign(p.months[Number(i)]!, v));
  return p;
}

describe("pasta de grupo automática", () => {
  it("causa das duas pastas: “Grupo 01” e “Grupo 1” agora são o mesmo grupo", () => {
    expect(A.sameGroupName("Grupo 01", "Grupo 1")).toBe(true);
    expect(A.sameGroupName("GRUPO  1", "grupo 1")).toBe(true);
    expect(A.sameGroupName("Grupo 10", "Grupo 1")).toBe(false);
    expect(A.sameGroupName("Grupo 1", "Grupo 2")).toBe(false);
  });
  it("novo grupo nunca repete um nome existente", () => {
    expect(A.nextGroupName([])).toBe("Grupo 1");
    expect(A.nextGroupName([{ name: "Grupo 2" }])).toBe("Grupo 1");
    expect(A.nextGroupName([{ name: "Grupo 01" }, { name: "Grupo 2" }])).toBe("Grupo 3");
  });
  it("análise nova começa sem pasta de grupo", () => {
    expect(APP).toContain('active: "all", groups: [], pioneersNote');
  });
  it("pasta automática antiga só some vazia; com conteúdo nunca", () => {
    const auto = { id: "g1", name: "Grupo 1", overseer: "", note: "" };
    expect(A.autoEmptyGroup(auto, [], {})).toBe(true);
    expect(A.autoEmptyGroup(auto, [{ area: "g1" }], {})).toBe(false);
    expect(A.autoEmptyGroup({ ...auto, note: "visitar" }, [], {})).toBe(false);
    expect(A.autoEmptyGroup({ ...auto, overseer: "João" }, [], {})).toBe(false);
    expect(A.autoEmptyGroup(auto, [], { g1: "2026-11-01" })).toBe(false);
    expect(A.autoEmptyGroup({ ...auto, name: "Centro" }, [], {})).toBe(false);
    expect(A.autoEmptyGroup({ ...auto, id: "gx" }, [], {})).toBe(false);
  });
});

describe("observações do S-21 de totais", () => {
  it.each([
    ["Relatórios: 106", 106], ["Relatórios 126", 126], ["Relataram: 126", 126], ["Rel. 126", 126], ["Rel 126", 126],
    ["Ativos 126", 126], ["AT 126", 126], ["AT: 126", 126], ["126 PUBLICADORES", 126], ["02 PIONEIROS AUXILIARES", 2],
    ["126", 126], ["(126)", 126], ["[126]", 126], ["Relatórios: 32;  Média: 16h39", 32], ["Relatórios: 4;  Média: 32h", 4], ["Relatórios: 0", 0],
  ])("%s → %i", (text, n) => {
    expect(A.countFromObs(text as string)).toEqual({ count: n, options: null });
  });
  it("vários números: não escolhe sozinho, devolve as opções", () => {
    expect(A.countFromObs("AT 130 (124) 2 novos")).toEqual({ count: null, options: [130, 124, 2] });
    expect(A.countFromObs("Ativos 130, Relataram 126")).toEqual({ count: null, options: [130, 126] });
  });
  it("sem número ou só média: fica em branco, sem alerta", () => {
    expect(A.countFromObs("")).toEqual({ count: null, options: null });
    expect(A.countFromObs("Média: 21,5")).toEqual({ count: null, options: null });
    expect(A.countFromObs("mudou-se")).toEqual({ count: null, options: null });
  });
  it("cartão de totais guarda a observação e fica pendente até a escolha", () => {
    const t = A.totalsFromCard(card("Publicadores", { 0: { studies: 211, comments: "Relatórios: 106" }, 1: { studies: 90, comments: "AT 130 (124)" } }))!;
    expect(t.kind).toBe("pub");
    expect(t.months["2025-09"]).toEqual({ count: 106, studies: 211, hours: null, note: "Relatórios: 106" });
    expect(t.months["2025-10"]).toEqual({ count: null, studies: 90, hours: null, note: "AT 130 (124)", options: [130, 124] });
    expect(A.obsPending(t.months["2025-10"]!)).toBe(true);
    expect(A.obsPending({ ...t.months["2025-10"]!, pick: "none" })).toBe(false);
    expect(A.obsPending({ ...t.months["2025-10"]!, count: 124, pick: 124 })).toBe(false);
    expect(A.obsPending(t.months["2025-09"]!)).toBe(false);
  });
  it("a escolha vale para a mesma observação, tipo e mês", () => {
    expect(A.obsKey("pub", "2025-10", "AT 130 (124)")).toBe(A.obsKey("pub", "2025-10", "  at 130 (124) "));
    expect(A.obsKey("pub", "2025-10", "AT 130 (124)")).not.toBe(A.obsKey("aux", "2025-10", "AT 130 (124)"));
  });
  it("“Pioneiros regulares e especiais” é cartão de totais, não pessoa", () => {
    expect(A.totalsKind("Pioneiros regulares e especiais")).toBe("rp");
    expect(A.totalsKind("Pioneiros auxiliares")).toBe("aux");
    expect(A.totalsKind("Publicadores")).toBe("pub");
    expect(A.totalsKind("Maria Regular")).toBe("");
    expect(A.totalsFromCard(card("Pioneiros regulares e especiais", { 0: { studies: 145, hours: 1206, comments: "Relatórios: 26;  Média: 46h23" } }))!.months["2025-09"]).toMatchObject({ count: 26, studies: 145, hours: 1206 });
  });
});

describe("Totais mensais", () => {
  const cards = [
    card("Ana", { 0: { participated: true, studies: 1 }, 1: { participated: false }, 2: { participated: false } }),
    card("Beto", { 0: { participated: true }, 1: { participated: true }, 2: { participated: false } }),
    card("Caio", { 0: { participated: true, auxiliary: true, hours: 30 }, 1: { participated: true, auxiliary: true, hours: 30 }, 2: { participated: true } }),
  ];
  const tt = A.monthlyTotals(cards, { from: "2025-09", to: "2025-11" });
  it("Publicadores tem a linha Relataram", () => {
    expect(A.TOTAL_SECTIONS.find((s) => s.key === "pub")!.rows[0]).toEqual(["pubReported", "Relataram"]);
    expect(tt.months.map((k) => tt.rows[k]!["pubReported"])).toEqual([2, 1, 1]);
  });
  it("Total de Irregulares e Pioneiros auxiliares conta cada pessoa uma vez", () => {
    expect(tt.months.map((k) => tt.rows[k]!["irregular"])).toEqual([0, 1, 2]);
    expect(A.totalOf(tt, "irregular")).toBe(2);
    expect(A.totalOf(tt, "pubIrregular")).toBe(2);
    expect(tt.months.map((k) => tt.rows[k]!["aux"])).toEqual([1, 1, 0]);
    expect(A.totalOf(tt, "aux")).toBe(1);
  });
  it("Estudos e horas continuam somando; Relataram não tem total", () => {
    expect(A.totalOf(tt, "auxHours")).toBe(60);
    expect(A.totalOf(tt, "studies")).toBe(1);
    expect(A.totalOf(tt, "pubReported")).toBe("");
  });
});

const S1_LINES = ["Congregações", "MAYÉ-MAYÉ 01 (21168)", "Field Service and Meeting Attendance (S-1)", "Outubro de 2026", "All Active Publishers", "200", "Average Weekend Meeting", "Attendance", "326",
  "Publishers", "Number of Reports", "159", "Bible Studies", "366", "Auxiliary Pioneers", "Number of Reports", "14", "Hours", "395", "Bible Studies", "61",
  "Regular Pioneers", "Number of Reports", "20", "Hours", "1076", "Bible Studies", "99", "Mostrar tudo Ocultar tudo", "Setembro de 2026", "Setembro de 2026", "All Active Publishers", "192",
  "Average Weekend Meeting", "Attendance", "324", "Publishers", "Number of Reports", "115", "Bible Studies", "232"];

describe("S-1 do jwhub", () => {
  it("lê mês, ativos, assistência e os três blocos", () => {
    expect(S1R.isS1(S1_LINES)).toBe(true);
    const d = S1R.parse(S1_LINES);
    expect(d["2026-10"]).toEqual({ active: 200, weekend: 326, pub: { count: 159, studies: 366, hours: null }, aux: { count: 14, hours: 395, studies: 61 }, rp: { count: 20, hours: 1076, studies: 99 } });
    expect(d["2026-09"]).toEqual({ active: 192, weekend: 324, pub: { count: 115, studies: 232, hours: null } });
  });
  it("aceita rótulos em português e número na mesma linha", () => {
    const d = S1R.parse(["Novembro de 2025", "Publicadores ativos: 176", "Assistência média à reunião do fim de semana", "264", "Publicadores", "Número de relatórios", "134", "Estudos bíblicos", "306", "Pioneiros regulares", "Horas", "981"]);
    expect(d["2025-11"]).toEqual({ active: 176, weekend: 264, pub: { count: 134, studies: 306, hours: null }, rp: { count: null, studies: null, hours: 981 } });
  });
  it("outros PDFs de texto não são S-1", () => {
    expect(S1R.fromLines(["Nome: Maria", "Ano de serviço 2026"])).toBeNull();
  });
  it("conferência compara S-21, S-1 e soma; fonte ausente não vira diferença", () => {
    const cards = [card("Ana", { 0: { participated: true, studies: 2 } }), card("Beto", { 0: { participated: true, studies: 1 } })];
    const s1: S1 = { "2025-09": { weekend: 326, pub: { count: 2, studies: 4, hours: null } } };
    const r = A.totalsCheck(cards, { pub: { "2025-09": { count: 2, studies: 3, hours: null } } }, { from: "2025-09", to: "2025-09", s88: { "2025-09": { we: { meetings: 4, total: 1304, average: 326 } } } }, s1);
    expect(r.hasS1).toBe(true);
    const by = (l: string) => r.rows.find((x) => x.label.startsWith(l))!;
    expect(by("Publicadores relataram")).toMatchObject({ card: 2, s1: 2, sum: 2, bad: false });
    expect(by("Publicadores · estudos")).toMatchObject({ card: 3, s1: 4, sum: 3, bad: true });
    expect(by("Assistência fim de semana")).toMatchObject({ card: 326, s1: 326, bad: false });
    const only = A.totalsCheck([], {}, { from: "2025-09", to: "2025-09" }, s1);
    expect(only.rows.every((x) => !x.bad && x.card === null && x.sum === null)).toBe(true);
    const old = A.totalsCheck(cards, { pub: { "2025-09": { count: 3, studies: 3, hours: null } } }, { from: "2025-09", to: "2025-09" });
    expect(old.hasS1).toBe(false);
    expect(old.rows[0]).toMatchObject({ card: 3, sum: 2, diff: -1, bad: true });
  });
});

describe("edição na pasta base", () => {
  it("vazio continua vazio e zero só quando digitado", () => {
    expect(A.numIn("")).toBeNull();
    expect(A.numIn("  ")).toBeNull();
    expect(A.numIn("0")).toBe(0);
    expect(A.numIn("12,5")).toBe(12.5);
    expect(A.numIn("abc")).toBeNull();
    expect(A.numIn("-3")).toBeNull();
  });
  it("ano de serviço vai de setembro a agosto", () => {
    const ms = A.serviceMonths(2026);
    expect([ms[0], ms[11], ms.length]).toEqual(["2025-09", "2026-08", 12]);
  });
  it("limpeza remove só meses sem nada, preserva zero e observação pendente", () => {
    const t = A.pruneTotals({ pub: { "2025-09": { count: 0, studies: null, hours: null }, "2025-10": { count: null, studies: null, hours: null }, "2025-11": { count: null, studies: null, hours: null, note: "AT 1 (2)", options: [1, 2] } } });
    expect(Object.keys(t["pub"]!)).toEqual(["2025-09", "2025-11"]);
    expect(t["pub"]!["2025-09"]!.count).toBe(0);
    expect(A.pruneS88({ "2025-09": { we: { meetings: null, total: null, average: null }, mw: { meetings: 4, total: 0, average: 0 } }, "2025-10": { we: { meetings: null, total: null, average: null } } })).toEqual({ "2025-09": { mw: { meetings: 4, total: 0, average: 0 } } });
    expect(A.pruneS1({ "2025-09": { active: 0 }, "2025-10": { pub: { count: null, studies: null, hours: null } } })).toEqual({ "2025-09": { active: 0 } });
  });
  it("S-1 e escolhas entram no Back-up e Back-up antigo abre sem eles", () => {
    expect(APP).toMatch(/s1: state\.s1 \|\| \{\}, obsChoice: state\.obsChoice \|\| \{\}/);
    expect(APP).toMatch(/state\.s1 = A\.pruneS1\(d\.s1 && typeof d\.s1 === "object" \? d\.s1 : \{\}\)/);
  });
  it("o S-1 nunca tem o ano deslocado nem vira cartão de pessoa", () => {
    expect(readFileSync(join(process.cwd(), "public/ferramentas/Analisador/import.js"), "utf8")).toMatch(/rd\.special === "s1"\) return rd;/);
  });
});
