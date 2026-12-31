// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
vi.mock("@/lib/connection-mode", () => ({ isOfflineMode: () => false }));
vi.mock("@/lib/cloud-status", () => ({ muteNeedsCloud: () => undefined, isCloudDown: () => false }));
vi.mock("@/lib/action-runners", () => ({ registerSchoolActions: (register: (name: string, run: () => Promise<{ok: boolean}>) => void) => register("school.patch", async () => ({ok: true})) }));
import { __setActionDepsForTests, runOrQueue, registerAction, listActions } from "../action-queue";
afterEach(() => __setActionDepsForTests(null));
it("dois PINs gravados juntos aguardam a preparação da fila, sem ação desconhecida", async () => {
  __setActionDepsForTests(null);
  const opts = {area: "schedule" as const, queuedResult: {ok:true}};
  const results = await Promise.all([runOrQueue("school.patch", {id:"a"}, opts), runOrQueue("school.patch", {id:"b"}, opts)]);
  expect(results).toEqual([{ok:true},{ok:true}]);
});

it("escola com nuvem parada guarda a edição na fila, sem perder os dados", async () => {
  localStorage.clear();
  __setActionDepsForTests({ online: () => true, offlineMode: () => false, probeDown: async () => true, owner: () => "school-test" });
  registerAction("school.patch", async () => { throw new Error("HTTP 500"); });
  const data = { kind: "schools", id: "qa", patch: {name: "Escola revisada"} };
  const r = await runOrQueue("school.patch", data, {area: "schedule", queuedResult: {ok:true}});
  expect(r).toMatchObject({ok:true,queued:true});
  expect(listActions().map((x) => x.data)).toEqual([data]);
  localStorage.clear();
});
