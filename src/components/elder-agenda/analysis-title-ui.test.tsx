// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { AnalysisTitleDialog } from "./AnalysisTitleDialog";
import { AnalysisCard } from "./AnalysisCard";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement; let root: Root;
beforeEach(async () => { localStorage.clear(); await i18n.changeLanguage("pt"); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const input = () => document.getElementById("analysis-title") as HTMLInputElement;
const fill = async (value: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), value); input().dispatchEvent(new Event("input", { bubbles: true })); }); };
const submit = async () => { await act(async () => document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))); };
const button = (name: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === name)!;
describe("edição do título da análise", () => {
  it("Cancelar não salva; Salvar envia só o título válido", async () => {
    const save = vi.fn(async () => true); const close = vi.fn();
    await act(async () => root.render(<AnalysisTitleDialog title="Resumo dos grupos" onSave={save} onClose={close} />));
    await fill("Progresso das visitas");
    await act(async () => button("Cancelar").click());
    expect(save).not.toHaveBeenCalled(); expect(close).toHaveBeenCalledTimes(1);
    close.mockClear(); await submit();
    expect(save).toHaveBeenCalledWith("Progresso das visitas"); expect(close).toHaveBeenCalledTimes(1);
  });
  it("vazio não grava e falha de salvamento mantém o texto na janela", async () => {
    const save = vi.fn(async () => false); const close = vi.fn();
    await act(async () => root.render(<AnalysisTitleDialog title="Resumo" onSave={save} onClose={close} />));
    await fill("  "); await submit(); expect(save).not.toHaveBeenCalled(); expect(document.querySelector('[role="alert"]')).not.toBeNull();
    await fill("Meu resumo"); await submit(); expect(save).toHaveBeenCalledWith("Meu resumo"); expect(close).not.toHaveBeenCalled(); expect(input().value).toBe("Meu resumo");
  });
  it("o lápis é independente de recolher e não aparece sem permissão de edição", async () => {
    const edit = vi.fn(); const section = { key: "summary", title: "Resumo dos grupos", congregation: "", period: "", createdAt: "", pages: [{ label: "Grupo 1", blocks: [] }] };
    await act(async () => root.render(<AnalysisCard id="c1" section={section} onEditTitle={edit} />));
    const pencil = document.querySelector<HTMLButtonElement>('[aria-label="Editar título: Resumo dos grupos"]')!;
    const toggle = document.querySelector('[aria-expanded]')!;
    await act(async () => pencil.click()); expect(edit).toHaveBeenCalledOnce(); expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await act(async () => root.render(<AnalysisCard id="c1" section={section} />));
    expect(document.querySelector('[aria-label="Editar título: Resumo dos grupos"]')).toBeNull();
  });
});
