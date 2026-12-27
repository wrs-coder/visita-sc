import { describe, expect, it } from "vitest";
import { isOrgEmail } from "./email-rules";

describe("bloqueio de e-mail organizacional", () => {
  it("recusa endereços @jwpub e @bethel, em qualquer variação do servidor", () => {
    for (const e of ["joao@jwpub.org", "JOAO@JWPUB.ORG", "a@mail.jwpub.org", "b@bethel.org", "c@br.bethel.jw.org", " d@Bethel.com "]) expect(isOrgEmail(e)).toBe(true);
  });
  it("aceita e-mails pessoais, mesmo com essas palavras antes do @", () => {
    for (const e of ["joao@gmail.com", "bethel.silva@outlook.com", "jwpub@yahoo.com.br", "usr-x@visita-sc.local"]) expect(isOrgEmail(e)).toBe(false);
  });
  it("vazio ou sem @ não é tratado como organizacional", () => {
    for (const e of ["", null, undefined, "francis26"]) expect(isOrgEmail(e)).toBe(false);
  });
});
