import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Mark, type Node as PMNode } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";

/**
 * Formatação que permanece (igual ao Word).
 *
 * A escolha feita na barra sem texto selecionado fica guardada aqui, no estado
 * do editor, e não só nos "storedMarks": o teclado do Android apaga os
 * storedMarks a cada toque e a cada composição. Enquanto o cursor segue de onde
 * estava (digitar, Enter), a escolha é reposta e o texto digitado sem ela é
 * corrigido. Tocar em outro ponto do texto solta a escolha e vale a formatação
 * daquele ponto. O HTML salvo é o mesmo de sempre.
 */
interface Sticky {
  /** null = sem escolha pendente; [] = "sem formatação" escolhida. */
  marks: readonly Mark[] | null;
  /** Início do trecho digitado que ainda não recebeu a escolha. */
  dirtyFrom: number | null;
}
const NONE: Sticky = { marks: null, dirtyFrom: null };
export const stickyFormatKey = new PluginKey<Sticky>("stickyFormat");

/** Link nunca "gruda"; textStyle vazio não conta. */
function clean(marks: readonly Mark[]): Mark[] {
  return marks.filter((m) => {
    if (m.type.name === "link") return false;
    if (m.type.name !== "textStyle") return true;
    return Object.values(m.attrs as Record<string, unknown>).some((v) => v != null && v !== "");
  });
}
function sameBlock(doc: PMNode, a: number, b: number): boolean {
  if (a < 0 || b > doc.content.size || a > b) return false;
  const $a = doc.resolve(a), $b = doc.resolve(b);
  return $a.sameParent($b) && $a.parent.isTextblock;
}
function needsMarks(doc: PMNode, from: number, to: number, marks: readonly Mark[]): boolean {
  let bad = false;
  doc.nodesBetween(from, to, (node) => {
    if (node.isText && !Mark.sameSet(clean(node.marks), marks)) bad = true;
    return !bad;
  });
  return bad;
}
function applyMarks(tr: Transaction, from: number, to: number, marks: readonly Mark[]) {
  const drop: { from: number; to: number; mark: Mark }[] = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return;
    const s = Math.max(pos, from), e = Math.min(pos + node.nodeSize, to);
    node.marks.forEach((m) => { if (m.type.name !== "link" && !m.isInSet(marks)) drop.push({ from: s, to: e, mark: m }); });
  });
  drop.forEach((d) => tr.removeMark(d.from, d.to, d.mark));
  marks.forEach((m) => tr.addMark(from, to, m));
}

export function stickyFormatPlugin(): Plugin<Sticky> {
  let view: EditorView | null = null;
  return new Plugin<Sticky>({
    key: stickyFormatKey,
    state: {
      init: () => NONE,
      apply(tr, value, oldState, newState) {
        const meta = tr.getMeta(stickyFormatKey) as { clearDirty?: boolean } | undefined;
        let marks = value.marks;
        let dirtyFrom = meta?.clearDirty ? null : value.dirtyFrom;
        const sel = newState.selection;
        if (!(sel instanceof TextSelection) || !sel.empty) return NONE;
        // Colar, desfazer e troca de conteúdo não continuam uma digitação.
        if (tr.getMeta("paste") || tr.getMeta("uiEvent") === "drop" || tr.getMeta("history$") || tr.getMeta("preventUpdate")) return NONE;
        if (tr.storedMarksSet) {
          marks = newState.storedMarks ? clean(newState.storedMarks) : null;
          if (!marks) dirtyFrom = null;
        } else if (tr.docChanged) {
          if (marks) {
            const start = tr.mapping.map(oldState.selection.from, -1);
            const end = sel.from;
            if (dirtyFrom != null) dirtyFrom = tr.mapping.map(dirtyFrom, -1);
            if (end > start && sameBlock(newState.doc, start, end) && needsMarks(newState.doc, start, end, marks)) {
              dirtyFrom = dirtyFrom == null ? start : Math.min(dirtyFrom, start);
            }
            if (dirtyFrom != null && (dirtyFrom >= end || !sameBlock(newState.doc, dirtyFrom, end))) dirtyFrom = null;
          }
        } else if (tr.selectionSet && !oldState.selection.eq(sel)) {
          return NONE;
        }
        if (marks === value.marks && dirtyFrom === value.dirtyFrom) return value;
        return { marks, dirtyFrom };
      },
    },
    view(v) {
      view = v;
      return { destroy() { view = null; } };
    },
    props: {
      handleDOMEvents: {
        // O teclado terminou a palavra: aplica o que ficou pendente.
        compositionend(v) {
          window.setTimeout(() => {
            if (v.isDestroyed || v.composing) return;
            const st = stickyFormatKey.getState(v.state);
            if (st?.marks) v.dispatch(v.state.tr.setMeta("addToHistory", false));
          }, 80);
          return false;
        },
      },
    },
    appendTransaction(_trs, _old, newState: EditorState) {
      const st = stickyFormatKey.getState(newState);
      if (!st?.marks) return null;
      const sel = newState.selection;
      if (!(sel instanceof TextSelection) || !sel.empty) return null;
      const parent = sel.$from.parent;
      if (!parent.isTextblock || parent.type.spec.code) return null;
      // Durante a composição do teclado não se mexe no texto nem no cursor.
      if (view?.composing) return null;
      const want = st.marks.filter((m) => parent.type.allowsMarkType(m.type));
      let tr: Transaction | null = null;
      if (st.dirtyFrom != null) {
        tr = newState.tr;
        if (st.dirtyFrom < sel.from) applyMarks(tr, st.dirtyFrom, sel.from, want);
        tr.setMeta(stickyFormatKey, { clearDirty: true });
      }
      const have = tr && tr.docChanged
        ? tr.doc.resolve(sel.from).marks()
        : newState.storedMarks ?? sel.$from.marks();
      if (!Mark.sameSet(clean(have), want)) {
        tr = tr ?? newState.tr;
        tr.setStoredMarks(want);
      }
      return tr;
    },
  });
}

/** Mantém ligada a formatação escolhida até o usuário desligar. */
export const StickyFormat = Extension.create({
  name: "stickyFormat",
  addProseMirrorPlugins() {
    return [stickyFormatPlugin()];
  },
});

export default StickyFormat;
