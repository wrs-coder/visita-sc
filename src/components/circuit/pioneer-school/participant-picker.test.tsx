// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { appConfirm } from "@/components/ui/app-dialogs";
import { partsByStudent, type ClassRow, type ParticipantRow, type StudentRow, type TaskRow } from "@/lib/pioneer-school/model";
import { matchesParticipantFilter } from "@/lib/pioneer-school/task-settings";
import { AddParticipant, SessionsTab } from "./SessionsTab";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { SchoolStore } from "./use-pioneer-schools";
import type { SchoolInvites } from "./invites";
import type { SchoolData, SchoolRow } from "@/lib/pioneer-school/model";
vi.mock("@/components/ui/app-dialogs", () => ({ appConfirm: vi.fn(async () => true) }));
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const task: TaskRow = { id: "t1", school_id: "s", class_id: "c", superintendent_id: "u", number: 1, weekday: 1, unit: "Unidade 1", title: "Demonstração inicial", duration: "5 min", scene: "Na porta", instructions: "Escute com atenção.", notes: "Nota da parte", created_at: "", updated_at: "" };
const tasks = [task, { ...task, id: "t2", number: 2, title: "Demonstração seguinte" }];
const cls: ClassRow = { id: "c", school_id: "s", superintendent_id: "u", name: "Turma 1", sort_order: 1, start_date: "2027-06-21", end_date: "2027-06-26", location: null, instructor_1: null, instructor_2: null, week_start: null, week_end: null, saturday_start: null, saturday_end: null, lunch_start: null, lunch_end: null, break_1: null, break_2: null, book_date: null, book_location: null, code: "code", created_at: "", updated_at: "" };
const student: StudentRow = { id: "a", full_name: "Ana Costa", school_id: "s", class_id: "c", superintendent_id: "u", congregation: "Central", congregation_number: null, phone: "999999", email: null, sex: "f", sex_source: "manual", privilege: null, age: 64, pioneer_start: null, last_school: null, attended: false, check_reason: null, family_id: null, notes: null, code: "code", pin_hash: null, invite_sent: false, invite_stale: false, status: "pending", responded_at: null, decline_reason: null, no_phone: false, book_format: null, lodging: false, nickname: null, created_at: "", updated_at: "" };
const students: StudentRow[] = [student, { ...student, id: "b", full_name: "Bruno Lima", privilege: "elder", sex: null, age: 65 }, { ...student, id: "d", full_name: "Daniel Souza", sex: "m", age: null }, { ...student, id: "e", full_name: "Eduardo Silva", privilege: "ms", age: 70 }];
const participant = (s: StudentRow, taskId = "t1"): ParticipantRow => ({ id: `${taskId}-${s.id}`, school_id: "s", class_id: "c", task_id: taskId, superintendent_id: "u", student_id: s.id, name: s.full_name, congregation: s.congregation, phone: s.phone, role: "pioneer", role_other: null, sort_order: 1, code: "code", pin_hash: null, invite_sent: false, status: "pending", responded_at: null, decline_reason: null, created_at: "", updated_at: "" });
let host: HTMLDivElement, root: Root;
let saved: ParticipantRow[], additions: ParticipantRow[];
let failAdd = false, failRemove = false, throwAdd = false;
let resolveAdd: (() => void) | null = null;
const close = vi.fn();
const button = (name: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(item => item.getAttribute("aria-label") === name || item.textContent === name);
const click = async (name: string) => { const item = button(name); expect(item, name).toBeTruthy(); await act(async () => item!.click()); };
const textInput = async (label: string, value: string) => {
 const input = document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`) ?? Array.from(document.querySelectorAll<HTMLInputElement>("input")).find(i => document.querySelector(`label[for="${i.id}"]`)?.textContent === label);
 expect(input).toBeTruthy();
 await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!; set.call(input, value); input!.dispatchEvent(new Event("input", { bubbles: true })); });
};
function Harness({ initial = [] }: { initial?: ParticipantRow[] }) {
 const [current, setCurrent] = useState(task);
 const [people, setPeople] = useState(initial);
 saved = people;
 return <AddParticipant task={current} tasks={tasks} participants={people} cls={cls} elderlyAge={65} students={students} uses={partsByStudent(tasks, people)} text={u => `${u.task.number} ${u.participant.role}`} onNavigate={setCurrent} onClose={close}
 onAdd={async row => {
   if (resolveAdd) await new Promise<void>(resolve => { resolveAdd = resolve; });
   if (throwAdd) throw new Error("simulated unavailable service");
   if (failAdd) return false;
   const p: ParticipantRow = { ...participant(student, current.id), ...row, id: `new-${additions.length}`, sort_order: additions.length + 2 };
   additions.push(p); setPeople(previous => [...previous, p]); return true;
 }} onRemove={async row => { if (failRemove) return false; setPeople(previous => previous.filter(p => p.id !== row.id)); return true; }} />;
}
beforeEach(async () => { await i18n.changeLanguage("pt"); vi.mocked(appConfirm).mockClear(); vi.mocked(appConfirm).mockResolvedValue(true); close.mockClear(); additions = []; saved = []; failAdd = failRemove = throwAdd = false; resolveAdd = null; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.body.innerHTML = ""; });
const render = async (initial: ParticipantRow[] = []) => act(async () => root.render(<Harness initial={initial} />));
describe("seleção de participantes da Escola", () => {
 it("adiciona vários alunos sem fechar e mantém o papel escolhido e a contagem", async () => {
  await render(); await click("Designar Ana Costa nesta parte"); await click("Morador"); await click("Designar Bruno Lima nesta parte");
  expect(close).not.toHaveBeenCalled(); expect(saved.map(p => p.role)).toEqual(["pioneer", "householder"]);
  expect(document.querySelector('[data-testid="school-picker-participants"]')!.textContent).toContain("1 designação(ões) na turma");
  expect(document.querySelector('[data-testid="school-picker-students"] button[aria-label="Desfazer designação de Ana Costa"]')?.getAttribute("aria-pressed")).toBe("true");
  await click("Concluir"); expect(close).toHaveBeenCalledOnce(); expect(saved).toHaveLength(2);
 });
 it("desfaz uma nova seleção sem confirmação e sem afetar outra parte", async () => {
  await render([participant(students[1]!, "t2")]); await click("Designar Ana Costa nesta parte"); await click("Desfazer designação de Ana Costa");
  expect(appConfirm).not.toHaveBeenCalled(); expect(saved.map(p => p.task_id)).toEqual(["t2"]);
 });
 it("protege participação anterior e cancelar preserva link, resposta e outros participantes", async () => {
  const prior = { ...participant(student), status: "confirmed", invite_sent: true, responded_at: "2027-01-01" } as ParticipantRow;
  await render([prior, participant(students[1]!, "t2")]); vi.mocked(appConfirm).mockResolvedValueOnce(false);
  await click("Desfazer designação de Ana Costa"); expect(saved[0]).toEqual(prior); expect(appConfirm).toHaveBeenCalledWith(expect.objectContaining({ destructive: true, description: expect.stringContaining("O link deixará de funcionar") }));
  await click("Desfazer designação de Ana Costa"); expect(saved.map(p => p.task_id)).toEqual(["t2"]);
 });
 it("navega sem fechar, preserva busca e separa rascunhos e papéis por parte", async () => {
  await render(); expect(button("Anterior")?.disabled).toBe(true);
  await textInput("Buscar aluno…", "Ana"); await click("Homens"); await click("Outra pessoa"); await textInput("Nome completo", "Convidado da primeira");
  await click("Próxima"); expect(button("Próxima")?.disabled).toBe(true); expect(document.querySelector('[data-testid="school-picker-info"]')!.textContent).toContain("Demonstração seguinte");
  expect(document.querySelector<HTMLInputElement>('input[aria-label="Buscar aluno…"]')?.value).toBe("Ana");
  expect(button("Homens")?.getAttribute("aria-checked")).toBe("true"); expect(document.querySelector<HTMLInputElement>("#guest-name")?.value).toBe("");
  await click("Anterior"); expect(document.querySelector<HTMLInputElement>("#guest-name")?.value).toBe("Convidado da primeira"); expect(close).not.toHaveBeenCalled();
 });
 it("filtra outras designações sem esconder o cartão de participantes desta parte", async () => {
  await render([participant(student), participant(students[1]!, "t2")]); await click("Já designados");
  expect(document.querySelector('[data-testid="school-picker-students"]')!.textContent).toContain("Bruno Lima"); expect(document.querySelector('[data-testid="school-picker-students"]')!.textContent).not.toContain("Ana Costa");
  expect(document.querySelector('[data-testid="school-picker-participants"]')!.textContent).toContain("Ana Costa");
 });
 it("recolhe cartões sem desmontar campos e permite outra pessoa sem fechar", async () => {
  await render(); await click("Informações da designação"); expect(document.querySelector('[data-testid="school-picker-info"]')!.parentElement!.hidden).toBe(true);
  await click("Outra pessoa"); await textInput("Nome completo", "Convidado manual"); await click("Alunos da turma"); await click("Outra pessoa"); expect(document.querySelector<HTMLInputElement>("#guest-name")?.value).toBe("Convidado manual");
  await act(async () => document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(saved[0]?.student_id).toBeNull(); expect(saved[0]?.name).toBe("Convidado manual"); expect(close).not.toHaveBeenCalled();
 });
 it("falha de adição e remoção mantém a janela e não inventa sucesso", async () => {
  await render([participant(student)]); failAdd = true; await click("Designar Bruno Lima nesta parte"); expect(saved).toHaveLength(1); expect(button("Designar Bruno Lima nesta parte")?.disabled).toBe(false);
  failRemove = true; await click("Desfazer designação de Ana Costa"); expect(saved).toHaveLength(1); expect(close).not.toHaveBeenCalled();
 });
 it("exceção libera controles e não duplica cliques durante gravação", async () => {
  await render(); throwAdd = true; const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  await click("Designar Ana Costa nesta parte"); expect(log).toHaveBeenCalled(); expect(button("Designar Ana Costa nesta parte")?.disabled).toBe(false); log.mockRestore();
  throwAdd = false; resolveAdd = () => undefined;
  await act(async () => { button("Designar Ana Costa nesta parte")!.click(); button("Designar Ana Costa nesta parte")!.click(); });
  expect(button("Próxima")?.disabled).toBe(true); await act(async () => resolveAdd!()); expect(saved).toHaveLength(1);
 });
 it("exige descrição do papel Outro antes de adicionar", async () => {
  await render(); await click("Outro"); await click("Designar Ana Costa nesta parte"); expect(saved).toHaveLength(0);
  await textInput("Qual será o papel?", "Vizinho"); await click("Designar Ana Costa nesta parte"); expect(saved[0]).toMatchObject({ role: "other", role_other: "Vizinho" });
 });
});
describe("atualização local da janela", () => {
 it("a remoção concluída prevalece sobre uma consulta invalidada pela fila", async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const row = participant(student);
  const school = { id: "s", name: "Escola", elderly_age: 65 } as SchoolRow;
  const data: SchoolData = { schools: [school], classes: [cls], tasks, students, participants: [row] };
  const key = ["pioneer-schools", "u"];
  qc.setQueryData(key, data);
  function Parent() {
   const query = useQuery({ queryKey: key, queryFn: () => data, staleTime: Infinity });
   const store = {
    uid: "u", data: query.data ?? data,
    remove: async () => {
     qc.setQueryData<SchoolData>(key, current => current && ({ ...current, participants: [] }));
     // Simula uma leitura da cópia anterior entre a invalidação da fila e o fim da gravação.
     await Promise.resolve(); qc.setQueryData(key, data); return true;
    },
   } as unknown as SchoolStore;
   const invites = { busy: false } as SchoolInvites;
   return <SessionsTab store={store} school={school} cls={cls} students={students} all={students} invites={invites} templates={[]} visible />;
  }
  await act(async () => root.render(<QueryClientProvider client={qc}><Parent /></QueryClientProvider>));
  const taskButton = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(item => item.textContent?.includes("Demonstração inicial"))!;
  await act(async () => taskButton.click()); await click("Adicionar participante"); await click("Desfazer designação de Ana Costa");
  expect(qc.getQueryData<SchoolData>(key)?.participants).toEqual([]);
  expect(document.querySelector('[data-testid="school-picker-participants"]')!.textContent).not.toContain("Ana Costa");
  expect(document.querySelector('[role="dialog"]')).toBeTruthy(); qc.clear();
 });
});
describe("filtros locais da janela", () => {
 const uses = partsByStudent(tasks, [participant(student), participant(students[1]!, "t2"), { ...participant(students[2]!, "t2"), status: "declined" }]);
 it("Anciãos e Servo inclui os dois privilégios", () => expect(students.filter(s => matchesParticipantFilter(s, "privilege", "t1", 65, uses)).map(s => s.id)).toEqual(["b", "e"]));
 it("Homens inclui privilégios sem sexo cadastrado e homens sem privilégio", () => expect(students.filter(s => matchesParticipantFilter(s, "men", "t1", 65, uses)).map(s => s.id)).toEqual(["b", "d", "e"]));
 it("Idosos respeita o limite da escola e exclui idade desconhecida", () => { expect(students.filter(s => matchesParticipantFilter(s, "elderly", "t1", 65, uses)).map(s => s.id)).toEqual(["b", "e"]); expect(students.filter(s => matchesParticipantFilter(s, "elderly", "t1", 70, uses)).map(s => s.id)).toEqual(["e"]); });
 it("Já designados exige outra parte não recusada", () => expect(students.filter(s => matchesParticipantFilter(s, "assigned", "t1", 65, uses)).map(s => s.id)).toEqual(["b"]));
 it("Todos não elimina selecionados nesta parte", () => expect(students.filter(s => matchesParticipantFilter(s, "all", "t1", 65, uses))).toEqual(students));
});
