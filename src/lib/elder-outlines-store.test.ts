import { describe, it, expect, vi, beforeEach } from "vitest";

const ls = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => ls.get(k) ?? null,
  setItem: (k: string, v: string) => { ls.set(k, String(v)); },
  removeItem: (k: string) => { ls.delete(k); },
  clear: () => ls.clear(),
};
// Sem IndexedDB no teste: a gaveta usa a reserva em localStorage.
vi.mock("idb-keyval", () => ({ get: async () => undefined, set: async () => {}, del: async () => {}, createStore: () => ({}) }));

import { elderOutlinesStore, elderSpaceForCode, elderSpaceForUser, elderOutlinesDbName, migrateSimpleOutlines } from "./elder-outlines-store";
import type { FieldNote } from "./bible-notes-store";

const note = (id: string, extra: Partial<FieldNote> = {}): FieldNote => ({ id, type: "outline", folderId: null, title: id, content: "<p>x</p>", created_at: 1, updated_at: 1, ...extra });

describe("gaveta dos esboços dos anciãos", () => {
  beforeEach(() => { ls.clear(); });

  it("não lê nem grava a gaveta do superintendente", async () => {
    ls.set("visita-sc:field-notes", JSON.stringify([note("do-sc")]));
    ls.set("visita-sc:note-folders", JSON.stringify([{ id: "p", name: "SC", parentId: null, type: "outline", created_at: 1 }]));
    const before = [ls.get("visita-sc:field-notes"), ls.get("visita-sc:note-folders")];
    const s = elderOutlinesStore(elderSpaceForCode("abc"));
    expect(await s.listNotes()).toEqual([]);
    expect(await s.listFolders()).toEqual([]);
    await s.saveNote(note("do-anciao"));
    expect([ls.get("visita-sc:field-notes"), ls.get("visita-sc:note-folders")]).toEqual(before);
    expect(elderOutlinesDbName("code.abc")).not.toBe("visita-sc-field");
  });

  it("espaços diferentes não se enxergam", async () => {
    const a = elderOutlinesStore(elderSpaceForCode("abc"));
    const b = elderOutlinesStore(elderSpaceForUser("u1"));
    await a.saveNote(note("n1"));
    expect((await a.listNotes()).map((n) => n.id)).toEqual(["n1"]);
    expect(await b.listNotes()).toEqual([]);
  });

  it("não tem pastas fixas da semana nem guarda marcas de nuvem", async () => {
    const s = elderOutlinesStore("code.x");
    await s.saveFolder({ id: "f1", name: "Discursos", parentId: null, type: "outline", created_at: 1, autoSync: true });
    await s.saveNote(note("n1", { folderId: "f1", cloud_id: "c", dirty: true, synced_at: 5 }));
    const folders = await s.listFolders();
    expect(folders.map((f) => f.id)).toEqual(["f1"]);
    expect(folders[0]?.autoSync).toBeUndefined();
    const [n] = await s.listNotes();
    expect(n?.cloud_id).toBeUndefined();
    expect(n?.dirty).toBeUndefined();
    expect(n?.synced_at).toBeUndefined();
  });

  it("excluir manda para a lixeira e restaurar traz de volta", async () => {
    const s = elderOutlinesStore("code.x");
    await s.saveNote(note("n1"));
    await s.deleteNote("n1");
    expect(await s.listNotes()).toEqual([]);
    expect((await s.listTrashedNotes()).map((n) => n.id)).toEqual(["n1"]);
    await s.restoreNote("n1");
    expect((await s.listNotes()).map((n) => n.id)).toEqual(["n1"]);
    await s.hardDeleteNote("n1");
    expect(await s.listTrashedNotes()).toEqual([]);
  });

  it("exporta a pasta e importa em outro espaço com a formatação, sem fotos locais", async () => {
    const a = elderOutlinesStore("code.a");
    await a.saveFolder({ id: "f1", name: "Discursos", parentId: null, type: "outline", created_at: 1 });
    await a.saveFolder({ id: "f2", name: "Públicos", parentId: "f1", type: "outline", created_at: 1 });
    await a.saveNote(note("n1", {
      folderId: "f2", content: '<p><strong style="font-size: 12px">Tema</strong></p>',
      attachments: [
        { id: "a1", kind: "photo", title: "foto", source: "file", path: "x/y.jpg", created_at: 1 },
        { id: "a2", kind: "video", title: "link", source: "link", url: "https://exemplo.org/v", created_at: 1 },
      ],
    }));
    const payload = JSON.parse(JSON.stringify(await a.exportFolderJSON("f1")));
    const b = elderOutlinesStore("user.b");
    expect(await b.importJSON(payload)).toEqual({ folders: 2, notes: 1 });
    const folders = await b.listFolders();
    const sub = folders.find((f) => f.name === "Públicos");
    expect(folders.find((f) => f.id === sub?.parentId)?.name).toBe("Discursos");
    const [n] = await b.listNotes();
    expect(n?.content).toBe('<p><strong style="font-size: 12px">Tema</strong></p>');
    expect(n?.folderId).toBe(sub?.id);
    expect(n?.attachments?.map((x) => x.id)).toEqual(["a2"]);
  });

  it("copia uma única vez os esboços feitos na área simples", async () => {
    const old = [{ id: "o1", title: "Funeral", body: "<p><em>texto</em></p>", updatedAt: "2026-12-20T10:00:00.000Z" }];
    expect(await migrateSimpleOutlines("code.m", old, "Esboços anteriores")).toBe(1);
    expect(await migrateSimpleOutlines("code.m", old, "Esboços anteriores")).toBe(0);
    const s = elderOutlinesStore("code.m");
    const folders = await s.listFolders("outline");
    expect(folders.map((f) => f.name)).toEqual(["Esboços anteriores"]);
    const notes = await s.listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0]?.title).toBe("Funeral");
    expect(notes[0]?.content).toBe("<p><em>texto</em></p>");
    expect(notes[0]?.folderId).toBe(folders[0]?.id);
  });
});
