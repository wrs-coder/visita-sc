// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import JSZip from "jszip";

type Person = { fullName: string; congregation: string; number: string; age: number | null; pioneerStart: string; lastSchool: string; lastSchoolKnown?: boolean; role: string; sex: string; phone: string; email: string };
type Evaluated = Person & { projectedAge: number | null; status: string; reason: string };
type DateParts = { year: number; month: number; day: number };
type SchoolData = { eligible: Evaluated[]; check: Evaluated[]; excludedCount: number; congregations: { congregation: string; eligible: number; check: number }[] };
type ReaderResult = { canExport: boolean; schoolPeople?: Person[] };
const base = "extension/visita-sc-jwhub/";
const context = { console, Date, Uint8Array, ArrayBuffer };
const api = runInNewContext(`(() => { ${readFileSync(base + "xlsx.full.min.js", "utf8")}; globalThis.XLSX = XLSX; ${readFileSync(base + "pioneer-school.js", "utf8")}; ${readFileSync(base + "reader-core.js", "utf8")}; return { school: globalThis.VisitaScPioneerSchool, reader: globalThis.VisitaScJwHubReader, xlsx: XLSX }; })()`, context) as {
  school: { parseDate: (s: string) => DateParts | null; evaluate: (p: Person, d: DateParts, r: DateParts) => Evaluated; buildSchoolData: (r: ReaderResult, o: { schoolDate: string; createdAt: string }) => SchoolData; buildSchoolFile: (d: SchoolData) => { format: string; version: number; people: Array<{ fullName: string; status: string; role: string; sex: string }> }; buildWorkbook: (d: SchoolData) => unknown; writeXlsx: (w: unknown) => ArrayBuffer };
  reader: { readDocument: (d: Document, o?: { includeSchool: boolean }) => ReaderResult; buildExport: (r: ReaderResult, o: { kind: string; target: string; createdAt: string }) => unknown };
  xlsx: { read: (bytes: Uint8Array, o: { type: string }) => { SheetNames: string[]; Sheets: Record<string, unknown> }; utils: { sheet_to_json: (sheet: unknown, o: { header: number; defval: string }) => unknown[][] } };
};
const schoolDate = { year: 2027, month: 8, day: 26 };
const readAt = { year: 2026, month: 12, day: 30 };
const person = (extra: Partial<Person> = {}): Person => ({ fullName: "Ana Silva", congregation: "Vila Nova", number: "12345", age: 25.1, pioneerStart: "1 de março de 2022 (4,8)", lastSchool: "26 de agosto de 2022 (4,3)", lastSchoolKnown: true, role: "", sex: "", phone: "+55 11 90000-0000", email: "ana@example.com", ...extra });
const evaluate = (extra: Partial<Person> = {}, date = schoolDate) => api.school.evaluate(person(extra), date, readAt);

