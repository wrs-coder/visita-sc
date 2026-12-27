import { describe, expect, it } from "vitest";
import {
  ACCESS_LABEL, CARD_TYPE_LABEL, agendaView, applyTemplate, autoHidden, canEditNow, emptyAgenda, emptyAuto, mergeAgenda, newBlock, newCard,
  cardHasContent, itemCards, newResponseCount, subjectPatch, subjectView, topCards,
  normalizeAgenda, numberedBlocks, parseTemplateFile, recInfoView, removedCloudPaths, safeUrl, templateToFile, withoutPrivate, type AgendaCard, type AgendaPayload,
} from "./agenda";

const card = (p: AgendaPayload, id: string) => p.blocks.flatMap((b) => b.cards).find((c) => c.id === id)!;
const withCard = (p: AgendaPayload, id: string, next: Partial<AgendaCard>): AgendaPayload =>
  ({ ...p, blocks: p.blocks.map((b) => ({ ...b, cards: b.cards.map((c) => (c.id === id ? { ...c, ...next } : c)) })) });
const withHtml = (p: AgendaPayload, id: string, html: string) => withCard(p, id, { html });
const auto = { ...emptyAuto(), recommendations: [{ id: "r1", title: "João", family: "Ana", fieldGroup: "G3", info: "zeloso" }], local: [{ id: "l1", suggestedBy: "", subject: "x", sources: "", info: "" }] };

describe("pauta: nomes dos estilos", () => {
  it("usa os nomes combinados", () => {
    expect(CARD_TYPE_LABEL.notes).toBe("Informações do SC");
    expect(CARD_TYPE_LABEL.links).toBe("Fontes de matéria");
    expect(CARD_TYPE_LABEL.scReply).toBe("Resposta do SC");
    expect(ACCESS_LABEL.coordinator).toBe("C.Serviço");
  });
});

describe("pauta: tópicos com cartões", () => {
  it("Encorajamentos traz anotações, fontes de matéria e informações dos anciãos", () => {
    expect(emptyAgenda().blocks[0].cards.map((c) => c.type)).toEqual(["notes", "links", "eldersInfo"]);
  });
  it("no mesmo tópico, ancião grava o cartão Todos mas não o Só SC", () => {
    const cur = withHtml(emptyAgenda(), "enc", "texto do SC");
    const inc = withHtml(withHtml(emptyAgenda(), "enc", "invadido"), "eldersInfo", "nota do ancião");
    const out = mergeAgenda(cur, inc, "elder");
    expect(card(out, "enc").html).toBe("texto do SC");
    expect(card(out, "eldersInfo").html).toBe("");
  });
  it("só o SC adiciona ou tira cartões e tópicos", () => {
    const inc = emptyAgenda(); inc.blocks[0].cards.push(newCard("notes")); inc.blocks.push(newBlock("Novo"));
    expect(mergeAgenda(emptyAgenda(), inc, "elder").blocks[0].cards.length).toBe(3);
    expect(mergeAgenda(emptyAgenda(), inc, "elder").blocks.length).toBe(5);
    expect(mergeAgenda(emptyAgenda(), inc, "sc").blocks[0].cards.length).toBe(4);
  });
  it("C.Serviço grava orações; ancião comum não", () => {
    const inc = { ...emptyAgenda(), prayerOpen: "Paulo" };
    expect(mergeAgenda(emptyAgenda(), inc, "coordinator").prayerOpen).toBe("Paulo");
    expect(mergeAgenda(emptyAgenda(), inc, "elder").prayerOpen).toBe("");
  });
});

describe("pauta: nota privada do SC", () => {
  const withPriv = () => { const p = emptyAgenda(); p.blocks[0].cards.push(newCard("private", { id: "priv", html: "segredo", perm: "all" })); return p; };
  it("é sempre só do SC, mesmo com selo Todos", () => {
    expect(normalizeAgenda(withPriv()).blocks[0].cards.find((c) => c.id === "priv")!.perm).toBe("sc");
    const out = mergeAgenda(withPriv(), withHtml(withPriv(), "priv", "trocado"), "elder");
    expect(card(out, "priv").html).toBe("segredo");
  });
  it("não sai para os anciãos e ancião salvando não apaga a nota", () => {
    expect(withoutPrivate(withPriv()).blocks[0].cards.some((c) => c.type === "private")).toBe(false);
    const out = mergeAgenda(withPriv(), withoutPrivate(withPriv()), "elder");
    expect(card(out, "priv").html).toBe("segredo");
  });
});

describe("pauta: tópicos ocultos sozinhos", () => {
  it("sem recomendações nem assuntos locais no programa, os tópicos somem e a numeração pula", () => {
    const p = emptyAgenda();
    expect(autoHidden(p.blocks[2], emptyAuto())).toBe(true);
    expect(numberedBlocks(p.blocks, emptyAuto()).map((x) => x.block.id)).toEqual(["enc", "letters", "scReading"]);
    expect(agendaView(p, emptyAuto()).totalMinutes).toBe(20);
    expect(agendaView(p, auto).totalMinutes).toBe(50);
  });
});

