// @vitest-environment happy-dom
import { beforeEach, afterEach, expect, it, vi } from "vitest";
const env = vi.hoisted(() => ({ native: false, request: vi.fn() }));
vi.mock("@/lib/api-origin", () => ({ isNativeApp: () => env.native, resolveApiUrl: () => "/api/public/version" }));
vi.mock("@/lib/native-http", () => ({ nativeHttpRequest: env.request }));
vi.mock("@capacitor/app", () => ({ App: { getInfo: async () => ({ version: "7.5.1" }) } }));
beforeEach(() => { vi.resetModules(); env.native = false; env.request.mockReset(); localStorage.clear(); });
afterEach(() => vi.unstubAllGlobals());
const payload = { latest: "7.5.1", minSupported: "4.2.0", notes: [], tutorial: null };
it("vídeo e aviso de versão compartilham uma única consulta nativa, compatível com 7.5.1", async () => {
  env.native = true; env.request.mockResolvedValue({ response: Response.json(payload) });
  const { checkForAppUpdate, fetchVersionPayload } = await import("./app-update-check");
  const [update, video] = await Promise.all([checkForAppUpdate({ force: true }), fetchVersionPayload()]);
  expect(env.request).toHaveBeenCalledOnce(); expect(video).toEqual(payload);
  expect(update).toMatchObject({ current: "7.5.1", updateAvailable: false, belowMinimum: false });
});
it("site consulta o mesmo endereço e reaproveita a resposta; não oferece Play Store", async () => {
  const request = vi.fn(async () => Response.json(payload)); vi.stubGlobal("fetch", request);
  const { checkForAppUpdate, fetchVersionPayload } = await import("./app-update-check");
  expect(await checkForAppUpdate()).toBeNull();
  expect(await fetchVersionPayload()).toEqual(payload); expect(await fetchVersionPayload()).toEqual(payload);
  expect(request).toHaveBeenCalledOnce();
});
it("erro de serviço não fica em cache e próxima abertura pode consultar", async () => {
  const request = vi.fn().mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(Response.json(payload)); vi.stubGlobal("fetch", request);
  const { fetchVersionPayload } = await import("./app-update-check");
  expect(await fetchVersionPayload()).toBeNull(); expect(await fetchVersionPayload()).toEqual(payload); expect(request).toHaveBeenCalledTimes(2);
});
it("offline não consulta nem marca a versão como vista", async () => {
  vi.stubGlobal("navigator", { onLine: false }); const request = vi.fn(); vi.stubGlobal("fetch", request);
  const { fetchVersionPayload } = await import("./app-update-check");
  expect(await fetchVersionPayload()).toBeNull(); expect(request).not.toHaveBeenCalled();
});