import { describe, expect, it } from "vitest";
import { LATEST_TUTORIAL, normalizeTutorial, shouldShowTutorial } from "./tutorials";
import { activityPrefsSchema } from "./activity-notifications";
const video = { id: "v1", title: "Pauta", description: "Como usar", url: "https://www.youtube.com/watch?v=abc", publishedAt: "2027-01-01T00:00:00Z" };
describe("avisos de vídeos", () => {
  it("aceita só links HTTPS do YouTube e dados completos", () => {
    expect(normalizeTutorial(video)).toEqual(video);
    for (const url of ["javascript:alert(1)", "https://youtube.com.evil.test/a", "http://youtube.com/a", "https://user@youtube.com/a"]) expect(normalizeTutorial({ ...video, url })).toBeNull();
    expect(normalizeTutorial({ ...video, id: "" })).toBeNull(); expect(normalizeTutorial({ ...video, publishedAt: "errado" })).toBeNull();
  });
  it("só superintendentes recebem, com preferência ligada", () => {
    const prefs = { videos: true, tutorialSeen: "" };
    expect(shouldShowTutorial(video, prefs, "superintendent")).toBe(true);
    for (const role of [null, "anciaos", "elder", "wife"]) expect(shouldShowTutorial(video, prefs, role)).toBe(false);
    expect(shouldShowTutorial(video, { ...prefs, videos: false }, "superintendent")).toBe(false);
    expect(shouldShowTutorial(null, prefs, "superintendent")).toBe(false);
  });
  it("dispensado não repete; um novo id aparece e vídeo futuro aguarda", () => {
    const prefs = { videos: true, tutorialSeen: "v1" };
    expect(shouldShowTutorial(video, prefs, "superintendent")).toBe(false);
    expect(shouldShowTutorial({ ...video, id: "v2" }, prefs, "superintendent")).toBe(true);
    expect(shouldShowTutorial({ ...video, id: "v2", publishedAt: "2999-01-01" }, prefs, "superintendent")).toBe(false);
  });
  it("preferências antigas ganham vídeos ligados sem mudar aceites/acessos", () => {
    expect(activityPrefsSchema.parse({ confirmation: true, access: false })).toMatchObject({ confirmation: true, access: false, videos: true, tutorialSeen: "" });
  });
  it("o aviso publicado é válido e passa inteiro pela conferência do aparelho", () => {
    if (LATEST_TUTORIAL) expect(normalizeTutorial(LATEST_TUTORIAL)).toEqual(LATEST_TUTORIAL);
  });
});