describe("pauta: recomendações de irmãos", () => {
  it("família, grupo e informações vêm do programa e o editado vence", () => {
    const c = card(emptyAgenda(), "recs");
    expect(recInfoView(c, auto.recommendations[0])).toEqual({ family: "Ana", fieldGroup: "G3", info: "zeloso" });
    const edited = { ...c, recInfo: { r1: { family: "Ana e Pedro", fieldGroup: "", info: "" } } };
    expect(recInfoView(edited, auto.recommendations[0]).family).toBe("Ana e Pedro");
    expect(recInfoView(edited, auto.recommendations[0]).fieldGroup).toBe("G3");
  });
});

describe("pauta: prazo", () => {
  const now = Date.parse("2026-11-23T20:00:00Z");
  it("depois do prazo, ancião e C.Serviço não gravam; SC grava", () => {
    const cur = { ...emptyAgenda(), deadlineAt: "2026-11-23T19:00:00.000Z" };
    expect(card(mergeAgenda(cur, withHtml(cur, "eldersInfo", "tarde"), "elder", now), "eldersInfo").html).toBe("");
    expect(canEditNow("coordinator", "all", cur, now)).toBe(false);
    expect(canEditNow("sc", "sc", cur, now)).toBe(true);
  });
});

describe("pauta: links e anexos", () => {
  it("só http(s); várias URLs por linha", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("");
    const p = normalizeAgenda({ v: 3, blocks: [{ id: "t", title: "T", cards: [{ id: "l", type: "links", items: [{ kind: "video", text: "x", urls: ["data:x", "jw.org/a"] }] }] }] });
    expect(p.blocks[0].cards[0].items[0].urls).toEqual(["", "https://jw.org/a"]);
  });
  it("formato antigo: nomes separados por | recebem o link na mesma ordem", () => {
    const p = normalizeAgenda({ v: 3, blocks: [{ id: "t", title: "T", cards: [{ id: "l", type: "links", items: [{ kind: "article", text: "A Sentinela 2015 | Sfg 1:18", urls: ["jw.org/a", "jw.org/b"] }] }] }] });
    expect(p.blocks[0].cards[0].items[0].parts.map((x) => [x.title, x.url])).toEqual([["A Sentinela 2015", "https://jw.org/a"], ["Sfg 1:18", "https://jw.org/b"]]);
  });
  it("item sem link continua só com o nome", () => {
    const p = normalizeAgenda({ v: 3, blocks: [{ id: "t", title: "T", cards: [{ id: "l", type: "links", items: [{ kind: "book", parts: [{ title: "Lucas 6:40", url: "" }] }] }] }] });
    expect(p.blocks[0].cards[0].items[0].parts[0]).toMatchObject({ title: "Lucas 6:40", url: "" });
  });
  it("anexo enviado só aceita caminho da pasta de uma visita", () => {
    const p = normalizeAgenda({ v: 3, blocks: [{ id: "t", title: "T", cards: [{ id: "n", type: "notes", attachments: [
      { kind: "pdf", title: "a", cloudPath: "../x.pdf" }, { kind: "photo", title: "b", cloudPath: "11111111-1111-1111-1111-111111111111/abc.jpg" }, { kind: "link", url: "javascript:x" },
    ] }] }] });
    expect(p.blocks[0].cards[0].attachments.map((a) => a.cloudPath)).toEqual(["", "11111111-1111-1111-1111-111111111111/abc.jpg"]);
  });
});

describe("pauta: formatos antigos", () => {
  it("v2 (um tipo por bloco) vira tópicos sem perder conteúdo", () => {
    const old = { v: 2, blocks: [
      { id: "enc", type: "text", title: "Encorajamentos", minutes: 15, perm: "sc", showSubject: true, subject: "Zelo", html: "info" },
      { id: "reco", type: "links", title: "Recomendações para assistir", minutes: 0, perm: "sc", items: [{ kind: "book", text: "Sl", urls: ["jw.org/x"] }] },
      { id: "eldersInfo", type: "text", title: "Info", minutes: 0, perm: "all", html: "nota" },
      { id: "recs", type: "recs", title: "Recs", minutes: 20, perm: "all", notes: { r1: "CA" } },
    ] };
    const p = normalizeAgenda(old);
    expect(p.blocks.map((b) => b.id)).toEqual(["enc", "recs"]);
    expect(p.blocks[0].cards.map((c) => c.type)).toEqual(["notes", "links", "eldersInfo"]);
    expect(card(p, "enc").subject).toBe("Zelo");
    expect(card(p, "eldersInfo").perm).toBe("all");
    expect(card(p, "reco").items[0].urls[0]).toBe("https://jw.org/x");
    expect(card(p, "recs").notes.r1).toBe("CA");
  });
  it("formato de campos fixos converte", () => {
    const p = normalizeAgenda({ encTheme: "Zelo", scInfo: "info", letters: "cartas" }, { letters: "all" });
    expect(card(p, "enc").subject).toBe("Zelo");
    expect(card(p, "letters").perm).toBe("all");
  });
});

