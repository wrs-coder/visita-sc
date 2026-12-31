import { describe, expect, it } from "vitest";
import { participantReportProblem as problem, schoolPeriod, selectedBookFormat } from "./public-answer";
describe("regras dos links da Escola", () => {
  it("Pioneiro precisa responder explicitamente, sem Sim por padrão", () => { expect(problem("pioneer", ["a"], {})).toBe("errParticipants"); });
  it("Sim confirma sem indicar nomes, inclusive sem colegas", () => { expect(problem("pioneer", [], { all_participants_accepted: true })).toBeNull(); });
  it("Não exige pelo menos um colega válido", () => { expect(problem("pioneer", ["a"], { all_participants_accepted: false })).toBe("errParticipantNames"); expect(problem("pioneer", ["a"], { all_participants_accepted: false, not_accepted_participant_ids: ["a"] })).toBeNull(); });
  it("Não nunca aceita nomes de outra designação, próprio nome ou repetidos", () => { for (const ids of [["outro"], ["eu"], ["a", "a"]]) expect(problem("pioneer", ["a"], { all_participants_accepted: false, not_accepted_participant_ids: ids })).toBe("errParticipantNames"); });
  it("Sim não pode levar uma lista de recusas", () => { expect(problem("pioneer", ["a"], { all_participants_accepted: true, not_accepted_participant_ids: ["a"] })).toBe("errParticipantNames"); });
  it.each(["publisher", "householder", "other"])("%s aceita sem pergunta e não pode gravar relato", role => { expect(problem(role, ["a"], {})).toBeNull(); expect(problem(role, ["a"], { all_participants_accepted: true })).toBe("errParticipants"); expect(problem(role, ["a"], { not_accepted_participant_ids: ["a"] })).toBe("errParticipants"); });
  it("livro preserva os três formatos e a obrigatoriedade", () => { expect(selectedBookFormat(true, true)).toBe("both"); expect(selectedBookFormat(true, false)).toBe("print"); expect(selectedBookFormat(false, true)).toBe("digital"); expect(selectedBookFormat(false, false)).toBeNull(); });
  it("período usa datas reais completas sem mudar o dia por fuso", () => { expect(schoolPeriod("2027-06-21", "2027-06-26", "pt-BR")).toBe("segunda-feira, 21 de junho de 2027 — sábado, 26 de junho de 2027"); expect(schoolPeriod("2027-12-27", "2028-01-01", "pt-BR")).toContain("sábado, 1 de janeiro de 2028"); expect(schoolPeriod(null, null, "pt-BR")).toBe(""); });
});
