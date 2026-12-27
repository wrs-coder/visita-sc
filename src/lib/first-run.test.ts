import { describe, expect, it, beforeEach } from "vitest";
import { afterSuperSignupRoute, finishFirstRun, isFirstRunPending } from "./first-run";

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(),
};

describe("first run", () => {
  beforeEach(() => localStorage.clear());
  it("new superintendent account opens Meu Perfil once", () => {
    expect(afterSuperSignupRoute()).toBe("/perfil");
    expect(isFirstRunPending()).toBe(true);
    finishFirstRun();
    expect(isFirstRunPending()).toBe(false);
  });
});

import { hasPersonalEmail, profileGuideEntry, stepAfterName, startAutoGuide, startGuide as redoGuide, finishGuide as endGuide, guideStep as curStep, autoGuideChecked, markAutoGuideChecked } from "./first-run";
import { screenGuideSteps, screenGuideSeen, markScreenGuideSeen, restartScreenGuide } from "./screen-guide";

describe("acesso guiado para quem já tinha conta", () => {
  beforeEach(() => localStorage.clear());
  it("cadastro completo não abre o guia", () => {
    expect(profileGuideEntry("João Silva", ["joao@visita-sc.local", "joao@gmail.com"])).toBeNull();
  });
  it("sem nome completo começa no passo 1", () => {
    expect(profileGuideEntry("  ", ["joao@gmail.com"])).toBe(1);
    expect(profileGuideEntry(null, [])).toBe(1);
  });
  it("com nome e só o endereço interno começa no passo 2", () => {
    expect(profileGuideEntry("João", ["joao@visita-sc.local", null])).toBe(2);
    expect(hasPersonalEmail(["x@VISITA-SC.local", "", undefined])).toBe(false);
  });
  it("depois do nome: no automático pula o e-mail já preenchido; ao refazer pela Ajuda mostra os 3 passos", () => {
    startAutoGuide(1);
    expect(stepAfterName(["a@gmail.com"])).toBe(3);
    expect(stepAfterName(["a@visita-sc.local"])).toBe(2);
    redoGuide();
    expect(curStep()).toBe(1);
    expect(stepAfterName(["a@gmail.com"])).toBe(2);
    startAutoGuide(2);
    endGuide();
    expect(curStep()).toBeNull();
    expect(stepAfterName(["a@gmail.com"])).toBe(2);
  });
  it("a conferência automática acontece uma vez por aparelho", () => {
    expect(autoGuideChecked()).toBe(false);
    markAutoGuideChecked();
    expect(autoGuideChecked()).toBe(true);
  });
});

describe("guias das telas", () => {
  beforeEach(() => localStorage.clear());
  it("pula os passos cujo item não existe na tela", () => {
    expect(screenGuideSteps("elderPanel", (t) => t === "guest-tabs").map((s) => s.target)).toEqual(["guest-tabs"]);
    expect(screenGuideSteps("elderPanel", () => false)).toEqual([]);
    expect(screenGuideSteps("notes", () => false)).toHaveLength(2);
    expect(screenGuideSteps("home", () => true)).toHaveLength(3);
  });
  it("aparece uma vez por aparelho e pode ser refeito", () => {
    expect(screenGuideSeen("home")).toBe(false);
    markScreenGuideSeen("home");
    expect(screenGuideSeen("home")).toBe(true);
    expect(screenGuideSeen("notes")).toBe(false);
    restartScreenGuide("home");
    expect(screenGuideSeen("home")).toBe(false);
  });
});
