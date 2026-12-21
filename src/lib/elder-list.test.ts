import { describe, expect, it } from "vitest";
import { diffList, matchRequest, nameKeys, namesMatch, usernameFromEmail } from "./elder-list";
import { matchCongregation, parseElderList } from "./elder-list-import";

const CSV = `\uFEFF"Congregação","Circuito","Número da congregação","Tipo de privilégio","Primeiro nome","Outros nomes e sobrenomes do meio","Último sobrenome","Sufixo (Júnior, Neto, etc.)","Endereço completo (Postal)","Telefone (Celular)","E-mail (E-mail (jw.org))"
"Vila Nova","XX-01-A","11111","Ancião","João","Pedro dos Santos","Silva","","Rua 1 joao.particular@gmail.com","900 000 001","jpsilva@jwpub.org"
"Vila Nova","XX-01-A","11111","Ancião","Manuel","","Costa","Neto","","900 000 002","MCNeto@bethel.jw.org"
"Vila Nova","XX-01-A","11111","Ancião","Sem","","Usuario","","","900 000 003","alguem@gmail.com"
"Vila Nova","XX-01-A","11111","Servo ministerial","Outro","","Irmao","","","","oirmao@jwpub.org"
"Bairro Alto","XX-01-A","22222","Ancião","José","","Almeida","","","","jalmeida@jwpub.org"
`;

describe("lista prévia de anciãos", () => {
  it("usuário é o que vem antes de @jwpub ou @bethel; outros e-mails não servem", () => {
    expect(usernameFromEmail("jpsilva@jwpub.org")).toBe("jpsilva");
    expect(usernameFromEmail(" MCNeto@bethel.jw.org ")).toBe("MCNeto");
    expect(usernameFromEmail("alguem@gmail.com")).toBeNull();
    expect(usernameFromEmail("Rua 1 x@jwpub.org")).toBeNull();
  });

  it("lê só nome completo e usuário, só anciãos, e ignora e-mail particular do endereço", () => {
    const r = parseElderList(CSV);
    expect(r.total).toBe(3);
    expect(r.skippedNoUser).toBe(1);
    expect(r.skippedOther).toBe(1);
    expect(r.groups.map((g) => [g.congregation, g.number, g.elders.length])).toEqual([["Vila Nova", "11111", 2], ["Bairro Alto", "22222", 1]]);
    expect(r.groups[0]?.elders).toEqual([
      { fullName: "João Pedro dos Santos Silva", jwUsername: "jpsilva" },
      { fullName: "Manuel Costa Neto", jwUsername: "MCNeto" },
    ]);
    expect(JSON.stringify(r)).not.toMatch(/gmail|900 000|Rua 1/);
  });

  it("arquivo sem a coluna de e-mail do JW Hub não é aceito", () => {
    expect(() => parseElderList(`"Congregação","Primeiro nome"\n"Vila Nova","João"\n`)).toThrow();
  });

  it("o ancião pode digitar qualquer um dos nomes dele, sem acentos nem maiúsculas", () => {
    const keys = nameKeys("João Pedro dos Santos Silva");
    expect(namesMatch(keys, "joao", "SILVA")).toBe(true);
    expect(namesMatch(keys, "Pedro", "Santos")).toBe(true);
    expect(namesMatch(keys, "João Pedro", "dos Santos")).toBe(true);
    expect(namesMatch(keys, "João", "Souza")).toBe(false);
    expect(namesMatch(keys, "", "Silva")).toBe(false);
    expect(namesMatch(keys, "de", "Silva")).toBe(false);
  });

  it("pedido diferente do cadastro vira sugestão para vincular", () => {
    const list = [{ fullName: "João Pedro Silva", jwUsername: "jpsilva" }, { fullName: "Manuel Costa Neto", jwUsername: "mcneto" }];
    expect(matchRequest({ firstName: "João", lastName: "Silva", jwUsername: "JPSilva" }, list)?.kind).toBe("listed");
    expect(matchRequest({ firstName: "Carlos", lastName: "Silva", jwUsername: "jpsilva" }, list)?.kind).toBe("nameDiffers");
    expect(matchRequest({ firstName: "Manuel", lastName: "Neto", jwUsername: "manuelneto" }, list)).toEqual({ kind: "userDiffers", entry: list[1] });
    expect(matchRequest({ firstName: "Zé", lastName: "Ninguém", jwUsername: "jpsilv" }, list)).toEqual({ kind: "userDiffers", entry: list[0] });
    expect(matchRequest({ firstName: "Zé", lastName: "Ninguém", jwUsername: "outro" }, list)).toBeNull();
  });

  it("dois da lista com o mesmo nome: não sugere ninguém", () => {
    const list = [{ fullName: "João Silva", jwUsername: "js1abc" }, { fullName: "João Silva", jwUsername: "xyz9js" }];
    expect(matchRequest({ firstName: "João", lastName: "Silva", jwUsername: "qualquer" }, list)).toBeNull();
  });

  it("reimportação separa novos, iguais e ausentes", () => {
    const d = diffList([{ fullName: "A B", jwUsername: "ab" }, { fullName: "C D", jwUsername: "cd" }], [{ fullName: "A B", jwUsername: "AB" }, { fullName: "E F", jwUsername: "ef" }]);
    expect(d.added.map((e) => e.jwUsername)).toEqual(["ef"]);
    expect(d.same.map((e) => e.jwUsername)).toEqual(["AB"]);
    expect(d.absent.map((e) => e.jwUsername)).toEqual(["cd"]);
  });

  it("liga a congregação do arquivo pelo nome, pelo número ou pelas mesmas palavras", () => {
    const list = [{ id: "1", name: "Vila Nova" }, { id: "2", name: "Bairro Alto (22222)" }, { id: "3", name: "02 Mayé-Mayé" }];
    expect(matchCongregation({ congregation: "vila nova", number: null }, list)).toBe("1");
    expect(matchCongregation({ congregation: "B. Alto", number: "22222" }, list)).toBe("2");
    expect(matchCongregation({ congregation: "Mayé-Mayé 02", number: null }, list)).toBe("3");
    expect(matchCongregation({ congregation: "Outra", number: "99999" }, list)).toBeNull();
  });
});
