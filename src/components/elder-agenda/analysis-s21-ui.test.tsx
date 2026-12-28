// @vitest-environment happy-dom
// Pauta: todo card com nomes e cada nome das listas abre o cartão S-21, como no Analisador.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { AnalysisCard } from "./AnalysisCard";
import { parseAnalysisFile } from "@/lib/elder-agenda/analysis-import";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement; let root: Root;
beforeEach(async () => { localStorage.clear(); await i18n.changeLanguage("pt"); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const rows = [["Setembro", true, "1", false, "", ""]];
const s21 = { maria: { name: "Maria Silva", cards: [{ year: 2026, rows, total: "" }] }, joao: { name: "João Lima", appt: "Ancião", cards: [{ year: 2026, rows, total: "" }] } };
const file = (withRefs: boolean) => JSON.stringify({ app: "visitasc-analise", version: 1, congregation: "Central", period: "Mar a Ago", sections: [{
  key: "summary", title: "Resumo dos grupos", ...(withRefs ? { s21 } : {}),
  pages: [{ label: "Grupo 1", blocks: [
    { t: "tiles", items: [{ label: "Anciãos", value: "1", ...(withRefs ? { people: [{ name: "João Lima", detail: "Grupo 1", ref: "joao" }] } : {}) }, { label: "Novos", value: "0" }] },
    { t: "list", title: "Novos batizados", items: [{ name: "Maria Silva", detail: "Grupo 1", ...(withRefs ? { ref: "maria" } : {}) }, { name: "Pedro Sem Cartão", detail: "" }] },
  ] }],
}] });
const btn = (text: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.includes(text));
const click = async (text: string) => { await act(async () => btn(text)!.click()); };
const ariaBtn = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const clickAria = async (label: string) => { await act(async () => ariaBtn(label)!.click()); };
const body = () => document.body.textContent ?? "";
async function open(withRefs: boolean) {
  const section = parseAnalysisFile(file(withRefs)).sections[0]!;
  await act(async () => root.render(<AnalysisCard id="c1" section={section} />));
  await click("Grupo 1");
}

describe("resumo duplo, Potenciais e navegação dos S-21", () => {
  it("abre pares, a lista ligada, Potenciais e passa ao S-21 seguinte", async () => {
    const section = parseAnalysisFile(JSON.stringify({ app: "visitasc-analise", version: 1, congregation: "Central", sections: [{
      key: "summary", title: "Resumo", s21, pages: [{ label: "Geral", blocks: [
        { t: "tiles", duo: [["bap", "unbap"]], items: [
          { key: "bap", label: "Publicadores", value: "2", hint: "2 batizados", people: [{ name: "Maria Silva", detail: "Grupo 1", ref: "maria" }, { name: "João Lima", detail: "Grupo 1", ref: "joao" }] },
          { key: "unbap", label: "Não batizados", value: "0" },
          { key: "studies", label: "Dirigem estudos", value: "1", people: [{ name: "Maria Silva", detail: "Grupo 1", ref: "maria" }], related: { label: "Sem estudos", people: [{ name: "João Lima", detail: "Grupo 1", ref: "joao" }] } },
        ] },
        { t: "potentials", title: "Potenciais designações", data: { total: "2", counts: ["2", "0", "0"], pages: [
          { label: "Pioneiros", blocks: [{ t: "list", title: "Pioneiros", items: [{ name: "Maria Silva", detail: "", ref: "maria" }, { name: "João Lima", detail: "", ref: "joao" }] }] },
          { label: "Servos", blocks: [] }, { label: "Anciãos", blocks: [] },
        ] } },
      ] }],
    }] })).sections[0]!;
    await act(async () => root.render(<AnalysisCard id="duplos" section={section} />));
    await click("Geral");
    expect(body()).toContain("2 batizados");
    await click("Publicadores");
    await click("Maria Silva");
    expect(ariaBtn("Próximo S-21")).toBeDefined();
    await clickAria("Próximo S-21");
    expect(body()).toContain("João Lima");
    await clickAria("S-21 anterior");
    expect(body()).toContain("Maria Silva");
    await click("Voltar");
    await click("Voltar");
    await click("Dirigem estudos");
    await click("Sem estudos");
    await click("João Lima");
    expect(body()).toContain("João Lima");
    await click("Voltar");
    await click("Voltar");
    await click("Potenciais designações");
    expect(btn("Pioneiros")).toBeDefined();
    await click("João Lima");
    expect(ariaBtn("Próximo S-21")).toBeDefined();
  });
});

describe("cartões S-21 na análise da Pauta", () => {
  it("um nome da lista abre o cartão S-21 e Voltar retorna à página", async () => {
    await open(true);
    expect(btn("Pedro Sem Cartão")).toBeUndefined();
    await click("Maria Silva");
    expect(body()).not.toContain("Novos batizados");
    expect(body()).toContain("Maria Silva");
    expect(body()).not.toContain("não veio no arquivo");
    await click("Voltar");
    expect(body()).toContain("Novos batizados");
  });
  it("um card com nomes abre a lista, o nome abre o cartão, e Voltar desfaz uma etapa por vez", async () => {
    await open(true);
    expect(btn("Novos")?.textContent).not.toBe("0Novos");
    await click("Anciãos");
    expect(body()).not.toContain("Novos batizados");
    await click("João Lima");
    expect(body()).toContain("Ancião");
    await click("Voltar");
    expect(btn("João Lima")).toBeDefined();
    await click("Voltar");
    expect(body()).toContain("Novos batizados");
  });
  it("análise importada antes continua abrindo, sem toques nos nomes", async () => {
    await open(false);
    expect(body()).toContain("Maria Silva");
    expect(btn("Maria Silva")).toBeUndefined();
    expect(btn("Anciãos")).toBeUndefined();
  });
});
