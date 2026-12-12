import { describe, expect, it } from "vitest";
import { requireCompleteRead } from "./complete-read";
describe("leituras completas da semana da visita", () => {
  it("falha de uma consulta não vira sucesso com lista vazia", () => {
    expect(() => requireCompleteRead([{ error: null }, { error: { message: "servidor parado" } }, { error: null }])).toThrow("todas as informações");
  });
  it("lista realmente vazia com todas as consultas bem-sucedidas é válida", () => {
    expect(() => requireCompleteRead([{ error: null }, { error: null }])).not.toThrow();
  });
});