describe("pauta: modelos", () => {
  it("exporta e importa sem levar dados da visita nem anexos", () => {
    const p = withCard(emptyAgenda(), "enc", { attachments: [{ id: "a", kind: "link", title: "x", url: "https://jw.org", cloudPath: "", size: 0 }] });
    const back = parseTemplateFile(JSON.stringify(templateToFile("Meu", [...p.blocks, newBlock("Meu tópico")])));
    expect(back?.blocks.length).toBe(6);
    expect(back?.blocks[0].cards[0].attachments).toEqual([]);
    expect(parseTemplateFile("{}")).toBeNull();
  });
  it("aplicar modelo mantém o que já foi escrito no cartão", () => {
    const cur = withHtml(emptyAgenda(), "letters", "cartas");
    const out = applyTemplate(cur.blocks, emptyAgenda().blocks.reverse());
    expect(out[0].id).toBe("scReading");
    expect(out.flatMap((b) => b.cards).find((c) => c.id === "letters")!.html).toBe("cartas");
  });
});

import { emptyAgenda as _empty, emptyAuto as _auto, mergeAgenda as _merge, newCard as _card, normalizeAgenda as _norm, prayerRecShown, s303Html, weekOf, withoutPrivate as _wp } from "./agenda";
describe("pauta: ajustes de cabeçalho, decisão e ocultos", () => {
  it("oração recomendação só aparece ligada e com recomendações", () => {
    const p = _empty();
    expect(prayerRecShown(p, _auto())).toBe(false);
    const a = { ..._auto(), recommendations: [{ id: "r1", title: "João", family: "", fieldGroup: "", info: "" }] };
    expect(prayerRecShown(p, a)).toBe(true);
    expect(prayerRecShown({ ...p, showPrayerRec: false }, a)).toBe(false);
  });
  it("pautas antigas abrem com título, versículos e ata padrão", () => {
    const p = _norm({ v: 3, blocks: [] });
    expect(p.headerTitle).toBe("Pauta – Reunião com Anciãos");
    expect(p.headerVerses).toContain("Isa 50:4");
    expect(p.showMinutes).toBe(true);
  });
  it("cartão oculto e decisões do SC não chegam aos anciãos", () => {
    const p = _empty();
    p.blocks[0].cards[0] = { ...p.blocks[0].cards[0], hidden: true };
    p.scRecs = { r1: { comment: "<p>x</p>", decision: "decline" } };
    const out = _wp(p);
    expect(out.blocks[0].cards.some((c) => c.id === p.blocks[0].cards[0].id)).toBe(false);
    expect(out.scRecs).toEqual({});
  });
  it("ancião salvando não apaga cartão oculto nem decisão", () => {
    const cur = _empty();
    cur.blocks[0].cards.push(_card("notes", { id: "h1", hidden: true, html: "segredo" }));
    cur.scRecs = { r1: { comment: "", decision: "decline" } };
    const m = _merge(cur, _wp(cur), "elder");
    expect(m.blocks[0].cards.find((c) => c.id === "h1")?.html).toBe("segredo");
    expect(m.scRecs.r1.decision).toBe("decline");
  });
  it("S-303 entra na ordem positivos, encorajar, preocupantes", () => {
    const h = s303Html({ preocupantes: "C", positivos: "A", encorajar: "B" });
    expect(h.indexOf("A")).toBeLessThan(h.indexOf("B"));
    expect(h.indexOf("B")).toBeLessThan(h.indexOf("C"));
    expect(h).toContain("Pontos para encorajar (Atos 11:23)");
  });
  it("semana da visita vai de segunda a domingo", () => {
    expect(weekOf("2026-11-19")).toEqual({ from: "2026-11-16", to: "2026-11-22" });
  });
});

describe("modelo de PDF escolhido pelo SC", () => {
  it("pauta antiga sem modelo usa Linha do tempo", async () => {
    const { normalizeAgenda } = await import("./agenda");
    expect(normalizeAgenda({ v: 3, blocks: [] }).pdfStyle).toBe("timeline");
  });
  it("ancião não troca o modelo escolhido pelo SC", async () => {
    const { normalizeAgenda, mergeAgenda } = await import("./agenda");
    const cur = normalizeAgenda({ v: 3, blocks: [], pdfStyle: "formal" });
    const inc = normalizeAgenda({ v: 3, blocks: [], pdfStyle: "cards" });
    expect(mergeAgenda(cur, inc, "elder").pdfStyle).toBe("formal");
    expect(mergeAgenda(cur, inc, "sc").pdfStyle).toBe("cards");
  });
});

