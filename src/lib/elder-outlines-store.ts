// Esboços dos anciãos: gaveta própria do aparelho, separada da do superintendente
// (bible-notes-store.ts, banco "visita-sc-field"). Nada aqui vai para a nuvem.
// Um banco IndexedDB por espaço (código da congregação ou conta do ancião),
// com reserva em localStorage.
import type { FieldNote, NoteFolder, NoteType, ExportPayload, FolderExportPayload, NoteExportPayload } from "@/lib/bible-notes-store";
import { isLocalFileAttachment } from "@/lib/outline-attachments";

const DB_PREFIX = "visita-sc-elder-outlines-";
const LS_PREFIX = "elderOutlines.";
const STORE_NOTES = "notes";
const STORE_FOLDERS = "note_folders";
const TRASH_MS = 30 * 24 * 60 * 60 * 1000;

export function elderSpaceForCode(sessionKey: string): string { return `code.${sessionKey}`; }
export function elderSpaceForUser(userId: string): string { return `user.${userId}`; }
export function elderOutlinesDbName(space: string): string { return DB_PREFIX + space; }

function hasIDB(): boolean {
  try { return typeof indexedDB !== "undefined"; } catch { return false; }
}

function openDB(space: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(elderOutlinesDbName(space), 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) db.createObjectStore(STORE_NOTES, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) db.createObjectStore(STORE_FOLDERS, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbAll<T>(space: string, store: string): Promise<T[]> {
  const db = await openDB(space);
  try {
    return await new Promise<T[]>((resolve, reject) => {
      const req = db.transaction(store, "readonly").objectStore(store).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } finally { db.close(); }
}

async function idbWrite(space: string, store: string, fn: (s: IDBObjectStore) => void): Promise<void> {
  const db = await openDB(space);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      fn(tx.objectStore(store));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

function lsRead<T>(key: string): T[] {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T[]) : []; } catch { return []; }
}

export function newElderNoteId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "n-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
export function newElderFolderId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "f-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Fotos e vídeos ficam no aparelho de origem: o arquivo importado traz só os links. */
function portable(note: FieldNote): FieldNote {
  if (!note.attachments?.length) return note;
  return { ...note, attachments: note.attachments.filter((a) => !isLocalFileAttachment(a)) };
}

/** Tira o que só faz sentido na nuvem do superintendente. */
function localOnly(note: FieldNote): FieldNote {
  const { cloud_id: _c, dirty: _d, synced_at: _s, ...rest } = note;
  return rest;
}

export interface ElderOutlinesStore {
  space: string;
  listNotes(): Promise<FieldNote[]>;
  listTrashedNotes(): Promise<FieldNote[]>;
  saveNote(note: FieldNote): Promise<void>;
  deleteNote(id: string): Promise<void>;
  restoreNote(id: string): Promise<void>;
  hardDeleteNote(id: string): Promise<void>;
  listFolders(type?: NoteType): Promise<NoteFolder[]>;
  saveFolder(folder: NoteFolder): Promise<void>;
  deleteFolderCascade(id: string): Promise<void>;
  exportFolderJSON(id: string): Promise<FolderExportPayload>;
  exportNoteJSON(id: string): Promise<NoteExportPayload>;
  importJSON(payload: ExportPayload, targetParentId?: string | null): Promise<{ folders: number; notes: number }>;
}

export function elderOutlinesStore(space: string): ElderOutlinesStore {
  const lsNotes = `${LS_PREFIX}${space}.notes`;
  const lsFolders = `${LS_PREFIX}${space}.folders`;

  async function allNotes(): Promise<FieldNote[]> {
    try { if (hasIDB()) return await idbAll<FieldNote>(space, STORE_NOTES); } catch { /* reserva */ }
    return lsRead<FieldNote>(lsNotes);
  }
  async function allFolders(): Promise<NoteFolder[]> {
    try { if (hasIDB()) return await idbAll<NoteFolder>(space, STORE_FOLDERS); } catch { /* reserva */ }
    return lsRead<NoteFolder>(lsFolders);
  }
  async function saveNote(note: FieldNote): Promise<void> {
    const clean = localOnly(note);
    try { if (hasIDB()) { await idbWrite(space, STORE_NOTES, (s) => { s.put(clean); }); return; } } catch { /* reserva */ }
    const all = lsRead<FieldNote>(lsNotes);
    const i = all.findIndex((n) => n.id === clean.id);
    if (i >= 0) all[i] = clean; else all.push(clean);
    // Sem engolir falta de espaço: quem salva precisa saber que não gravou.
    localStorage.setItem(lsNotes, JSON.stringify(all));
  }
  async function hardDeleteNote(id: string): Promise<void> {
    try { if (hasIDB()) { await idbWrite(space, STORE_NOTES, (s) => { s.delete(id); }); return; } } catch { /* reserva */ }
    localStorage.setItem(lsNotes, JSON.stringify(lsRead<FieldNote>(lsNotes).filter((n) => n.id !== id)));
  }
  async function listNotes(): Promise<FieldNote[]> {
    return (await allNotes()).filter((n) => n.deleted_at == null);
  }
  async function listTrashedNotes(): Promise<FieldNote[]> {
    const cutoff = Date.now() - TRASH_MS;
    const out: FieldNote[] = [];
    for (const n of await allNotes()) {
      if (n.deleted_at == null) continue;
      if (n.deleted_at < cutoff) { try { await hardDeleteNote(n.id); } catch { /* */ } continue; }
      out.push(n);
    }
    return out.sort((a, b) => (b.deleted_at ?? 0) - (a.deleted_at ?? 0));
  }
  async function deleteNote(id: string): Promise<void> {
    const note = (await allNotes()).find((n) => n.id === id);
    if (note) await saveNote({ ...note, deleted_at: Date.now() });
  }
  async function restoreNote(id: string): Promise<void> {
    const note = (await allNotes()).find((n) => n.id === id);
    if (note) await saveNote({ ...note, deleted_at: null, updated_at: Date.now() });
  }
  async function listFolders(type?: NoteType): Promise<NoteFolder[]> {
    const all = (await allFolders()).filter((f) => f.deleted_at == null);
    return type ? all.filter((f) => f.type === type) : all;
  }
  async function saveFolder(folder: NoteFolder): Promise<void> {
    const { autoSync: _a, ...clean } = folder;
    try { if (hasIDB()) { await idbWrite(space, STORE_FOLDERS, (s) => { s.put(clean); }); return; } } catch { /* reserva */ }
    const all = lsRead<NoteFolder>(lsFolders);
    const i = all.findIndex((f) => f.id === clean.id);
    if (i >= 0) all[i] = clean; else all.push(clean);
    localStorage.setItem(lsFolders, JSON.stringify(all));
  }
  function treeIds(folders: NoteFolder[], id: string): Set<string> {
    const ids = new Set<string>();
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop() as string;
      if (ids.has(cur)) continue;
      ids.add(cur);
      for (const f of folders) if (f.parentId === cur) stack.push(f.id);
    }
    return ids;
  }
  async function deleteFolderCascade(id: string): Promise<void> {
    const folders = await listFolders();
    const ids = treeIds(folders, id);
    for (const n of await listNotes()) if (n.folderId && ids.has(n.folderId)) await deleteNote(n.id);
    const now = Date.now();
    for (const f of folders) if (ids.has(f.id)) await saveFolder({ ...f, deleted_at: now });
  }
  async function exportFolderJSON(id: string): Promise<FolderExportPayload> {
    const folders = await listFolders();
    const folder = folders.find((f) => f.id === id);
    if (!folder) throw new Error("Pasta não encontrada");
    const ids = treeIds(folders, id);
    return {
      version: 1, kind: "folder", exported_at: Date.now(), folder,
      subfolders: folders.filter((f) => ids.has(f.id) && f.id !== id),
      notes: (await listNotes()).filter((n) => n.folderId && ids.has(n.folderId)),
    };
  }
  async function exportNoteJSON(id: string): Promise<NoteExportPayload> {
    const note = (await listNotes()).find((n) => n.id === id);
    if (!note) throw new Error("Nota não encontrada");
    return { version: 1, kind: "note", exported_at: Date.now(), note };
  }
  async function importJSON(payload: ExportPayload, targetParentId: string | null = null): Promise<{ folders: number; notes: number }> {
    if (!payload || typeof payload !== "object" || payload.version !== 1) {
      throw new Error("Arquivo JSON inválido ou versão incompatível.");
    }
    const now = Date.now();
    if (payload.kind === "note") {
      const old = payload.note;
      await saveNote({ ...portable(old), id: newElderNoteId(), folderId: targetParentId, type: old.type ?? "field_consideration", created_at: now, updated_at: now, deleted_at: null });
      return { folders: 0, notes: 1 };
    }
    if (payload.kind === "folder") {
      const idMap = new Map<string, string>();
      const root = payload.folder;
      const rootId = newElderFolderId();
      idMap.set(root.id, rootId);
      await saveFolder({ id: rootId, name: root.name, parentId: targetParentId, type: root.type, created_at: now });
      const remaining = [...payload.subfolders];
      let safety = remaining.length * 2 + 10;
      while (remaining.length && safety-- > 0) {
        for (let i = 0; i < remaining.length; i++) {
          const f = remaining[i] as NoteFolder;
          const parent = f.parentId === null ? rootId : idMap.get(f.parentId);
          if (!parent) continue;
          const nid = newElderFolderId();
          idMap.set(f.id, nid);
          await saveFolder({ id: nid, name: f.name, parentId: parent, type: f.type, created_at: now });
          remaining.splice(i, 1);
          break;
        }
      }
      for (const n of payload.notes) {
        await saveNote({ ...portable(n), id: newElderNoteId(), folderId: n.folderId ? (idMap.get(n.folderId) ?? rootId) : rootId, type: n.type ?? root.type, created_at: now, updated_at: now, deleted_at: null });
      }
      return { folders: 1 + payload.subfolders.length, notes: payload.notes.length };
    }
    throw new Error("Tipo de payload desconhecido.");
  }

  return { space, listNotes, listTrashedNotes, saveNote, deleteNote, restoreNote, hardDeleteNote, listFolders, saveFolder, deleteFolderCascade, exportFolderJSON, exportNoteJSON, importJSON };
}

// ---- Espaço em uso pela tela (uma tela de Esboços dos anciãos por vez) ----
let current: ElderOutlinesStore | null = null;
export function useElderOutlinesSpace(space: string): ElderOutlinesStore {
  if (!current || current.space !== space) current = elderOutlinesStore(space);
  return current;
}
function cur(): ElderOutlinesStore {
  if (!current) throw new Error("Esboços dos anciãos: espaço não definido.");
  return current;
}
export const listNotes = () => cur().listNotes();
export const listTrashedNotes = () => cur().listTrashedNotes();
export const saveNote = (n: FieldNote) => cur().saveNote(n);
export const deleteNote = (id: string) => cur().deleteNote(id);
export const restoreNote = (id: string) => cur().restoreNote(id);
export const hardDeleteNote = (id: string) => cur().hardDeleteNote(id);
export const listFolders = (type?: NoteType) => cur().listFolders(type);
export const saveFolder = (f: NoteFolder) => cur().saveFolder(f);
export const deleteFolderCascade = (id: string) => cur().deleteFolderCascade(id);
export const exportFolderJSON = (id: string) => cur().exportFolderJSON(id);
export const exportNoteJSON = (id: string) => cur().exportNoteJSON(id);
export const importJSON = (p: ExportPayload, target: string | null = null) => cur().importJSON(p, target);

// ---- Cópia única dos esboços feitos na área simples (WsKind "outline") ----
const MIGRATED_PREFIX = "elderOutlines.migrated.";
export async function migrateSimpleOutlines(
  space: string,
  items: Array<{ id: string; title: string; body: string; updatedAt: string }>,
  folderName: string,
): Promise<number> {
  const flag = MIGRATED_PREFIX + space;
  try { if (localStorage.getItem(flag) === "1") return 0; } catch { /* */ }
  if (items.length > 0) {
    const store = elderOutlinesStore(space);
    const now = Date.now();
    const folderId = newElderFolderId();
    await store.saveFolder({ id: folderId, name: folderName, parentId: null, type: "outline", created_at: now });
    for (const it of items) {
      const at = Date.parse(it.updatedAt) || now;
      await store.saveNote({ id: newElderNoteId(), type: "outline", folderId, title: it.title, content: it.body, created_at: at, updated_at: at });
    }
  }
  try { localStorage.setItem(flag, "1"); } catch { /* */ }
  return items.length;
}
