// "Buscar atualização" age como um Ctrl+F5 e o aviso de nova versão aparece sozinho.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const read = (f: string) => readFileSync(join(process.cwd(), "public/ferramentas/Analisador", f), "utf8");
const html = read("index.html");
const guard = /<script>\s*(\(function\(\)\{ \/\/ guarda de versão[\s\S]*?\n\}\)\(\);)\s*<\/script>/.exec(html)![1]!;
const build = Number((/var BUILD=(\d+)/.exec(guard) ?? [])[1]);
type El = { textContent: string; hidden: boolean; disabled: boolean; className: string; onclick: (() => void) | null; handlers: (() => void)[]; addEventListener: (n: string, f: () => void) => void; click: () => void };
const el = (): El => { const e: El = { textContent: "", hidden: true, disabled: false, className: "", onclick: null, handlers: [], addEventListener: (_n, f) => { e.handlers.push(f); }, click: () => { e.onclick?.(); e.handlers.forEach((f) => f()); } }; return e; };
/** O que o site responde: número, página e arquivos podem estar em versões diferentes; null = sem internet. */
type Site = { number: number; page: number; files: number } | null;

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

async function open(site: Site, o: { empty?: boolean; saves?: boolean; kept?: Record<string, string>; loaded?: number } = {}) {
  const els: Record<string, El> = { updBar: el(), updText: el(), updGo: el(), buildInfo: el(), updCheck: el() };
  const went: string[] = [], order: string[] = [], kept: Record<string, string> = o.kept ?? {}, on: Record<string, () => void> = {};
  const now = { site, asked: 0 };
  const loaded = o.loaded ?? build;
  const reply = (body: string) => { const r = { ok: true, text: () => Promise.resolve(body), json: () => Promise.resolve(JSON.parse(body) as unknown), clone: () => r }; return Promise.resolve(r); };
  const sandbox: Record<string, unknown> = {
    window: { ANALISADOR_BUILD: loaded, Analisador: { BUILD: loaded }, addEventListener: (n: string, f: () => void) => { on[n] = f; }, AnalisadorApp: { empty: () => o.empty ?? false, flush: () => { order.push("guardar"); return Promise.resolve(o.saves ?? true); } } },
    Date, Promise, Number, Math, String, parseInt, setTimeout, clearTimeout, setInterval,
    location: { search: "", replace(u: string) { order.push("recarregar"); went.push(u); } },
    sessionStorage: { getItem: (k: string) => kept[k] ?? null, setItem(k: string, v: string) { kept[k] = v; }, removeItem(k: string) { delete kept[k]; } },
    getComputedStyle: () => ({ getPropertyValue: () => String(loaded) }),
    document: { documentElement: {}, visibilityState: "visible", querySelector: () => null, getElementById: (id: string) => els[id] ?? null, addEventListener: (n: string, f: () => void) => { on[n] = f; } },
    fetch: (u: string) => {
      now.asked++;
      const s = now.site; if (!s) return Promise.reject(new Error("offline"));
      if (u.includes("version.json")) return reply(JSON.stringify({ build: s.number }));
      if (u.includes("?probe=")) return reply(`<script src="/ferramentas/Analisador/app.js?v=${s.page}"></script><script>var BUILD=${s.page},</script>`);
      return reply(`window.ANALISADOR_BUILD = ${s.files};`);
    },
  };
  runInContext(guard, createContext(sandbox));
  await vi.advanceTimersByTimeAsync(5);
  const tap = async () => { els["updCheck"]!.click(); const during = els["buildInfo"]!.textContent; await vi.advanceTimersByTimeAsync(5); return during; };
  return { els, went, order, kept, on, now, tap, info: () => els["buildInfo"]!.textContent, bar: () => (els["updBar"]!.hidden ? "" : els["updText"]!.textContent) };
}
const at = (n: number): Site => ({ number: n, page: n, files: n });

