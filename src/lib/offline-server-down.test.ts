import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalFirstFetch } from "@/lib/local-first-fetch";
import { createLocalFirstFnFetch, READ_FN_HEADER } from "@/lib/local-first-fn";
import { __useMemoryResponseCache, markTableStale } from "@/lib/response-cache";
import { __resetLocalDbForTests, upsertRows } from "@/lib/local-db";
import {
  __resetCloudStatusForTests,
  isCloudDown,
  isUnavailableStatus,
  noteCloudFailure,
  noteCloudOk,
} from "@/lib/cloud-status";
import { withNetworkWindow } from "@/lib/net-policy";
import { shouldQueueWrite } from "@/lib/offline-supabase";
import { isPermanentError } from "@/lib/offline-queue";
import { shouldWarnSessionExpired } from "@/lib/session-ready";
import {
  __resetSessionBackupForTests,
  clearSessionBackup,
  readSessionBackup,
  restoreStoredSession,
  saveSessionBackup,
} from "@/lib/session-backup";
import { storedSessionKey } from "@/lib/auth-attach-safe";

// Ambiente de teste sem navegador: um "aparelho" mínimo em memória.
const mem = new Map<string, string>();
const store = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
};
vi.stubGlobal("localStorage", store);
vi.stubGlobal("window", { localStorage: store, dispatchEvent: () => true, addEventListener: () => undefined, removeEventListener: () => undefined });
vi.stubGlobal("CustomEvent", class { constructor(public type: string, public init?: unknown) {} });
vi.stubEnv("VITE_SUPABASE_URL", "https://proj.supabase.co");

// Regra do dono do app: servidor parado, pausado ou fora do ar vale como
// "sem internet". O aparelho nunca deixa o usuário sem as informações.
const HOST = "proj.supabase.co";
const url = `https://${HOST}/rest/v1/visits?select=id,start_date&order=start_date.asc`;
const visits = [
  { id: "v1", start_date: "2026-12-08", updated_at: "2026-11-01T00:00:00Z" },
  { id: "v2", start_date: "2026-12-15", updated_at: "2026-11-02T00:00:00Z" },
];
const user = { apikey: "anon", authorization: "Bearer user-token" };
const paused = () => new Response("<html>Project paused</html>", { status: 540, headers: { "content-type": "text/html" } });
const make = (net: (i: RequestInfo | URL, init?: RequestInit) => Promise<Response>) =>
  createLocalFirstFetch({ originalFetch: net, supabaseHost: () => HOST, isOfflineMode: () => false });
const ids = async (res: Response) => ((await res.json()) as Array<{ id: string }>).map((r) => r.id);

beforeEach(() => {
  __useMemoryResponseCache();
  __resetLocalDbForTests();
  __resetCloudStatusForTests();
  __resetSessionBackupForTests();
  localStorage.clear();
});

describe("leitura com o servidor parado (internet ligada)", () => {
  it("sincronização com servidor pausado devolve os dados do aparelho", async () => {
    const f = make(vi.fn(async () => new Response(JSON.stringify(visits), { status: 200 })));
    await f(url, { headers: user });
    // Sincronização (servidor primeiro) com o servidor pausado.
    const down = make(vi.fn(async () => paused()));
    const res = await withNetworkWindow(() => down(url, { headers: user }));
    expect(res.status).toBe(200);
    expect(await ids(res)).toEqual(["v1", "v2"]);
    expect(isCloudDown()).toBe(true);
  });

  it("página de erro 4xx do provedor (sem resposta do banco) também usa o aparelho", async () => {
    await upsertRows("visits", visits, { advanceCursor: false });
    markTableStale("visits");
    const down = make(vi.fn(async () => new Response("Not Found", { status: 404, headers: { "content-type": "text/plain" } })));
    const res = await down(`${url}&id=eq.zzz`, { headers: user });
    expect(res.status).toBe(200);
  });

  it("recusa real do banco continua aparecendo como erro", async () => {
    const refused = make(vi.fn(async () => new Response(JSON.stringify({ code: "42501", message: "permission denied" }), { status: 403, headers: { "content-type": "application/json" } })));
    const res = await refused(`https://${HOST}/rest/v1/nunca_baixada?select=id`, { headers: user });
    expect(res.status).toBe(403);
    expect(isCloudDown()).toBe(false);
  });

  it("sem a conta de quem entrou, resposta vazia do servidor nunca substitui o aparelho", async () => {
    await upsertRows("visits", visits, { advanceCursor: false });
    markTableStale("visits");
    const net = vi.fn(async () => new Response("[]", { status: 200 }));
    const res = await make(net)(url, { headers: { apikey: "anon", authorization: "Bearer anon" } });
    expect(net).not.toHaveBeenCalled();
    expect(await ids(res)).toEqual(["v1", "v2"]);
  });

  it("a faixa some na primeira resposta boa", async () => {
    noteCloudFailure();
    expect(isCloudDown()).toBe(false);
    noteCloudFailure();
    expect(isCloudDown()).toBe(true);
    noteCloudOk();
    expect(isCloudDown()).toBe(false);
  });
});

