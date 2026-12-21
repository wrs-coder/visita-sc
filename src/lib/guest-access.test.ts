import { describe, expect, it } from "vitest";
import { accessRefusal, cleanPairingCode, identityErrors, isElderCodeShape, jwUsernameKey, pairingUrl } from "./guest-access";

describe("identificação do acesso por código", () => {
  it("exige nome, último nome e usuário do JW Hub", () => {
    expect(identityErrors({ firstName: "", lastName: "", jwUsername: "" })).toEqual(["firstName", "lastName", "jwUsername"]);
    expect(identityErrors({ firstName: "João", lastName: "Silva", jwUsername: "" })).toEqual(["jwUsername"]);
    expect(identityErrors({ firstName: "João", lastName: "Silva", jwUsername: "joao silva" })).toEqual(["jwUsername"]);
    expect(identityErrors({ firstName: " João ", lastName: "da  Silva", jwUsername: " joao.silva " })).toEqual([]);
  });
  it("compara o usuário sem diferenciar maiúsculas", () => {
    expect(jwUsernameKey(" Joao.Silva ")).toBe("joao.silva");
  });
  it("código temporário tem só 6 dígitos", () => {
    expect(cleanPairingCode("123 456")).toBe("123456");
    expect(cleanPairingCode("12a34567")).toBe("123456");
  });
  it("monta o endereço do QR Code", () => {
    expect(pairingUrl("https://visitasc.com.br/", "IBE01", "123456")).toBe("https://visitasc.com.br/visitante/identificar?c=IBE01&par=123456");
  });
  it("a identificação vale só para o código da congregação, não para o da esposa com *", () => {
    expect(isElderCodeShape("RIOBRANCO01")).toBe(true);
    expect(isElderCodeShape("RIOBRANCO01*")).toBe(false);
  });
  it("reconhece a recusa que pede identificação", () => {
    expect(accessRefusal({ ok: false, reason: "identify" })).toBe("identify");
    expect(accessRefusal({ ok: false, reason: "revoked" })).toBe("revoked");
    expect(accessRefusal({ ok: false, error: "Código inválido." })).toBeNull();
    expect(accessRefusal({ ok: true })).toBeNull();
  });
});
