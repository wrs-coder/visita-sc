import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  __setActionDepsForTests, actionCounts, actionQueueSize, clearActionQueue, flushActions, listActions,
  listRefusedActions, registerAction, runOrQueue, type ActionResult,
} from "./action-queue";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(), key: () => null, length: 0,
} as Storage;

const net = { online: true, down: false, now: 1000 };
const calls: string[] = [];
const queued = { ok: true } as ActionResult;
const opts = { area: "program" as const, queuedResult: queued };

function setup() {
  store.clear(); calls.length = 0;
  net.online = true; net.down = false; net.now = 1000;
  __setActionDepsForTests({ online: () => net.online, probeDown: async () => net.down, now: () => net.now });
  registerAction<{ n: string }>("save", async (d) => { calls.push(d.n); return { ok: true }; });
}

describe("fila de ações do aparelho", () => {
  beforeEach(() => { vi.restoreAllMocks(); setup(); });

  it("com a nuvem no ar, envia direto e não guarda nada", async () => {
    const r = await runOrQueue("save", { n: "a" }, opts);
    expect(r.queued).toBeUndefined();
    expect(calls).toEqual(["a"]);
    expect(actionQueueSize()).toBe(0);
  });

  it("sem internet, guarda no aparelho e a tela segue", async () => {
    net.online = false;
    const r = await runOrQueue("save", { n: "a" }, opts);
    expect(r.ok).toBe(true);
    expect(r.queued).toBe(true);
    expect(calls).toEqual([]);
    expect(actionQueueSize()).toBe(1);
  });

  it("servidor parado (erro com a nuvem fora) guarda em vez de mostrar erro", async () => {
    registerAction("save", async () => { throw new Error("HTTP 500"); });
    net.down = true;
    const r = await runOrQueue("save", { n: "a" }, opts);
    expect(r.queued).toBe(true);
    expect(actionQueueSize()).toBe(1);
  });

  it("resposta negativa com a nuvem fora não é recusa: fica guardada", async () => {
    registerAction("save", async () => ({ ok: false, error: "Visita não encontrada." }));
    net.down = true;
    expect((await runOrQueue("save", { n: "a" }, opts)).queued).toBe(true);
  });

  it("recusa real do servidor aparece como erro e não entra na fila", async () => {
    registerAction("save", async () => ({ ok: false, error: "Sem permissão." }));
    const r = await runOrQueue("save", { n: "a" }, opts);
    expect(r).toMatchObject({ ok: false, error: "Sem permissão." });
    expect(actionQueueSize()).toBe(0);
  });

  it("envia na ordem em que foi feito quando a nuvem volta", async () => {
    net.online = false;
    await runOrQueue("save", { n: "1" }, opts);
    await runOrQueue("save", { n: "2" }, opts);
    await runOrQueue("save", { n: "3" }, opts);
    net.online = true;
    expect(await flushActions()).toMatchObject({ sent: 3, remaining: 0 });
    expect(calls).toEqual(["1", "2", "3"]);
  });

  it("vários salvamentos da mesma pauta viram um só envio, o mais recente", async () => {
    net.online = false;
    await runOrQueue("save", { n: "v1" }, { ...opts, coalesceKey: "agenda:x" });
    await runOrQueue("save", { n: "outro" }, opts);
    await runOrQueue("save", { n: "v2" }, { ...opts, coalesceKey: "agenda:x" });
    expect(actionQueueSize()).toBe(2);
    net.online = true;
    await flushActions();
    expect(calls).toEqual(["v2", "outro"]);
  });

  it("nuvem ainda fora no envio: nada se perde e tenta de novo depois", async () => {
    net.online = false;
    await runOrQueue("save", { n: "1" }, opts);
    net.online = true; net.down = true;
    registerAction("save", async () => { throw new Error("HTTP 500"); });
    expect(await flushActions()).toMatchObject({ sent: 0, remaining: 1, refused: 0 });
    expect(await flushActions()).toMatchObject({ sent: 0, remaining: 1 }); // ainda no intervalo de espera
    net.down = false; net.now += 10_000;
    registerAction<{ n: string }>("save", async (d) => { calls.push(d.n); return { ok: true }; });
    expect(await flushActions()).toMatchObject({ sent: 1, remaining: 0 });
  });

  it("recusa real no envio vai para 'não aceitas' com o motivo e os dados", async () => {
    net.online = false;
    await runOrQueue("save", { n: "texto" }, { ...opts, area: "agenda" });
    await runOrQueue("save", { n: "2" }, opts);
    net.online = true;
    registerAction<{ n: string }>("save", async (d) => (d.n === "texto" ? { ok: false, error: "O prazo para preencher a pauta já terminou." } : { ok: true }));
    expect(await flushActions()).toMatchObject({ sent: 1, remaining: 0, refused: 1 });
    const refused = listRefusedActions();
    expect(refused).toHaveLength(1);
    expect(refused[0]).toMatchObject({ lastError: "O prazo para preencher a pauta já terminou.", data: { n: "texto" } });
  });

  it("a fila sobrevive ao fechar e reabrir o app", async () => {
    net.online = false;
    await runOrQueue("save", { n: "1" }, { ...opts, scope: "visit:1" });
    __setActionDepsForTests({ online: () => true, probeDown: async () => false, now: () => 5000 });
    registerAction<{ n: string }>("save", async (d) => { calls.push(d.n); return { ok: true }; });
    expect(listActions("visit:1")).toHaveLength(1);
    await flushActions();
    expect(calls).toEqual(["1"]);
  });

  it("conta as mudanças guardadas por área", async () => {
    net.online = false;
    await runOrQueue("save", { n: "1" }, opts);
    await runOrQueue("save", { n: "2" }, opts);
    await runOrQueue("save", { n: "3" }, { ...opts, area: "messages" });
    expect(actionCounts()).toMatchObject({ program: 2, messages: 1, agenda: 0 });
  });

  it("'Sair' limpa a fila", async () => {
    net.online = false;
    await runOrQueue("save", { n: "1" }, opts);
    clearActionQueue();
    expect(actionQueueSize()).toBe(0);
  });
  it("correções de campos diferentes do mesmo card são unidas", async () => {
    net.online = false;
    await runOrQueue("program.update", { id: "r1", patch: { full_name: "João" } }, { ...opts, coalesceKey: "update:r1" });
    await runOrQueue("program.update", { id: "r1", patch: { purpose: "elder" } }, { ...opts, coalesceKey: "update:r1" });
    expect(actionQueueSize()).toBe(1);
    expect(listActions()[0]?.data).toMatchObject({ patch: { full_name: "João", purpose: "elder" } });
  });

  it("uma conta nunca vê nem envia a fila de outra conta", async () => {
    let owner = "user:a";
    __setActionDepsForTests({ online: () => net.online, owner: () => owner });
    net.online = false;
    await runOrQueue("save", { n: "a" }, opts);
    owner = "user:b";
    expect(actionQueueSize()).toBe(0);
    await runOrQueue("save", { n: "b" }, opts);
    expect(actionQueueSize()).toBe(1);
    owner = "user:a";
    expect(listActions()[0]?.data).toEqual({ n: "a" });
    clearActionQueue();
    owner = "user:b";
    expect(listActions()[0]?.data).toEqual({ n: "b" });
  });

  it("aparelho sem espaço não anuncia que guardou uma mudança", async () => {
    net.online = false;
    vi.spyOn(localStorage, "setItem").mockImplementation(() => { throw new Error("quota"); });
    const r = await runOrQueue("save", { n: "1" }, opts);
    expect(r.ok).toBe(false);
    expect(r.error).toContain("Sem espaço");
    expect(actionQueueSize()).toBe(0);
  });

  it("salvar de novo durante o envio não perde a versão nova", async () => {
    net.online = false;
    await runOrQueue("save", { n: "v1" }, { ...opts, coalesceKey: "one" });
    net.online = true;
    let first = true;
    registerAction<{ n: string }>("save", async (d) => {
      calls.push(d.n);
      if (first) {
        first = false;
        net.online = false;
        await runOrQueue("save", { n: "v2" }, { ...opts, coalesceKey: "one" });
        net.online = true;
      }
      return { ok: true };
    });
    await flushActions();
    expect(calls).toEqual(["v1", "v2"]);
    expect(actionQueueSize()).toBe(0);
  });

});
