// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseJwHubElderList } from "./jwhub-elder-list";

type Person = { name: string; fullName: string; jwUsername: string | null; roles: string[] };
type Filters = { found: boolean; consistent: boolean; pills: string[]; kinds: string[]; none: boolean; suggestedKind: string | null };
type Result = {
  canExport: boolean; canExportElders: boolean; reason: string; eldersReason: string; suggestedKind: string | null; filters: Filters; rolesUnread: boolean;
  loaded: number; totalOnPage: number; total: number; duplicates: number; missingUser: number;
  groups: Array<{ congregation: string; number: string | null; people: Person[] }>;
};
const source = readFileSync("extension/visita-sc-jwhub/reader-core.js", "utf8");
const sandbox = runInNewContext(`(() => { ${source}; return globalThis.VisitaScJwHubReader; })()`) as {
  readDocument: (doc: Document) => Result;
  buildExport: (result: unknown, options: { kind: string; target: string; createdAt: string }) => Record<string, unknown>;
};
const AT = "2026-12-29T12:00:00Z";

type CardOptions = { name?: string; user?: string | null; badges?: string[]; cong?: string; modes?: string };
function card(options: CardOptions = {}) {
  const name = options.name ?? "Silva, João Carlos";
  const user = options.user === undefined ? "5JoaoCarlos" : options.user;
  // Os selos ficam grudados, sem espaço entre eles, como na página real.
  const badges = (options.badges ?? ["Ancião"]).map((badge) => `<li class="list__item"><span class="badge--default badge"><span>${badge}</span></span></li>`).join("");
  const modes = options.modes ? `<div class="data__pair"><dt class="data__label">Modalidades</dt><dd class="data__value"> ${options.modes} </dd></div>` : "";
  const email = user ? `<bdi dir="ltr" class="email text-break-word">${user}@jwpub.org</bdi>` : "";
  return `<article class="card hide-for-print"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">${name}</span></ptrn-transliteration><ptrn-transliteration hidden="true"><span class="transliteration__vernacular">${name}</span></ptrn-transliteration></div><ptrn-badges><ul class="margin-bottom-05 badges list list--inline">${badges}</ul></ptrn-badges><dl class="data"><div class="data__pair"><dt>Idade</dt><dd>41,6</dd></div><div class="data__pair"><dt>E-mail</dt><dd>${email}</dd></div><div class="data__pair"><dt>Celular</dt><dd>+244 900 000 000</dd></div><div class="data__pair"><dt>Congregação</dt><dd>${options.cong ?? "Vila Nova 02 (12345)"}</dd></div>${modes}</dl></article>`;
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
    expect(result.groups[0]?.people[0]).toEqual({ name: "Silva, João Carlos", fullName: "João Carlos Silva", jwUsername: "5JoaoCarlos", roles: ["elder"] });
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
      format: "visita-sc-jwhub-list", version: 2, kind: "rp", createdAt: AT, source: { loaded: 2, total: 2, people: 2 }, warnings: [], filters: [],
      groups: [{ congregation: "Vila Nova 02", number: "12345", people: [{ name: "Silva, João Carlos", roles: ["elder"] }] }, { congregation: "Rio Seco", number: "20001", people: [{ name: "Lima, Rui", roles: ["elder"] }] }],
    });
    const text = JSON.stringify(file);
    expect(text).not.toMatch(/jwpub|5JoaoCarlos|\+244/);
    expect(() => sandbox.buildExport(result, { kind: "outro", target: "analisador", createdAt: AT })).toThrow();
  });

});

// Trecho real da área de filtros (29/12), sem dados pessoais: botões rápidos + pílulas + contador.
function filterBar(options: { on?: number[]; pills?: string[]; declared?: number; labels?: string[]; noPills?: boolean } = {}) {
  const labels = options.labels ?? ["Ancião", "Servo ministerial", "Pioneiro regular"];
  const pills = options.pills ?? [];
  const quick = labels.map((label, index) => `<button type="button" class="button ${(options.on ?? []).includes(index) ? "bg-p100" : "bg-g0"}"><span class="p700">${label}</span></button>`).join("");
  const list = pills.map((text) => `<ptrn-pill class="list__item"><li class="pills-list__item list__item"><span class="pill--default pill"><span class="pill__text"><span>${text}</span></span><button type="button" class="clickable pill__remove" aria-label="Remover"></button></span></li></ptrn-pill>`).join("");
  const area = options.noPills ? "" : `<ptrn-pills class="pills"><article><div class="grid"><div class="grid__item"><p class="text-normal">Filtros ativos: ${options.declared ?? pills.length}</p></div><div class="grid__item"><button type="button" class="pills__clear-button"><span>Limpar tudo</span></button></div></div><details class="pills__details"><summary class="pills__summary"><span>Mostrar mais</span></summary><ul class="pills-list list">${list}</ul></details></article></ptrn-pills>`;
  return `<div class="bg-g0 padding-1 margin-top-2"><div class="padding-left-1 grid buttons">${quick}<button type="button" class="button bg-g0"><div class="grid grid--nowrap"><span class="p700">Privilégios</span></div></button><a class="button button--primary" href="#">Filtros…</a></div>${area}</div>`;
}
const A2 = "Petição para Fazer Mais no Serviço de Jeová (A-2)";