describe("Escola de Pioneiros — requisitos aprovados", () => {
  it("completar os cinco anos no dia da escola é apto; um dia depois fica de fora", () => {
    expect(evaluate().status).toBe("eligible");
    expect(evaluate({ lastSchool: "27/08/2022" }).status).toBe("excluded");
    expect(evaluate({ lastSchool: "" }).status).toBe("eligible");
    for (const noneText of ["Nenhum", "nenhuma", "Nenhum(a)", "Nenhum (a)", "Nenhum/a", "Nenhum(a).", "Ninguno(a)", "None", "Ninguno", "-", "—", "N/A"]) {
      expect(evaluate({ lastSchool: noneText }).status).toBe("eligible");
    }
  });
  it("um ano completo ou início até setembro do ano anterior basta", () => {
    expect(evaluate({ pioneerStart: "26/08/2026" }).status).toBe("eligible");
    expect(evaluate({ pioneerStart: "30/09/2026" }).status).toBe("eligible");
    expect(evaluate({ pioneerStart: "01/10/2026" }).status).toBe("excluded");
    expect(evaluate({ pioneerStart: "01/10/2026" }, { year: 2027, month: 10, day: 1 }).status).toBe("eligible");
  });
  it("menores precisam dos pais e idade próxima de 18 exige conferência", () => {
    const minor = evaluate({ age: 16 });
    expect(minor.status).toBe("check"); expect(minor.reason).toContain("pais");
    expect(evaluate({ age: 17.8 }).status).toBe("check");
    expect(evaluate({ age: 20 }).status).toBe("eligible");
    expect(evaluate({ age: null }).reason).toContain("Idade não informada");
  });
  it("ausente ou ilegível fica em Conferir, mas não salva quem tem impedimento conhecido", () => {
    expect(evaluate({ pioneerStart: "" }).status).toBe("check");
    expect(evaluate({ pioneerStart: "data ilegível" }).status).toBe("check");
    expect(evaluate({ lastSchool: "data ilegível" }).status).toBe("check");
    expect(evaluate({ lastSchool: "", lastSchoolKnown: false }).status).toBe("check");
    expect(evaluate({ age: null, lastSchool: "26/08/2023" }).status).toBe("excluded");
  });
  it("datas reais por extenso nos três idiomas e ano bissexto", () => {
    for (const text of ["26 de agosto de 2022 (4,3)", "August 26, 2022", "26 de agosto de 2022", "26/08/2022", "2022-08-26"]) expect(api.school.parseDate(text)).toEqual({ year: 2022, month: 8, day: 26 });
    expect(api.school.parseDate("31/02/2022")).toBeNull();
    expect(evaluate({ lastSchool: "29/02/2020" }, { year: 2025, month: 2, day: 28 }).status).not.toBe("excluded");
  });
});

