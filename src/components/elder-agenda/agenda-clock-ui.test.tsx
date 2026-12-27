// @vitest-environment happy-dom
// Relógio único da Pauta na tela: ordem das três linhas, regressiva/cronômetro, tempo total,
// tópicos fora do total, modo "acompanhar" dos anciãos e a demonstração do Resumo da semana.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import "@/i18n";
import i18n from "@/i18n";
import type { NumberedBlock, AgendaCard } from "@/lib/elder-agenda/agenda";
import { setFollow } from "@/lib/elder-agenda/topic-clock";
import { buildSnap, followFromSnap } from "@/lib/elder-agenda/topic-clock-sync";
import { emptyClock, toggle } from "@/lib/elder-agenda/topic-clock";
import { AgendaTopicRow } from "./AgendaTopicPill";
import { ElderInfoResponses } from "./ElderInfoResponses";

const confirmAnswer = vi.hoisted(() => ({ ok: true, asked: [] as string[] }));
vi.mock("@/components/ui/app-dialogs", () => ({ appConfirm: async (o: { description?: string } | string) => { confirmAnswer.asked.push(typeof o === "string" ? o : o.description ?? ""); return confirmAnswer.ok; } }));
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const blk = (id: string, title: string, minutes: number, n: number): NumberedBlock => ({ block: { id, title, minutes, hidden: false, cards: [] }, n, startMin: 0 });
const list = [blk("a", "Encorajamento", 15, 1), blk("b", "Cartas", 5, 2), blk("c", "Oração final", 2, 3)];
let host: HTMLDivElement; let root: Root;
const q = (sel: string) => host.querySelector<HTMLElement>(sel);
const byLabel = (label: string) => Array.from(host.querySelectorAll<HTMLElement>("button")).find((b) => b.getAttribute("aria-label") === label) ?? null;
const click = async (el: HTMLElement | null) => { expect(el).not.toBeNull(); await act(async () => { el!.click(); }); };
const render = async (ui: React.ReactNode) => { await act(async () => { root.render(ui); }); };

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date("2026-12-27T19:30:00") });
  localStorage.clear(); await i18n.changeLanguage("pt");
  host = document.createElement("div"); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); setFollow("v1", null); vi.useRealTimers(); });

