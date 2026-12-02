import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalFirstFetch } from "@/lib/local-first-fetch";
import { __useMemoryResponseCache } from "@/lib/response-cache";
import { __resetLocalDbForTests, getCursor, getRow, isTableComplete, upsertRows } from "@/lib/local-db";
import { pullTable } from "@/lib/local-sync";

// Regressão: "Nenhuma visita agendada" sem internet. Pedaços de consultas das
// telas tornavam a cópia das visitas incompleta e sem a coluna is_active.
const HOST = "proj.supabase.co";
const full = [
  { id: "v1", start_date: "2026-12-08", end_date: "2026-12-13", is_active: true, updated_at: "2026-11-01T00:00:00Z" },
  { id: "v2", start_date: "2026-12-15", end_date: "2026-12-20", is_active: true, updated_at: "2026-11-02T00:00:00Z" },
];
const upcomingUrl = `https://${HOST}/rest/v1/visits?select=id,start_date&end_date=gte.2026-11-29&is_active=eq.true&order=start_date.asc`;

describe("cópia das visitas no aparelho", () => {
  beforeEach(() => {
    __useMemoryResponseCache();
    __resetLocalDbForTests();
  });

  it("consulta parcial de uma tela não apaga colunas já guardadas", async () => {
    await upsertRows("visits", [full[0]]);
    await upsertRows("visits", [{ id: "v1", start_date: "2026-12-08" }], { advanceCursor: false });
    expect(await getRow<Record<string, unknown>>("visits", "v1")).toMatchObject({ is_active: true });
  });

  it("pedaço vindo das telas não avança o cursor nem marca a tabela completa", async () => {
    await upsertRows("visits", [full[1]], { advanceCursor: false });
    expect(await getCursor("visits")).toBeNull();
    expect(await isTableComplete("visits")).toBe(false);
  });

  it("com internet e cópia parcial que tem dados, responde do aparelho na hora", async () => {
    await upsertRows("visits", [full[1]], { advanceCursor: false });
    const net = vi.fn(async () => new Response(JSON.stringify(full), { status: 200 }));
    const f = createLocalFirstFetch({ originalFetch: net, supabaseHost: () => HOST, isOfflineMode: () => false });
    const res = await f(upcomingUrl);
    expect((await res.json()).map((r: { id: string }) => r.id)).toEqual(["v2"]);
  });

  it("com internet e cópia parcial sem resultado, pergunta à nuvem em vez de mostrar vazio", async () => {
    await upsertRows("visits", [{ ...full[0], id: "old", end_date: "2020-01-01" }], { advanceCursor: false });
    const net = vi.fn(async () => new Response(JSON.stringify(full), { status: 200 }));
    const f = createLocalFirstFetch({ originalFetch: net, supabaseHost: () => HOST, isOfflineMode: () => false });
    const res = await f(upcomingUrl);
    expect(net).toHaveBeenCalled();
    expect((await res.json()).length).toBe(2);
  });

  it("depois da sincronização, sem internet, as visitas aparecem", async () => {
    await upsertRows("visits", [{ id: "v2", start_date: "2026-12-15" }], { advanceCursor: false });
    await pullTable("visits", async () => full, false, [0]);
    expect(await isTableComplete("visits")).toBe(true);
    const down = vi.fn(async () => { throw new TypeError("Failed to fetch"); });
    const f = createLocalFirstFetch({ originalFetch: down, supabaseHost: () => HOST, isOfflineMode: () => false });
    const res = await f(upcomingUrl);
    expect((await res.json()).map((r: { id: string }) => r.id)).toEqual(["v1", "v2"]);
  });

  it("sem internet e sem sincronização, ainda usa a cópia parcial", async () => {
    await upsertRows("visits", [full[0]], { advanceCursor: false });
    const down = vi.fn(async () => { throw new TypeError("Failed to fetch"); });
    const f = createLocalFirstFetch({ originalFetch: down, supabaseHost: () => HOST, isOfflineMode: () => false });
    const res = await f(upcomingUrl);
    expect((await res.json()).map((r: { id: string }) => r.id)).toEqual(["v1"]);
  });
});
