import { describe, expect, it } from "vitest";
import { filterElderImportForCongregation } from "./elder-list-import";
import { parseJwHubElderList } from "./jwhub-elder-list";

const file = {
  format: "visita-sc-jwhub-elders", version: 1, createdAt: "2026-12-29T12:00:00Z",
  source: { loaded: 2, total: 2, elders: 2 },
  groups: [{ congregation: "Vila Nova 02", number: "12345", elders: [
    { fullName: "João Carlos Silva", jwUsername: "5JoaoCarlos" },
    { fullName: "José dos Santos Alberto", jwUsername: "5JoseSantos" },
  ] }],
  warnings: [],
};

describe("arquivo da extensão JW Hub", () => {
  it("valida a versão, a contagem e os campos mínimos", () => {
    const result = parseJwHubElderList(JSON.stringify(file));
    expect(result.source).toBe("jwhub-extension");
    expect(result.total).toBe(2);
    expect(result.groups[0]?.congregation).toBe("Vila Nova 02");
    expect(result.groups[0]?.number).toBe("12345");
  });

  it("recusa versão desconhecida, lista incompleta e conteúdo adulterado", () => {
    expect(() => parseJwHubElderList(JSON.stringify({ ...file, version: 2 }))).toThrow("não é o arquivo");
    expect(() => parseJwHubElderList(JSON.stringify({ ...file, source: { loaded: 75, total: 119, elders: 2 } }))).toThrow("incompleta");
    expect(() => parseJwHubElderList(JSON.stringify({ ...file, groups: [{ ...file.groups[0], elders: [{ fullName: "<script>", jwUsername: "x@y" }] }] }))).toThrow("sem nome ou usuário");
    expect(() => parseJwHubElderList("não é json")).toThrow("JSON válido");
  });

  it("não aceita o mesmo usuário em duas congregações", () => {
    const other = { congregation: "Bairro Alto", number: "22222", elders: [file.groups[0]!.elders[0]!] };
    expect(() => parseJwHubElderList(JSON.stringify({ ...file, source: { loaded: 3, total: 3, elders: 3 }, groups: [file.groups[0], other] }))).toThrow("mais de uma congregação");
  });

  it("filtra apenas a congregação aberta quando importado de dentro da congregação", () => {
    const other = { congregation: "Bairro Alto", number: "22222", elders: [{ fullName: "Pedro Lima", jwUsername: "5PedroLima" }] };
    const parsed = parseJwHubElderList(JSON.stringify({ ...file, source: { loaded: 3, total: 3, elders: 3 }, groups: [file.groups[0], other] }));
    const onlyVila = filterElderImportForCongregation(parsed, { id: "c1", name: "Vila Nova 02 (12345)" });
    expect(onlyVila.groups).toHaveLength(1);
    expect(onlyVila.groups[0]?.congregation).toBe("Vila Nova 02");
    expect(onlyVila.total).toBe(2);
    const missing = filterElderImportForCongregation(parsed, { id: "c9", name: "Centro (99999)" });
    expect(missing.groups).toHaveLength(0);
    expect(missing.total).toBe(0);
  });
});
