import { describe, it, expect } from "vitest";
import { snapFloat } from "./timer-float-prefs";
describe("snapFloat", () => {
  it("prende à borda esquerda quando solto na metade esquerda", () => {
    expect(snapFloat(10, 300, 120, 60, 400, 800).side).toBe("left");
  });
  it("prende à direita na metade direita", () => {
    expect(snapFloat(300, 300, 120, 60, 400, 800).side).toBe("right");
  });
  it("não deixa sair por baixo nem cobrir o topo", () => {
    expect(snapFloat(0, 5000, 120, 60, 400, 800).y).toBe(732);
    expect(snapFloat(0, -50, 120, 60, 400, 800, 100).y).toBe(108);
  });
});

import { clampFree, freeFromSide } from "./timer-float-prefs";
describe("boia solta", () => {
  it("fica onde foi largada, sem grudar na borda", () => {
    expect(clampFree(150, 300, 120, 60, 400, 800)).toEqual({ x: 150, y: 300 });
  });
  it("só é empurrada o mínimo para não sair da tela", () => {
    expect(clampFree(900, 5000, 120, 60, 400, 800)).toEqual({ x: 272, y: 732 });
    expect(clampFree(-40, -40, 120, 60, 400, 800, 100)).toEqual({ x: 8, y: 108 });
  });
  it("posição antiga presa à direita vira posição solta equivalente", () => {
    expect(freeFromSide({ side: "right", y: 160 }, 120, 400)).toEqual({ x: 272, y: 160 });
    expect(freeFromSide({ side: "left", y: 160 }, 120, 400)).toEqual({ x: 8, y: 160 });
  });
});
