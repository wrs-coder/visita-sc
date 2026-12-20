import { describe, it, expect, vi, beforeEach } from "vitest";

const mem = new Map<string, unknown>();
const ls = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => ls.get(k) ?? null,
  setItem: (k: string, v: string) => { ls.set(k, String(v)); },
  removeItem: (k: string) => { ls.delete(k); },
  clear: () => ls.clear(),
};
vi.mock("idb-keyval", () => ({
  get: async (k: string) => mem.get(k),
  set: async (k: string, v: unknown) => { mem.set(k, v); },
}));

import { sanitizeWs, loadWs, saveWs, wsSessionKey, emptyWs } from "./guest-workspace-store";

const note = (id: string) => ({ id, kind: "note" as const, title: id, body: "b", folderId: null, color: null, updatedAt: "2026-01-01" });

describe("guest workspace", () => {
  beforeEach(() => { mem.clear(); localStorage.clear(); });

  it("descarta itens de tipo desconhecido ao restaurar", () => {
    const d = sanitizeWs({ items: [{ id: "a", kind: "note", title: "x", body: "y" }, { id: "b", kind: "hack" }] });
    expect(d.items.map((i) => i.id)).toEqual(["a"]);
  });
  it("arquivo inválido vira espaço vazio", () => {
    expect(sanitizeWs("lixo").items).toHaveLength(0);
  });
  it("dados continuam após recarregar", async () => {
    const sk = wsSessionKey("ABC");
    await saveWs(sk, { ...emptyWs(), items: [note("a")], folders: [{ id: "f", name: "P" }] });
    const d = await loadWs(sk);
    expect(d.items.map((i) => i.id)).toEqual(["a"]);
    expect(d.folders).toHaveLength(1);
  });
  it("um código não vê os dados de outro", async () => {
    await saveWs(wsSessionKey("ABC"), { ...emptyWs(), items: [note("a")] });
    expect((await loadWs(wsSessionKey("XYZ"))).items).toHaveLength(0);
  });
  it("migra a chave antiga do localStorage", async () => {
    localStorage.setItem("guest.workspace.data", JSON.stringify({ items: [note("old")] }));
    const sk = wsSessionKey("ABC");
    expect((await loadWs(sk)).items[0].id).toBe("old");
    expect(localStorage.getItem("guest.workspace.data")).toBeNull();
    expect((await loadWs(sk)).items[0].id).toBe("old");
  });
  it("item apagado continua apagado após recarregar", async () => {
    const sk = wsSessionKey("ABC");
    await saveWs(sk, { ...emptyWs(), items: [note("a"), note("b")] });
    const d = await loadWs(sk);
    await saveWs(sk, { ...d, items: d.items.filter((i) => i.id !== "a") });
    expect((await loadWs(sk)).items.map((i) => i.id)).toEqual(["b"]);
  });
});

describe("pastas por aba", () => {
  it("pasta antiga com itens de duas abas vira duas pastas; vazia vira Anotações", async () => {
    const { sanitizeWs } = await import("./guest-workspace-store");
    const it_ = (id: string, kind: string) => ({ id, kind, title: "", body: "", folderId: "f1", color: null, updatedAt: "x" });
    const d = sanitizeWs({ folders: [{ id: "f1", name: "Tema" }, { id: "f2", name: "Vazia" }], items: [it_("a", "note"), it_("b", "research")] });
    const a = d.items.find((i) => i.id === "a")!, b = d.items.find((i) => i.id === "b")!;
    expect(d.folders.find((f) => f.id === a.folderId)?.kind).toBe("note");
    expect(d.folders.find((f) => f.id === b.folderId)?.kind).toBe("research");
    expect(a.folderId).not.toBe(b.folderId);
    expect(d.folders.find((f) => f.id === "f2")?.kind).toBe("note");
  });
});

describe("wsUserKey", () => {
  it("separa o estudo do superintendente do da esposa", async () => {
    const { wsUserKey, wsSessionKey } = await import("./guest-workspace-store");
    expect(wsUserKey("abc")).toBe("user.abc");
    expect(wsUserKey("abc")).not.toBe(wsSessionKey("abc"));
  });
});

describe("esboços dos anciãos (só no aparelho)", () => {
  it("guarda esboços no espaço do aparelho sem misturar com as anotações", async () => {
    const { sanitizeWs, filterWsItems } = await import("./guest-workspace-store");
    const ws = sanitizeWs({ items: [
      { id: "a", kind: "outline", title: "Discurso", body: "<p>x</p>" },
      { id: "b", kind: "note", title: "Nota", body: "" },
      { id: "c", kind: "inventado", title: "?", body: "" },
    ], folders: [{ id: "f", name: "Discursos", kind: "outline" }] });
    expect(ws.items.map((i) => i.kind)).toEqual(["outline", "note"]);
    expect(ws.folders[0]?.kind).toBe("outline");
    expect(filterWsItems(ws.items, { kind: "outline", folder: null, color: null, query: "" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterWsItems(ws.items, { kind: "note", folder: null, color: null, query: "" }).map((i) => i.id)).toEqual(["b"]);
  });
  it("o arquivo para outro aparelho leva a formatação e recusa arquivos de outro tipo", async () => {
    const { outlineToFile, outlineFromFile } = await import("./guest-workspace-store");
    const html = '<p><span style="font-size: 12px"><strong>Ponto 1</strong></span></p>';
    expect(outlineFromFile(outlineToFile({ title: "Domingo", body: html }))).toEqual({ title: "Domingo", html });
    expect(outlineFromFile('{"app":"outro","html":"<p>x</p>"}')).toBeNull();
    expect(outlineFromFile("não é json")).toBeNull();
  });
});
