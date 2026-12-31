// Convite do aluno e designação da sessão de treino: modelo da carta, texto do WhatsApp e nomes dos arquivos.
import { OFFICIAL_ORIGIN } from "@/lib/big-events/invite";
import { defaultTemplate, longDatePt, type LetterModel, type LetterTemplate } from "@/lib/big-events/letter-template";
import { rehearsalText, DEFAULT_SCHEDULE, congLabel, dateOfWeekday, periodLabel, type ClassRow, type ParticipantRow, type SchoolRow, type StudentRow, type TaskRow } from "./model";

export const SCHOOL_TEXTS: Pick<LetterTemplate, "refLine" | "salutation" | "opening" | "highlight" | "reminders" | "rehearsal" | "rehearsalNote" | "closing"> = {
  refLine: "CONVITE — Escola do Serviço de Pioneiro",
  salutation: "Prezado(a) irmão(ã):",
  opening: "É com muita alegria que convidamos você para cursar a Escola do Serviço de Pioneiro. Agradecemos de coração o seu esforço e a sua dedicação no serviço de pioneiro. Temos certeza de que a instrução preparada pelo escravo fiel e prudente vai fortalecer a sua amizade com Jeová e ajudar você a ser ainda mais eficiente no ministério. Abaixo veja as informações da sua turma:",
  highlight: "Confirme a sua presença pelo botão acima assim que receber esta carta. Se não puder participar, avise pelo mesmo botão.",
  reminders: [
    "• Presença: planeje estar presente em todos os dias e durante todo o programa da escola. Chegue com antecedência.",
    "• O que levar: Bíblia, material para anotações e o livro da escola, impresso ou digital.",
    "• Preparação: depois de receber o livro, prepare a matéria com antecedência para aproveitar bem as aulas.",
  ].join("\n"),
  rehearsal: "Data e Local da entrega do livro: ",
  rehearsalNote: "Observação: Se precisar de hospedagem ou tiver alguma necessidade especial, informe ao confirmar.",
  closing: "Faça da sua participação nesta escola um assunto de oração. Estamos ansiosos para receber você.",
};
/** Ligar a chave "Convite para Escola de Pioneiro": troca só os textos; timbre, cores e assinatura ficam. */
export const asSchoolTemplate = (t: LetterTemplate): LetterTemplate => ({ ...t, ...SCHOOL_TEXTS, kind: "pioneer_school" });
export function schoolTemplate(list: LetterTemplate[], id: string | null): LetterTemplate {
  const mine = list.filter((t) => t.kind === "pioneer_school");
  const chosen=mine.find((t) => t.id === id) ?? mine[0] ?? asSchoolTemplate(list[0] ?? defaultTemplate());
  const source=list.find(t=>t.id===chosen.headerTemplateId && t.kind !== "pioneer_school");
  return source ? {...chosen,headerTitle:source.headerTitle,headerSubtitle:source.headerSubtitle,headerAddress:source.headerAddress,headerPhone:source.headerPhone,headerStyle:source.headerStyle,colors:source.colors} : chosen;
}

const span = (a: string | null, b: string | null) => (a && b ? `${a} – ${b}` : a || b || "");
export const dayMonthYear = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).replace(".", "") : "");
export const WEEKDAYS_PT = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export const ROLE_PT: Record<string, string> = { pioneer: "Pioneiro", publisher: "Publicador", householder: "Morador" };
export const roleLabelPt = (p: { role: string; role_other: string | null }) => (p.role === "other" ? p.role_other?.trim() || "Outro" : ROLE_PT[p.role] ?? p.role);
/** Link curto: o da turma (com PIN) ou o da própria pessoa. */
export const schoolLink = (school: SchoolRow, cls: ClassRow, row: { code: string }) => `${OFFICIAL_ORIGIN}/e/${school.link_mode === "pin" ? cls.code : row.code}`;

export function studentLetter(tpl: LetterTemplate, school: SchoolRow, cls: ClassRow, s: StudentRow, pin: string | null, today = new Date()): LetterModel {
  const instructors = [cls.instructor_1, cls.instructor_2].filter((x) => x?.trim()).join(" / ");
  const box = [`${school.name} — ${cls.name}`, `Data Escola: ${periodLabel(cls.start_date, cls.end_date)}`];
  if (instructors) box.push(`Instrutores: ${instructors}`);
  if (cls.location) box.push(`Local: ${cls.location}`);
  const cells = [
    { label: "Seg–Sex", value: span(cls.week_start, cls.week_end) }, { label: "Sáb", value: span(cls.saturday_start, cls.saturday_end) },
    { label: "Almoço", value: span(cls.lunch_start, cls.lunch_end) }, { label: "Intervalos", value: [cls.break_1, cls.break_2].filter(Boolean).join(" / ") },
  ].filter((c) => c.value);
  const book = [dayMonthYear(cls.book_date), cls.book_location?.trim() || cls.location?.trim()].filter(Boolean).join(" · ");
  const lead = tpl.bookPlacement ? "Entrega do livro:" : tpl.rehearsal.trim() || "Data e Local da entrega do livro:";
  if(tpl.bookPlacement === "box" && book) box.push(`Entrega do livro: ${book}`);
  return {
    tpl: { ...tpl, rehearsal: tpl.bookPlacement === "box" ? "" : book ? `${lead.replace(/[:\s]*$/, "")}: ${book}` : "", rehearsalNote: tpl.bookPlacement === "box" ? "" : tpl.rehearsalNote }, date: longDatePt(today), recipientName: s.full_name, recipientCong: congLabel(s),
    box, cells, prompt: "Para confirmar ou recusar o convite:", linkUrl: schoolLink(school, cls, s),
    pinLine: school.link_mode === "pin" && pin ? `PIN: ${pin} (digite este PIN para confirmar a sua presença)` : null,
  };
}