describe("relógio da Pauta na tela", () => {
  it("mostra título, comandos e Próximo nessa ordem, e conta o tempo total", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    const topic = q('[data-testid="agenda-clock-topic"]')!; const time = q('[data-testid="agenda-clock-time"]')!;
    expect(topic.textContent).toBe("1. Encorajamento");
    expect(time.textContent).toBe("faltam 15:00");
    const next = Array.from(host.querySelectorAll("p")).find((p) => p.textContent === "Próximo: Cartas")!;
    const pos = (a: Node, b: Node) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(pos(topic, time)).toBeTruthy(); expect(pos(time, next)).toBeTruthy();
    expect(host.textContent).toContain("Começa a contar no primeiro play");
    expect(host.textContent).toContain("/ 22 min");

    await click(byLabel("Iniciar tempo do tópico"));
    await act(async () => { vi.advanceTimersByTime(65_000); });
    expect(q('[data-testid="agenda-clock-total"]')!.textContent).toBe("00:01:05");
    expect(time.textContent).toBe("faltam 13:55");
    expect(host.textContent).toContain("Início 19:30");
    expect(host.textContent).toContain("Fim previsto 19:52");
    expect(byLabel("Pausar tempo do tópico")).not.toBeNull();
  });

  it("tocar no tempo alterna entre regressiva e cronômetro e a escolha fica guardada", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    await click(byLabel("Iniciar tempo do tópico"));
    await act(async () => { vi.advanceTimersByTime(30_000); });
    const time = q('[data-testid="agenda-clock-time"]')!;
    expect(time.textContent).toBe("faltam 14:30");
    await click(time);
    expect(time.textContent).toBe("0:30");
    expect(JSON.parse(localStorage.getItem("agendaClock.prefs")!).mode).toBe("up");
    await click(time);
    expect(time.textContent).toBe("faltam 14:30");
  });

  it("muda de cor no último minuto e ao passar do tempo, e mostra o atraso", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    await click(byLabel("Próximo tópico")); await click(byLabel("Próximo tópico")); // Oração final, 2 min
    await click(byLabel("Iniciar tempo do tópico"));
    const time = q('[data-testid="agenda-clock-time"]')!;
    await act(async () => { vi.advanceTimersByTime(30_000); });
    expect(time.className).toContain("text-timer-ok");
    await act(async () => { vi.advanceTimersByTime(40_000); });
    expect(time.className).toContain("text-timer-warn");
    await act(async () => { vi.advanceTimersByTime(80_000); });
    expect(time.className).toContain("text-timer-over");
    expect(time.textContent).toBe("+0:30");
  });

  it("tópico desmarcado sai do tempo total", async () => {
    localStorage.setItem("agendaTopicRow.listOpen", "1");
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    expect(host.textContent).toContain("/ 22 min");
    const box = Array.from(host.querySelectorAll<HTMLElement>('[role="checkbox"]')).find((b) => b.getAttribute("aria-label")?.endsWith("Oração final"))!;
    expect(box.getAttribute("aria-checked")).toBe("true");
    await click(box);
    expect(box.getAttribute("aria-checked")).toBe("false");
    expect(host.textContent).toContain("/ 20 min");
  });

  it("fica escondido no modo leitura até ligar o relógio", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} />);
    expect(q('[data-testid="agenda-clock"]')).toBeNull();
  });

  it("tela cheia parada por 1 minuto pergunta se esqueceu de iniciar e desconta o tempo", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force fullscreen />);
    expect(q('[role="alert"]')).toBeNull();
    await act(async () => { vi.advanceTimersByTime(61_000); });
    expect(q('[role="alert"]')!.textContent).toContain("Esqueceu de iniciar o tempo?");
    const discount = Array.from(host.querySelectorAll<HTMLElement>("button")).find((b) => b.textContent?.startsWith("Descontar"))!;
    await click(discount);
    expect(q('[role="alert"]')).toBeNull();
    expect(q('[data-testid="agenda-clock-total"]')!.textContent).toBe("00:01:01");
  });

  it("ancião que recebe o relógio do superintendente só acompanha, sem comandos", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} />);
    const sc = toggle(emptyClock(), ["a", "b", "c"], Date.now() - 120_000);
    await act(async () => { setFollow("v1", followFromSnap(buildSnap(sc, list.map((x) => ({ id: x.block.id, minutes: x.block.minutes })), Date.now()), Date.now())); });
    expect(q('[data-testid="agenda-clock-time"]')!.textContent).toBe("faltam 13:00");
    expect(host.textContent).toContain("Ao vivo com o superintendente");
    expect(byLabel("Iniciar tempo do tópico")).toBeNull(); expect(byLabel("Pausar tempo do tópico")).toBeNull();
    expect(byLabel("Zerar tópico")).toBeNull(); expect(byLabel("Próximo tópico")).toBeNull();
    // sinal caiu: continua contando neste aparelho
    await act(async () => { vi.advanceTimersByTime(20_000); });
    expect(q('[data-testid="agenda-clock-time"]')!.textContent).toBe("faltam 12:40");
    expect(host.textContent).toContain("Sem sinal — contando neste aparelho");
  });
});