describe("pauta: informações adicionais dos anciãos", () => {
  const H1 = "a".repeat(64), H2 = "b".repeat(64);
  const resp = (id: string, authorKey: string, html: string) => ({ id, authorKey, name: "", checks: {}, answers: {}, html, updatedAt: "" });
  const withResps = (p: AgendaPayload, list: ReturnType<typeof resp>[]) => withCard(p, "eldersInfo", { responses: list });
  it("tem o nome novo", () => { expect(CARD_TYPE_LABEL.eldersInfo).toBe("Informações adicionais dos anciãos"); });
  it("texto antigo do campo único vira a primeira resposta", () => {
    const raw = withHtml(emptyAgenda(), "eldersInfo", "<p>antigo</p>");
    const c = card(normalizeAgenda(JSON.parse(JSON.stringify(raw))), "eldersInfo");
    expect(c.html).toBe("");
    expect(c.responses.map((r) => r.name)).toEqual(["Resposta anterior"]);
  });
  it("ancião insere a própria resposta e não altera a de outro", () => {
    const cur = withResps(emptyAgenda(), [resp("r1", H1, "do primeiro")]);
    const inc = withResps(emptyAgenda(), [resp("r1", H1, "invadido"), resp("r2", H2, "minha")]);
    const out = card(mergeAgenda(cur, inc, "elder", Date.now(), H2), "eldersInfo").responses;
    expect(out.map((r) => r.html)).toEqual(["do primeiro", "minha"]);
  });
  it("sem a chave do aparelho, ancião não muda nada", () => {
    const cur = withResps(emptyAgenda(), [resp("r1", H1, "x")]);
    const out = mergeAgenda(cur, withResps(emptyAgenda(), []), "elder");
    expect(card(out, "eldersInfo").responses).toHaveLength(1);
  });
  it("ancião não altera checklist nem perguntas", () => {
    const cur = withCard(emptyAgenda(), "eldersInfo", { questions: [{ id: "q1", text: "do SC" }] });
    const inc = withCard(emptyAgenda(), "eldersInfo", { questions: [{ id: "q1", text: "mudado" }] });
    expect(card(mergeAgenda(cur, inc, "elder", Date.now(), H1), "eldersInfo").questions[0].text).toBe("do SC");
  });
  it("SC pode apagar a resposta de qualquer ancião", () => {
    const cur = withResps(emptyAgenda(), [resp("r1", H1, "x")]);
    expect(card(mergeAgenda(cur, withResps(cur, []), "sc"), "eldersInfo").responses).toHaveLength(0);
  });
  it("resposta lançada pelo SC sobrevive ao salvamento de um ancião e ele não a altera", () => {
    const bySc = { ...resp("s1", "", "do ancião sem app"), bySc: true as const };
    const cur = withResps(emptyAgenda(), [bySc]);
    const inc = withResps(emptyAgenda(), [{ ...bySc, html: "mudado" }, resp("r2", H2, "minha")]);
    const out = card(mergeAgenda(cur, inc, "elder", Date.now(), H2), "eldersInfo").responses;
    expect(out.map((r) => r.html)).toEqual(["do ancião sem app", "minha"]);
    expect(card(normalizeAgenda(JSON.parse(JSON.stringify(cur))), "eldersInfo").responses[0]?.bySc).toBe(true);
  });
  it("resposta sem a marca do SC continua válida", () => {
    const cur = withResps(emptyAgenda(), [resp("r1", H1, "x")]);
    expect(card(normalizeAgenda(JSON.parse(JSON.stringify(cur))), "eldersInfo").responses[0]?.bySc).toBeUndefined();
  });
});

describe("pauta: checklist Sim / Não / Em parte", () => {
  const H1 = "c".repeat(64);
  const rawWith = (checks: Record<string, unknown>) => ({ v: 3, blocks: [{ id: "t", title: "T", cards: [{ id: "e", type: "eldersInfo",
    checklist: [{ id: "k1", text: "Visitou os inativos?" }, { id: "k2", text: "Relatórios em dia?" }, { id: "k3", text: "Outro" }],
    responses: [{ id: "r1", authorKey: H1, name: "", checks, answers: {}, html: "", updatedAt: "" }] }] }] });
  const checksOf = (raw: unknown) => normalizeAgenda(raw).blocks[0].cards[0].responses[0].checks;
  it("guarda as três respostas", () => {
    expect(checksOf(rawWith({ k1: "yes", k2: "no", k3: "partial" }))).toEqual({ k1: "yes", k2: "no", k3: "partial" });
  });
  it("marcação antiga (caixa marcada) vira Sim", () => {
    expect(checksOf(rawWith({ k1: true, k2: false }))).toEqual({ k1: "yes" });
  });
  it("valor desconhecido fica sem resposta", () => {
    expect(checksOf(rawWith({ k1: "talvez", k2: 1 }))).toEqual({});
  });
  it("rótulos são Sim, Não e Em parte", async () => {
    const { CHECK_ANSWER_LABEL } = await import("./agenda");
    expect([CHECK_ANSWER_LABEL.yes, CHECK_ANSWER_LABEL.no, CHECK_ANSWER_LABEL.partial]).toEqual(["Sim", "Não", "Em parte"]);
  });
  it("ancião salva a própria resposta com Em parte", () => {
    const cur = normalizeAgenda(rawWith({}));
    const inc = normalizeAgenda(rawWith({ k1: "partial" }));
    expect(mergeAgenda(cur, inc, "elder", Date.now(), H1).blocks[0].cards[0].responses[0].checks).toEqual({ k1: "partial" });
  });
});

