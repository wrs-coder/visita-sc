import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { collectRefs, completedRef, hitAt } from "./bible-ref-decor";
import type { BookInfo } from "@/lib/bible-refs";

const schema = new Schema({
  nodes: { doc: { content: "block+" }, paragraph: { group: "block", content: "text*", toDOM: () => ["p", 0] }, text: {} },
});
const doc = (...ps: string[]) => schema.node("doc", null, ps.map((t) => schema.node("paragraph", null, t ? [schema.text(t)] : [])));
const books: BookInfo[] = [
  { bookId: "B43", displayName: "João", aliases: ["Jo", "João"] },
  { bookId: "B40", displayName: "Mateus", aliases: ["Mat", "Mt", "Mateus"] },
];

describe("citações como link no texto em edição", () => {
  it("acha a citação na posição certa do documento, sem mudar o texto", () => {
    const d = doc("Veja João 3:16 hoje");
    const hits = collectRefs(d, books);
    expect(hits).toHaveLength(1);
    expect(d.textBetween(hits[0]!.from, hits[0]!.to)).toBe("João 3:16");
    expect(hits[0]!.match.chapter).toBe(3);
    expect(hits[0]!.match.verse).toBe(16);
    expect(hitAt(hits, hits[0]!.from + 2)).toBe(hits[0]);
    expect(hitAt(hits, 1)).toBeNull();
  });
  it("sem Bíblia importada não marca nada", () => {
    expect(collectRefs(doc("João 3:16"), [])).toEqual([]);
  });
  it("abre sozinho só quando a citação termina com espaço ou pontuação", () => {
    const typing = doc("João 3:16");
    const hT = collectRefs(typing, books);
    expect(completedRef(typing, hT, hT[0]!.to)).toBeNull(); // ainda digitando
    for (const sep of [" ", ".", ",", ";"]) {
      const d = doc(`João 3:16${sep}`);
      const h = collectRefs(d, books);
      expect(completedRef(d, h, h[0]!.to + 1)?.match.verse).toBe(16);
    }
  });
  it("abre sozinho ao dar Enter depois da citação", () => {
    const d = doc("Leia Mateus 5:3", "");
    const h = collectRefs(d, books);
    expect(completedRef(d, h, h[0]!.to + 2)?.match.bookId).toBe("B40");
  });
  it("não reabre quando o cursor já está longe da citação", () => {
    const d = doc("João 3:16 e depois mais texto");
    const h = collectRefs(d, books);
    expect(completedRef(d, h, h[0]!.to + 4)).toBeNull();
  });
});
