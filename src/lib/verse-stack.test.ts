import { describe, expect, it } from "vitest";
import { closeVerse, pushVerse, toggleVerse, verseKey, verseRefTail, versesToShow, type OpenVerse } from "./verse-stack";
import type { CitationMatch } from "./bible-refs";

const m = (bookId: string, chapter: number, verse: number, extra: Partial<CitationMatch> = {}): CitationMatch =>
  ({ raw: "", bookId, bookName: bookId, chapter, verse, index: 0, length: 0, ...extra });

describe("balões de versículo", () => {
  it("abre mais de um balão, um por citação", () => {
    let l: OpenVerse[] = [];
    l = pushVerse(l, m("B46", 13, 8));
    l = pushVerse(l, m("B40", 5, 3));
    expect(l.map((v) => v.key)).toEqual([verseKey(m("B46", 13, 8)), verseKey(m("B40", 5, 3))]);
  });
  it("a mesma citação nunca abre duas vezes", () => {
    let l = pushVerse([], m("B43", 3, 16));
    l = pushVerse(l, m("B43", 3, 16));
    expect(l).toHaveLength(1);
  });
  it("do 4º em diante os mais antigos encolhem para uma linha; nenhum fecha sozinho", () => {
    let l: OpenVerse[] = [];
    for (let i = 1; i <= 5; i++) l = pushVerse(l, m("B43", 3, i));
    expect(l).toHaveLength(5);
    expect(l.map((v) => v.collapsed)).toEqual([true, true, false, false, false]);
  });
  it("só o ✕ fecha, e fecha só aquele", () => {
    let l = pushVerse(pushVerse([], m("B43", 3, 16)), m("B40", 5, 3));
    l = closeVerse(l, verseKey(m("B43", 3, 16)));
    expect(l.map((v) => v.match.bookId)).toEqual(["B40"]);
    expect(toggleVerse(l, l[0]!.key)[0]!.collapsed).toBe(true);
  });
  it("monta a referência e os versículos pedidos", () => {
    expect(verseRefTail(m("B43", 3, 16))).toBe("3:16");
    expect(verseRefTail(m("B43", 3, 16, { verseEnd: 18 }))).toBe("3:16-18");
    expect(verseRefTail(m("B60", 1, 3, { verses: [3, 5] }))).toBe("1:3, 5");
    expect(versesToShow(m("B43", 3, 16, { verseEnd: 18 }), 36)).toEqual([16, 17, 18]);
    expect(versesToShow(m("B40", 5, 47, { chapterEnd: 6, chapterEndVerse: 2 }), 48)).toEqual([47, 48]);
  });
});