describe("dia e horário só da pauta", () => {
  it("o manual vence a agenda e é guardado como hora de parede", async () => {
    const { normalizeAgenda, emptyAgenda, emptyAuto, effectiveMeetingAt } = await import("./agenda");
    const p = normalizeAgenda({ ...emptyAgenda(), meetingAtOverride: "2026-11-24T20:00:00Z" });
    expect(p.meetingAtOverride).toBe("2026-11-24T20:00");
    expect(effectiveMeetingAt(p, { ...emptyAuto(), meetingAt: "2026-11-24T19:00:00" })).toBe("2026-11-24T20:00");
  });
  it("sem manual segue a agenda; pautas antigas ficam sem manual", async () => {
    const { normalizeAgenda, emptyAgenda, emptyAuto, effectiveMeetingAt } = await import("./agenda");
    const p = normalizeAgenda({ ...emptyAgenda() });
    expect(p.meetingAtOverride).toBeNull();
    expect(effectiveMeetingAt(p, { ...emptyAuto(), meetingAt: "2026-11-24T19:00:00" })).toBe("2026-11-24T19:00:00");
  });
  it("ancião não troca o horário da pauta", async () => {
    const { normalizeAgenda, emptyAgenda, mergeAgenda } = await import("./agenda");
    const cur = normalizeAgenda({ ...emptyAgenda() });
    const out = mergeAgenda(cur, { ...cur, meetingAtOverride: "2026-11-24T21:00" }, "coordinator");
    expect(out.meetingAtOverride).toBeNull();
  });
});

describe("pauta: salvamento do SC com tela antiga e anexos tirados", () => {
  const resp = (id: string) => ({ id, authorKey: "a".repeat(64), name: "", checks: {}, answers: {}, html: id, updatedAt: "" });
  const withResps = (p: AgendaPayload, ids: string[]) => withCard(p, "eldersInfo", { responses: ids.map(resp) });
  it("resposta que chegou depois que o SC abriu a pauta não some ao salvar", () => {
    const cur = withResps(emptyAgenda(), ["r1", "r2"]);
    const inc = withResps(emptyAgenda(), ["r1"]);
    const out = mergeAgenda(cur, inc, "sc", Date.now(), null, new Set(["r1"]));
    expect(card(out, "eldersInfo").responses.map((r) => r.id)).toEqual(["r1", "r2"]);
  });
  it("resposta que o SC conhecia e apagou continua apagada", () => {
    const cur = withResps(emptyAgenda(), ["r1", "r2"]);
    const out = mergeAgenda(cur, withResps(emptyAgenda(), ["r1"]), "sc", Date.now(), null, new Set(["r1", "r2"]));
    expect(card(out, "eldersInfo").responses.map((r) => r.id)).toEqual(["r1"]);
  });
  it("anexo tirado da pauta é listado para sair da nuvem", () => {
    const a = (id: string) => ({ id, kind: "pdf" as const, title: id, url: "", cloudPath: `v/${id}.pdf`, size: 1 });
    const before = withCard(emptyAgenda(), "eldersInfo", { attachments: [a("x"), a("y")] });
    const after = withCard(emptyAgenda(), "eldersInfo", { attachments: [a("y")] });
    expect(removedCloudPaths(before, after)).toEqual(["v/x.pdf"]);
  });
});