describe("Escola de Pioneiros — leitura e Excel verdadeiro", () => {
  it("não monta o Excel de lista incompleta ou de data inválida", () => {
    expect(() => api.school.buildSchoolData({ canExport: false, schoolPeople: [person()] }, { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" })).toThrow("lista completa");
    expect(() => api.school.buildSchoolData({ canExport: true, schoolPeople: [person()] }, { schoolDate: "31/02/2027", createdAt: "2026-12-30T10:00:00Z" })).toThrow("data válida");
  });
  it("lê os campos da estrutura enviada somente na opção Escola; arquivos anteriores não levam contatos", () => {
    document.body.innerHTML = `<p class="text-small">Mostrando: 1 de 1</p><article class="card"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">Silva, Ana</span></ptrn-transliteration></div><dl class="data">${[
      ["Idade", "25,1"], ["Data inicial de pioneiro mais recente (anos)", "1 de março de 2022 (4,8)"], ["Data da Escola do Serviço de Pioneiro mais recente (anos)", "26 de agosto de 2022 (4,3)"], ["E-mail", "ana@example.com"], ["Celular", "+55 11 90000-0000"], ["Congregação", "Vila Nova (12345)"], ["Modalidades", "Pioneiro regular"],
    ].map(([label, value]) => `<div class="data__pair"><dt>${label}</dt><dd><span>${value}</span></dd></div>`).join("")}</dl></article>`;
    const ordinary = api.reader.readDocument(document);
    expect(ordinary.schoolPeople).toBeUndefined();
    const result = api.reader.readDocument(document, { includeSchool: true });
    expect(result.schoolPeople?.[0]).toEqual(person());
    const file = JSON.stringify(api.reader.buildExport(result, { kind: "rp", target: "analisador", createdAt: "2026-12-30T10:00:00Z" }));
    expect(file).not.toMatch(/example.com|90000|age|lastSchool/);
  });
  it("“Nenhum(a)” do JW Hub vai do cartão para Aptos como Nunca cursou, sem virar contato", () => {
    const card = (name: string, start: string) => `<article class="card"><div class="person-name"><ptrn-transliteration><span class="transliteration__vernacular">${name}</span></ptrn-transliteration></div><dl class="data">${[
      ["Idade", "25,1"], ["Data inicial de pioneiro mais recente (anos)", start], ["Data da Escola do Serviço de Pioneiro mais recente (anos)", "Nenhum(a)"], ["E-mail", "Nenhum(a)"], ["Celular", "Nenhum(a)"], ["Congregação", "Vila Nova (12345)"], ["Modalidades", "Pioneiro regular"],
    ].map(([label, value]) => `<div class="data__pair"><dt>${label}</dt><dd><span>${value}</span></dd></div>`).join("")}</dl></article>`;
    document.body.innerHTML = `<p class="text-small">Mostrando: 2 de 2</p>${card("Silva, Ana", "1 de março de 2022 (4,8)")}${card("Lima, Bia", "Nenhum(a)")}`;
    const data = api.school.buildSchoolData(api.reader.readDocument(document, { includeSchool: true }), { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" });
    const wb = api.xlsx.read(new Uint8Array(api.school.writeXlsx(api.school.buildWorkbook(data))), { type: "array" });
    const rows = (name: string) => api.xlsx.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "" });
    expect(rows("Aptos").slice(1)).toEqual([["Ana Silva", "Vila Nova", "01/03/2022", "Nunca cursou", "", "", expect.anything(), "12345", "", ""]]);
    expect(rows("Conferir").slice(1)).toEqual([["Bia Lima", "Vila Nova", expect.anything(), "", "", "", "Nunca cursou", "Início como pioneiro regular não informado: confirme o tempo de serviço.", "12345", "", ""]]);
  });
  it("três abas ordenadas, telefones como texto e excluídos sem identidade nem contatos no ZIP", async () => {
    const data = api.school.buildSchoolData({ canExport: true, schoolPeople: [person({ fullName: "Zélia Costa", lastSchool: "Nenhum" }), person({ fullName: "Ana Alves", congregation: "Centro", number: "11111" }), person({ fullName: "Carlos Lima", age: 16 }), person({ fullName: "EXCLUIDO SECRETO", lastSchool: "26/08/2023", phone: "CONTATO EXCLUIDO", email: "excluido@example.com", congregation: "Congregação Excluída" })] }, { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" });
    expect(data.eligible.map((p) => p.fullName)).toEqual(["Ana Alves", "Zélia Costa"]);
    expect(data.check.map((p) => p.fullName)).toEqual(["Carlos Lima"]);
    expect(data.excludedCount).toBe(1);
    expect(data.congregations).toHaveLength(2);
    const bytes = new Uint8Array(api.school.writeXlsx(api.school.buildWorkbook(data)));
    expect(Array.from(bytes.slice(0, 2))).toEqual([80, 75]);
    const wb = api.xlsx.read(bytes, { type: "array" });
    expect(wb.SheetNames).toEqual(["Resumo", "Aptos", "Conferir"]);
    const eligibleRows = api.xlsx.utils.sheet_to_json(wb.Sheets["Aptos"], { header: 1, defval: "" });
    expect(eligibleRows[0]).toEqual(["Nome completo", "Congregação", "Início como pioneiro regular", "Última Escola de Pioneiros", "Telefone", "E-mail", "Idade estimada na escola", "Número", "Designação", "Sexo"]);
    expect(eligibleRows[1]?.[4]).toBe("+55 11 90000-0000");
    expect(eligibleRows[1]?.[5]).toBe("ana@example.com");
    expect(eligibleRows[2]?.[3]).toBe("Nunca cursou");
    const checkRows = api.xlsx.utils.sheet_to_json(wb.Sheets["Conferir"], { header: 1, defval: "" });
    expect(checkRows[0]).toEqual(["Nome completo", "Congregação", "Idade estimada na escola", "Início como pioneiro regular", "Telefone", "E-mail", "Última Escola de Pioneiros", "Motivo", "Número", "Designação", "Sexo"]);
    const zip = await JSZip.loadAsync(bytes);
    const xml = (await Promise.all(Object.values(zip.files).filter((f) => !f.dir).map((f) => f.async("string")))).join("\n");
    expect(xml).not.toMatch(/EXCLUIDO SECRETO|CONTATO EXCLUIDO|excluido@example.com|Congregação Excluída/);
    expect(xml).not.toContain("<f>");
    const styles = await zip.file("xl/styles.xml")?.async("string");
    expect(styles).toContain('rgb="FF134E4A"');
    const sheet2 = await zip.file("xl/worksheets/sheet2.xml")?.async("string");
    expect(sheet2).toContain('state="frozen"');
    expect(sheet2).toContain("<autoFilter");
    // Congregações diferentes recebem estilos de cor diferentes
    const a2Style = sheet2?.match(/r="A2"[^>]*s="(\d+)"/)?.[1];
    const a3Style = sheet2?.match(/r="A3"[^>]*s="(\d+)"/)?.[1];
    expect(a2Style).toBeTruthy();
    expect(a3Style).toBeTruthy();
    expect(a2Style).not.toBe(a3Style);
  });
  it("arquivo próprio só contém Aptos e Conferir, com designação e sexo", () => {
    const data = api.school.buildSchoolData({ canExport: true, schoolPeople: [person({role: "elder", sex: "m"}), person({fullName: "Menor Silva", age: 16}), person({fullName: "Não elegível", lastSchool: "2023-08-26"})] }, { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" });
    const file = api.school.buildSchoolFile(data);
    expect(file.format).toBe("visita-sc-jwhub-pioneer-school"); expect(file.version).toBe(1);
    expect(file.people.map((x) => x.fullName)).toEqual(["Ana Silva", "Menor Silva"]);
    expect(file.people[0]).toMatchObject({role: "elder", sex: "m", status: "eligible"});
    expect(file.people[1]?.status).toBe("check");
  });
  it("nomes que parecem fórmula continuam texto e nenhuma pessoa é perdida em listas de 400", () => {
    const people = Array.from({ length: 400 }, (_, i) => person({ fullName: `Pessoa ${i}`, lastSchool: i < 100 ? "" : "2023-08-26" }));
    const data = api.school.buildSchoolData({ canExport: true, schoolPeople: people }, { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" });
    expect(data.eligible).toHaveLength(100); expect(data.excludedCount).toBe(300);
    const formula = api.school.buildSchoolData({ canExport: true, schoolPeople: [person({ fullName: '=HYPERLINK("https://example.com")' })] }, { schoolDate: "2027-08-26", createdAt: "2026-12-30T10:00:00Z" });
    const workbook = api.school.buildWorkbook(formula) as { Sheets: Record<string, Record<string, unknown>> };
    expect(workbook.Sheets["Aptos"]?.["A2"]).toMatchObject({ t: "s", v: '=HYPERLINK("https://example.com")' });
  });
});


describe("Escola de Pioneiros — pacote entregue", () => {
  it("o ZIP contém a versão e todos os arquivos atuais, sem links externos para código", async () => {
    const zip = await JSZip.loadAsync(readFileSync("public/extensoes/visita-sc-jwhub.zip"));
    for (const file of ["manifest.json", "reader-core.js", "reader.js", "popup.js", "popup.html", "popup.css", "pioneer-school.js", "xlsx.full.min.js", "README.md"]) {
      expect(await zip.file(file)?.async("string")).toBe(readFileSync(base + file, "utf8"));
    }
    const manifest = JSON.parse(readFileSync(base + "manifest.json", "utf8")) as { version: string; permissions: string[] };
    expect(manifest.version).toBe("1.6.0");
    expect(manifest.permissions).toEqual(["activeTab", "scripting", "storage"]);
    expect(readFileSync(base + "popup.html", "utf8")).not.toMatch(/<script[^>]+src=["']https?:/);
  });
});
