// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { saveBlob } from "@/lib/share";
import { ElderAllowList } from "./ElderAllowList";
import { JwHubExtensionGuideDialog } from "./JwHubExtensionGuideDialog";

vi.mock("@/lib/share", () => ({ saveBlob: vi.fn(async () => "downloaded") }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const saveMock = vi.mocked(saveBlob);
const { version } = JSON.parse(readFileSync("extension/visita-sc-jwhub/manifest.json", "utf8")) as { version: string };
let host: HTMLDivElement;
let root: Root;
let fetchMock: ReturnType<typeof vi.fn>;

const okResponse = () => ({ ok: true, status: 200, blob: async () => new Blob(["zip"], { type: "application/zip" }) });
const button = (text: string) => Array.from(document.querySelectorAll("button")).find((item) => item.textContent?.includes(text));
const ready = async () => {
  await act(async () => {
    await vi.waitFor(() => expect(button("Baixar VisitaSC_JwHub")?.disabled).toBe(false));
  });
};

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("pt");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  fetchMock = vi.fn(async () => okResponse());
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn(async () => undefined) } });
  saveMock.mockClear();
  saveMock.mockResolvedValue("downloaded");
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("guia da extensão JW Hub", () => {
  it("prepara o ZIP e salva o arquivo pelo toque", async () => {
    await act(async () => root.render(<JwHubExtensionGuideDialog onClose={vi.fn()} />));
    await ready();
    expect(fetchMock).toHaveBeenCalledWith(`/extensoes/visita-sc-jwhub.zip?v=${version}`, { cache: "no-cache" });
    await act(async () => button("Baixar VisitaSC_JwHub")!.click());
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveMock.mock.calls[0]?.[1]).toMatchObject({ filename: `VisitaSC_JwHub-v${version}.zip`, mimeType: "application/zip" });
  });

  it("mostra a versão atual e abre os passos de atualização", async () => {
    await act(async () => root.render(<JwHubExtensionGuideDialog onClose={vi.fn()} />));
    await ready();
    expect(document.body.textContent).toContain(`Versão atual: ${version}`);
    const steps = document.getElementById("jwhub-extension-update")!;
    expect(steps.hidden).toBe(true);
    await act(async () => button("Como atualizar")!.click());
    expect(steps.hidden).toBe(false);
    expect(steps.textContent).toContain(`mostra a versão ${version}`);
  });

  it("mostra nova tentativa quando o ZIP não pode ser preparado", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, blob: async () => new Blob() });
    await act(async () => root.render(<JwHubExtensionGuideDialog onClose={vi.fn()} />));
    await act(async () => {
      await vi.waitFor(() => expect(button("Tentar novamente")).toBeTruthy());
    });
    expect(button("Baixar VisitaSC_JwHub")?.disabled).toBe(true);
    await act(async () => button("Tentar novamente")!.click());
    await ready();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("aberto pela Escola, o passo final fala dos alunos", async () => {
    await act(async () => root.render(<JwHubExtensionGuideDialog purpose="school" onClose={vi.fn()} />));
    await ready();
    expect(document.body.textContent).toContain("Importar alunos");
    expect(document.body.textContent).not.toContain("filtre a lista por “Ancião”");
  });

  it("copia o endereço do Chrome e confirma na tela", async () => {
    await act(async () => root.render(<JwHubExtensionGuideDialog onClose={vi.fn()} />));
    await ready();
    await act(async () => button("Copiar endereço do Chrome")!.click());
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("chrome://extensions");
    expect(document.body.textContent).toContain("Endereço copiado");
  });

  it("abre pela Lista de anciãos sem disparar a importação", async () => {
    const onImport = vi.fn();
    await act(async () => root.render(
      <ElderAllowList
        allowed={[]}
        devices={[]}
        needsApproval={false}
        fromCopy
        busy={null}
        onToggle={vi.fn()}
        onImport={onImport}
        onAdd={vi.fn(async () => true)}
        onRemove={vi.fn()}
      />,
    ));
    await act(async () => button("Extensão JW Hub")!.click());
    expect(document.body.textContent).toContain("Instalar a extensão no computador");
    expect(onImport).not.toHaveBeenCalled();
    await act(async () => button("Entendi")!.click());
    expect(document.body.textContent).not.toContain("Instalar a extensão no computador");
  });

  it("no aplicativo Android o guia mostra o link do site e nunca busca o ZIP", async () => {
    (window as unknown as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true };
    try {
      await act(async () => root.render(
        <ElderAllowList allowed={[]} devices={[]} needsApproval={false} fromCopy busy={null} onToggle={vi.fn()} onImport={vi.fn()} onAdd={vi.fn(async () => true)} onRemove={vi.fn()} />,
      ));
      expect(button("Importar arquivo")).toBeTruthy();
      await act(async () => button("Extensão JW Hub")!.click());
      expect(document.body.textContent).toContain("https://visitasc.com.br");
      expect(button("Baixar VisitaSC_JwHub")).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
      await act(async () => button("Copiar link")!.click());
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("https://visitasc.com.br");
    } finally {
      delete (window as unknown as { Capacitor?: unknown }).Capacitor;
    }
  });
});
