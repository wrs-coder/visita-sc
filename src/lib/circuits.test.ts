import { describe, expect, it } from "vitest";
import {
  keepCircuitRows, keepCongregations, keepVisits, otherCircuitMarks, resolveActiveId, rowCircuitId,
  type CircuitState,
} from "./circuits";
import { deviceLabelFromUA } from "./device-label";
import { shouldTouchDevice } from "@/components/account/DeviceHeartbeat";
import { confirmWord } from "@/components/account/DangerZoneCard";

const one: CircuitState = { circuits: [{ id: "A", name: "BA-12", sort_order: 0 }], congCircuit: { c1: "A" } };
const two: CircuitState = {
  circuits: [{ id: "B", name: "BA-07", sort_order: 1 }, { id: "A", name: "BA-12", sort_order: 0 }],
  congCircuit: { c1: "A", c2: "B" },
};

describe("circuito ativo", () => {
  it("usa o lembrado no aparelho; se não existir mais, o primeiro", () => {
    expect(resolveActiveId(two.circuits, "B")).toBe("B");
    expect(resolveActiveId(two.circuits, "apagado")).toBe("A");
    expect(resolveActiveId(two.circuits, null)).toBe("A");
    expect(resolveActiveId([], "B")).toBeNull();
  });
  it("com um circuito só, nada é filtrado", () => {
    const congs = [{ id: "c1" }, { id: "c9" }];
    expect(keepCongregations(congs, one, "A")).toEqual(congs);
    expect(keepVisits([{ congregation_id: "c9" }], one, "A")).toHaveLength(1);
    expect(keepCircuitRows([{ circuit_id: "outro" }], one, "A")).toHaveLength(1);
  });
  it("com dois circuitos, mostra só as congregações e visitas do ativo", () => {
    expect(keepCongregations([{ id: "c1" }, { id: "c2" }], two, "B").map((c) => c.id)).toEqual(["c2"]);
    expect(keepVisits([{ congregation_id: "c1" }, { congregation_id: "c2" }], two, "A").map((v) => v.congregation_id)).toEqual(["c1"]);
  });
  it("registro sem circuito (cópia antiga) pertence ao primeiro circuito", () => {
    expect(rowCircuitId({}, two.circuits)).toBe("A");
    expect(keepCircuitRows([{ id: 1 }, { id: 2, circuit_id: "B" }], two, "A").map((r) => r.id)).toEqual([1]);
    expect(keepCongregations([{ id: "nova" }], two, "B")).toEqual([]);
    expect(keepCongregations([{ id: "nova", circuit_id: "B" }], two, "B")).toHaveLength(1);
  });
});

describe("itinerário avisa semanas ocupadas em outro circuito", () => {
  const input = {
    visits: [
      { congregation_id: "c1", start_date: "2026-12-14", end_date: "2026-12-20" },
      { congregation_id: "c2", start_date: "2026-12-21", end_date: "2026-12-27" },
    ],
    weeks: [{ circuit_id: "B", start_date: "2027-01-04", end_date: "2027-01-10", label: "Semana de pioneiro" }, { circuit_id: "A", start_date: "2027-01-11", end_date: "2027-01-17" }],
    congNames: { c2: "Jardim América" },
  };
  it("marca só o que é dos outros circuitos, com o nome do circuito", () => {
    const marks = otherCircuitMarks(input, two, "A");
    expect(marks.map((m) => [m.circuitName, m.start, m.label])).toEqual([
      ["BA-07", "2026-12-21", "Jardim América"],
      ["BA-07", "2027-01-04", "Semana de pioneiro"],
    ]);
  });
  it("não marca nada com um circuito só nem semanas que já passaram", () => {
    expect(otherCircuitMarks(input, one, "A")).toEqual([]);
    expect(otherCircuitMarks(input, two, "A", "2027-01-01").map((m) => m.start)).toEqual(["2027-01-04"]);
  });
});

describe("aparelhos conectados", () => {
  it("nomeia o aparelho pelo modelo ou pelo navegador", () => {
    const app = deviceLabelFromUA("Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36", true);
    expect(app).toMatchObject({ label: "SM-A546E · Android", platform: "android", kind: "phone" });
    const pc = deviceLabelFromUA("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36");
    expect(pc).toMatchObject({ label: "Chrome · Windows", platform: "web", kind: "computer" });
    expect(deviceLabelFromUA("").label).toBe("");
  });
  it("identifica o aparelho ao entrar e depois no máximo a cada 12 horas", () => {
    const now = 1_000_000_000;
    expect(shouldTouchDevice(null, "s1", now)).toBe(true);
    expect(shouldTouchDevice({ sid: "s1", at: now - 60_000 }, "s1", now)).toBe(false);
    expect(shouldTouchDevice({ sid: "s1", at: now - 60_000 }, "s2", now)).toBe(true);
    expect(shouldTouchDevice({ sid: "s1", at: now - 13 * 3600_000 }, "s1", now)).toBe(true);
  });
});

describe("exclusões pedem confirmação por escrito", () => {
  it("circuito: o nome do circuito; sem nome ou conta: EXCLUIR", () => {
    expect(confirmWord({ kind: "circuit", id: "A", name: " BA-12 " })).toBe("BA-12");
    expect(confirmWord({ kind: "circuit", id: "A", name: "" })).toBe("EXCLUIR");
    expect(confirmWord({ kind: "account" })).toBe("EXCLUIR");
  });
});
