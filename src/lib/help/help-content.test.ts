import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import pt from "@/i18n/locales/pt.json";
import { HELP_ORDER, HELP_TOPICS, searchHelp } from "./help-content";

function lookup(key: string): string | undefined {
  let cur: unknown = pt;
  for (const part of key.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else return undefined;
  }
  return typeof cur === "string" ? cur : undefined;
}

describe("help content fidelity", () => {
  it("every topic route has a real screen file", () => {
    for (const tp of HELP_TOPICS) {
      const file = `src/routes/_app${tp.route.replace(/\//g, ".")}.tsx`;
      expect(existsSync(file), file).toBe(true);
    }
  });

  it("every cited label exists in the app translations", () => {
    for (const tp of HELP_TOPICS)
      for (const s of tp.steps)
        if (s.labelKey) expect(lookup(s.labelKey), s.labelKey).toBeTypeOf("string");
  });

  it("quoted button names exist in the screen source", () => {
    expect(readFileSync("src/routes/_app.configuracoes.tsx", "utf8")).toContain("Importar");
    expect(lookup("itinerary.newVisit")).toBe("Nova visita");
    expect(lookup("offlinePin.create")).toBe("Criar PIN");
    expect(lookup("circuit.pillCircuit")).toBe("Circuito");
    const ev = readFileSync("src/components/circuit/BigEvents.tsx", "utf8");
    for (const w of ["Novo evento", "Importar programa", "Modelos de carta", "Exportar"]) expect(ev).toContain(w);
    const bt = readFileSync("src/components/guest-workspace/BibleTrackExtras.tsx", "utf8");
    for (const w of ["Marcar capítulos lidos", "Para comentar", "Modo comentário"]) expect(bt).toContain(w);
    const br = readFileSync("src/components/guest-workspace/BibleReadingTab.tsx", "utf8");
    for (const w of ["Pessoal", "Família", "Reunião", "Dias", "Continuar", "Meta de leitura"]) expect(br).toContain(w);
    const vt = readFileSync("src/components/visit-week/VisitProgramTabs.tsx", "utf8");
    for (const w of ["Anciãos", "Companhia (Ministério)", "Reuniões", "Refeições", "Transporte"]) expect(vt).toContain(w);
  });

  it("profile topic names match the real profile screen", () => {
    const pf = readFileSync("src/routes/_app.perfil.tsx", "utf8");
    for (const k of ["profile.wifeAccess.title", "profile.personalData", "profile.usernameSection.title", "profile.changePassword", "bibleManager.manage", "profile.language", "profile.backupSection", "support.title"])
      expect(pf).toContain(`t("${k}")`);
    for (const c of ["<OfflinePinCard", "<SyncStatusCard", "<ReminderSettingsCard", "<ImmersiveSettingsCard", "<CircuitsCard", "<ConnectedDevicesCard", "<DangerZoneCard"]) expect(pf).toContain(c);
    // Circuito, aparelhos e exclusões ficam em cartões próprios do Perfil.
    const cc = readFileSync("src/components/account/CircuitsCard.tsx", "utf8");
    for (const k of ["profile.circuit", "account.circuits.add"]) expect(cc).toContain(`t("${k}")`);
    expect(readFileSync("src/components/account/ConnectedDevicesCard.tsx", "utf8")).toContain('t("account.devices.title")');
    expect(readFileSync("src/components/account/DangerZoneCard.tsx", "utf8")).toContain('t("account.danger.title")');
    expect(lookup("account.devices.disconnect")).toBe("Desconectar");
    expect(lookup("account.danger.deleteAccount")).toBe("Excluir minha conta");
    expect(readFileSync("src/components/reminders/EventReminders.tsx", "utf8")).toContain("Lembretes de eventos");
    expect(lookup("profile.immersiveLabel")).toBe("Tela cheia na leitura e no esboço");
    expect(lookup("profile.generateBackup")).toBe("Gerar arquivo de backup");
    expect(lookup("profile.restoreBackup")).toBe("Restaurar backup");
    const big = HELP_TOPICS.find((t) => t.id === "big-events")!;
    expect(big.steps.some((s) => s.before.includes("podendo ter um PIN") && s.before.includes("aparece na hora"))).toBe(true);
  });

  it("search ignores accents and finds the security topic for 'pin'", () => {
    const tr = (k: string) => lookup(k) ?? k;
    expect(searchHelp(HELP_TOPICS, "pin", tr).map((t) => t.id)).toContain("security");
    expect(searchHelp(HELP_TOPICS, "itinerário", tr).map((t) => t.id)).toEqual(["circuit"]);
  });
});

describe("new help topics", () => {
  it("includes Painel, Modelos de visita, Esboços and Bíblia as separate topics", () => {
    const ids = HELP_TOPICS.map((t) => t.id);
    for (const id of ["dashboard", "visit-templates", "outlines", "bible"]) expect(ids).toContain(id);
    expect(ids).not.toContain("outlines-bible");
  });
  it("quoted outline tools exist in the editor", () => {
    expect(readFileSync("src/components/notes/RichNoteToolbar.tsx", "utf8")).toContain("Modo foco");
    expect(readFileSync("src/components/notes/OutlineAttachmentsBar.tsx", "utf8")).toContain("Anexos do esboço");
  });
  it("mostra os 16 temas na ordem pedida", () => {
    expect(HELP_TOPICS.map((t) => t.title)).toEqual(["Meu Perfil", "Modelos de visita", "Circuito e visitas", "Painel inicial", "Esboços", "Grandes Eventos", "Escola do Serviço de Pioneiro", "Bíblia e anotações", "Notas Privadas", "Semana da visita", "Controle de tempo da reunião", "Quadro de anúncios", "Pauta da reunião com os anciãos", "Relatórios e backup", "Entrada e segurança", "Perguntas frequentes"]);
    expect(HELP_ORDER).toHaveLength(16);
  });
});

import { ELDER_HELP_TOPICS, helpTopicsFor } from "./help-content";
describe("ajuda do ancião", () => {
  it("só abre telas que o ancião acessa", () => {
    const allowed = ["/dashboard", "/programa-visita", "/resumo-semana", "/caderno", "/perfil"];
    for (const tp of ELDER_HELP_TOPICS) expect(allowed).toContain(tp.route);
  });
  it("chaves citadas existem", () => {
    for (const tp of ELDER_HELP_TOPICS) for (const s of tp.steps) if (s.labelKey) expect(lookup(s.labelKey), s.labelKey).toBeTypeOf("string");
  });
  it("perfil escolhe os temas", () => {
    expect(helpTopicsFor("elder")).toBe(ELDER_HELP_TOPICS);
    expect(helpTopicsFor("superintendent").some((t) => t.id === "big-events")).toBe(true);
  });
  it("a Ajuda explica a extensão nos dois; no Android manda baixar pelo site", () => {
    const text = (native: boolean) => helpTopicsFor("superintendent", native).flatMap((tp) => tp.steps).map((st) => `${st.before} ${st.after ?? ""}`).join(" ");
    expect(text(false)).toContain("chrome://extensions");
    expect(text(true)).not.toContain("chrome://extensions");
    expect(text(true)).toContain("O aplicativo não baixa esse arquivo");
    expect(text(false)).not.toContain("O aplicativo não baixa esse arquivo");
    for (const native of [true, false]) expect(text(native)).toMatch(/a extensão Visita SC lê[\s\S]*Escola de Pioneiros, informe a data/);
    expect(helpTopicsFor("superintendent", true).length).toBe(helpTopicsFor("superintendent", false).length);
  });
});
