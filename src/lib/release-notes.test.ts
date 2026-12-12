import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  RELEASE_HISTORY,
  RELEASE_NOTES,
  RELEASE_NOTES_VERSION, splitByAudience, releaseViewer, releaseSectionsFor,
  WHATS_NEW_AUTO_SHOW,
  hasReleaseForAudience,
} from "./release-notes";
import { APP_VERSION_CODE, APP_VERSION } from "./app-update-check";
import { shouldAutoOpenWhatsNew } from "./whats-new";
import pkg from "../../package.json";

describe("release notes por versão", () => {
  it("app, notas, endpoint e Android na 6.1.5, código 57", () => {
    expect(RELEASE_NOTES_VERSION).toBe("6.1.5");
    expect(APP_VERSION).toBe("6.1.5");
    expect(pkg.version).toBe("6.1.5");
    const gradle = readFileSync("android/app/build.gradle", "utf8");
    expect(gradle.match(/versionCode\s+(\d+)/)?.[1]).toBe("57");
    expect(APP_VERSION_CODE).toBe("57");
    expect(gradle.match(/versionName\s+"([^"]+)"/)?.[1]).toBe("6.1.5");
    const login = readFileSync("src/components/auth/LoginForm.tsx", "utf8");
    expect(login.match(/const APP_VERSION = "([^"]+)"/)?.[1]).toBe("6.1.5");
    const endpoint = readFileSync("src/routes/api/public/version.ts", "utf8");
    expect(endpoint).toContain('LATEST_APP_VERSION = "6.1.5"');
  });
  it("6.1.5 abre novidades uma vez após atualizar", () => {
    expect(shouldAutoOpenWhatsNew(
      { installed: APP_VERSION, notesVersion: RELEASE_NOTES_VERSION, seen: "6.1.1", hadPreviousUse: true },
      WHATS_NEW_AUTO_SHOW,
    )).toBe(true);
    expect(shouldAutoOpenWhatsNew(
      { installed: APP_VERSION, notesVersion: RELEASE_NOTES_VERSION, seen: APP_VERSION, hadPreviousUse: true }, true,
    )).toBe(false);
  });
  it("a primeira entrada do histórico é a versão atual", () => {
    expect(RELEASE_HISTORY[0]?.version).toBe(RELEASE_NOTES_VERSION);
    expect(RELEASE_NOTES).toBe(RELEASE_HISTORY[0]?.sections);
  });
  it("versões não se repetem", () => {
    const v = RELEASE_HISTORY.map((r) => r.version);
    expect(new Set(v).size).toBe(v.length);
  });
  it("6.1.1 não abre as novidades da 6.1.5 antes de atualizar", () => {
    expect(shouldAutoOpenWhatsNew({ installed: "6.1.1", notesVersion: RELEASE_NOTES_VERSION, seen: null, hadPreviousUse: true }, true)).toBe(false);
  });
  it("há novidades para SC, anciãos e esposa, mas não para desconhecido", () => {
    for (const viewer of ["super", "elder", "wife"] as const) expect(hasReleaseForAudience(RELEASE_NOTES, viewer)).toBe(true);
    expect(hasReleaseForAudience(RELEASE_NOTES, null)).toBe(false);
  });
  it("não repete novidades já vistas", () => {
    expect(shouldAutoOpenWhatsNew({ installed: "6.1.0", notesVersion: "6.1.0", seen: "6.1.0", hadPreviousUse: true }, true)).toBe(false);
  });
  it("não abre automaticamente em instalação nova", () => {
    expect(shouldAutoOpenWhatsNew({ installed: "6.1.0", notesVersion: "6.1.0", seen: null, hadPreviousUse: false }, true)).toBe(false);
  });
});

import { splitByAudience as _split } from "./release-notes";
describe("novidades por perfil", () => {
  const secs = [
    { title: "A", items: [], audience: ["super" as const] },
    { title: "B", items: [], audience: ["elder" as const] },
    { title: "C", items: [] },
  ];
  it("ancião vê as suas e as de todos primeiro", () => {
    const r = _split(secs, "elder");
    expect(r.mine.map((s) => s.title)).toEqual(["B", "C"]);
    expect(r.others.map((s) => s.title)).toEqual(["A"]);
  });
  it("sem perfil mostra tudo", () => {
    expect(_split(secs, null).others).toEqual([]);
  });
});

 describe("somente novidades que afetam o usuário", () => {
  it("o ancião não vê opções exclusivas do SC", () => {
    const titles = releaseSectionsFor(RELEASE_NOTES, "elder").map((s) => s.title);
    expect(titles).toContain("Acesso dos anciãos mais focado");
    expect(titles).not.toContain("O que os anciãos preenchem");
    expect(titles).not.toContain("Resumo da Semana: Pauta e calendário");
  });
  it("a esposa vê versículos, não modelos e reuniões do SC", () => {
    expect(releaseSectionsFor(RELEASE_NOTES, "wife").map((s) => s.title)).toEqual(["Versículos nas anotações"]);
  });
  it("sem perfil não revela novidades específicas", () => {
    expect(releaseSectionsFor(RELEASE_NOTES, null)).toEqual([]);
  });
  it("convite do corpo de anciãos e da esposa resolve o público", () => {
    expect(releaseViewer(null, "CODIGO")).toBe("elder");
    expect(releaseViewer(null, "CODIGO*")).toBe("wife");
    expect(releaseViewer("superintendent", "CODIGO*")).toBe("super");
    expect(releaseViewer("elder", null)).toBe("elder");
    expect(releaseViewer(null, null)).toBeNull();
  });
  it("o histórico também só apresenta seções do público afetado", () => {
    for (const entry of RELEASE_HISTORY) for (const viewer of ["super", "elder", "wife"] as const) {
      for (const section of releaseSectionsFor(entry.sections, viewer)) {
        const audiences = section.audience?.length ? section.audience : ["all"];
        expect(audiences.includes(viewer) || audiences.includes("all")).toBe(true);
      }
    }
  });
});
