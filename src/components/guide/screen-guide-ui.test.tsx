// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { ScreenGuide } from "./ScreenGuide";
import { restartScreenGuide, screenGuideSeen } from "@/lib/screen-guide";
import { startAutoGuide, finishGuide } from "@/lib/first-run";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement; let root: Root;
beforeEach(async () => {
  vi.useFakeTimers(); localStorage.clear(); await i18n.changeLanguage("pt");
  Element.prototype.scrollIntoView = () => undefined;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); });
const card = () => document.querySelector('[data-testid="screen-guide"]');
const button = (name: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === name)!;
const tick = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); };

describe("acesso guiado das telas", () => {
  it("abre uma vez, percorre os passos e não volta depois de concluir", async () => {
    await act(async () => root.render(<><div data-guide="study-tabs" /><ScreenGuide id="notes" /></>));
    expect(card()).toBeNull();
    await tick(900);
    expect(card()?.textContent).toContain("Passo 1 de 3");
    expect(card()?.textContent).toContain("Áreas desta tela");
    await act(async () => button("Próximo").click());
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Esboços e tela cheia");
    await act(async () => button("Concluir").click());
    expect(card()).toBeNull(); expect(screenGuideSeen("notes")).toBe(true);
    await act(async () => root.render(<ScreenGuide key="again" id="notes" />));
    await tick(3000); expect(card()).toBeNull();
    await act(async () => restartScreenGuide("notes"));
    expect(card()?.textContent).toContain("Passo 1 de 2");
  });
  it("Pular marca como visto; sem item na tela o passo opcional some", async () => {
    await act(async () => root.render(<ScreenGuide id="elderPanel" />));
    await tick(900); expect(card()).toBeNull();
    await act(async () => root.render(<><div data-guide="guest-tabs" /><ScreenGuide key="b" id="elderPanel" /></>));
    await tick(900); expect(card()?.textContent).toContain("Passo 1 de 1");
    await act(async () => button("Pular").click());
    expect(screenGuideSeen("elderPanel")).toBe(true);
  });
  it("espera o guia do Perfil terminar antes de abrir", async () => {
    startAutoGuide(2);
    await act(async () => root.render(<ScreenGuide id="home" />));
    await tick(4000); expect(card()).toBeNull();
    finishGuide();
    await tick(1600); expect(card()?.textContent).toContain("Sincronizar");
  });
  it("guias do Circuito: Itinerário, Congregações e Grandes Eventos abrem uma vez com seus passos", async () => {
    await act(async () => root.render(<><button data-guide="itin-add" /><div data-guide="circuit-pills" /><ScreenGuide id="itinerary" /></>));
    await tick(900);
    expect(card()?.textContent).toContain("Passo 1 de 2"); expect(card()?.textContent).toContain("Importar o itinerário");
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Atalhos do Circuito");
    await act(async () => button("Concluir").click());
    expect(screenGuideSeen("itinerary")).toBe(true);

    await act(async () => root.render(<><div data-guide="itin-code" /><ScreenGuide key="c" id="congregations" /></>));
    await tick(900);
    expect(card()?.textContent).toContain("Passo 1 de 3"); expect(card()?.textContent).toContain("Congregações e código");
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Aprovar ou Recusar");
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Aparelhos conectados");
    await act(async () => button("Concluir").click());

    await act(async () => root.render(<ScreenGuide key="e" id="bigEvents" />));
    await tick(900);
    expect(card()?.textContent).toContain("Importar a programação");
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Link único + PIN");
    await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Controle de tempo");
    await act(async () => button("Pular").click());
    expect(screenGuideSeen("bigEvents")).toBe(true); expect(screenGuideSeen("home")).toBe(false);
  });
  it("Escola: não abre por cima do guia de Grandes Eventos e percorre 5 passos uma vez", async () => {
    await act(async () => root.render(<ScreenGuide key="e" id="bigEvents" />));
    await tick(900);
    await act(async () => root.render(<><ScreenGuide key="e" id="bigEvents" /><div data-guide="school-details" /><ScreenGuide key="s" id="pioneerSchool" /></>));
    await tick(3000);
    expect(document.querySelectorAll('[data-testid="screen-guide"]')).toHaveLength(1);
    expect(card()?.textContent).toContain("Importar a programação");
    await act(async () => button("Pular").click());
    await tick(1600);
    expect(card()?.textContent).toContain("Passo 1 de 5");
    for (let i = 0; i < 4; i++) await act(async () => button("Próximo").click());
    expect(card()?.textContent).toContain("Sessões de treino");
    await act(async () => button("Concluir").click());
    expect(screenGuideSeen("pioneerSchool")).toBe(true); expect(screenGuideSeen("pioneerSchoolNew")).toBe(false);
  });
});
