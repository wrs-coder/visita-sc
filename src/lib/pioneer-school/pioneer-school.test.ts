// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { classFromPrevious, DEFAULT_SCHEDULE, schoolEnd, bookDate, datesForStart, groupStudents, movePatch, familyLeftBehind, partsByStudent, needsReplacement, shortName, letterFileName, uniqueName, replyProblem, newCode, SCHOOL_CODE_RE, type ClassRow, type StudentRow, type TaskRow, type ParticipantRow } from "./model";
import { decideSex, sexFromName } from "./name-sex";
import { parseSchoolFile, matchStudents, readStudentFile, SCHOOL_FILE_FORMAT } from "./student-import";
import { parseTaskXml, readTaskFiles, taskChanges } from "./session-import";
import { docxXml } from "./files";
import models from "./session-models.json";
import { ROW_SCHEMAS, schoolPatchSchema } from "./write-schema";
import { studentLetter, schoolLink, asSchoolTemplate } from "./letters";
import { defaultTemplate } from "../big-events/letter-template";
import type { SchoolRow } from "./model";
const uid = "11111111-1111-4111-8111-111111111111";
const now = "2027-01-01T00:00:00Z";
const student = (p: Partial<StudentRow> = {}): StudentRow => ({ id: "s", school_id: uid, class_id: "c", superintendent_id: uid, full_name: "José da Silva", congregation: "Vila Nova", congregation_number: "12345", phone: null, email: null, age: null, sex: "m", sex_source: "name", privilege: null, pioneer_start: null, last_school: null, attended: false, family_id: null, notes: null, code: "abcde234", pin_hash: null, invite_sent: false, invite_stale: false, status: "pending", responded_at: null, decline_reason: null, no_phone: false, book_format: null, lodging: false, nickname: null, check_reason: null, created_at: now, updated_at: now, ...p });
const cls: ClassRow = { id: uid, school_id: uid, superintendent_id: uid, name: "Turma 1", sort_order: 1, start_date: "2026-08-10", end_date: "2026-08-15", book_date: "2026-07-11", ...DEFAULT_SCHEDULE, location: "Sequeule", instructor_1: "Wanderson", instructor_2: "Alberto", book_location: "Salão", code: "abcde234", created_at: now, updated_at: now };
const task = (p: Partial<TaskRow> = {}): TaskRow => ({ ...models[0]!, id: "t", school_id: uid, class_id: "c", superintendent_id: uid, created_at: now, updated_at: now, ...p });
const participant = (p: Partial<ParticipantRow> = {}): ParticipantRow => ({ id: "p", school_id: uid, class_id: "c", task_id: "t", student_id: "s", superintendent_id: uid, sort_order: 1, name: "José Silva", congregation: "Vila Nova", phone: null, role: "pioneer", role_other: null, code: "abcde234", pin_hash: null, status: "pending", invite_sent: false, responded_at: null, decline_reason: null, created_at: now, updated_at: now, ...p });
const file = (name: string, buf: ArrayBuffer) => ({ name, size: buf.byteLength, arrayBuffer: async () => buf });
const jsonFile = (people: unknown[]) => file("escola.json", new TextEncoder().encode(JSON.stringify({ format: SCHOOL_FILE_FORMAT, version: 1, people })).buffer);
const person = { fullName: "João Silva", congregation: "Vila Nova (12345)", number: "", phone: "999000111", email: "", age: 42, pioneerStart: "2020", lastSchool: "Nunca cursou", sex: "", role: "", status: "eligible", reason: "" };
const row = (k: string, v: string) => `<w:tr><w:tc><w:p><w:r><w:t>${k}</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>${v}</w:t></w:r></w:p></w:tc></w:tr>`;
const xml = `<w:document><w:tbl>${row("Dia:", "Terça-feira")}${row("Unidade:", "5(b)")}${row("Designação:", "1 (Demonstração)")}${row("Tempo:", "4 min ou menos")}${row("Cena:", "Um casal se prepara para a pregação.")}${row("Instruções:", "Texto completo &amp; observação.")}</w:tbl></w:document>`;