describe("Pauta no Resumo da semana (demonstração)", () => {
  const card = { id: "c1", type: "eldersInfo", responses: [], questions: [], checklist: [] } as unknown as AgendaCard;
  it("mostra o botão dos anciãos e não abre o formulário nem grava", async () => {
    const commit = vi.fn(async () => true);
    await render(<ElderInfoResponses card={card} isSc={false} canWrite myHash="" onCommit={commit} demo />);
    const btn = Array.from(host.querySelectorAll<HTMLElement>("button")).find((b) => b.textContent?.includes("Inserir informações sobre o assunto"))!;
    expect(btn).toBeTruthy();
    expect(btn.getAttribute("data-guide")).toBe("respond");
    await click(btn);
    expect(document.body.textContent).not.toContain("Minhas informações");
    expect(commit).not.toHaveBeenCalled();
  });
  it("sem permissão de escrita o botão não aparece", async () => {
    await render(<ElderInfoResponses card={card} isSc={false} canWrite={false} myHash="" onCommit={async () => true} />);
    expect(host.textContent).not.toContain("Inserir informações sobre o assunto");
  });
});

describe("pausar e encerrar a reunião na tela", () => {
  const flush = async () => { await act(async () => { await Promise.resolve(); await Promise.resolve(); }); };
  beforeEach(() => { confirmAnswer.ok = true; confirmAnswer.asked = []; });
  it("antes do primeiro play não há botões de pausar nem encerrar", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    expect(byLabel("Pausar a reunião")).toBeNull(); expect(byLabel("Encerrar a reunião")).toBeNull();
  });
  it("pausar pede confirmação, congela o total e ao retomar risca o fim previsto antigo", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    await click(byLabel("Iniciar tempo do tópico"));
    await act(async () => { vi.advanceTimersByTime(60_000); });
    confirmAnswer.ok = false;
    await click(byLabel("Pausar a reunião")); await flush();
    expect(q('[data-testid="agenda-clock-paused"]')).toBeNull();
    confirmAnswer.ok = true;
    await click(byLabel("Pausar a reunião")); await flush();
    expect(confirmAnswer.asked[0]).toContain("Pausar a reunião?");
    expect(q('[data-testid="agenda-clock-paused"]')!.textContent).toContain("Pausada às 19:31");
    await act(async () => { vi.advanceTimersByTime(11 * 60_000); });
    expect(q('[data-testid="agenda-clock-total"]')!.textContent).toBe("00:01:00");
    expect(q('[data-testid="agenda-clock-time"]')!.textContent).toBe("faltam 14:00");
    const resume = Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Retomar")!;
    await click(resume);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(q('[data-testid="agenda-clock-first-end"]')!.textContent).toBe("19:52");
    expect(q('[data-testid="agenda-clock-first-end"]')!.tagName).toBe("S");
    expect(q('[data-testid="agenda-clock-end"]')!.textContent).toBe("20:03");
    expect(host.textContent).toContain("Pausa 11 min");
    expect(q('[data-testid="agenda-clock-delay"]')!.textContent).toBe("No horário");
  });
  it("encerrar pede confirmação, para a contagem e deixa só o Zerar", async () => {
    await render(<AgendaTopicRow visitId="v1" list={list} force />);
    await click(byLabel("Iniciar tempo do tópico"));
    await act(async () => { vi.advanceTimersByTime(120_000); });
    await click(byLabel("Encerrar a reunião")); await flush();
    expect(confirmAnswer.asked[0]).toContain("Encerrar a reunião?");
    await act(async () => { vi.advanceTimersByTime(30 * 60_000); });
    expect(q('[data-testid="agenda-clock-ended"]')!.textContent).toContain("Reunião encerrada · 19:30 – 19:32");
    expect(q('[data-testid="agenda-clock-total"]')!.textContent).toBe("00:02:00");
    expect(byLabel("Pausar a reunião")).toBeNull(); expect(byLabel("Encerrar a reunião")).toBeNull();
    expect((byLabel("Iniciar tempo do tópico") as HTMLButtonElement).disabled).toBe(true);
    const reset = Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Zerar")!;
    await click(reset); await flush();
    expect(q('[data-testid="agenda-clock-ended"]')).toBeNull();
    expect(host.textContent).toContain("Começa a contar no primeiro play");
  });
});