describe("enviar pauta para os anciãos", async () => {
  const { elderView, hasUnsentChanges, topicAt } = await import("./agenda");
  const base = (): AgendaPayload => {
    const p = emptyAgenda();
    p.blocks = [newBlock("Tema", [newCard("notes", { id: "n1", perm: "sc" }), newCard("eldersInfo", { id: "e1", perm: "all" })])];
    return p;
  };
  it("ancião não vê rascunho do SC salvo depois do envio", () => {
    const sent = withHtml(base(), "n1", "<p>enviado</p>");
    const live = withHtml(sent, "n1", "<p>rascunho</p>");
    expect(card(elderView(sent, live, "elder"), "n1").html).toBe("<p>enviado</p>");
  });
  it("ancião vê a versão nova depois de um novo envio", () => {
    const live = withHtml(base(), "n1", "<p>novo</p>");
    expect(card(elderView(live, live, "elder"), "n1").html).toBe("<p>novo</p>");
  });
  it("respostas dos anciãos aparecem mesmo sem novo envio", () => {
    const sent = base();
    const live = withCard(sent, "e1", { responses: [{ id: "r1", name: "", authorKey: "", text: "ok" } as never] });
    expect(card(elderView(sent, live, "elder"), "e1").responses).toHaveLength(1);
  });
  it("tópico criado só no rascunho não aparece para o ancião", () => {
    const sent = base();
    const live = { ...sent, blocks: [...sent.blocks, newBlock("Rascunho")] };
    expect(elderView(sent, live, "elder").blocks).toHaveLength(1);
  });
  it("alterações não enviadas: ignora respostas, detecta texto", () => {
    const sent = base();
    expect(hasUnsentChanges(withCard(sent, "e1", { responses: [{ id: "r" } as never] }), sent)).toBe(false);
    expect(hasUnsentChanges(withHtml(sent, "e1", "<p>x</p>"), sent)).toBe(true);
    expect(hasUnsentChanges(sent, null)).toBe(true);
  });
  it("pílula: tópico atual e tempo restante pelo tempo decorrido", () => {
    const p = emptyAgenda();
    p.blocks = [{ ...newBlock("A"), minutes: 10 }, { ...newBlock("B"), minutes: 5 }];
    const list = numberedBlocks(p.blocks);
    expect(topicAt(list, 0)).toEqual({ index: 0, remainingSec: 600, overSec: 0 });
    expect(topicAt(list, 660)).toEqual({ index: 1, remainingSec: 240, overSec: 0 });
    expect(topicAt(list, 960)?.overSec).toBe(60);
  });
});

describe("pauta: anotações por assunto local", () => {
  const withLocalNote = (note: string) => {
    const a = emptyAgenda();
    return { ...a, blocks: a.blocks.map((b) => ({ ...b, cards: b.cards.map((c) => (c.id === "local" ? { ...c, notes: { "assunto-1": note } } : c)) })) };
  };
  it("cada assunto local guarda a própria anotação ao salvar e reabrir", async () => {
    const { normalizeAgenda } = await import("./agenda");
    const back = normalizeAgenda(JSON.parse(JSON.stringify(withLocalNote("<p>combinar mutirão</p>"))));
    expect(card(back, "local").notes).toEqual({ "assunto-1": "<p>combinar mutirão</p>" });
  });
  it("a anotação única antiga continua guardada junto", async () => {
    const { normalizeAgenda } = await import("./agenda");
    const back = normalizeAgenda(JSON.parse(JSON.stringify(withHtml(withLocalNote("<p>x</p>"), "local", "<p>nota geral</p>"))));
    expect(card(back, "local").html).toBe("<p>nota geral</p>");
    expect(card(back, "local").notes["assunto-1"]).toBe("<p>x</p>");
  });
  it("o ancião com permissão no cartão grava a anotação do assunto", () => {
    const out = mergeAgenda(emptyAgenda(), withLocalNote("<p>ok</p>"), "elder");
    expect(card(out, "local").notes["assunto-1"]).toBe("<p>ok</p>");
  });
  it("outros estilos não ganham anotações por item", async () => {
    const { normalizeCard } = await import("./agenda");
    expect(normalizeCard({ id: "n1", type: "notes", notes: { a: "x" } }).notes).toEqual({});
  });
});