describe("Analisador — Buscar atualização", () => {
  it("baixa a página nova mesmo quando o número publicado ainda responde o antigo", async () => {
    const r = await open(at(build));
    r.now.site = { number: build, page: build + 1, files: build + 1 };
    expect(await r.tap()).toBe("Baixando do site…");
    expect(r.went).toHaveLength(1);
    expect(r.went[0]).toMatch(/^\/ferramentas\/Analisador\/\?u=\d+$/);
    expect(r.order[0]).toBe("guardar"); expect(r.order.at(-1)).toBe("recarregar");
  });
  it("com a mesma versão também baixa do site, uma vez por toque", async () => {
    const r = await open(at(build)); await r.tap();
    expect(r.went).toHaveLength(1);
  });
  it("sem internet, sem conseguir guardar ou com o site pela metade: nada muda e diz o motivo", async () => {
    const off = await open(null); await off.tap();
    expect(off.went).toEqual([]); expect(off.info()).toBe("⚠ Sem internet agora. Nada foi alterado");
    const full = await open(at(build), { saves: false }); await full.tap();
    expect(full.went).toEqual([]); expect(full.info()).toContain("Não consegui guardar a análise");
    const half = await open(at(build)); half.now.site = { number: build + 1, page: build + 1, files: build }; await half.tap();
    expect(half.went).toEqual([]); expect(half.info()).toContain("ainda está terminando de publicar");
  });
  it("ao voltar diz a versão que veio do site, inclusive quando o pedido saiu da versão 61", async () => {
    expect((await open(at(build), { kept: { "analisador.updFrom": String(build - 1) } })).info()).toBe("✓ Atualizado · Versão " + build);
    expect((await open(at(build), { kept: { "analisador.updWant": String(build) } })).info()).toBe("✓ Atualizado · Versão " + build);
    const same = await open(at(build), { kept: { "analisador.updFrom": String(build) } });
    expect(same.info()).toBe("✓ Baixado do site agora · Versão " + build);
    expect(same.kept["analisador.updFrom"]).toBeUndefined();
    same.now.site = at(build + 1); await vi.advanceTimersByTimeAsync(21000);
    expect(same.bar()).toBe("⟳ Nova versão (" + (build + 1) + ") disponível.");
    expect(same.went).toEqual([]);
  });
});

describe("Analisador — aviso de nova versão", () => {
  it("aparece sozinho com a tela parada, sem recarregar a análise aberta", async () => {
    const r = await open(at(build)); expect(r.bar()).toBe("");
    r.now.site = at(build + 1); await vi.advanceTimersByTimeAsync(301000);
    expect(r.bar()).toBe("⟳ Nova versão (" + (build + 1) + ") disponível."); expect(r.went).toEqual([]);
    r.els["updGo"]!.click(); await vi.advanceTimersByTimeAsync(5);
    expect(r.went).toHaveLength(1);
  });
  it("aparece mesmo se só o número ou só a página já mudou", async () => {
    expect((await open({ number: build + 1, page: build, files: build })).bar()).toContain("Nova versão");
    expect((await open({ number: build, page: build + 1, files: build + 1 })).bar()).toContain("Nova versão");
  });
  it("procura ao voltar para a aba, no máximo uma vez por minuto", async () => {
    const r = await open(at(build)), before = r.now.asked;
    r.on["visibilitychange"]!(); await vi.advanceTimersByTimeAsync(5); expect(r.now.asked).toBe(before);
    await vi.advanceTimersByTimeAsync(61000); r.on["visibilitychange"]!(); await vi.advanceTimersByTimeAsync(5); expect(r.now.asked).toBeGreaterThan(before);
  });
  it("tela vazia atualiza sozinha, no máximo 2 vezes por versão", async () => {
    const kept: Record<string, string> = {};
    const go = async () => (await open(at(build + 1), { empty: true, kept })).went.length;
    expect(await go()).toBe(1);
    delete kept["analisador.updFrom"]; expect(await go()).toBe(1);
    delete kept["analisador.updFrom"]; expect(await go()).toBe(0);
  });
  it("cópia misturada se conserta sozinha, também com limite", async () => {
    const kept: Record<string, string> = {};
    const go = async () => { const r = await open(at(build), { loaded: build - 1, kept }); return [r.went.length, r.bar()]; };
    expect((await go())[0]).toBe(1); expect((await go())[0]).toBe(1);
    expect(await go()).toEqual([0, "⚠ Esta cópia do Analisador está desatualizada. Suas análises continuam guardadas."]);
  });
  it("o menu fica aberto ao tocar em Buscar atualização e a faixa fica presa no alto", () => {
    expect(html).toMatch(/<button class="mitem" id="updCheck" type="button" data-keep/);
    expect(read("app.js")).toContain('!b.hasAttribute("data-keep")');
    expect(html.indexOf('id="updBar"')).toBeLessThan(html.indexOf("<header"));
    expect(/\.updbar\{[^}]*position:sticky;top:0/.test(read("style.css"))).toBe(true);
  });
});
