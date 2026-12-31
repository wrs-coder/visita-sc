// Escola do Serviço de Pioneiro: tipos e regras puras (datas, ordem, contagem, nomes de arquivo).
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
export type SchoolRow = Omit<Tables["pioneer_schools"]["Row"], "task_letter_settings"> & Partial<Pick<Tables["pioneer_schools"]["Row"], "task_letter_settings">>;
export type ClassRow = Omit<Tables["pioneer_school_classes"]["Row"], "rehearsal_date" | "rehearsal_time" | "rehearsal_location" | "rehearsal_notes"> & Partial<Pick<Tables["pioneer_school_classes"]["Row"], "rehearsal_date" | "rehearsal_time" | "rehearsal_location" | "rehearsal_notes">>;
export type StudentRow = Tables["pioneer_school_students"]["Row"];
export type TaskRow = Omit<Tables["pioneer_school_tasks"]["Row"], "rehearsal_date" | "rehearsal_time" | "rehearsal_location" | "rehearsal_notes"> & Partial<Pick<Tables["pioneer_school_tasks"]["Row"], "rehearsal_date" | "rehearsal_time" | "rehearsal_location" | "rehearsal_notes">>;
export type ParticipantRow = Omit<Tables["pioneer_school_participants"]["Row"], "all_participants_accepted" | "not_accepted_participant_ids"> & Partial<Pick<Tables["pioneer_school_participants"]["Row"], "all_participants_accepted" | "not_accepted_participant_ids">>;
export interface SchoolData { schools: SchoolRow[]; classes: ClassRow[]; students: StudentRow[]; tasks: TaskRow[]; participants: ParticipantRow[] }

export const SCHOOL_CODE_RE = /^[a-hj-km-np-z2-9]{8}$/;
export const SCHOOL_EVENT_TYPE = "pioneer_school";
export const BOOK_FORMATS = ["print", "digital", "both"] as const;
export type BookFormat = (typeof BOOK_FORMATS)[number];
export const DECLINE_REASONS = ["next_year", "not_pioneer", "moved", "emergency", "personal"] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];
export const ROLES = ["pioneer", "publisher", "householder", "other"] as const;
export type Role = (typeof ROLES)[number];
/** Horários do quadro padrão (o usuário altera quando quiser). */
export const DEFAULT_SCHEDULE = {
  week_start: "08:20", week_end: "16:35", saturday_start: "08:20", saturday_end: "15:20",
  lunch_start: "12:00", lunch_end: "13:00", break_1: "10:30", break_2: "14:25",
} as const;

const parts = (iso: string) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
/** Soma dias a uma data aaaa-mm-dd, sem fuso. */
export function addDays(iso: string, days: number): string {
  const m = parts(iso);
  if (!m) return "";
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days)).toISOString().slice(0, 10);
}
export const weekdayOf = (iso: string) => { const m = parts(iso); return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay() : -1; };
/** Fim automático: o sábado da mesma semana (começando no sábado, o próprio dia). */
export function schoolEnd(start: string): string { const d = weekdayOf(start); return d < 0 ? "" : addDays(start, 6 - d); }
/** Entrega do livro: 30 dias antes do início. */
export const bookDate = (start: string) => addDays(start, -30);
/** Data de um dia da semana (1 = segunda … 6 = sábado) dentro da turma. */
export function dateOfWeekday(start: string | null, weekday: number): string | null {
  if (!start) return null;
  const d = weekdayOf(start);
  return d < 0 ? null : addDays(start, (weekday - d + 7) % 7);
}
/** Mudou o início: fim e entrega do livro acompanham, salvo se foram alterados à mão. */
export function datesForStart(cur: Pick<ClassRow, "start_date" | "end_date" | "book_date">, start: string | null): Pick<ClassRow, "start_date" | "end_date" | "book_date"> {
  const autoEnd = !cur.end_date || (!!cur.start_date && cur.end_date === schoolEnd(cur.start_date));
  const autoBook = !cur.book_date || (!!cur.start_date && cur.book_date === bookDate(cur.start_date));
  return {
    start_date: start,
    end_date: autoEnd ? (start ? schoolEnd(start) : null) : cur.end_date,
    book_date: autoBook ? (start ? bookDate(start) : null) : cur.book_date,
  };
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "10/ago – 15/ago/26" (como no quadro da carta). */
export function periodLabel(start: string | null, end: string | null): string {
  const f = (iso: string, y: boolean) => { const m = parts(iso); return m ? `${m[3]}/${MONTHS[Number(m[2]) - 1] ?? ""}${y ? `/${(m[1] ?? "").slice(2)}` : ""}` : ""; };
  if (!start) return "";
  return end && end !== start ? `${f(start, false)} – ${f(end, true)}` : f(start, true);
}

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
/** Código do link criado no aparelho (mesmo formato do banco), para funcionar sem internet. */
export function newCode(len = 8): string {
  let out = "";
  while (out.length < len) {
    for (const b of crypto.getRandomValues(new Uint8Array(len * 2))) {
      if (b < 248 && out.length < len) out += CODE_ALPHABET[b % 31] ?? "";
    }
  }
  return out;
}

export const foldName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export const congKey = (s: { congregation: string; congregation_number?: string | null }) => s.congregation_number?.trim() || foldName(s.congregation);
export const congLabel = (s: { congregation: string; congregation_number?: string | null }) => (s.congregation_number?.trim() ? `${s.congregation} (${s.congregation_number.trim()})` : s.congregation) || "—";
const cmp = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true });
export const byName = (a: { full_name: string }, b: { full_name: string }) => cmp(a.full_name, b.full_name);

