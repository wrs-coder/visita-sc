import { describe, expect, it } from "vitest";
import { docFileName, weekOf, weekRangeLabel } from "./file-names";
import { companionForLabel, mealTypeLabel } from "./visit-labels";
import pt from "@/i18n/locales/pt.json";

const t = (key: string) => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], pt) as string;

describe("nomes de arquivo legíveis", () => {
  it("junta as partes em português, com acentos e espaços", () => {
    expect(docFileName(["Programação da visita", "Central"], "pdf")).toBe("Programação da visita - Central.pdf");
    expect(docFileName(["Pauta da reunião de anciãos", "Central"], "pdf")).toBe("Pauta da reunião de anciãos - Central.pdf");
    expect(docFileName(["Checklist", "Central"], "csv")).toBe("Checklist - Central.csv");
  });
  it("tira só o que o sistema de arquivos recusa e ignora partes vazias", () => {
    expect(docFileName(["Relatório", null, "", "Norte/Sul: A*"], "pdf")).toBe("Relatório - Norte Sul A.pdf");
    expect(docFileName([null, ""], "pdf")).toBe("Documento.pdf");
  });
  it("monta a semana como no pedido", () => {
    expect(weekRangeLabel("2026-12-14", "2026-12-20")).toBe("Semana de 14 a 20 de dezembro");
    expect(weekRangeLabel("2026-12-28", "2027-01-03")).toBe("Semana de 28 de dezembro a 3 de janeiro");
    expect(weekOf("2026-12-16")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(weekOf("2026-12-20")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(docFileName(["Relatório de Tempo", weekRangeLabel("2026-12-14", "2026-12-20"), "Congregação Central"], "pdf"))
      .toBe("Relatório de Tempo - Semana de 14 a 20 de dezembro - Congregação Central.pdf");
  });
});

describe("códigos internos viram o texto da tela", () => {
  it("acompanhante e refeição", () => {
    expect(companionForLabel(t, "esposa_sc_substituto")).toBe("Esposa do S.C Substituto");
    expect(mealTypeLabel(t, "lunch")).toBe("Almoço");
  });
  it("texto livre ou vazio não é alterado", () => {
    expect(companionForLabel(t, "Irmã Ana")).toBe("Irmã Ana");
    expect(companionForLabel(t, "")).toBeNull();
    expect(mealTypeLabel(t, null)).toBeNull();
  });
});
