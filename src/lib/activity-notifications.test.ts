import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ offline: false, rows: [] as unknown[], error: null as unknown, from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: m.from } }));
vi.mock("@/lib/net-policy", () => ({ withNetworkWindow: (f: () => unknown) => f() }));
vi.mock("@/lib/connection-mode", () => ({ isOfflineMode: () => m.offline }));
import { advanceActivity, defaultActivityPrefs, fetchActivity, toggleActivity, unreadActivity, type ActivityRow } from "./activity-notifications";
const row = (id: number, kind = "confirmation"): ActivityRow => ({ id, kind, person_name: "Aluno teste", context_name: "Escola teste", created_at: "2026-12-31T20:00:00Z", source_table: "pioneer_school_participants" });
beforeEach(() => { m.offline = false; m.from.mockReset(); });
describe("avisos opcionais por aparelho", () => {
  it("não avisa antes de ativar", () => expect(unreadActivity([row(1)], defaultActivityPrefs(), "confirmation")).toEqual([]));
  it("ativar só mostra novidades posteriores, não os aceites antigos", () => {
    const p = toggleActivity(defaultActivityPrefs(), "confirmation", true, "2026-12-31T19:00:00Z");
    expect(unreadActivity([{ ...row(1), created_at: "2026-12-30T20:00:00Z" }, row(2)], p, "confirmation").map(r => r.id)).toEqual([2]);
  });
  it("compara datas reais mesmo quando a nuvem usa outro fuso", () => {
    const p = toggleActivity(defaultActivityPrefs(), "confirmation", true, "2026-12-31T19:00:00.000Z");
    expect(unreadActivity([{ ...row(1), created_at: "2026-12-31T20:00:00.000+01:00" }], p, "confirmation")).toHaveLength(1);
  });
  it("não repete ao abrir de novo e mantém os pedidos independentes", () => {
    let p = toggleActivity(defaultActivityPrefs(), "confirmation", true, "2026-12-31T19:00:00Z");
    p = toggleActivity(p, "access", true, "2026-12-31T19:00:00Z");
    p = advanceActivity(p, [row(3)], "confirmation");
    expect(unreadActivity([row(3), row(4)], p, "confirmation").map(r => r.id)).toEqual([4]);
    expect(unreadActivity([row(1,"access")], p, "access")).toHaveLength(1);
  });
  it("reativar ignora o período desativado", () => {
    const p = toggleActivity(toggleActivity(defaultActivityPrefs(), "access", false, ""), "access", true, "2027-01-01T00:00:00Z");
    expect(unreadActivity([row(1,"access")], p, "access")).toEqual([]);
  });
  it("offline não consulta nem consome avisos", async () => {
    m.offline = true;
    expect(await fetchActivity("u", toggleActivity(defaultActivityPrefs(), "access", true, ""))).toEqual([]);
    expect(m.from).not.toHaveBeenCalled();
  });
  it("serviço indisponível preserva o cursor para a próxima abertura", async () => {
    const chain: Record<string, unknown> = {};
    for (const method of ["select","eq","gt","gte","order","limit"]) chain[method] = () => chain;
    chain["abortSignal"] = () => Promise.resolve({ data: null, error: new Error("503") });
    m.from.mockReturnValue(chain);
    const p = toggleActivity(defaultActivityPrefs(), "confirmation", true, "2026-12-31T19:00:00Z");
    await expect(fetchActivity("u", p)).rejects.toThrow("503");
    expect(p.confirmationCursor).toBe(0);
  });
  it("continua depois de resposta curta e filtra a conta", async () => {
    const eq = vi.fn(), pages = [[row(1)], [row(2)], []];
    const chain: Record<string, unknown> = {};
    for (const method of ["select","gt","gte","order","limit"]) chain[method] = () => chain;
    chain["eq"] = (k: string, v: string) => { eq(k,v); return chain; };
    chain["abortSignal"] = () => Promise.resolve({data: pages.shift(), error: null});
    m.from.mockReturnValue(chain);
    expect((await fetchActivity("owner", toggleActivity(defaultActivityPrefs(), "confirmation", true, "2026-12-31T19:00:00Z"))).map(r => r.id)).toEqual([1,2]);
    expect(eq).toHaveBeenCalledWith("superintendent_id", "owner");
  });
});
