import { describe, expect, it } from "vitest";
import pt from "@/i18n/locales/pt.json";
import {
  buildWaMessage, coupleSignature, defaultTreatment, fieldWaItem, greetingKey, mealWaItem, splitTreatment,
  transportWaItem, splitWaPhone, waDigits, waPhone, waUrl, wifeSignature, batchGroupKey, type Tr, type WaSender,
} from "./whatsapp-confirm";

const tr: Tr = (key, vars) => {
  let node: unknown = pt;
  for (const part of key.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
  if (typeof node !== "string") throw new Error(`chave ausente: ${key}`);
  return node.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars?.[k] ?? "");
};
const sc: WaSender = { kind: "sc", scName: "Wanderson Rodrigues", wifeName: "Deise", scPhone: "(71) 98342-0366" };
const wife: WaSender = { ...sc, kind: "wife" };
const elder: WaSender = { ...sc, kind: "elder" };
const meal = mealWaItem({ id: "1", meal_date: "2025-10-14", type: "lunch", host_name: "Marcos Souza", location: "Rua das Palmeiras, 120",
  meal_time: "12:30:00", contact_phone: "(71) 98888-1111", notes: "Irmã tem intolerância a lactose." });
const ride = transportWaItem({ id: "2", event_date: "2025-10-14", driver_name: "Carlos Silva", contact_phone: "71 98888-2222",
  description: "Levar ao Salão do Reino (Saída de campo)", notes: "Pegar na hospedagem às 08h15.", departure_time: "08:30" });
const field = fieldWaItem({ id: "3", event_date: "2025-10-15", period: "Manhã", meeting_point: "Salão do Reino", meeting_time: "09:00",
  acompanhante: "Gabriel Lima", acompanhante_for: "superintendente", contact_phone: "71988883333", ministry_modality: "estudos" });

describe("telefone do WhatsApp", () => {
  it("qualquer número digitado gera botão; só o vazio não", () => {
    expect(waPhone("934542091")).toBe("934542091");
    expect(waPhone("98888-1111")).toBe("988881111");
    expect(waPhone("+351 912 345 678")).toBe("351912345678");
    expect(waPhone("0044 20 1234")).toBe("44201234");
    expect(waPhone("")).toBeNull();
    expect(waPhone("a combinar")).toBeNull();
    expect(waPhone(null)).toBeNull();
  });
  it("sem código do país e sem escolha anterior: 10–11 dígitos Brasil, 9 dígitos com 9 Angola", () => {
    expect(waDigits(splitWaPhone("(71) 98888-1111"))).toBe("5571988881111");
    expect(waDigits(splitWaPhone("071 3333-4444"))).toBe("557133334444");
    expect(waDigits(splitWaPhone("934542091"))).toBe("244934542091");
  });
  it("mantém o código do país quando informado", () => {
    expect(splitWaPhone("+351 912 345 678")).toEqual({ country: "PT", local: "912345678" });
    expect(splitWaPhone("5571988881111")).toEqual({ country: "BR", local: "71988881111" });
    expect(splitWaPhone("244934542091", "BR")).toEqual({ country: "AO", local: "934542091" });
    expect(waDigits(splitWaPhone("+995 555 123 456"))).toBe("995555123456");
  });
  it("o último país escolhido no aparelho vale para números sem código", () => {
    expect(splitWaPhone("841234567", "MZ")).toEqual({ country: "MZ", local: "841234567" });
    expect(waDigits(splitWaPhone("912345678", "PT"))).toBe("351912345678");
  });
  it("país e número corrigidos na folha formam o endereço", () => {
    expect(waDigits({ country: "AO", local: "923 563 468" })).toBe("244923563468");
    expect(waDigits({ country: "", local: "+27 82 123 4567" })).toBe("27821234567");
    expect(waDigits({ country: "BR", local: "" })).toBe("");
  });
  it("monta o endereço com o texto codificado", () => {
    expect(waUrl("5571988881111", "Olá, irmão!\n• Data")).toBe("https://wa.me/5571988881111?text=Ol%C3%A1%2C%20irm%C3%A3o!%0A%E2%80%A2%20Data");
  });
});

