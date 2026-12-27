import { describe, expect, it } from "vitest";
import { shouldShowBibleInvite } from "./bible-invite";

describe("convite para importar a Bíblia em Esboços", () => {
  it("aparece quando não há Bíblia importada", () => {
    expect(shouldShowBibleInvite(false, {}, "2026-12-27")).toBe(true);
  });
  it("não aparece quando já há Bíblia", () => {
    expect(shouldShowBibleInvite(true, {}, "2026-12-27")).toBe(false);
  });
  it("“Usarei sem a Bíblia” não mostra mais", () => {
    expect(shouldShowBibleInvite(false, { dismissed: true }, "2027-06-01")).toBe(false);
  });
  it("fechar no ✕ só volta no dia seguinte", () => {
    expect(shouldShowBibleInvite(false, { snoozeDay: "2026-12-27" }, "2026-12-27")).toBe(false);
    expect(shouldShowBibleInvite(false, { snoozeDay: "2026-12-27" }, "2026-12-28")).toBe(true);
  });
});
