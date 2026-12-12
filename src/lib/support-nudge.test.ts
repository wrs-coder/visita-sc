import { describe, expect, it } from "vitest";
import { dismissNudge, isNudgeActive, isSupportPulseActive, type NudgeState } from "./support-nudge";

const DAY = 24 * 60 * 60 * 1000;
const start: NudgeState = { anchor: 1_000_000, dismissedCycle: null };
const at = (days: number) => start.anchor + days * DAY;

describe("destaque do coração de apoio", () => {
  it("fica ligado nos 2 primeiros dias", () => {
    expect(isNudgeActive(start, at(0))).toBe(true);
    expect(isNudgeActive(start, at(1.9))).toBe(true);
  });

  it("desliga depois de 2 dias", () => {
    expect(isNudgeActive(start, at(2))).toBe(false);
    expect(isNudgeActive(start, at(29.9))).toBe(false);
  });

  it("volta a cada 30 dias, por 2 dias", () => {
    expect(isNudgeActive(start, at(30))).toBe(true);
    expect(isNudgeActive(start, at(31.9))).toBe(true);
    expect(isNudgeActive(start, at(32))).toBe(false);
    expect(isNudgeActive(start, at(60.5))).toBe(true);
  });

  it("para depois do toque e só volta no próximo ciclo", () => {
    const touched = dismissNudge(start, at(0.5));
    expect(isNudgeActive(touched, at(0.6))).toBe(false);
    expect(isSupportPulseActive(touched, at(0.6))).toBe(false);
    expect(isSupportPulseActive(touched, at(29))).toBe(false);
    expect(isSupportPulseActive(touched, at(30.2))).toBe(true);
    expect(isNudgeActive(touched, at(1.5))).toBe(false);
    expect(isNudgeActive(touched, at(30.2))).toBe(true);
  });
});
