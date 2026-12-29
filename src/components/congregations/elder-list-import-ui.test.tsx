// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { ElderListImportDialog, type ElderListSaveGroup } from "./ElderListImportDialog";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement;
let root: Root;
beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("pt");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

const data = {
  source: "jwhub-extension" as const,
  total: 2,
  skippedNoUser: 0,
  skippedOther: 0,
  groups: [
    { congregation: "Vila Nova", number: "12345", elders: [{ fullName: "João Silva", jwUsername: "joaosilva" }] },
    { congregation: "Bairro Alto", number: "22222", elders: [{ fullName: "José Alberto", jwUsername: "josealberto" }] },
  ],
};
const saveMock = (result: boolean) => vi.fn(async (_groups: ElderListSaveGroup[]) => result);
const props = () => ({
  data,
  congregations: [{ id: "c1", name: "Vila Nova (12345)" }],
  allowed: [],
  onClose: vi.fn(),
  onCreate: vi.fn(async () => ({ ok: true as const, id: "new-id", name: "Bairro Alto (22222)" })),
});
const button = (text: string) => Array.from(document.querySelectorAll("button")).find((item) => item.textContent?.includes(text));
const radio = (value: string) => document.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`);

describe("conferência da lista de anciãos", () => {
  it("cria a congregação só depois da escolha e salva as duas listas", async () => {
    const p = props();
    const save = saveMock(true);
    await act(async () => root.render(<ElderListImportDialog {...p} onSave={save} />));
    expect(radio("ignore")?.checked).toBe(true);
    await act(async () => radio("create")!.click());
    expect(button("Criar 1")?.textContent).toContain("Criar 1");
    await act(async () => button("Criar 1")!.click());
    expect(p.onCreate).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
    const first = save.mock.calls[0]?.[0];
    expect(first).toHaveLength(2);
    expect(first?.[1]).toMatchObject({ congregationId: "new-id" });
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("falha ao salvar não fecha nem repete a criação na nova tentativa", async () => {
    const p = props();
    const save = saveMock(false);
    await act(async () => root.render(<ElderListImportDialog {...p} onSave={save} />));
    await act(async () => radio("create")!.click());
    await act(async () => button("Criar 1")!.click());
    expect(p.onCreate).toHaveBeenCalledTimes(1);
    expect(p.onClose).not.toHaveBeenCalled();
    save.mockResolvedValue(true);
    await act(async () => button("Salvar lista")!.click());
    expect(p.onCreate).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(2);
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });
});