export interface CongGroup { key: string; label: string; color: number; never: StudentRow[]; attended: StudentRow[]; all: StudentRow[] }
/** Cor fixa por congregação em toda a escola (1–12), na ordem alfabética. */
export function congColors(all: StudentRow[]): Map<string, number> {
  const seen = new Map<string, string>();
  for (const s of all) if (!seen.has(congKey(s))) seen.set(congKey(s), congLabel(s));
  return new Map([...seen].sort((a, b) => cmp(a[1], b[1])).map(([k], i) => [k, (i % 12) + 1]));
}
/** Congregações em ordem alfabética; nunca cursaram, depois já cursaram; "a conferir" separado, no fim. */
export function groupStudents(list: StudentRow[], colors: Map<string, number> = congColors(list)): { groups: CongGroup[]; check: StudentRow[] } {
  const map = new Map<string, CongGroup>();
  const check: StudentRow[] = [];
  for (const s of list) {
    if (s.check_reason) { check.push(s); continue; }
    const key = congKey(s);
    const g = map.get(key) ?? { key, label: congLabel(s), color: colors.get(key) ?? 1, never: [], attended: [], all: [] };
    (s.attended ? g.attended : g.never).push(s);
    map.set(key, g);
  }
  const groups = [...map.values()].sort((a, b) => cmp(a.label, b.label));
  for (const g of groups) { g.never.sort(byName); g.attended.sort(byName); g.all = [...g.never, ...g.attended]; }
  check.sort((a, b) => cmp(congLabel(a), congLabel(b)) || byName(a, b));
  return { groups, check };
}

export type StudentTag = "elder" | "ms" | "brother" | "elderly" | "family";
export function studentTags(s: StudentRow, elderlyAge: number): StudentTag[] {
  const out: StudentTag[] = [];
  if (s.privilege === "elder") out.push("elder"); else if (s.privilege === "ms") out.push("ms"); else if (s.sex === "m") out.push("brother");
  if (s.age != null && s.age >= elderlyAge) out.push("elderly");
  if (s.family_id) out.push("family");
  return out;
}

/** Mudança de turma: o link e o PIN continuam, mas a resposta volta a "Aguardando". */
export function movePatch(s: Pick<StudentRow, "class_id" | "invite_sent" | "status">, classId: string | null): Partial<StudentRow> {
  if (s.class_id === classId) return {};
  return { class_id: classId, status: "pending", responded_at: null, decline_reason: null, invite_stale: s.invite_sent || s.status !== "pending" };
}
/** Pessoas da mesma família que ficariam em outra turma. */
export function familyLeftBehind(all: StudentRow[], ids: ReadonlySet<string>): StudentRow[] {
  const fam = new Set(all.filter((s) => ids.has(s.id) && s.family_id).map((s) => s.family_id));
  return all.filter((s) => s.family_id && fam.has(s.family_id) && !ids.has(s.id));
}

/** O participante precisa ser trocado: recusou, desistiu da escola, saiu da turma ou foi apagado. */
export function needsReplacement(p: ParticipantRow, students: ReadonlyMap<string, StudentRow>): boolean {
  if (p.status === "declined") return true;
  if (!p.student_id) return false;
  const s = students.get(p.student_id);
  return !s || s.status === "declined" || s.class_id !== p.class_id;
}