describe("saudação pela hora", () => {
  it("05h00–11h59 bom dia, 12h00–17h59 boa tarde, 18h00–04h59 boa noite", () => {
    expect([5, 11].map(greetingKey)).toEqual(["morning", "morning"]);
    expect([12, 17].map(greetingKey)).toEqual(["afternoon", "afternoon"]);
    expect([18, 23, 0, 4].map(greetingKey)).toEqual(["night", "night", "night", "night"]);
  });
});

describe("tratamento Irmão/Irmã", () => {
  it("não duplica o tratamento já escrito no nome", () => {
    expect(splitTreatment("Irmão Marcos Souza")).toEqual({ treatment: "m", bare: "Marcos Souza" });
    expect(splitTreatment("irmã Maria")).toEqual({ treatment: "f", bare: "Maria" });
    expect(splitTreatment("Irma Santos")).toEqual({ treatment: null, bare: "Irma Santos" });
    expect(splitTreatment("Marcos")).toEqual({ treatment: null, bare: "Marcos" });
    const msg = buildWaMessage({ ...meal, name: "Irmã Maria Souza" }, { sender: sc, treatment: "f", hour: 9, lang: "pt", tr });
    expect(msg.split("\n")[0]).toBe("Olá, irmã Maria Souza, bom dia!");
  });
  it("na companhia segue quem é acompanhado; nos demais começa em Irmão", () => {
    expect(defaultTreatment(field)).toBe("m");
    expect(defaultTreatment({ ...field, companionFor: "esposa" })).toBe("f");
    expect(defaultTreatment({ ...field, companionFor: "esposa_sc_substituto" })).toBe("f");
    expect(defaultTreatment(meal)).toBe("m");
  });
});

describe("assinatura", () => {
  it("casal: primeiro nome do SC, esposa e sobrenome", () => {
    expect(coupleSignature("Wanderson Rodrigues", "Deise")).toBe("Wanderson e Deise Rodrigues");
    expect(coupleSignature("Wanderson Rodrigues", "Deise Rodrigues")).toBe("Wanderson e Deise Rodrigues");
    expect(coupleSignature("Wanderson Rodrigues", "")).toBe("Wanderson Rodrigues");
    expect(wifeSignature("Wanderson Rodrigues", "Deise")).toBe("Deise Rodrigues");
  });
});

