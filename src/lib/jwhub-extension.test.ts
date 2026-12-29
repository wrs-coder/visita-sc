// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseJwHubElderList } from "./jwhub-elder-list";

type Person = { name: string; fullName: string; jwUsername: string | null };
type Result = {
  canExport: boolean; canExportElders: boolean; reason: string; eldersReason: string; suggestedKind: string | null;
  loaded: number; totalOnPage: number; total: number; duplicates: number; missingUser: number;
  groups: Array<{ congregation: string; number: string | null; people: Person[] }>;
};
const source = readFileSync("extension/visita-sc-jwhub/reader-core.js", "utf8");
const sandbox = runInNewContext(`(() => { ${source}; return globalThis.VisitaScJwHubReader; })()`) as {
  readDocument: (doc: Document) => Result;
  buildExport: (result: unknown, options: { kind: string; target: string; createdAt: string }) => Record<string, unknown>;
};
const AT = "2026-12-29T12:00:00Z";

type CardOptions = { name?: string; user?: string | null; badges?: string[]; cong?: string };
function card(options: CardOptions = {}) {
  const name = options.name ?? "Silva, João Carlos";
  const user = options.user === undefined ? "5JoaoCarlos" : options.user;
  // Os selos ficam grudados, sem espaço entre eles, como na página real.
  const badges = (options.badges ?? ["Ancião"]).map((badge) => `<li><span>${badge}</span></li>`).join("");
  const email = user ? `<bdi dir="ltr" class="email text-break-word">${user}@jwpub.org</bdi>` : "";
  return `<article class="card hide-for-print"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">${name}</span></ptrn-transliteration><ptrn-transliteration hidden="true"><span class="transliteration__vernacular">${name}</span></ptrn-transliteration></div><ul class="badges">${badges}</ul><dl class="data"><div class="data__pair"><dt>Idade</dt><dd>41,6</dd></div><div class="data__pair"><dt>E-mail</dt><dd>${email}</dd></div><div class="data__pair"><dt>Celular</dt><dd>+244 900 000 000</dd></div><div class="data__pair"><dt>Congregação</dt><dd>${options.cong ?? "Vila Nova 02 (12345)"}</dd></div></dl></article>`;
}
function page(cards: string[], options: { loaded?: number; total?: number; button?: string; chips?: string } = {}) {
  const loaded = options.loaded ?? cards.length;
  const total = options.total ?? loaded;
  document.body.innerHTML = `${options.chips ?? ""}<p class="text-small g500">Mostrando: ${loaded} de ${total}</p>${options.button ? `<button data-dd-action-name="Common_BtnLoadXMore">${options.button}</button>` : ""}${cards.join("")}`;
  return document;
}

