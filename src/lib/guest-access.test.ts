import { describe, expect, it } from "vitest";
import { shouldAutoApproveListedDevice, accessRefusal, cleanPairingCode, identityErrors, isElderCodeShape, jwUsernameKey, pairingUrl } from "./guest-access";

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

import { APPROVAL_CHECK_GAP_MS, accessRefusal as refusalOf, canCheckApproval } from "./guest-access";
describe("aprovação do superintendente", () => {
  it("pedido aguardando é uma recusa de leitura: nada da congregação é entregue", () => {
    expect(refusalOf({ ok: false, reason: "pending" })).toBe("pending");
    expect(refusalOf({ ok: true, reason: "pending" })).toBeNull();
  });
  it("a tela de espera só consulta de novo depois do intervalo mínimo entre toques", () => {
    expect(canCheckApproval(null, 1_000)).toBe(true);
    expect(canCheckApproval(1_000, 1_000 + APPROVAL_CHECK_GAP_MS - 1)).toBe(false);
    expect(canCheckApproval(1_000, 1_000 + APPROVAL_CHECK_GAP_MS)).toBe(true);
    expect(APPROVAL_CHECK_GAP_MS).toBe(10_000);
  });
});

describe("primeiro e segundo aparelho da lista",()=>{
 it("primeiro correspondente entra automaticamente",()=>expect(shouldAutoApproveListedDevice(false,false,true)).toBe(true));
 it("segundo sempre aguarda aprovação",()=>expect(shouldAutoApproveListedDevice(true,false,true)).toBe(false));
 it("exigir aprovação e nome diferente permanecem pendentes",()=>{expect(shouldAutoApproveListedDevice(false,true,true)).toBe(false);expect(shouldAutoApproveListedDevice(false,false,false)).toBe(false);});
});
