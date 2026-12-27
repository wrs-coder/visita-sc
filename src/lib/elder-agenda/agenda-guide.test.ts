import { describe, expect, it } from "vitest";
import pt from "@/i18n/locales/pt.json";
import en from "@/i18n/locales/en.json";
import es from "@/i18n/locales/es.json";
import { AGENDA_GUIDE_STEPS, guideStepsFor } from "./agenda-guide";

describe("acesso guiado da Pauta", () => {
  it("anciãos: anexos, dados do Analisador e inserir informações, nessa ordem", () => {
    expect(guideStepsFor("elder", () => true).map((s) => s.target)).toEqual(["attach", "analysis", "respond"]);
  });
  it("pula o passo quando a pauta não tem anexo nem dados do Analisador", () => {
    expect(guideStepsFor("elder", (t) => t === "respond").map((s) => s.target)).toEqual(["respond"]);
    expect(guideStepsFor("elder", () => false)).toEqual([]);
  });
  it("superintendente vê sempre os três passos", () => {
    expect(guideStepsFor("sc", () => false).map((s) => s.target)).toEqual(["attach-add", "analysis-import", "publish"]);
  });
  it("todo passo tem título e texto nos três idiomas", () => {
    for (const loc of [pt, en, es]) {
      const g = (loc as unknown as { agendaGuide: Record<string, string> }).agendaGuide;
      for (const s of [...AGENDA_GUIDE_STEPS.elder, ...AGENDA_GUIDE_STEPS.sc]) {
        expect(g[s.titleKey.split(".")[1] ?? ""], s.titleKey).toBeTruthy();
        expect(g[s.textKey.split(".")[1] ?? ""], s.textKey).toBeTruthy();
      }
    }
  });
});