describe("listas calculadas no servidor com o servidor parado", () => {
  it("função de leitura devolve a última cópia quando o servidor responde erro", async () => {
    const headers = { "x-tsr-serverfn": "true", [READ_FN_HEADER]: "1" };
    const call = (net: () => Promise<Response>) =>
      createLocalFirstFnFetch(net, () => false)("https://app/_serverFn/abc", { method: "POST", headers, body: "{}" });
    await call(async () => new Response(JSON.stringify({ list: [1, 2] }), { status: 200 }));
    const { markFnStale } = await import("@/lib/response-cache");
    markFnStale(Date.now() + 1000);
    const res = await call(async () => new Response("erro", { status: 500 }));
    expect(await res.json()).toEqual({ list: [1, 2] });
  });
});

describe("gravação com o servidor parado", () => {
  it("servidor indisponível vai para a fila; recusa real aparece", () => {
    expect(shouldQueueWrite({ message: "" }, 540)).toBe(true);
    expect(shouldQueueWrite({ message: "Service Unavailable", code: "PGRST002" }, 503)).toBe(true);
    expect(shouldQueueWrite({ message: "Failed to fetch" }, 0)).toBe(true);
    expect(shouldQueueWrite({ message: "new row violates row-level security policy", code: "42501" }, 403)).toBe(false);
    expect(shouldQueueWrite({ message: "duplicate key", code: "23505" }, 409)).toBe(false);
    expect(shouldQueueWrite({ message: "erro de regra", code: "P0001" }, 500)).toBe(false);
  });

  it("servidor indisponível nunca vira 'Não enviados'", () => {
    expect(isPermanentError({ message: "", status: 540 })).toBe(false);
    expect(isUnavailableStatus(503, "PGRST002")).toBe(true);
    expect(isUnavailableStatus(400, undefined)).toBe(false);
  });

  it("com a nuvem fora não avisa 'Sessão expirada'", () => {
    const opts = { reason: "refresh-failed" as const, queued: 2, isGuest: false, online: true };
    expect(shouldWarnSessionExpired(opts)).toBe(true);
    noteCloudFailure();
    noteCloudFailure();
    expect(shouldWarnSessionExpired(opts)).toBe(false);
  });
});

describe("entrada sem servidor", () => {
  const session = { access_token: "a", refresh_token: "r", expires_at: 1, user: { id: "u1", email: "sc@x.org" } };

  it("a sessão apagada pela recusa do servidor é devolvida pela segunda cópia", () => {
    const key = storedSessionKey();
    expect(key).toBeTruthy();
    saveSessionBackup(session);
    localStorage.removeItem(key!);
    expect(restoreStoredSession(true)).toBe(true);
    expect(JSON.parse(localStorage.getItem(key!)!).user.id).toBe("u1");
    expect(readSessionBackup()?.user.id).toBe("u1");
  });

  it("fora de uma queda confirmada, devolve no máximo uma vez a cada 5 minutos", () => {
    const key = storedSessionKey()!;
    saveSessionBackup(session);
    expect(restoreStoredSession(false, 1_000_000)).toBe(true);
    localStorage.removeItem(key);
    expect(restoreStoredSession(false, 1_060_000)).toBe(false);
    expect(restoreStoredSession(false, 1_400_000)).toBe(true);
  });

  it("só o Sair apaga a segunda cópia", () => {
    saveSessionBackup(session);
    clearSessionBackup();
    expect(readSessionBackup()).toBeNull();
    expect(restoreStoredSession(true)).toBe(false);
  });
});