describe("pauta: cartões por assunto local", () => {
  const autoLocal = { ...emptyAuto(), local: [{ id: "a1", suggestedBy: "", subject: "Limpeza", sources: "", info: "" }, { id: "a2", suggestedBy: "", subject: "Territórios", sources: "", info: "" }] };
  const withChildren = () => {
    const a = emptyAgenda();
    return { ...a, blocks: a.blocks.map((b) => (b.id === "local" ? { ...b, cards: [...b.cards, newCard("eldersInfo", { id: "e1", forItem: "a1" }), newCard("scReply", { id: "s1", forItem: "a1", html: "<p>ok</p>" }), newCard("scReply", { id: "s9", forItem: "apagado" })] } : b)) };
  };
  const block = (p: AgendaPayload) => p.blocks.find((b) => b.id === "local")!;
  it("cartão ligado a um assunto fica dentro dele e sai da lista do tópico", () => {
    const p = normalizeAgenda(JSON.parse(JSON.stringify(withChildren())));
    expect(itemCards(block(p), "a1").map((c) => c.id)).toEqual(["e1", "s1"]);
    expect(itemCards(block(p), "a2")).toEqual([]);
    expect(topCards(block(p), autoLocal).map((c) => c.id)).toEqual(["local", "s9"]);
  });
  it("assunto apagado: o cartão dele volta para o tópico, sem perder o texto", () => {
    const p = normalizeAgenda(JSON.parse(JSON.stringify(withChildren())));
    const semA1 = { ...autoLocal, local: autoLocal.local.filter((l) => l.id !== "a1") };
    expect(topCards(block(p), semA1).map((c) => c.id)).toEqual(["local", "e1", "s1", "s9"]);
    expect(card(p, "s1").html).toBe("<p>ok</p>");
  });
  it("só Informações dos anciãos e Resposta do SC podem pertencer a um assunto", () => {
    const p = normalizeAgenda({ ...emptyAgenda(), blocks: [{ ...newBlock("t"), cards: [{ ...newCard("notes"), id: "n1", forItem: "a1" }] }] });
    expect(card(p, "n1").forItem).toBe("");
  });
  it("o ancião responde no cartão do assunto e não muda a que assunto ele pertence", () => {
    const cur = normalizeAgenda(JSON.parse(JSON.stringify(withChildren())));
    const resp = { id: "r1", authorKey: "a".repeat(64), name: "Pedro", checks: {}, answers: {}, html: "<p>sim</p>", updatedAt: "2026-12-19T10:00:00.000Z" };
    const inc = withCard(cur, "e1", { responses: [resp], forItem: "a2" });
    const out = mergeAgenda(cur, inc, "elder", Date.now(), "a".repeat(64));
    expect(card(out, "e1").responses.map((r) => r.id)).toEqual(["r1"]);
    expect(card(out, "e1").forItem).toBe("a1");
  });
  it("modelo de pauta não leva a ligação com assuntos de uma visita", () => {
    const f = templateToFile("m", withChildren().blocks);
    expect(f.blocks.flatMap((b) => b.cards).every((c) => c.forItem === "")).toBe(true);
  });
});

describe("pauta: Tema/Assunto formatado, título das anotações e leitura limpa", () => {
  it("guarda o formatado e a cópia em texto simples", () => {
    expect(subjectPatch("<p><strong>Zelo</strong> pelo ministério</p>")).toEqual({ subject: "Zelo pelo ministério", subjectHtml: "<p><strong>Zelo</strong> pelo ministério</p>" });
    expect(subjectPatch("<p></p>")).toEqual({ subject: "", subjectHtml: "" });
  });
  it("mostra o formatado; tema antigo em texto simples continua aparecendo", () => {
    expect(subjectView({ subject: "Zelo", subjectHtml: "<p><em>Zelo</em></p>" })).toBe("<p><em>Zelo</em></p>");
    expect(subjectView({ subject: "A < B", subjectHtml: "" })).toBe("A &lt; B");
  });
  it("aparelho com versão antiga que troca o tema simples não deixa o formatado velho na tela", () => {
    const base = emptyAgenda();
    const cur = withCard(withCard(base, "enc", { perm: "all" }), "enc", subjectPatch("<p><strong>Antigo</strong></p>"));
    const out = mergeAgenda(cur, withCard(cur, "enc", { subject: "Novo", subjectHtml: "" }), "elder");
    expect(card(out, "enc").subject).toBe("Novo");
    expect(card(out, "enc").subjectHtml).toBe("");
    const same = mergeAgenda(cur, withCard(cur, "enc", { subjectHtml: "" }), "elder");
    expect(card(same, "enc").subjectHtml).toBe("<p><strong>Antigo</strong></p>");
  });
  it("o título das anotações de Fontes de matéria é guardado ao salvar e reabrir", () => {
    const p = normalizeAgenda(JSON.parse(JSON.stringify(withCard(emptyAgenda(), "reco", { subject: "Pontos para comentar" }))));
    expect(card(p, "reco").subject).toBe("Pontos para comentar");
  });
  it("cartão de texto vazio não tem o que ler; com texto, tem", () => {
    expect(cardHasContent(newCard("scReply"))).toBe(false);
    expect(cardHasContent(newCard("scReply", { html: "<p>ok</p>" }))).toBe(true);
    expect(cardHasContent(newCard("notes", { html: "<p> </p>" }))).toBe(false);
  });
  it("conta como novas só as respostas dos anciãos depois da última abertura", () => {
    const r = (id: string, updatedAt: string, bySc = false) => ({ id, authorKey: "", name: "", checks: {}, answers: {}, html: "", updatedAt, ...(bySc ? { bySc: true as const } : {}) });
    const c = newCard("eldersInfo", { responses: [r("1", "2026-12-18T10:00:00.000Z"), r("2", "2026-12-19T12:00:00.000Z"), r("3", "2026-12-19T13:00:00.000Z", true)] });
    expect(newResponseCount(c, "2026-12-19T00:00:00.000Z")).toBe(1);
    expect(newResponseCount(c, "")).toBe(0);
  });
});