describe("extensão JW Hub — leitura da estrutura real sanitizada", () => {
  it("lê o nome visível, ignora a cópia oculta e coloca o primeiro nome na frente", () => {
    const result = sandbox.readDocument(page([card()], { button: "Carregar mais 0" }));
    expect(result.canExport).toBe(true);
    expect(result.groups[0]?.people[0]).toEqual({ name: "Silva, João Carlos", fullName: "João Carlos Silva", jwUsername: "5JoaoCarlos" });
    expect(result.groups[0]?.number).toBe("12345");
  });

  it("75 de 119 bloqueia; lista completa não depende das palavras Carregar mais", () => {
    const incomplete = sandbox.readDocument(page([card()], { loaded: 75, total: 119, button: "Load 44 more" }));
    expect(incomplete.canExport).toBe(false);
    expect(incomplete.reason).toBe("incomplete");
    document.body.innerHTML = `<p class="text-small g500">Showing: 1 of 1</p>${card()}`;
    expect(sandbox.readDocument(document).canExport).toBe(true);
  });

  it("confia no filtro: dois selos grudados, em qualquer ordem, ou nenhum selo de ancião não bloqueiam", () => {
    const result = sandbox.readDocument(page([
      card({ name: "Amadeu, José", user: "1JoseAmadeu", badges: ["Pioneiro", "Ancião"] }),
      card({ name: "Costa, Pedro", user: "2PedroCosta", badges: ["Ancião", "Pioneiro"] }),
      card({ name: "Lima, Rui", user: "3RuiLima", badges: ["Pioneiro"] }),
      card({ name: "Melo, Ivo", user: "4IvoMelo", badges: [] }),
    ]));
    expect(result.reason).toBe("ready");
    expect(result.canExportElders).toBe(true);
    expect(result.total).toBe(4);
  });

  it("continua recusando registro sem nome ou congregação e contagem divergente", () => {
    expect(sandbox.readDocument(page([card({ cong: "" })])).reason).toBe("records");
    expect(sandbox.readDocument(page([card({ name: "" })])).reason).toBe("records");
    expect(sandbox.readDocument(page([card(), card()], { loaded: 1, total: 1 })).reason).toBe("cards");
  });

  it("sem usuário (ou domínio parecido): bloqueia só o arquivo do Visita SC", () => {
    for (const doc of [page([card({ user: null })]), (() => { const d = page([card()]); d.querySelector("bdi.email")!.textContent = "joao@jwpub.evil.org"; return d; })()]) {
      const result = sandbox.readDocument(doc);
      expect(result.canExport).toBe(true);
      expect(result.canExportElders).toBe(false);
      expect(result.eldersReason).toBe("noUser");
      expect(() => sandbox.buildExport(result, { kind: "elder", target: "visitasc", createdAt: AT })).toThrow();
      expect(sandbox.buildExport(result, { kind: "ms", target: "analisador", createdAt: AT })).toMatchObject({ kind: "ms" });
    }
  });

  it("deduplica o mesmo usuário dentro da congregação sem apagar os demais", () => {
    const result = sandbox.readDocument(page([card(), card()]));
    expect(result.reason).toBe("ready");
    expect(result.total).toBe(1);
    expect(result.duplicates).toBe(1);
  });

  it("o arquivo do Visita SC mantém o formato que o aplicativo já lê", () => {
    const result = sandbox.readDocument(page([card(), card({ name: "Amadeu, José", user: "1JoseAmadeu", badges: ["Pioneiro", "Ancião"] })]));
    const file = sandbox.buildExport(result, { kind: "elder", target: "visitasc", createdAt: AT });
    expect(file).toMatchObject({ format: "visita-sc-jwhub-elders", version: 1, source: { loaded: 2, total: 2, elders: 2 } });
    const parsed = parseJwHubElderList(JSON.stringify(file));
    expect(parsed.total).toBe(2);
    expect(parsed.groups[0]?.elders.map((elder) => elder.fullName)).toEqual(["João Carlos Silva", "José Amadeu"]);
    expect(() => sandbox.buildExport(result, { kind: "ms", target: "visitasc", createdAt: AT })).toThrow();
  });

  it("o arquivo do Analisador leva só nome e congregação, sem e-mail, usuário ou telefone", () => {
    const result = sandbox.readDocument(page([card(), card({ name: "Lima, Rui", user: null, cong: "Rio Seco (20001)" })]));
    const file = sandbox.buildExport(result, { kind: "rp", target: "analisador", createdAt: AT });
    expect(file).toEqual({
      format: "visita-sc-jwhub-list", version: 1, kind: "rp", createdAt: AT, source: { loaded: 2, total: 2, people: 2 }, warnings: [],
      groups: [{ congregation: "Vila Nova 02", number: "12345", names: ["Silva, João Carlos"] }, { congregation: "Rio Seco", number: "20001", names: ["Lima, Rui"] }],
    });
    const text = JSON.stringify(file);
    expect(text).not.toMatch(/jwpub|5JoaoCarlos|\+244/);
    expect(() => sandbox.buildExport(result, { kind: "outro", target: "analisador", createdAt: AT })).toThrow();
  });

  it("sugere o tipo só com um único filtro ativo conhecido; na dúvida não sugere", () => {
    const chip = (label: string) => `<button class="chip" type="button"><span>${label}</span></button>`;
    expect(sandbox.readDocument(page([card()], { chips: chip("Ancião") })).suggestedKind).toBe("elder");
    expect(sandbox.readDocument(page([card()], { chips: chip("Ministerial servant") })).suggestedKind).toBe("ms");
    expect(sandbox.readDocument(page([card()], { chips: chip("Precursor regular") })).suggestedKind).toBe("rp");
    expect(sandbox.readDocument(page([card()], { chips: chip("Petição para Fazer Mais no Serviço (A-2)") })).suggestedKind).toBe("a2");
    expect(sandbox.readDocument(page([card()], { chips: chip("Ancião") + chip("Pioneiro regular") })).suggestedKind).toBeNull();
    expect(sandbox.readDocument(page([card({ badges: ["Ancião"] })])).suggestedKind).toBeNull();
  });
});
