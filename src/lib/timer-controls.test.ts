import { describe, expect, it } from "vitest";
import { nextTimerControlsLevel, timerControlsLevelFromStorage } from "./timer-controls";

describe("controles da tela cheia em duas etapas", () => {
  it("abre primeiro o esboço, depois o cronômetro e então recolhe tudo", () => {
    expect(nextTimerControlsLevel(0, true)).toBe(1);
    expect(nextTimerControlsLevel(1, true)).toBe(2);
    expect(nextTimerControlsLevel(2, true)).toBe(0);
  });

  it("abre o cronômetro direto quando não há faixa do esboço", () => {
    expect(nextTimerControlsLevel(0, false)).toBe(2);
    expect(nextTimerControlsLevel(2, false)).toBe(0);
  });

  it("mantém o nível escolhido e entende a preferência antiga", () => {
    expect(timerControlsLevelFromStorage("1", null, true, 0)).toBe(1);
    expect(timerControlsLevelFromStorage("2", null, true, 0)).toBe(2);
    expect(timerControlsLevelFromStorage(null, "1", true, 0)).toBe(0);
    expect(timerControlsLevelFromStorage(null, "0", true, 0)).toBe(1);
    expect(timerControlsLevelFromStorage(null, null, true, 0)).toBe(0);
  });
});
