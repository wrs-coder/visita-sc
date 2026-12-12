import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import { findCitations, type BookInfo, type CitationMatch } from "@/lib/bible-refs";

/**
 * Citações bíblicas como link dentro do texto em edição: só decorações na tela
 * (o HTML salvo não muda). Tocar na citação abre o versículo; terminar a citação
 * com espaço/pontuação/Enter avisa a tela para abrir o balão sozinho.
 */
export interface RefHit { from: number; to: number; match: CitationMatch }

/** Ponte viva com a tela: a Bíblia chega depois de criado o editor, então fica num objeto mutável. */
export interface BibleRefBridge {
  books: BookInfo[];
  onTap?: (m: CitationMatch) => void;
  onDone?: (m: CitationMatch) => void;
}

export const bibleRefKey = new PluginKey<{ hits: RefHit[]; deco: DecorationSet }>("bibleRefDecor");

/** Citações de cada bloco de texto, com a posição no documento. */
export function collectRefs(doc: PMNode, books: BookInfo[] | undefined): RefHit[] {
  const hits: RefHit[] = [];
  if (!books?.length) return hits;
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    if (node.content.size === 0) return false;
    const text = node.textBetween(0, node.content.size, undefined, "\ufffc");
    for (const m of findCitations(books, text)) hits.push({ from: pos + 1 + m.index, to: pos + 1 + m.index + m.length, match: m });
    return false;
  });
  return hits;
}

const CLOSERS = /^[\s.,;:!?)\]…"”'’]$/;
/**
 * Citação que acabou de ser concluída: o cursor está logo depois de UM separador
 * (espaço, ponto, vírgula, ponto e vírgula…) ou no início do bloco seguinte (Enter).
 */
export function completedRef(doc: PMNode, hits: RefHit[], cursor: number): RefHit | null {
  for (const h of hits) {
    if (h.to >= cursor || cursor - h.to > 6) continue;
    const gap = doc.textBetween(h.to, cursor, "\n", "\ufffc");
    if ((gap.length === 1 && CLOSERS.test(gap)) || /^\n+$/.test(gap)) return h;
  }
  return null;
}

export const hitAt = (hits: RefHit[], pos: number) => hits.find((h) => pos >= h.from && pos <= h.to) ?? null;

const EMPTY: BibleRefBridge = { books: [] };
// A opção é uma função: o TipTap copia objetos de opções, e a ponte precisa ser a mesma da tela.
export const BibleRefDecor = Extension.create<{ getBridge: () => BibleRefBridge }>({
  name: "bibleRefDecor",
  addOptions() { return { getBridge: () => EMPTY }; },
  addProseMirrorPlugins() {
    const get = this.options.getBridge;
    const bridge: BibleRefBridge = {
      get books() { return get().books; },
      get onTap() { return get().onTap; },
      get onDone() { return get().onDone; },
    };
    const build = (doc: PMNode) => {
      const hits = collectRefs(doc, bridge.books);
      const deco = hits.length ? DecorationSet.create(doc, hits.map((h) => Decoration.inline(h.from, h.to, { class: "bible-ref-live" }))) : DecorationSet.empty;
      return { hits, deco };
    };
    return [
      new Plugin({
        key: bibleRefKey,
        state: {
          init: (_c, state) => build(state.doc),
          apply: (tr, old, _o, state) => (tr.docChanged || tr.getMeta(bibleRefKey) ? build(state.doc) : old),
        },
        props: {
          decorations: (state) => bibleRefKey.getState(state)?.deco ?? null,
          handleClick: (view, pos) => {
            const h = hitAt(bibleRefKey.getState(view.state)?.hits ?? [], pos);
            if (h) bridge.onTap?.(h.match);
            return false; // o cursor continua indo para onde tocou
          },
        },
        view: () => ({
          update: (view, prev) => {
            if (!bridge.onDone || prev.doc === view.state.doc) return;
            // Só digitação: um caractere (ou Enter) a mais, com o cursor parado num ponto.
            const grew = view.state.doc.content.size - prev.doc.content.size;
            if (grew < 1 || grew > 2 || !view.state.selection.empty) return;
            const h = completedRef(view.state.doc, bibleRefKey.getState(view.state)?.hits ?? [], view.state.selection.from);
            if (h) bridge.onDone(h.match);
          },
        }),
      }),
    ];
  },
});
