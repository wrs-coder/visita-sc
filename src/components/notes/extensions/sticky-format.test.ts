import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { stickyFormatPlugin } from "./sticky-format";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*", toDOM: () => ["p", 0] },
    text: { group: "inline" },
  },
  marks: {
    bold: { toDOM: () => ["strong", 0] },
    textStyle: { attrs: { fontSize: { default: null }, color: { default: null } }, toDOM: () => ["span", 0] },
  },
});
const bold = schema.marks.bold!.create();
const size12 = schema.marks.textStyle!.create({ fontSize: "12px" });

function start(text = "") {
  const doc = schema.node("doc", null, [schema.node("paragraph", null, text ? [schema.text(text)] : [])]);
  const state = EditorState.create({ doc, plugins: [stickyFormatPlugin()] });
  return state.apply(state.tr.setSelection(TextSelection.create(doc, 1 + text.length)));
}
const run = (s: EditorState, f: (s: EditorState) => ReturnType<EditorState["tr"]["insertText"]>) => s.applyTransaction(f(s)).state;
/** Digitação "crua", como o teclado do Android entrega: texto sem nenhuma marca. */
const typeRaw = (s: EditorState, text: string) => run(s, (st) => st.tr.insert(st.selection.from, schema.text(text)));
const enter = (s: EditorState) => run(s, (st) => st.tr.split(st.selection.from));
const marksAt = (s: EditorState, pos: number) => s.doc.resolve(pos).marks().map((m) => m.type.name).sort();

describe("formatação que permanece", () => {
  it("vale para o que é digitado depois da escolha, mesmo com texto cru", () => {
    let s = start("abc");
    s = run(s, (st) => st.tr.addStoredMark(bold).addStoredMark(size12));
    s = typeRaw(s, "x");
    s = typeRaw(s, "y");
    expect(marksAt(s, s.selection.from)).toEqual(["bold", "textStyle"]);
    expect(s.doc.firstChild!.firstChild!.marks).toHaveLength(0); // "abc" não muda
    expect(s.doc.firstChild!.lastChild!.text).toBe("xy");
  });

  it("continua na linha criada pelo Enter e na seguinte", () => {
    let s = start();
    s = run(s, (st) => st.tr.addStoredMark(size12));
    s = typeRaw(s, "um");
    s = enter(s);
    expect(s.storedMarks?.[0]?.attrs["fontSize"]).toBe("12px");
    s = enter(s);
    s = typeRaw(s, "dois");
    expect(s.doc.lastChild!.firstChild!.marks[0]?.attrs["fontSize"]).toBe("12px");
  });

  it("desligar o botão vale para o que vem depois", () => {
    let s = start();
    s = run(s, (st) => st.tr.addStoredMark(bold));
    s = typeRaw(s, "forte");
    s = run(s, (st) => st.tr.setStoredMarks([]));
    s = typeRaw(s, " normal");
    expect(s.doc.firstChild!.lastChild!.marks).toHaveLength(0);
    expect(s.doc.firstChild!.firstChild!.marks[0]?.type.name).toBe("bold");
  });

  it("tocar em outro ponto solta a escolha e não altera o texto salvo", () => {
    let s = start("abc def");
    s = run(s, (st) => st.tr.addStoredMark(bold));
    s = run(s, (st) => st.tr.setSelection(TextSelection.create(st.doc, 2)));
    expect(s.storedMarks).toBeNull();
    s = typeRaw(s, "z");
    expect(s.doc.firstChild!.childCount).toBe(1);
    expect(s.doc.firstChild!.firstChild!.marks).toHaveLength(0);
  });
});
