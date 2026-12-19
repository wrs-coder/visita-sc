import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Month = { month: string; participated: boolean; studies: unknown; hours: unknown; comments: string; auxiliary: boolean };
type Card = Record<string, unknown> & { id: string; area: string; birth: string; months: Month[] };
type Person = { name: string; main: Card; cards: Card[] };
type Reviewed = Record<string, { sig: string; at: string }>;

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("searchPeople" in an ? an : g["Analisador"]) as {
  people: (cards: Card[]) => Person[];
  searchPeople: (list: Person[], q: string) => Person[];
  reviewKey: (h: Person) => string;
  reviewSig: (h: Person) => string;
  isReviewed: (map: Reviewed, h: Person) => boolean;
  backupDue: (now: number, changedAt: string | null, snoozedAt: string | null, days?: number) => number;
};

function card(id: string, name: string, area = "g1"): Card {
  const S = g["S21"] as { fromFields: (f: Record<string, unknown>, file?: string) => Card };
  const p = S.fromFields({ "900_1_Text_SanSerif": name, "900_2_Text_SanSerif": "07/04/1985", "900_13_Text_C_SanSerif": "2026" }, `${id}.pdf`);
  p.id = id; p.area = area; p.months[0]!.participated = true;
  return p;
}
const DAY = 86400000;

describe("Analisador — busca geral", () => {
  const ppl = () => A.people([card("a", "João Antônio da Conceição"), card("b", "Maria José Silva", "rp"), card("c", "Joana Souza", "g2")]);
  it("encontra sem diferenciar acentos nem maiúsculas, em qualquer grupo", () => {
    expect(A.searchPeople(ppl(), "joao conceicao").map((h) => h.main.id)).toEqual(["a"]);
    expect(A.searchPeople(ppl(), "JOSÉ").map((h) => h.main.id)).toEqual(["b"]);
    expect(A.searchPeople(ppl(), "jo").length).toBe(3);
  });
  it("busca vazia devolve todos e nome inexistente devolve ninguém", () => {
    expect(A.searchPeople(ppl(), "  ").length).toBe(3);
    expect(A.searchPeople(ppl(), "pedro")).toEqual([]);
  });
});

describe("Analisador — conferência por pessoa", () => {
  it("fica conferida, continua ao mudar de grupo e reabre quando um mês muda", () => {
    const c = card("a", "Ana Lima");
    let h = A.people([c])[0]!;
    const map: Reviewed = { [A.reviewKey(h)]: { sig: A.reviewSig(h), at: "2026-12-13" } };
    expect(A.isReviewed(map, h)).toBe(true);
    c.area = "g2";
    h = A.people([c])[0]!;
    expect(A.isReviewed(map, h)).toBe(true);
    c.months[1]!.participated = true;
    h = A.people([c])[0]!;
    expect(A.isReviewed(map, h)).toBe(false);
  });
  it("sem marcação ninguém está conferido", () => {
    expect(A.isReviewed({}, A.people([card("a", "Ana Lima")])[0]!)).toBe(false);
  });
});

describe("Analisador — lembrete de Back-up", () => {
  const now = Date.parse("2026-12-13T12:00:00Z");
  const ago = (d: number) => new Date(now - d * DAY).toISOString();
  it("só lembra depois de 3 dias com alterações sem Back-up", () => {
    expect(A.backupDue(now, null, null)).toBe(0);
    expect(A.backupDue(now, ago(2), null)).toBe(0);
    expect(A.backupDue(now, ago(5), null)).toBe(5);
  });
  it("dispensado, fica quieto por uma semana", () => {
    expect(A.backupDue(now, ago(10), ago(3))).toBe(0);
    expect(A.backupDue(now, ago(10), ago(8))).toBe(10);
  });
});

describe("Analisador — proteção do trabalho", () => {
  const D = join(process.cwd(), "public", "ferramentas", "Analisador");
  const app = readFileSync(join(D, "app.js"), "utf8");
  it("só anuncia “Guardado” depois da gravação e avisa quando os dois meios falham", () => {
    expect(app).toMatch(/store\.put\(d\)\.then\(function \(\) \{ end\("saved"\); \}/);
    expect(app).toMatch(/catch \(e\) \{ end\("failed"\); \}/);
  });
  it("guarda a cópia de recuperação antes de importar, trocar, abrir e receber", () => {
    expect((app.match(/protect\("/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(app).toContain("dropRecovery(); try { localStorage.removeItem(CHG_KEY)");
  });
  it("com sinal fraco a página abre pela cópia guardada", () => {
    const sw = readFileSync(join(D, "sw.js"), "utf8");
    expect(sw).toContain("setTimeout(() => res(hit), 3000)");
  });
});
