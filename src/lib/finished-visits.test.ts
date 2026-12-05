import { describe, expect, it } from "vitest";
import { finishDeadline, withinFinishWindow } from "./finished-visits";
import { tablesFromRings } from "./live-sync";

describe("prazo da terça-feira", () => {
  it("visita que termina no domingo vence na terça seguinte", () => {
    expect(finishDeadline("2026-11-29")).toBe("2026-12-01");
  });
  it("segunda ainda mostra o aviso; terça já não mostra", () => {
    const rows = [{ id: "a", end_date: "2026-11-29" }];
    expect(withinFinishWindow(rows, "2026-11-30")).toHaveLength(1);
    expect(withinFinishWindow(rows, "2026-12-01")).toHaveLength(0);
  });
});

describe("avisos entre aparelhos", () => {
  it("aceita só tabelas espelhadas", () => {
    expect(tablesFromRings([{ table: "visits" }, { table: "x" }, null, { table: "visits" }])).toEqual(["visits"]);
  });
});
