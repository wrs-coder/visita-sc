import { describe, expect, it } from "vitest";
import { emailConfirmRedirect, readEmailConfirmReturn } from "./email-confirm";

describe("destino do link de confirmação de e-mail", () => {
  it("no aplicativo, sempre o domínio oficial", () => {
    expect(emailConfirmRedirect("https://localhost", true)).toBe("https://visitasc.com.br/?email=confirmado");
    expect(emailConfirmRedirect("capacitor://localhost", true)).toBe("https://visitasc.com.br/?email=confirmado");
  });
  it("fora de https ou em localhost, o domínio oficial", () => {
    expect(emailConfirmRedirect("http://localhost:8080", false)).toBe("https://visitasc.com.br/?email=confirmado");
    expect(emailConfirmRedirect("https://localhost", false)).toBe("https://visitasc.com.br/?email=confirmado");
  });
  it("no site, a própria origem, na tela de entrada", () => {
    expect(emailConfirmRedirect("https://visitasc.com.br", false)).toBe("https://visitasc.com.br/?email=confirmado");
    expect(emailConfirmRedirect("https://www.visitasc.com.br/", false)).toBe("https://www.visitasc.com.br/?email=confirmado");
  });
});

describe("retorno do link de confirmação", () => {
  it("link válido mostra a confirmação", () => {
    expect(readEmailConfirmReturn("?email=confirmado", "")).toBe("confirmed");
    expect(readEmailConfirmReturn("?email=confirmado&code=abc", "")).toBe("confirmed");
    expect(readEmailConfirmReturn("", "#access_token=x&type=email_change")).toBe("confirmed");
  });
  it("link vencido ou já usado não é dado como confirmado", () => {
    expect(readEmailConfirmReturn("?email=confirmado", "#error=access_denied&error_code=otp_expired")).toBe("expired");
    expect(readEmailConfirmReturn("?email=confirmado&error_code=otp_expired", "")).toBe("expired");
    expect(readEmailConfirmReturn("", "#error=access_denied&type=email_change")).toBe("none");
  });
  it("entrada comum não mostra aviso", () => {
    expect(readEmailConfirmReturn("", "")).toBe("none");
    expect(readEmailConfirmReturn("?code=ABC", "#type=recovery")).toBe("none");
  });
});