import { OUTLINE_BLOCK_ID, agendaView as _view, clockBlocks, isOutlineBlock, newOutlineBlock, numberedBlocks as _numbered, outlineCardContent, normalizeAgenda as _normA } from "./agenda";
describe("tópico Esboço da reunião", () => {
  const base = () => { const p = _empty(); return { ...p, blocks: [newOutlineBlock("Pastoreiem o rebanho", "Linha 1\n<b>Linha 2</b>"), ...p.blocks] }; };
  it("puxa o tema e as observações da aba Reunião, sem aceitar marcação", () => {
    const c = newOutlineBlock("Pastoreiem o rebanho", "Linha 1\n<b>Linha 2</b>").cards[0]!;
    expect(c.type).toBe("notes"); expect(c.showSubject).toBe(true); expect(c.subject).toBe("Pastoreiem o rebanho");
    expect(c.html).toBe("<p>Linha 1</p><p>&lt;b&gt;Linha 2&lt;/b&gt;</p>");
    expect(outlineCardContent(null, null)).toMatchObject({ subject: "", html: "" });
  });
  it("fica fora do relógio, mas soma no total e nos horários da pauta", () => {
    const p = base(); const without = _empty();
    const list = _numbered(p.blocks);
    expect(list[0]!.block.id).toBe(OUTLINE_BLOCK_ID);
    expect(list[1]!.startMin).toBe(60);
    expect(clockBlocks(list).some((x) => isOutlineBlock(x.block))).toBe(false);
    expect(clockBlocks(list)).toHaveLength(list.length - 1);
    expect(_view(p, _auto()).totalMinutes).toBe(_view(without, _auto()).totalMinutes + 60);
  });
  it("continua reconhecido depois de salvar e reabrir", () => {
    const again = _normA(JSON.parse(JSON.stringify(base())));
    expect(again.blocks.filter(isOutlineBlock)).toHaveLength(1);
    expect(again.blocks[0]!.cards[0]!.subject).toBe("Pastoreiem o rebanho");
  });
});

import { renameAnalysis } from "./analysis-import";
describe("Pauta: título do Analisador sem perda de dados", () => {
  it("salva, normaliza e reabre o nome sem mudar cartão, ordem ou permissões", () => {
    const p = emptyAgenda();
    const analysis = { key: "summary", title: "Resumo dos grupos", congregation: "Central", period: "6 meses", createdAt: "2026-12-27", pages: [{ label: "Geral", blocks: [{ t: "text" as const, title: "Publicadores", text: "42" }] }] };
    const c = newCard("analysis", { id: "analise", analysis, perm: "coordinator", hidden: true });
    p.blocks[0]!.cards.push(c);
    const before = normalizeAgenda(p);
    const next = withCard(before, c.id, { analysis: renameAnalysis(analysis, "Revisão do circuito")! });
    const reopened = normalizeAgenda(JSON.parse(JSON.stringify(next)));
    expect(reopened).toEqual(withCard(before, c.id, { analysis: { ...analysis, title: "Revisão do circuito" } }));
  });
  it("renomear não altera as respostas dos anciãos no salvamento do SC", () => {
    const p = emptyAgenda();
    const analysis = { key: "summary", title: "Resumo", congregation: "", period: "", createdAt: "", pages: [{ label: "Geral", blocks: [{ t: "text" as const, title: "", text: "42" }] }] };
    p.blocks[0]!.cards.push(newCard("analysis", { id: "analise", analysis }));
    const next = withCard(p, "analise", { analysis: renameAnalysis(analysis, "Novo título")! });
    const merged = mergeAgenda(p, next, "sc");
    expect(card(merged, "analise").analysis?.title).toBe("Novo título");
    expect(merged.blocks[0]!.cards.filter((c) => c.id !== "analise")).toEqual(p.blocks[0]!.cards.filter((c) => c.id !== "analise"));
  });
});

import { elderView, hasUnsentChanges } from "./agenda";
it("nome do Analisador só chega aos anciãos após enviar a pauta", () => {
  const sent = emptyAgenda();
  const analysis = { key: "summary", title: "Resumo dos grupos", congregation: "", period: "", createdAt: "", pages: [{ label: "Geral", blocks: [{ t: "text" as const, title: "", text: "42" }] }] };
  sent.blocks[0]!.cards.push(newCard("analysis", { id: "analise", analysis }));
  const live = withCard(sent, "analise", { analysis: renameAnalysis(analysis, "Resumo revisado")! });
  expect(hasUnsentChanges(live, sent)).toBe(true);
  expect(card(elderView(sent, live, "elder"), "analise").analysis?.title).toBe("Resumo dos grupos");
  expect(card(elderView(live, live, "elder"), "analise").analysis).toEqual({ ...analysis, title: "Resumo revisado" });
});