describe("extensão JW Hub — filtros reais e designações de cada pessoa", () => {
  const read = (chips: string, cards = [card()]) => sandbox.readDocument(page(cards, { chips }));
  it("um filtro de tipo, com ou sem congregação, sugere o tipo e lista as pílulas", () => {
    const one = read(filterBar({ on: [0], pills: ["Ancião"] }));
    expect(one.suggestedKind).toBe("elder"); expect(one.canExportElders).toBe(true);
    const two = read(filterBar({ on: [1], pills: ["Servo ministerial", "Cidade do Sequele 02"] }));
    expect(two.suggestedKind).toBe("ms"); expect(two.filters.pills).toEqual(["Servo ministerial", "Cidade do Sequele 02"]);
    expect(read(filterBar({ on: [2], pills: ["Pioneiro regular"] })).suggestedKind).toBe("rp");
    expect(read(filterBar({ pills: [A2, "Cidade do Sequele 02"] })).suggestedKind).toBe("a2");
  });
  it("botão rápido ligado vale em outro idioma, pela posição", () => {
    const r = read(filterBar({ on: [0], pills: ["Vanhin"], labels: ["Vanhin", "Avustava", "Tienraivaaja"] }));
    expect(r.suggestedKind).toBe("elder"); expect(r.canExportElders).toBe(true);
  });
  it("Petição A-2 + Ancião não sugere tipo; contador divergente também não", () => {
    const combo = read(filterBar({ on: [0], pills: [A2, "Ancião", "Cidade do Sequele 02"] }));
    expect(combo.suggestedKind).toBeNull(); expect(combo.filters.kinds.sort()).toEqual(["a2", "elder"]); expect(combo.canExportElders).toBe(true);
    const off = read(filterBar({ on: [0], pills: ["Ancião"], declared: 3 }));
    expect(off.filters.consistent).toBe(false); expect(off.suggestedKind).toBeNull();
  });
  it("sem filtro ou sem o filtro Ancião: o arquivo do Visita SC fica bloqueado, o do Analisador não", () => {
    const none = read(filterBar());
    expect(none.filters.none).toBe(true); expect(none.canExport).toBe(true); expect(none.eldersReason).toBe("noFilter");
    const rp = read(filterBar({ on: [2], pills: ["Pioneiro regular"] }));
    expect(rp.eldersReason).toBe("notElderFilter");
    expect(() => sandbox.buildExport(rp, { kind: "elder", target: "visitasc", createdAt: AT })).toThrow();
    expect(sandbox.buildExport(rp, { kind: "rp", target: "analisador", createdAt: AT })).toMatchObject({ kind: "rp", filters: ["Pioneiro regular"] });
  });
  it("página sem área de filtros continua como antes: o usuário escolhe", () => {
    const r = sandbox.readDocument(page([card()]));
    expect(r.filters.found).toBe(false); expect(r.suggestedKind).toBeNull(); expect(r.canExportElders).toBe(true);
  });
  it("lê as designações de cada pessoa: selos um a um e pioneiro regular pelas Modalidades", () => {
    const r = read(filterBar({ pills: [A2] }), [
      card({ name: "Silva, Pedro", user: "1PedroSilva", badges: ["Secretário", "Pioneiro", "Ancião"], modes: "Pioneiro regular" }),
      card({ name: "Vita, Domingas", user: null, badges: ["Pioneiro"], modes: "Pioneiro regular" }),
      card({ name: "Tomás, Júlio", user: "3JulioTomas", badges: ["Servo ministerial"] }),
      card({ name: "Lima, Ana", user: null, badges: ["Pioneiro"] }),
      card({ name: "Dias, Rui", user: null, badges: [] }),
    ]);
    expect(r.groups[0]?.people.map((person) => person.roles)).toEqual([["elder", "rp"], ["rp"], ["ms"], [], []]);
    expect(r.rolesUnread).toBe(false);
    const file = sandbox.buildExport(r, { kind: "a2", target: "analisador", createdAt: AT }) as { version: number; groups: { people: unknown[] }[] };
    expect(file.version).toBe(2);
    expect(file.groups[0]?.people[0]).toEqual({ name: "Silva, Pedro", roles: ["elder", "rp"] });
  });
  it("selos em idioma desconhecido não bloqueiam: o arquivo sai sem designações", () => {
    const r = read("", [card({ badges: ["Vanhin"] })]);
    expect(r.canExport).toBe(true); expect(r.rolesUnread).toBe(true);
    const file = sandbox.buildExport(r, { kind: "elder", target: "analisador", createdAt: AT }) as { groups: { people: unknown[] }[] };
    expect(file.groups[0]?.people[0]).toEqual({ name: "Silva, João Carlos", roles: null });
  });
  it("o arquivo do Visita SC com a lista de filtros continua aceito pelo aplicativo", () => {
    const r = read(filterBar({ on: [0], pills: ["Ancião", "Cidade do Sequele 02"] }));
    const file = sandbox.buildExport(r, { kind: "elder", target: "visitasc", createdAt: AT });
    expect(file).toMatchObject({ format: "visita-sc-jwhub-elders", version: 1, filters: ["Ancião", "Cidade do Sequele 02"] });
    expect(parseJwHubElderList(JSON.stringify(file)).total).toBe(1);
  });
  it("lê Início como pioneiro regular só na lista de pioneiros do Analisador, sem contatos", () => {
    const rpCard = `<article class="card"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">Souza, Maria</span></ptrn-transliteration></div><ul class="badges"><li>Pioneiro</li></ul><dl class="data"><div class="data__pair"><dt>Congregação</dt><dd>Vila Nova (12345)</dd></div><div class="data__pair"><dt>Modalidades</dt><dd>Pioneiro regular</dd></div><div class="data__pair"><dt>Data inicial de pioneiro mais recente</dt><dd>1 de setembro de 2026 (0,3)</dd></div><div class="data__pair"><dt>Celular</dt><dd>+55 11 99999-0000</dd></div><div class="data__pair"><dt>E-mail</dt><dd>maria@example.com</dd></div></dl></article>`;
    const r = sandbox.readDocument(page([rpCard], { loaded: 1, total: 1 }));
    const rpFile = sandbox.buildExport(r, { kind: "rp", target: "analisador", createdAt: AT }) as { groups: { people: Record<string, unknown>[] }[] };
    expect(rpFile.groups[0]?.people[0]).toEqual({ name: "Souza, Maria", roles: ["rp"], pioneerStart: "2026-09-01" });
    expect(JSON.stringify(rpFile)).not.toMatch(/99999|maria@example/);
    const a2File = sandbox.buildExport(r, { kind: "a2", target: "analisador", createdAt: AT }) as { groups: { people: Record<string, unknown>[] }[] };
    expect(a2File.groups[0]?.people[0]).toEqual({ name: "Souza, Maria", roles: ["rp"] });
  });
  it("reúne até 4 listas do Analisador num único pacote versionado", () => {
    const r = read(filterBar({ on: [0], pills: ["Ancião"] }));
    const elder = sandbox.buildExport(r, { kind: "elder", target: "analisador", createdAt: AT });
    const ms = sandbox.buildExport(r, { kind: "ms", target: "analisador", createdAt: AT });
    const rp = sandbox.buildExport(r, { kind: "rp", target: "analisador", createdAt: AT });
    const a2 = sandbox.buildExport(r, { kind: "a2", target: "analisador", createdAt: AT });
    const bundle = (sandbox as unknown as { buildBundle: (items: unknown, opts: { createdAt: string }) => { format: string; version: number; lists: { kind: string }[] } }).buildBundle({ a2, elder, rp, ms }, { createdAt: AT });
    expect(bundle.format).toBe("visita-sc-jwhub-bundle");
    expect(bundle.version).toBe(1);
    expect(bundle.lists.map((l) => l.kind)).toEqual(["elder", "ms", "rp", "a2"]);
  });
});
