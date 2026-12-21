// Exporta tudo o que o ancião escreveu neste aparelho (Anotações e Esboços do acesso
// por código) como um .zip de arquivos Word. Lê só o armazenamento local; nada vai ao servidor.
import type { DocxFolderEntry } from "./docx-export";
import type { FieldNote, NoteFolder } from "./bible-notes-store";
import { toNoteHtml, type WsData, type WsKind } from "./guest-workspace-store";

const KIND_FOLDER: Record<WsKind, string> = { note: "Anotações", research: "Pesquisas", bible: "Bíblia", outline: "Esboços simples" };

/** Anotações da área pessoal: uma pasta por tipo e, dentro, as pastas do usuário. */
export function workspaceDocxEntries(d: Pick<WsData, "items" | "folders">): DocxFolderEntry[] {
  const folderName = new Map(d.folders.map((f) => [f.id, f.name]));
  return d.items.map((i) => {
    const sub = i.folderId ? folderName.get(i.folderId) : undefined;
    return { path: sub ? [KIND_FOLDER[i.kind], sub] : [KIND_FOLDER[i.kind]], title: i.title || "Anotação", html: toNoteHtml(i.body) };
  });
}

/** Esboços dos anciãos: mantém a árvore de pastas; o que está na lixeira fica de fora. */
export function outlinesDocxEntries(notes: FieldNote[], folders: NoteFolder[], root = "Esboços"): DocxFolderEntry[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const pathOf = (id: string | null | undefined): string[] | null => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (let cur = id ? byId.get(id) : undefined; cur; cur = cur.parentId ? byId.get(cur.parentId) : undefined) {
      if (cur.deleted_at) return null;
      if (seen.has(cur.id)) break;
      seen.add(cur.id);
      out.unshift(cur.name);
    }
    return out;
  };
  const entries: DocxFolderEntry[] = [];
  for (const n of notes) {
    if (n.deleted_at) continue;
    const path = pathOf(n.folderId);
    if (path) entries.push({ path: [root, ...path], title: n.title || "Esboço", html: n.content ?? "" });
  }
  return entries;
}

/** Junta anotações e esboços guardados neste aparelho para o código informado. */
export async function collectGuestDocxEntries(code: string): Promise<DocxFolderEntry[]> {
  const { loadWs, wsSessionKey } = await import("./guest-workspace-store");
  const { elderOutlinesStore, elderSpaceForCode } = await import("./elder-outlines-store");
  const sk = wsSessionKey(code);
  const ws = await loadWs(sk);
  const store = elderOutlinesStore(elderSpaceForCode(sk));
  const [notes, folders] = await Promise.all([store.listNotes(), store.listFolders()]);
  return [...workspaceDocxEntries(ws), ...outlinesDocxEntries(notes, folders)];
}
