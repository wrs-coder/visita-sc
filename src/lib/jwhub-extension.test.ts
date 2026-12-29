// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("extension/visita-sc-jwhub/reader-core.js", "utf8");
const sandbox = runInNewContext(`(() => { ${source}; return globalThis.VisitaScJwHubReader; })()`) as {
  readDocument: (doc: Document) => {
    canExport: boolean; reason: string; loaded: number; totalOnPage: number; total: number; duplicates: number;
    groups: Array<{ congregation: string; number: string | null; elders: Array<{ fullName: string; jwUsername: string }> }>;
  };
  buildExport: (result: unknown, date: string) => { format: string; version: number; source: { loaded: number; total: number; elders: number } };
};

function page(options: { loaded?: number; total?: number; button?: string; nonElder?: boolean; missingEmail?: boolean; duplicate?: boolean } = {}) {
  const loaded = options.loaded ?? 1;
  const total = options.total ?? loaded;
  const badge = options.nonElder ? "Servo ministerial" : "Ancião";
  const email = options.missingEmail ? "" : '<bdi dir="ltr" class="email text-break-word">5JoaoCarlos@jwpub.org</bdi>';
  const card = `<article class="card hide-for-print"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">Silva, João Carlos</span></ptrn-transliteration><ptrn-transliteration hidden="true"><span class="transliteration__vernacular">Silva, João Carlos</span></ptrn-transliteration></div><ul class="badges"><li><span>${badge}</span></li></ul><dl class="data"><div class="data__pair"><dt>Idade</dt><dd>41,6</dd></div><div class="data__pair"><dt>E-mail</dt><dd>${email}</dd></div><div class="data__pair"><dt>Congregação</dt><dd>Vila Nova 02 (12345)</dd></div></dl></article>`;
  document.body.innerHTML = `<p class="text-small g500">Mostrando: ${loaded} de ${total}</p>${options.button ? `<button data-dd-action-name="Common_BtnLoadXMore">${options.button}</button>` : ""}${card}${options.duplicate ? card : ""}`;
  return document;
}

describe("extensão JW Hub — leitura da estrutura real sanitizada", () => {
  it("lê o nome visível, ignora a cópia oculta e coloca o primeiro nome na frente", () => {
    const result = sandbox.readDocument(page({ button: "Carregar mais 0" }));
    expect(result.canExport).toBe(true);
    expect(result.groups[0]?.elders[0]).toEqual({ fullName: "João Carlos Silva", jwUsername: "5JoaoCarlos" });
    expect(result.groups[0]?.number).toBe("12345");
    expect(sandbox.buildExport(result, "2026-12-29T12:00:00Z")).toMatchObject({ format: "visita-sc-jwhub-elders", version: 1, source: { loaded: 1, total: 1, elders: 1 } });
  });

  it("75 de 119 bloqueia; 119 de 119 não depende das palavras Carregar mais", () => {
    const incomplete = sandbox.readDocument(page({ loaded: 75, total: 119, button: "Load 44 more" }));
    expect(incomplete.canExport).toBe(false);
    expect(incomplete.reason).toBe("incomplete");
    document.body.innerHTML = `<p class="text-small g500">Showing: 1 of 1</p>${document.body.querySelector("article")!.outerHTML}`;
    expect(sandbox.readDocument(document).canExport).toBe(true);
    document.body.innerHTML = `<p class="text-small g500">Mostrando: 1 de 1</p>${document.body.querySelector("article")!.outerHTML}`;
    expect(sandbox.readDocument(document).canExport).toBe(true);
  });

  it("recusa filtro com servo, registro sem e-mail e contagem divergente", () => {
    expect(sandbox.readDocument(page({ nonElder: true })).reason).toBe("nonElders");
    expect(sandbox.readDocument(page({ missingEmail: true })).reason).toBe("records");
    expect(sandbox.readDocument(page({ loaded: 1, total: 1, duplicate: true })).reason).toBe("cards");
  });

  it("recusa um domínio parecido com o do JW Hub", () => {
    const doc = page();
    doc.querySelector("bdi.email")!.textContent = "joao@jwpub.evil.org";
    const result = sandbox.readDocument(doc);
    expect(result.reason).toBe("records");
    expect(result.canExport).toBe(false);
  });

  it("deduplica o mesmo usuário dentro da congregação sem apagar os demais", () => {
    const result = sandbox.readDocument(page({ loaded: 2, total: 2, duplicate: true }));
    expect(result.reason).toBe("ready");
    expect(result.total).toBe(1);
    expect(result.duplicates).toBe(1);
    expect(result.groups[0]?.elders).toHaveLength(1);
  });
});