describe("mensagens do superintendente e da esposa", () => {
  it("refeição: modelo pessoal completo", () => {
    expect(buildWaMessage(meal, { sender: sc, treatment: "m", hour: 9, lang: "pt", tr })).toBe([
      "Olá, irmão Marcos Souza, bom dia!",
      "Espero que esteja tudo bem contigo.",
      "",
      "Muito obrigado por demonstrar seu amor por Jeová e por nós através deste ato de hospitalidade e generosidade, será um prazer para nós estarmos reunidos para uma refeição preparada com muito amor. Envio abaixo as informações de confirmação e outras informações:",
      "",
      "• Refeição: Almoço",
      "• Data: Terça-feira, 14/10 às 12h30",
      "• Local: Rua das Palmeiras, 120",
      "• Observações sobre alimentação: Irmã tem intolerância a lactose.",
      "",
      "Qualquer dúvida pode falar conosco através deste mesmo contato.",
      "",
      "Agradecemos muito pelo seu amor e hospitalidade!",
      "",
      "Seus irmãos,",
      "Wanderson e Deise Rodrigues",
    ].join("\n"));
  });
  it("transporte: sem a linha de saudação extra e com os dois parágrafos", () => {
    const msg = buildWaMessage(ride, { sender: wife, treatment: "m", hour: 14, lang: "pt", tr });
    expect(msg.startsWith("Olá, irmão Carlos Silva, boa tarde!\n\nMuito obrigado por sua disponibilidade")).toBe(true);
    expect(msg).toContain("• Data: Terça-feira, 14/10 às 08h30\n• Trajeto: Levar ao Salão do Reino (Saída de campo)\n• Observações: Pegar na hospedagem às 08h15.");
    expect(msg.endsWith("Muito obrigado pela disposição e ajuda!\n\nSeus irmãos,\nWanderson e Deise Rodrigues")).toBe(true);
  });
  it("companhia com estudo: pede os dados do estudante e assina quem envia", () => {
    const fromSc = buildWaMessage(field, { sender: sc, treatment: "m", hour: 20, lang: "pt", tr });
    expect(fromSc).toContain("• Data: Quarta-feira, 15/10 — Manhã (09h00)\n• Ponto de encontro: Salão do Reino\n• Modalidade: Estudos\n• Companhia de: Superintendente");
    expect(fromSc).toContain("nome do estudante, lição a ser considerada");
    expect(fromSc.endsWith("Qualquer dúvida pode falar comigo através deste mesmo contato.\n\nSeu irmão,\nWanderson Rodrigues")).toBe(true);
    const fromWife = buildWaMessage({ ...field, companionFor: "esposa" }, { sender: wife, treatment: "f", hour: 20, lang: "pt", tr });
    expect(fromWife.split("\n")[0]).toBe("Olá, irmã Gabriel Lima, boa noite!");
    expect(fromWife.endsWith("Sua irmã,\nDeise Rodrigues")).toBe(true);
  });
  it("companhia sem estudo não pede dados do estudante", () => {
    const msg = buildWaMessage({ ...field, modality: "casa_em_casa" }, { sender: sc, treatment: "m", hour: 9, lang: "pt", tr });
    expect(msg).not.toContain("nome do estudante");
    expect(msg).toContain("• Modalidade: Pregação de casa em casa");
  });
  it("sem nome da esposa no perfil assina só o superintendente", () => {
    const msg = buildWaMessage(meal, { sender: { ...sc, wifeName: "" }, treatment: "m", hour: 9, lang: "pt", tr });
    expect(msg.endsWith("Seu irmão,\nWanderson Rodrigues")).toBe(true);
  });
  it("linhas sem informação não aparecem", () => {
    const msg = buildWaMessage({ ...meal, location: "", notes: null, time: null }, { sender: sc, treatment: "m", hour: 9, lang: "pt", tr });
    expect(msg).toContain("• Refeição: Almoço\n• Data: Terça-feira, 14/10\n\nQualquer dúvida");
  });
});

describe("mensagens dos anciãos", () => {
  it("refeição: confirmação da congregação com o contato do superintendente", () => {
    expect(buildWaMessage(meal, { sender: elder, treatment: "m", hour: 9, lang: "pt", tr })).toBe([
      "Olá, irmão Marcos Souza!",
      "",
      "Sua hospitalidade com o superintendente de circuito está confirmada:",
      "",
      "• Refeição: Almoço",
      "• Data: Terça-feira, 14/10 às 12h30",
      "• Local: Rua das Palmeiras, 120",
      "• Observações sobre alimentação: Irmã tem intolerância a lactose.",
      "",
      "Se precisar falar com o superintendente de circuito, o contato é: (71) 98342-0366.",
      "",
      "Agradecemos muito pelo seu amor e hospitalidade!",
    ].join("\n"));
  });
  it("sem telefone do superintendente a linha de contato some", () => {
    const msg = buildWaMessage(ride, { sender: { ...elder, scPhone: "" }, treatment: "m", hour: 9, lang: "pt", tr });
    expect(msg).not.toContain("o contato é");
    expect(msg).toContain("Sua ajuda com o transporte do superintendente de circuito está confirmada:");
  });
});

describe("seleção em grupo", () => {
  it("agrupa refeições pelo tipo e companhias por quem é acompanhado", () => {
    expect(batchGroupKey(meal)).toBe("lunch");
    expect(batchGroupKey(field)).toBe("sc");
    expect(batchGroupKey({ ...field, companionFor: "esposa" })).toBe("wife");
    expect(batchGroupKey(ride)).toBe("");
  });
});
