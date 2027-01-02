// Configuração única da carta de designação por escola; não altera o convite dos alunos.
import { z } from "zod";
import { defaultTemplate, sanitizeLayout, type LetterTemplate } from "@/lib/big-events/letter-template";
import type { ClassRow, TaskRow, StudentRow, PartUse, SchoolRow } from "./model";
export const TASK_OPENING = "Não vemos a hora de receber você na Escola do Serviço de Pioneiro. Estamos todos ansiosos para receber o encorajamento espiritual e a excelente instrução que o escravo fiel e prudente vai dar por meio dessa escola. Gostaríamos muito que você pudesse cumprir com uma designação na semana da escola. Estes são os detalhes da sua designação:";
export const TASK_CLOSING = "Por favor, confirme que você recebeu e que aceita essa designação pelo botão abaixo. Obrigado.";
const box = z.object({ size: z.number().min(8).max(16).optional(), above: z.number().min(0).max(60).optional(), below: z.number().min(0).max(60).optional() }).strict();
export const taskSettingsSchema = z.object({
 opening: z.string().max(4000), closing: z.string().max(4000), signoff: z.string().max(4000), signature: z.string().max(4000),
 layout: z.object({mode:z.literal("manual"),size:z.number().min(9).max(14),side:z.number().min(28).max(85),top:z.number().min(20).max(85),bottom:z.number().min(20).max(85),gap:z.number().min(.2).max(1.5)}).strict().optional(),
 boxes: z.object({opening:box.optional(),closing:box.optional(),highlight:box.optional(),reminders:box.optional(),rehearsal:box.optional(),rehearsalNote:box.optional()}).strict().optional(),
}).strict();
export type TaskSettings = z.infer<typeof taskSettingsSchema>;
export function taskSettingsOf(tpl: LetterTemplate): TaskSettings {
 return taskSettingsSchema.parse({opening:tpl.opening,closing:tpl.closing,signoff:tpl.signoff,signature:tpl.signature,...(sanitizeLayout(tpl.layout)?{layout:sanitizeLayout(tpl.layout)}:{}),...(tpl.boxes?{boxes:tpl.boxes}:{})});
}
export function taskTemplate(school: SchoolRow, base: LetterTemplate = defaultTemplate(), sender = ""): LetterTemplate {
 const saved = taskSettingsSchema.safeParse(school.task_letter_settings);
 return {...base,opening:TASK_OPENING,closing:TASK_CLOSING,signoff:base.signoff||"Seu irmão,",signature:base.signature||sender,...(saved.success?saved.data:{})};
}
export const REHEARSAL_KEYS = ["rehearsal_date","rehearsal_time","rehearsal_location","rehearsal_notes"] as const;
export type Rehearsal = { [K in typeof REHEARSAL_KEYS[number]]: string | null };
export const emptyRehearsal = (): Rehearsal => ({rehearsal_date:null,rehearsal_time:null,rehearsal_location:null,rehearsal_notes:""});
export function legacyRehearsals(cls: ClassRow, tasks: TaskRow[]): Rehearsal[] {
 // A nota vazia também marca uma configuração intencionalmente limpa, sem ressuscitar o legado.
 if(REHEARSAL_KEYS.some(k=>cls[k]!=null)) return [];
 const groups = new Map<string,Rehearsal>();
 for(const task of tasks.filter(t=>t.class_id===cls.id)) {
  const values = Object.fromEntries(REHEARSAL_KEYS.map(k=>[k,task[k]??null])) as Rehearsal;
  if(REHEARSAL_KEYS.some(k=>values[k]?.trim())) groups.set(JSON.stringify(values),values);
 }
 return [...groups.values()];
}
export function sortAvailableStudents(students: StudentRow[], uses: ReadonlyMap<string, PartUse[]>): StudentRow[] {
 return [...students].sort((a,b)=>(uses.get(a.id)?.length??0)-(uses.get(b.id)?.length??0)||a.full_name.localeCompare(b.full_name,"pt-BR",{sensitivity:"base"}));
}
export const studentHasNoPhone = (s: Pick<StudentRow,"phone"|"no_phone">) => s.no_phone || !s.phone?.trim();

/** Filtros locais da seleção; a contagem continua sendo a de Partes por aluno. */
export const PARTICIPANT_FILTERS = ["all", "privilege", "men", "elderly", "assigned"] as const;
export type ParticipantFilter = typeof PARTICIPANT_FILTERS[number];
export function matchesParticipantFilter(student: StudentRow, filter: ParticipantFilter, taskId: string, elderlyAge: number, uses: ReadonlyMap<string, PartUse[]>): boolean {
 switch (filter) {
  case "privilege": return student.privilege === "elder" || student.privilege === "ms";
  case "men": return student.sex === "m" || student.privilege === "elder" || student.privilege === "ms";
  case "elderly": return student.age != null && student.age >= elderlyAge;
  case "assigned": return (uses.get(student.id) ?? []).some(use => use.task.id !== taskId);
  default: return true;
 }
}
