// Entrada das gravações da escola: campos estritos, formatos e limites antes de enviar ao servidor.
import { z } from "zod";
import { taskSettingsSchema } from "./task-settings";
const text = (n: number) => z.string().trim().max(n).nullable();
const id = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable();
const code = z.string().regex(/^[a-hj-km-np-z2-9]{8}$/);
const base = { id, superintendent_id: id, created_at: z.string().max(40), updated_at: z.string().max(40) };
const school = z.object({ ...base, circuit_id: id.nullable(), name: z.string().trim().min(1).max(200), link_mode: z.enum(["pin", "personal"]), elderly_age: z.number().int().min(40).max(110), letter_template_id: text(100), task_letter_settings: taskSettingsSchema.nullable().optional() }).strict();
const cls = z.object({ ...base, school_id: id, name: z.string().trim().min(1).max(60), sort_order: z.number().int().min(0).max(500), start_date: date, end_date: date, location: text(160), instructor_1: text(160), instructor_2: text(160), week_start: time, week_end: time, saturday_start: time, saturday_end: time, lunch_start: time, lunch_end: time, break_1: time, break_2: time, book_date: date, book_location: text(160), rehearsal_date: date.optional(), rehearsal_time: time.optional(), rehearsal_location: text(160).optional(), rehearsal_notes: text(1000).optional(), code }).strict();
const reply = { code, pin_hash: z.string().regex(/^[a-f0-9]{64}$/).nullable(), invite_sent: z.boolean(), status: z.enum(["pending", "confirmed", "declined"]), responded_at: text(40), decline_reason: text(1000) };
const student = z.object({ ...base, school_id: id, class_id: id.nullable(), full_name: z.string().trim().min(3).max(160), congregation: z.string().trim().min(1).max(160), congregation_number: text(12), phone: text(40), email: text(160), sex: z.enum(["m", "f"]).nullable(), sex_source: z.enum(["privilege", "jwhub", "name", "manual"]).nullable(), privilege: z.enum(["elder", "ms"]).nullable(), age: z.number().min(0).max(120).nullable(), pioneer_start: text(60), last_school: text(60), attended: z.boolean().nullable(), check_reason: text(500), family_id: id.nullable(), notes: text(1000), ...reply, invite_stale: z.boolean(), no_phone: z.boolean(), book_format: z.enum(["print", "digital", "both"]).nullable(), lodging: z.boolean(), nickname: text(60) }).strict();
const task = z.object({ ...base, school_id: id, class_id: id, number: z.number().int().min(1).max(100), weekday: z.number().int().min(1).max(6), unit: z.string().max(300), title: z.string().trim().min(1).max(300), duration: z.string().max(60), scene: z.string().max(6000), instructions: z.string().max(6000), notes: z.string().max(1000), rehearsal_date: date.optional(), rehearsal_time: time.optional(), rehearsal_location: text(160).optional(), rehearsal_notes: text(1000).optional() }).strict();
const participant = z.object({ ...base, school_id: id, class_id: id, task_id: id, student_id: id.nullable(), sort_order: z.number().int().min(0).max(100), name: z.string().trim().min(3).max(160), congregation: text(160), phone: text(40), role: z.enum(["pioneer", "publisher", "householder", "other"]), role_other: text(60), all_participants_accepted: z.boolean().nullable().optional(), not_accepted_participant_ids: z.array(id).max(100).optional(), ...reply }).strict();
export const ROW_SCHEMAS = { schools: school, classes: cls, students: student, tasks: task, participants: participant };
export const KINDS = ["schools", "classes", "students", "tasks", "participants"] as const;
export type SchoolKind = typeof KINDS[number];
export const schoolWriteSchema = z.object({ kind: z.enum(KINDS), rows: z.array(z.record(z.string(), z.unknown())).min(1).max(50) }).transform((v) => ({ ...v, rows: v.rows.map((r) => ROW_SCHEMAS[v.kind].parse(r)) }));
export const schoolPatchSchema = z.object({ kind: z.enum(KINDS), id, patch: z.record(z.string(), z.unknown()) }).transform((v) => {
  // Identidade e dono nunca vêm de uma edição; os pais também não mudam, exceto mover aluno de turma.
  for (const k of ["id", "superintendent_id", "school_id", "task_id", "created_at", "updated_at"]) if (k in v.patch) throw new Error(`Protected field: ${k}`);
  const patch = ROW_SCHEMAS[v.kind].partial().parse(v.patch);
  if (v.kind !== "students" && "class_id" in patch) throw new Error("Protected class_id");
  return { ...v, patch };
});
export type SchoolWriteInput = z.input<typeof schoolWriteSchema>;
export type SchoolPatchInput = z.input<typeof schoolPatchSchema>;

export const schoolReorderSchema = z.object({ task_id: id, ids: z.array(id).min(1).max(101) }).strict().refine(v=>new Set(v.ids).size===v.ids.length,"Duplicate participants");
export type SchoolReorderInput = z.infer<typeof schoolReorderSchema>;
