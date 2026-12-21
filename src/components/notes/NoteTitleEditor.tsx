// Título formatável das Anotações: um editor de uma linha lógica (um único
// parágrafo, que quebra na tela quantas linhas precisar) que usa a mesma barra
// de ferramentas do texto. Tem as mesmas extensões do editor do texto para que
// todo botão da barra exista; o que não cabe em um título (listas, tabelas,
// tópicos) simplesmente não se aplica, porque o documento só aceita um parágrafo.
import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Highlight } from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import { Underline } from "@tiptap/extension-underline";
import { Link } from "@tiptap/extension-link";
import { TextAlign } from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { FontFamily } from "@tiptap/extension-font-family";
import { CharacterCount } from "@tiptap/extension-character-count";
import { ChevronDown, ChevronUp } from "lucide-react";
import { FontSize } from "./extensions/font-size";
import { StickyFormat } from "./extensions/sticky-format";
import { OutlineTopic } from "./extensions/outline-topic";
import { SearchReplace } from "./extensions/search-replace";
import { IndentExtension } from "./RichNoteEditor";
import { titleEditorContent, titlePatch, TITLE_MAX } from "@/lib/note-title";
import { cn } from "@/lib/utils";

const TitleDocument = Node.create({ name: "doc", topNode: true, content: "paragraph" });

export interface NoteTitleState { editor: Editor | null; focused: boolean }

/** Cria o editor do título. `onChange` recebe o texto simples e o HTML formatado. */
export function useNoteTitleEditor(o: {
  noteId: string; title: string; titleHtml: string | undefined; placeholder: string; autoFocus: boolean;
  onChange: (p: { title: string; titleHtml: string }) => void;
}): NoteTitleState {
  const [focused, setFocused] = useState(false);
  const onChangeRef = useRef(o.onChange);
  onChangeRef.current = o.onChange;
  const lastRef = useRef<string>(o.title);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ document: false, heading: { levels: [2, 3] } }),
      TitleDocument,
      TextStyle, FontSize, StickyFormat, Color,
      FontFamily.configure({ types: ["textStyle"] }),
      Highlight.configure({ multicolor: true }),
      Underline, Subscript, Superscript,
      CharacterCount.configure({ limit: TITLE_MAX }),
      SearchReplace,
      Link.configure({ openOnClick: false, autolink: false }),
      TextAlign.configure({ types: ["paragraph"] }),
      IndentExtension,
      Table.configure({ resizable: false }), TableRow, TableHeader, TableCell,
      TaskList, TaskItem,
      OutlineTopic,
      Placeholder.configure({ placeholder: o.placeholder }),
    ],
    content: titleEditorContent(o.title, o.titleHtml),
    autofocus: o.autoFocus ? "end" : false,
    editorProps: {
      attributes: { class: "outline-hidden break-words", "aria-label": o.placeholder, role: "textbox" },
      // Colar texto com várias linhas vira uma linha só de título.
      transformPastedText: (text) => text.replace(/\s*\n+\s*/g, " "),
    },
    onUpdate: ({ editor: ed }) => {
      if (ed.isDestroyed) return;
      const patch = titlePatch(ed.getText(), ed.isEmpty ? "" : ed.getHTML());
      lastRef.current = patch.title;
      onChangeRef.current(patch);
    },
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  }, [o.noteId]);

  // Título trocado por fora (ex.: importação): acompanha sem recriar o editor.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (o.title === lastRef.current) return;
    lastRef.current = o.title;
    editor.commands.setContent(titleEditorContent(o.title, o.titleHtml), { emitUpdate: false });
  }, [editor, o.title, o.titleHtml]);

  return { editor, focused };
}

const COLLAPSE_KEY = "guestWs.titleCollapsed";

/** Título na tela, com a seta de recolher (uma linha) e expandir. A escolha fica neste aparelho. */
export function NoteTitleField({ state, collapseLabel, expandLabel }: { state: NoteTitleState; collapseLabel: string; expandLabel: string }) {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1"); } catch (err) { console.error("[Anotações] preferência do título:", err); }
  }, []);
  const toggle = () => setCollapsed((v) => {
    const n = !v;
    try { localStorage.setItem(COLLAPSE_KEY, n ? "1" : "0"); } catch (err) { console.error("[Anotações] preferência do título:", err); }
    return n;
  });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1 py-2">
      <EditorContent editor={state.editor}
        className={cn("note-title min-w-0 text-lg font-semibold leading-snug [&_p]:m-0 [&_.is-editor-empty:first-child::before]:pointer-events-none [&_.is-editor-empty:first-child::before]:float-left [&_.is-editor-empty:first-child::before]:h-0 [&_.is-editor-empty:first-child::before]:text-muted-foreground/50 [&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]",
          collapsed && !state.focused && "[&_p]:truncate")} />
      <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? expandLabel : collapseLabel} title={collapsed ? expandLabel : collapseLabel}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
        {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
      </button>
    </div>
  );
}
