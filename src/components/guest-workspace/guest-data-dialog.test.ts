import { describe, expect, it } from "vitest";
import { emptyWs, type WsItem } from "@/lib/guest-workspace-store";
import { mergeWs } from "./GuestDataDialog";

const item = (id: string, title: string): WsItem => ({ id, kind: "note", title, body: "", folderId: null, color: null, updatedAt: "2026-01-01T00:00:00.000Z" });

describe("mergeWs (Importar plano pelo menu do topo)", () => {
  it("acrescenta o que é novo e nunca substitui nem repete o que já existe", () => {
    const cur = { ...emptyWs(), items: [item("a", "minha")], folders: [{ id: "f1", name: "Pasta" }] };
    const inc = { ...emptyWs(), items: [item("a", "do arquivo"), item("b", "nova")], folders: [{ id: "f1", name: "Outra" }, { id: "f2", name: "Nova" }] };
    const out = mergeWs(cur, inc);
    expect(out.items.map((i) => [i.id, i.title])).toEqual([["b", "nova"], ["a", "minha"]]);
    expect(out.folders.map((f) => [f.id, f.name])).toEqual([["f1", "Pasta"], ["f2", "Nova"]]);
  });
});