export interface PartUse { task: TaskRow; participant: ParticipantRow }
/** Partes de cada aluno, em ordem de dia e número (recusadas não contam). */
export function partsByStudent(tasks: TaskRow[], participants: ParticipantRow[]): Map<string, PartUse[]> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const out = new Map<string, PartUse[]>();
  for (const participant of participants) {
    const task = byId.get(participant.task_id);
    if (!task || !participant.student_id || participant.status === "declined") continue;
    out.set(participant.student_id, [...(out.get(participant.student_id) ?? []), { task, participant }]);
  }
  for (const l of out.values()) l.sort((a, b) => a.task.weekday - b.task.weekday || a.task.number - b.task.number);
  return out;
}

/** Primeiro e último nome; "da Silva Filho" mantém o sobrenome antes de Filho/Neto/Júnior. */
export function shortName(full: string): string {
  const w = full.replace(/\s+/g, " ").trim().split(" ");
  if (w.length < 2) return w[0] ?? "";
  const last = w[w.length - 1] ?? "";
  const tail = w.length > 2 && /^(filho|neto|j[uú]nior|jr\.?|sobrinho)$/i.test(last) ? `${w[w.length - 2]} ${last}` : last;
  return `${w[0]} ${tail}`;
}
export const cleanFile = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001F]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
export const letterFileName = (s: Pick<StudentRow, "full_name" | "congregation">, className: string) =>
  cleanFile([shortName(s.full_name), s.congregation, className].filter((x) => x.trim()).join(" - "));
/** Nome sem repetir dentro da mesma pasta: "… (2)". */
export function uniqueName(base: string, used: Set<string>): string {
  let name = base, n = 2;
  while (used.has(name.toLowerCase())) name = `${base} (${n++})`;
  used.add(name.toLowerCase());
  return name;
}

/** Resposta do aluno: telefone (ou "não tenho") e formato do livro são obrigatórios para confirmar. */
export function replyProblem(r: { phone: string; no_phone: boolean; book_format: string | null }): "phone" | "book" | null {
  if (!r.no_phone && r.phone.replace(/\D/g, "").length < 6) return "phone";
  if (!r.book_format || !(BOOK_FORMATS as readonly string[]).includes(r.book_format)) return "book";
  return null;
}

/** Nova turma: copia local, instrutor 1 e horários da anterior; instrutor 2 em branco. */
export function classFromPrevious(prev: ClassRow | null): Pick<ClassRow, "location" | "instructor_1" | "instructor_2" | "book_location" | "week_start" | "week_end" | "saturday_start" | "saturday_end" | "lunch_start" | "lunch_end" | "break_1" | "break_2"> {
  const base = prev ?? { ...DEFAULT_SCHEDULE, location: null, instructor_1: null, book_location: null };
  return {
    location: base.location, instructor_1: base.instructor_1, instructor_2: null, book_location: base.book_location,
    week_start: base.week_start, week_end: base.week_end, saturday_start: base.saturday_start, saturday_end: base.saturday_end,
    lunch_start: base.lunch_start, lunch_end: base.lunch_end, break_1: base.break_1, break_2: base.break_2,
  };
}

/** Pioneiros primeiro, mantendo a ordem dentro de cada papel. */
export function orderedParticipants(list: ParticipantRow[]): ParticipantRow[] {
  return [...list].sort((a, b) => Number(b.role === "pioneer") - Number(a.role === "pioneer") || a.sort_order - b.sort_order);
}
export function rehearsalText(task: Partial<Pick<ClassRow, "rehearsal_date" | "rehearsal_time" | "rehearsal_location" | "rehearsal_notes">>): string {
  const date=task.rehearsal_date?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
  return [date, task.rehearsal_time, task.rehearsal_location, task.rehearsal_notes].filter((x) => x?.trim()).join(" · ");
}
export function selectTaskRecipients(list: ParticipantRow[], mode: "all" | "pioneers", ids?: ReadonlySet<string>): ParticipantRow[] {
  return list.filter((p) => (!ids || ids.has(p.id)) && (mode === "all" || p.role === "pioneer"));
}

/** Move only within the pioneer group or the remaining participants, without mutating input. */
export function moveParticipant(list: ParticipantRow[], index: number, delta: number): ParticipantRow[] {
 const next=[...list],a=next[index],b=next[index+delta];
 if(a&&b&&(a.role==="pioneer")===(b.role==="pioneer")){next[index]=b;next[index+delta]=a;}
 return next;
}
