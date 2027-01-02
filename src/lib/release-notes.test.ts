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

const NOTES_720 = RELEASE_HISTORY.find((r) => r.version === "7.2.0")!.sections;
const NOTES_615 = RELEASE_HISTORY.find((r) => r.version === "6.1.5")!.sections;
const NOTES_700 = RELEASE_HISTORY.find((r) => r.version === "7.0.0")!.sections;
const NOTES_620 = RELEASE_HISTORY.find((r) => r.version === "6.2.0")!.sections;
const NOTES_616 = RELEASE_HISTORY.find((r) => r.version === "6.1.6")!.sections;

describe("release notes por versão", () => {
  it("app, endpoint e Android na 7.5.1, código 68; histórico mantido na 7.5.0", () => {
    expect(RELEASE_NOTES_VERSION).toBe("7.5.0");
    expect(APP_VERSION).toBe("7.5.1");
    expect(pkg.version).toBe("7.5.1");
    const gradle = readFileSync("android/app/build.gradle", "utf8");
    expect(gradle.match(/versionCode\s+(\d+)/)?.[1]).toBe("68");
    expect(APP_VERSION_CODE).toBe("68");
    expect(gradle.match(/versionName\s+"([^"]+)"/)?.[1]).toBe("7.5.1");
    const login = readFileSync("src/components/auth/LoginForm.tsx", "utf8");
    expect(login.match(/const APP_VERSION = "([^"]+)"/)?.[1]).toBe("7.5.1");
    const endpoint = readFileSync("src/routes/api/public/version.ts", "utf8");
    expect(endpoint).toContain('LATEST_APP_VERSION = "7.5.1"');
  });
  it("7.5.1 não cria nem abre novas novidades internas", () => {
    expect(shouldAutoOpenWhatsNew(
      { installed: APP_VERSION, notesVersion: RELEASE_NOTES_VERSION, seen: "7.1.0", hadPreviousUse: true },
      WHATS_NEW_AUTO_SHOW,
    )).toBe(false);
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
  it("7.1.0 não abre as novidades da 7.2.0 antes de atualizar", () => {
    expect(shouldAutoOpenWhatsNew({ installed: "7.1.0", notesVersion: RELEASE_NOTES_VERSION, seen: null, hadPreviousUse: true }, true)).toBe(false);
  });
  it("a 7.2.0 mostra a cada público só o que o afeta", () => {
    expect(releaseSectionsFor(NOTES_720, "wife").map((s) => s.title)).toEqual([
      "Lembretes de companhia do casal", "Avisos no seu idioma", "Acessos guiados nas telas",
    ]);
    expect(releaseSectionsFor(NOTES_720, "elder").map((s) => s.title)).toEqual([
      "E-mail para recuperar a senha", "Guia inteligente em Meu Perfil", "Relógio único na Pauta", "Acesso guiado da Pauta", "Convite para importar a Bíblia", "Anotações mais limpas", "Avisos no seu idioma", "Resumo do Analisador na Pauta", "Acessos guiados nas telas",
    ]);
    expect(releaseSectionsFor(NOTES_720, "super").map((s) => s.title)).toEqual([
      "E-mail para recuperar a senha", "Tela cheia e modelo de Reuniões", "Relógio único na Pauta", "Pausar ou encerrar a reunião", "Tópico “Esboço da reunião”", "Lembretes de companhia do casal", "Relógio da reunião para todos", "Acesso guiado da Pauta", "Convite para importar a Bíblia", "Avisos no seu idioma", "Títulos dos cartões importados", "Resumo do Analisador na Pauta", "Acessos guiados nas telas",
    ]);
    expect(hasReleaseForAudience(NOTES_720, null)).toBe(false);
  });
  it("7.5.0 aparece só para o superintendente e cabe no aviso de atualização", () => {
    const now = RELEASE_HISTORY[0]!.sections;
    expect(releaseSectionsFor(now, "super")).toHaveLength(now.length);
    for (const viewer of ["elder", "wife"] as const) expect(hasReleaseForAudience(now, viewer)).toBe(false);
    for (const item of now.flatMap((s) => s.items)) expect(item.length).toBeLessThanOrEqual(200);
  });
  it("7.3.0 é exclusiva do superintendente", () => {
    expect(releaseSectionsFor(RELEASE_HISTORY.find(r=>r.version === "7.3.0")!.sections, "super").map((s) => s.title)).toEqual(["Escola do Serviço de Pioneiro", "Sessões de treino da escola"]);
    expect(releaseSectionsFor(RELEASE_HISTORY.find(r=>r.version === "7.3.0")!.sections, "wife")).toEqual([]);
    expect(releaseSectionsFor(RELEASE_HISTORY.find(r=>r.version === "7.3.0")!.sections, "elder")).toEqual([]);
  });
  it("preserva a 7.1.0 sem repetir as novidades movidas para 7.2.0", () => {
    const previous = RELEASE_HISTORY.find((r) => r.version === "7.1.0")!;
    expect(previous.sections.map((s) => s.title)).toContain("Confirmação por WhatsApp");
    expect(previous.sections.map((s) => s.title)).toContain("Título das Anotações");
    expect(previous.sections.map((s) => s.title)).not.toContain("E-mail para recuperar a senha");
    expect(previous.sections.map((s) => s.title)).not.toContain("Relógio único na Pauta");
  });
  it("a 7.0.0 continua no histórico: formatação a todos e Esboços dos anciãos só aos anciãos", () => {
    expect(releaseSectionsFor(NOTES_700, "wife").map((s) => s.title)).toEqual(["Formatação que permanece"]);
    expect(releaseSectionsFor(NOTES_700, "super").map((s) => s.title)).toEqual(["Formatação que permanece"]);
    expect(releaseSectionsFor(NOTES_700, "elder").map((s) => s.title)).toEqual(["Formatação que permanece", "Anotações e Esboços para os anciãos"]);
  });
  it("a 6.2.0 continua no histórico: o ancião vê a saída, os aparelhos e a Pauta, não os circuitos nem as exclusões", () => {
    expect(releaseSectionsFor(NOTES_620, "elder").map((s) => s.title)).toEqual(["Sair só deste aparelho", "Aparelhos conectados", "Pauta: cartões por assunto local", "Pauta mais fácil de acompanhar"]);
    expect(releaseSectionsFor(NOTES_620, "super")).toHaveLength(9);
    expect(hasReleaseForAudience(NOTES_620, "wife")).toBe(false);
  });
  it("a 6.1.6 continua no histórico com as novidades de cada público", () => {
    for (const viewer of ["super", "elder", "wife"] as const) expect(hasReleaseForAudience(NOTES_616, viewer)).toBe(true);
    expect(releaseSectionsFor(NOTES_616, "wife").map((s) => s.title)).toEqual(["Anotações com a tela mais limpa"]);
    expect(hasReleaseForAudience(NOTES_615, "wife")).toBe(true);
    expect(releaseSectionsFor(NOTES_616, "elder").map((s) => s.title)).toEqual([
      "Pauta: cada assunto local com as suas anotações", "Arquivos e relatórios mais fáceis de ler", "Mesmos detalhes em todos os lugares",
    ]);
    expect(releaseSectionsFor(NOTES_616, "super")).toHaveLength(6);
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
    const titles = releaseSectionsFor(NOTES_615, "elder").map((s) => s.title);
    expect(titles).toContain("Acesso dos anciãos mais focado");
    expect(titles).not.toContain("O que os anciãos preenchem");
    expect(titles).not.toContain("Resumo da Semana: Pauta e calendário");
  });
  it("a esposa vê versículos, não modelos e reuniões do SC", () => {
    expect(releaseSectionsFor(NOTES_615, "wife").map((s) => s.title)).toEqual(["Versículos nas anotações"]);
  });
  it("sem perfil não revela novidades específicas", () => {
    expect(releaseSectionsFor(NOTES_615, null)).toEqual([]);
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
