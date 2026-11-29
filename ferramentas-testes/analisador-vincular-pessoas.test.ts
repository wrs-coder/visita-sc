import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type Card = Record<string, unknown> & {
  id: string;
  firstname: string;
  middlename: string;
  lastname: string;
  birth: string;
  serviceYear: string;
  area: string;
  months: { month: string; participated: boolean }[];
};
type Pair = { a: Card; b: Card };

const req = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const conv = req("../public/ferramentas/S21_Export/converter.js") as Record<string, unknown>;
if ("groupPeople" in conv) g["S21"] = conv;
const an = req("../public/ferramentas/Analisador/analyzer.js") as Record<string, unknown>;
const A = ("linkCandidates" in an ? an : g["Analisador"]) as {
  similarNames: (a: string, b: string) => boolean;
  linkCandidates: (cards: Card[], touchedIds?: string[]) => Pair[];
  unifyCards: (a: Card, b: Card, keep: "a" | "b") => [Card, Card];
  people: (cards: Card[]) => { name: string; cards: Card[]; area: string }[];
  fullName: (card: Card) => string;
};

function card(id: string, name: string, year: string, birth = "07/04/1985"): Card {
  const S = g["S21"] as { fromFields: (fields: Record<string, unknown>, file?: string) => Card };
  const p = S.fromFields({
    "900_1_Text_SanSerif": name,
    "900_2_Text_SanSerif": birth,
    "900_13_Text_C_SanSerif": year,
  }, `${id}.pdf`);
  p.id = id;
  p.area = id === "novo" ? "grupo-2027" : "grupo-2026";
  p.months[0]!.participated = true;
  return p;
}

describe("Analisador: vincular cartões da mesma pessoa", () => {
  it("sugere o exemplo de nomes diferentes com o mesmo nascimento e anos diferentes", () => {
    const oldCard = card("antigo", "Wanderson Pereira Rodrigues dos Santos", "2025/2026");
    const newCard = card("novo", "Wanderson Rodrigues", "2026/2027");
    const pairs = A.linkCandidates([newCard, oldCard], ["novo"]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]!.a.id).toBe("antigo");
    expect(pairs[0]!.b.id).toBe("novo");
  });

  it("unir padroniza o nome sem apagar anos, grupos, meses ou identificadores", () => {
    const oldCard = card("antigo", "Wanderson Pereira Rodrigues dos Santos", "2025/2026");
    const newCard = card("novo", "Wanderson Rodrigues", "2026/2027");
    const oldMonths = oldCard.months;
    const newMonths = newCard.months;
    A.unifyCards(oldCard, newCard, "a");
    expect(A.fullName(oldCard)).toBe("Wanderson Pereira Rodrigues dos Santos");
    expect(A.fullName(newCard)).toBe("Wanderson Pereira Rodrigues dos Santos");
    expect([oldCard.id, newCard.id]).toEqual(["antigo", "novo"]);
    expect([oldCard.area, newCard.area]).toEqual(["grupo-2026", "grupo-2027"]);
    expect([oldCard.serviceYear, newCard.serviceYear]).toEqual(["2025/2026", "2026/2027"]);
    expect(oldCard.months).toBe(oldMonths);
    expect(newCard.months).toBe(newMonths);
    const people = A.people([oldCard, newCard]);
    expect(people).toHaveLength(1);
    expect(people[0]!.cards).toHaveLength(2);
    expect(people[0]!.area).toBe("grupo-2027");
  });

  it("não sugere pessoas sem nascimento igual, sem nome parecido ou do mesmo ano", () => {
    const base = card("antigo", "Wanderson Pereira Rodrigues dos Santos", "2025/2026");
    expect(A.linkCandidates([base, card("novo", "Wanderson Rodrigues", "2026/2027", "")])).toEqual([]);
    expect(A.linkCandidates([base, card("novo", "Wanderson Rodrigues", "2026/2027", "08/04/1985")])).toEqual([]);
    expect(A.linkCandidates([base, card("novo", "Wanderson Rodrigues", "2025/2026")])).toEqual([]);
    expect(A.linkCandidates([base, card("novo", "Wanderson Souza", "2026/2027")])).toEqual([]);
  });

  it("reconhece iniciais e nomes curtos, mas não mistura primeiros nomes diferentes", () => {
    expect(A.similarNames("Wanderson P. Rodrigues", "Wanderson Pereira Rodrigues dos Santos")).toBe(true);
    expect(A.similarNames("João Silva", "João Pedro Silva Neto")).toBe(true);
    expect(A.similarNames("Maria Silva", "Mariana Silva")).toBe(false);
    expect(A.similarNames("Wanderson", "Wanderson Rodrigues")).toBe(false);
  });

  it("na importação só mostra pares ligados aos cartões lidos agora", () => {
    const oldA = card("a", "Ana Maria Silva", "2024/2025");
    const oldB = card("b", "Ana Silva", "2025/2026");
    const unrelated = card("c", "Rui Melo", "2026/2027");
    expect(A.linkCandidates([oldA, oldB, unrelated], ["c"])).toEqual([]);
    expect(A.linkCandidates([oldA, oldB, unrelated], [])).toEqual([]);
    expect(A.linkCandidates([oldA, oldB, unrelated], ["b"])).toHaveLength(1);
  });
});