describe("turmas e datas aprovadas", () => {
  it("nova turma copia local, Instrutor 1 e horários, sem copiar Instrutor 2", () => {
    expect(classFromPrevious(cls)).toEqual({ location: "Sequeule", instructor_1: "Wanderson", instructor_2: null, book_location: "Salão", ...DEFAULT_SCHEDULE });
    expect(classFromPrevious({ ...cls, week_start: "09:00", lunch_start: "12:30" }).week_start).toBe("09:00");
    expect(classFromPrevious(null)).toMatchObject({ ...DEFAULT_SCHEDULE, instructor_1: null, instructor_2: null });
  });
  it("fim no sábado e livro 30 dias antes, inclusive virada de mês", () => {
    expect(schoolEnd("2026-08-10")).toBe("2026-08-15"); expect(bookDate("2026-08-10")).toBe("2026-07-11");
    expect(bookDate("2027-01-10")).toBe("2026-12-11");
  });
  it("alterar início acompanha datas automáticas e preserva as editadas", () => {
    expect(datesForStart(cls, "2027-08-09")).toEqual({ start_date: "2027-08-09", end_date: "2027-08-14", book_date: "2027-07-10" });
    expect(datesForStart({ ...cls, end_date: "2026-08-16", book_date: "2026-07-01" }, "2027-08-09")).toMatchObject({ end_date: "2026-08-16", book_date: "2026-07-01" });
  });
  it("códigos aleatórios atendem ao formato dos links", () => { for (let i=0;i<30;i++) expect(SCHOOL_CODE_RE.test(newCode())).toBe(true); });
});
describe("alunos, sexo e famílias", () => {
  it("ancião e servo são homens, mesmo com nome ou sexo feminino no arquivo", () => {
    for (const privilege of ["elder", "ms"]) expect(decideSex({ privilege, hubSex: "f", fullName: "Ana Maria" })).toEqual({ sex: "m", sex_source: "privilege" });
  });
  it("o JW Hub tem prioridade; sem ele, o primeiro nome sugere a marca", () => {
    expect(decideSex({ privilege: null, hubSex: "m", fullName: "Ana Silva" })).toEqual({ sex: "m", sex_source: "jwhub" });
    expect(sexFromName("Wanderson Santos")).toBe("m"); expect(sexFromName("João Silva")).toBe("m"); expect(sexFromName("Maria Silva")).toBe("f"); expect(sexFromName("Alexis Silva")).toBeNull();
  });
  it("aceita o arquivo específico da extensão, com número de congregação e nunca cursou", async () => {
    expect(await readStudentFile(jsonFile([person, person]))).toHaveLength(1);
    const parsed = parseSchoolFile({ format: SCHOOL_FILE_FORMAT, people: [person] })!;
    expect(parsed[0]).toMatchObject({ full_name: "João Silva", congregation: "Vila Nova", congregation_number: "12345", sex: "m", attended: false });
    expect(parseSchoolFile({ format: "outro", people: [person] })).toBeNull();
  });
  it("quem respondeu nunca é sobrescrito por importação", () => {
    const draft = parseSchoolFile({ format: SCHOOL_FILE_FORMAT, people: [{ ...person, fullName: "José da Silva" }] })![0]!;
    expect(matchStudents([draft], [student({ status: "confirmed" })])[0]).toMatchObject({ kind: "answered", patch: {} });
  });
  it("remover marca à mão permanece na próxima importação", () => {
    const draft = parseSchoolFile({ format: SCHOOL_FILE_FORMAT, people: [{ ...person, fullName: "José da Silva" }] })![0]!;
    const match = matchStudents([draft], [student({ sex: null, sex_source: "manual" })])[0]!;
    expect(match.patch).not.toHaveProperty("sex");
  });
  it("congregações por nome; nunca cursaram antes de já cursaram; conferir separado", () => {
    const a = student({ id: "a", full_name: "Zé Silva" }), b = student({ id: "b", full_name: "Ana Silva", attended: true }), c = student({ id: "c", congregation: "Alvorada", congregation_number: "2" }), d = student({ id: "d", check_reason: "Idade" });
    const g = groupStudents([b,d,a,c]); expect(g.groups.map((x)=>x.label)).toEqual(["Alvorada (2)", "Vila Nova (12345)"]); expect(g.groups[1]!.all.map((x)=>x.id)).toEqual(["a","b"]); expect(g.check.map((x)=>x.id)).toEqual(["d"]);
  });
  it("mover mantém link e PIN e pede nova confirmação; mesma turma não muda nada", () => {
    expect(movePatch(student({ status: "confirmed", invite_sent: true }), "nova")).toEqual({ class_id: "nova", status: "pending", responded_at: null, decline_reason: null, invite_stale: true });
    expect(movePatch(student(), "c")).toEqual({}); expect(movePatch(student(), "nova")).not.toHaveProperty("code"); expect(movePatch(student(), "nova")).not.toHaveProperty("pin_hash");
  });
  it("avisa quem da família não foi selecionado", () => {
    const a=student({ id:"a", family_id:"fam" }),b=student({ id:"b", family_id:"fam" }); expect(familyLeftBehind([a,b,student({id:"c"})],new Set(["a"])).map((x)=>x.id)).toEqual(["b"]);
  });
});
describe("18 sessões de treino e importação de Word", () => {
  it("modelos trazem 18 números, dias, unidades, tempos, cenas e instruções", () => {
    expect(models.map((x)=>x.number)).toEqual(Array.from({length:18},(_,i)=>i+1));
    expect([...new Set(models.map((x)=>x.weekday))]).toEqual([2,3,4,5]);
    expect(models[0]).toMatchObject({ weekday:2, duration:"4 min ou menos", scene:"Um casal se prepara para a pregação." });
    for (const m of models) { expect(m.unit).not.toBe(""); expect(m.duration).not.toBe(""); expect(m.instructions.length).toBeGreaterThan(20); }
  });
  it("lê dia, número, unidade e texto do DOCX sem incluir participantes", () => {
    expect(parseTaskXml(xml)).toMatchObject({ number:1, weekday:2, unit:"5(b)", duration:"4 min ou menos", instructions:"Texto completo & observação." });
  });
  it("um ZIP com DOCX atualiza pelo número e ignora pastas auxiliares", async () => {
    const doc=new JSZip();doc.file("word/document.xml",xml);const bytes=await doc.generateAsync({type:"arraybuffer"});
    const zip=new JSZip();zip.file("carta.docx",bytes);zip.file("__MACOSX/._carta.docx",new Uint8Array([1]));
    expect((await readTaskFiles([file("cartas.zip",await zip.generateAsync({type:"arraybuffer"}))]))[0]).toMatchObject({number:1,weekday:2});
  });
  it("recusa DOC antigo e XML com entidades externas", async () => {
    await expect(readTaskFiles([file("carta.doc",new ArrayBuffer(1))])).rejects.toMatchObject({code:"oldDoc"});
    const doc=new JSZip();doc.file("word/document.xml",'<!DOCTYPE x [<!ENTITY x SYSTEM "file:///etc/passwd">]>'+xml);
    await expect(docxXml(await doc.generateAsync({type:"arraybuffer"}))).rejects.toMatchObject({code:"unsafe"});
  });
  it("diferenças da importação não incluem participantes ou respostas e mantêm observação editada", () => {
    const cur=task({notes:"Minha observação",instructions:"Minha edição"});const c=taskChanges([models[0]!],[cur])[0]!;
    expect(c.current?.id).toBe("t");expect(c.fields).toContain("instructions");expect(c.fields).not.toContain("notes");expect(c.fields).not.toContain("participants");expect(c.fields).not.toContain("status");
  });
  it("conta participações por dia e papel, sem recusadas; sinaliza aluno que mudou de turma", () => {
    const a=participant(),b=participant({id:"p2",status:"declined"});expect(partsByStudent([task()],[a,b]).get("s")).toHaveLength(1);
    expect(needsReplacement(a,new Map([["s",student()]]))).toBe(false);expect(needsReplacement(a,new Map([["s",student({class_id:"nova"})]]))).toBe(true);expect(needsReplacement(b,new Map())).toBe(true);
  });
});
describe("convites e resposta", () => {
  it("telefone (ou não tenho) e formato do livro são obrigatórios", () => {
    expect(replyProblem({phone:"",no_phone:false,book_format:"print"})).toBe("phone");expect(replyProblem({phone:"",no_phone:true,book_format:null})).toBe("book");expect(replyProblem({phone:"",no_phone:true,book_format:"both"})).toBeNull();expect(replyProblem({phone:"999000111",no_phone:false,book_format:"digital"})).toBeNull();
  });
  it("quadro do convite tem o período, instrutores, local e quatro horários; link acompanha o modo", () => {
    const school={id:uid,name:"Escola",link_mode:"pin"} as SchoolRow;
    const m=studentLetter(asSchoolTemplate(defaultTemplate()),school,cls,student(),"123456");
    expect(m.box).toContain("Data Escola: 10/ago – 15/ago/26");expect(m.box).toContain("Instrutores: Wanderson / Alberto");expect(m.box).toContain("Local: Sequeule");expect(m.cells).toHaveLength(4);expect(m.pinLine).toContain("123456");
    expect(schoolLink(school,cls,student({code:"outro234"}))).toBe("https://visitasc.com.br/e/abcde234");expect(schoolLink({...school,link_mode:"personal"},cls,student({code:"outro234"}))).toBe("https://visitasc.com.br/e/outro234");
  });
  it("arquivo usa primeiro e último nome, congregação, turma e não duplica", () => {
    expect(shortName("Wanderson P. Rodrigues Santos")).toBe("Wanderson Santos");expect(shortName("João da Silva Filho")).toBe("João Silva Filho");expect(letterFileName(student(),"Turma 1")).toBe("José Silva - Vila Nova - Turma 1");
    const used=new Set<string>();expect(uniqueName("José Silva",used)).toBe("José Silva");expect(uniqueName("José Silva",used)).toBe("José Silva (2)");
  });
  it("servidor permite remover a marca de sexo, mas não trocar dono ou escola", () => {
    expect(schoolPatchSchema.parse({kind:"students",id:uid,patch:{sex:null,sex_source:"manual"}}).patch).toMatchObject({sex:null,sex_source:"manual"});
    expect(()=>schoolPatchSchema.parse({kind:"students",id:uid,patch:{superintendent_id:uid}})).toThrow();expect(()=>schoolPatchSchema.parse({kind:"students",id:uid,patch:{school_id:uid}})).toThrow();
    expect(ROW_SCHEMAS.classes.safeParse({...cls,week_start:"99:99"}).success).toBe(false);
  });
});