export function studentText(school: SchoolRow, cls: ClassRow, s: StudentRow, pin: string | null): string {
  return [
    `${school.name} — ${cls.name}`, `Olá, ${s.full_name}!`, "Você está convidado(a) para cursar a Escola do Serviço de Pioneiro.",
    `Data: ${periodLabel(cls.start_date, cls.end_date)}`, cls.location ? `Local: ${cls.location}` : "", "",
    `Confirme aqui: ${schoolLink(school, cls, s)}`, pin ? `PIN: ${pin}` : "",
  ].filter((l, i) => l || i === 5).join("\n");
}
export function taskDay(cls: ClassRow, task: TaskRow): string {
  const d = dateOfWeekday(cls.start_date, task.weekday);
  return `${WEEKDAYS_PT[task.weekday] ?? ""}${d ? `, ${d.slice(8)}/${d.slice(5, 7)}` : ""}`;
}
export function taskText(school: SchoolRow, cls: ClassRow, task: TaskRow, p: ParticipantRow, all: ParticipantRow[], pin: string | null): string {
  const others = all.filter((x) => x.id !== p.id && x.status !== "declined");
  return [
    `${school.name} — ${cls.name}`, `Olá, ${p.name}!`, "Gostaríamos que você cumprisse esta designação na semana da escola:",
    `Dia: ${taskDay(cls, task)}`, `Unidade: ${task.unit}`, `Designação: ${task.title}`, `Tempo: ${task.duration}`, `Você será: ${roleLabelPt(p)}`,
    others.length ? `Com: ${others.map((o) => `${o.name} (${roleLabelPt(o)})${o.phone ? ` — ${o.phone}` : ""}`).join("; ")}` : "", "",
    rehearsalText(cls) ? `O ensaio será: ${rehearsalText(cls)}` : "",
    `Veja as instruções e confirme aqui: ${schoolLink(school, cls, p)}`, pin ? `PIN: ${pin}` : "",
  ].filter((l, i) => l || i === 9).join("\n");
}

/** Exemplo para a prévia e o contador de páginas do modelo. */
export function sampleSchoolLetter(tpl: LetterTemplate): LetterModel {
  const now = new Date().toISOString();
  const cls: ClassRow = { id: "c", school_id: "s", superintendent_id: "u", name: "Turma 1", sort_order: 1, start_date: "2027-08-09", end_date: "2027-08-14", location: "Salão do Reino", instructor_1: "Instrutor 1", instructor_2: "Instrutor 2", ...DEFAULT_SCHEDULE, book_date: "2027-07-10", book_location: null, code: "exemplo2", created_at: now, updated_at: now };
  const school: SchoolRow = { id: "s", superintendent_id: "u", circuit_id: null, name: "Escola do Serviço de Pioneiro", link_mode: "pin", elderly_age: 65, letter_template_id: null, created_at: now, updated_at: now };
  const s = { full_name: "Nome do aluno", congregation: "Congregação", congregation_number: "12345", code: "exemplo3" } as StudentRow;
  return studentLetter(tpl, school, cls, s, "123456");
}

export function taskMessage(task: TaskRow, p: ParticipantRow, all: ParticipantRow[], sender: string, hour = new Date().getHours(), rehearsal: ClassRow | TaskRow = task): string {
 const hello = hour >= 5 && hour < 12 ? "Bom dia!" : hour >= 12 && hour < 18 ? "Boa tarde!" : "Boa noite!";
 const pioneers=all.filter(x=>x.role === "pioneer" && x.status !== "declined").map(x=>x.name);
 const direction=p.role === "pioneer" ? "sendo assim, por favor, o mais rápido possível, entre em contato com os demais participantes para confirmar a participação de todos. Se algum participante designado com você não aceitar participar da demonstração, por favor, informe-me imediatamente." : `sendo assim, por favor, o mais rápido possível, entre em contato com ${pioneers.length > 1 ? "os participantes que estão como pioneiros" : "o irmão(ã) que está como pioneiro"}${pioneers.length ? ` (${pioneers.join(", ")})` : ""} nesta designação e confirme sua participação.`;
 return [`${hello} Espero que esteja tudo bem.`, "Segue sua designação para uma demonstração na Escola de Serviço de Pioneiro.", "Dê atenção às informações abaixo:", `- Você é o ${roleLabelPt(p).toLowerCase()} da demonstração, ${direction}`, `- O ensaio será: ${rehearsalText(rehearsal) || "Ensaio ainda não informado"}`, "Boa continuação e votos de boa saúde.", `Seu irmão,\n${sender}`].join("\n\n");
}
