import { describe, it, expect } from "vitest";
// @ts-ignore
import A from "../public/ferramentas/Analisador/analyzer.js";
describe("S-88: presença sobre o potencial", () => {
  it("80% ou mais é verde, 60–79% laranja, abaixo de 60% vermelho", () => {
    expect(A.attendanceTone(80)).toBe("good");
    expect(A.attendanceTone(79)).toBe("mid");
    expect(A.attendanceTone(60)).toBe("mid");
    expect(A.attendanceTone(59)).toBe("bad");
    expect(A.attendanceTone(null)).toBe("");
  });
});
