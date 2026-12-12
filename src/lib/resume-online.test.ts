import { beforeEach, describe, expect, it, vi } from "vitest";
import { __resetResumeForTests, isRefusedRefresh, pickFreshestSession, resumeOnlineWith, type ResumeDeps, type SessionLike } from "./resume-online";

const sess = (exp: number, rt = `r${exp}`, uid = "u1"): SessionLike => ({ access_token: `a${exp}`, refresh_token: rt, expires_at: exp, user: { id: uid } });

function deps(over: Partial<ResumeDeps> = {}): ResumeDeps & { applied: SessionLike[]; refused: number; sent: string[] } {
  const box = { applied: [] as SessionLike[], refused: 0, sent: [] as string[] };
  return Object.assign(box, {
    isOfflineMode: () => true,
    online: () => true,
    candidates: () => [sess(100), sess(300), sess(200)],
    fetcher: async (_u: string, init: RequestInit) => {
      box.sent.push(String(init.body));
      return new Response(JSON.stringify({ access_token: "new", refresh_token: "newr", expires_at: 999, user: { id: "u1" } }), { status: 200 });
    },
    baseUrl: "https://x.test",
    apiKey: "k",
    apply: async (s: SessionLike) => { box.applied.push(s); },
    onRefused: () => { box.refused += 1; },
    now: () => 1_000_000,
  }, over);
}

describe("retomada da conta depois do PIN", () => {
  beforeEach(() => { __resetResumeForTests(); vi.restoreAllMocks(); });

  it("usa a chave mais nova guardada, não a mais velha", () => {
    expect(pickFreshestSession([sess(100), null, sess(300), sess(200)])?.refresh_token).toBe("r300");
  });

  it("ignora chave de outra conta e chave sem renovação", () => {
    expect(pickFreshestSession([sess(900, "x", "u2"), { access_token: "a", expires_at: 950, user: { id: "u1" } }, sess(100)], "u1")?.refresh_token).toBe("r100");
  });

  it("com o servidor de volta, renova com a chave mais nova e volta ao normal", async () => {
    const d = deps();
    expect(await resumeOnlineWith(d, true)).toBe("ok");
    expect(d.sent[0]).toContain("r300");
    expect(d.applied[0]?.access_token).toBe("new");
    expect(d.refused).toBe(0);
  });

  it("fora do Modo Offline não faz nenhuma chamada", async () => {
    const d = deps({ isOfflineMode: () => false });
    expect(await resumeOnlineWith(d, true)).toBe("skip");
    expect(d.sent).toHaveLength(0);
  });

  it("sem internet não chama o servidor e não avisa recusa", async () => {
    const d = deps({ online: () => false });
    expect(await resumeOnlineWith(d, true)).toBe("offline");
    expect(d.sent).toHaveLength(0);
    expect(d.refused).toBe(0);
  });

  it("servidor parado (540) não é recusa: continua esperando sem apagar nada", async () => {
    const d = deps({ fetcher: async () => new Response("paused", { status: 540 }) });
    expect(await resumeOnlineWith(d, true)).toBe("down");
    expect(d.refused).toBe(0);
    expect(d.applied).toHaveLength(0);
  });

  it("queda de rede no meio não é recusa", async () => {
    const d = deps({ fetcher: async () => { throw new TypeError("Failed to fetch"); } });
    expect(await resumeOnlineWith(d, true)).toBe("offline");
    expect(d.refused).toBe(0);
  });

  it("recusa real do servidor só avisa; não aplica nem apaga sessão", async () => {
    const d = deps({ fetcher: async () => new Response(JSON.stringify({ error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" }), { status: 400 }) });
    expect(await resumeOnlineWith(d, true)).toBe("refused");
    expect(d.refused).toBe(1);
    expect(d.applied).toHaveLength(0);
  });

  it("não repete a tentativa em menos de 1 minuto sem pedido explícito", async () => {
    const d = deps({ fetcher: async () => new Response("x", { status: 503 }) });
    await resumeOnlineWith(d);
    expect(await resumeOnlineWith(d)).toBe("skip");
    expect(await resumeOnlineWith(d, true)).toBe("down");
  });

  it("limite de pedidos (429) não é tratado como recusa", () => {
    expect(isRefusedRefresh(429, { msg: "rate limit" })).toBe(false);
    expect(isRefusedRefresh(400, { error: "invalid_grant" })).toBe(true);
  });
});
