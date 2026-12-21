import { describe, expect, it } from "vitest";
import { outlinesDocxEntries, workspaceDocxEntries } from "./guest-export-all";
import { parseBlockedNotice } from "./guest-access";
import type { FieldNote, NoteFolder } from "./bible-notes-store";

describe("exportação do ancião desconectado", () => {
  it("anotações vão para a pasta do tipo e a pasta do usuário", () => {
    const out = workspaceDocxEntries({
      folders: [{ id: "f1", name: "Visita" }],
      items: [
        { id: "a", kind: "note", title: "Reunião", body: "<p>x</p>", folderId: "f1", color: null, updatedAt: "" },
        { id: "b", kind: "research", title: "", body: "texto", folderId: null, color: null, updatedAt: "" },
      ],
    });
    expect(out.map((e) => [e.path.join("/"), e.title])).toEqual([["Anotações/Visita", "Reunião"], ["Pesquisas", "Anotação"]]);
  });
  it("esboços mantêm a árvore de pastas e deixam a lixeira de fora", () => {
    const f = (id: string, name: string, parentId: string | null, deleted = false): NoteFolder => ({ id, name, parentId, type: "talk_notes", created_at: 0, ...(deleted ? { deleted_at: 1 } : {}) });
    const n = (id: string, folderId: string | null, deleted = false): FieldNote => ({ id, title: id, content: "<p>c</p>", folderId, created_at: 0, updated_at: 0, ...(deleted ? { deleted_at: 1 } : {}) } as FieldNote);
    const out = outlinesDocxEntries([n("solto", null), n("dentro", "b"), n("apagado", "a", true), n("pasta-apagada", "x")], [f("a", "Discursos", null), f("b", "2026", "a"), f("x", "Velha", null, true)]);
    expect(out.map((e) => `${e.path.join("/")}/${e.title}`)).toEqual(["Esboços/solto", "Esboços/Discursos/2026/dentro"]);
  });
  it("o aviso de acesso desconectado só vale para código de congregação", () => {
    expect(parseBlockedNotice(JSON.stringify({ code: "CABIRI01", congregationName: "Cabiri" }))).toEqual({ code: "CABIRI01", congregationName: "Cabiri" });
    expect(parseBlockedNotice(JSON.stringify({ code: "ABC*" }))).toBeNull();
    expect(parseBlockedNotice("lixo")).toBeNull();
  });
});
