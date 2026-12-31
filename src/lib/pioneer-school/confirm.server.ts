// Parte do servidor da confirmação da escola: acha a pessoa pelo código ou PIN e grava a resposta.
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { hashPin } from "@/lib/big-events/invite";
import type { ParsedAnswer, PublicClass, PublicInvite, SchoolReply } from "./confirm.functions";
import { SCHOOL_CODE_RE, replyProblem, type ClassRow, type ParticipantRow, type SchoolRow, type StudentRow } from "./model";

import { participantReportProblem } from "./public-answer";

type Found = { table: "pioneer_school_students" | "pioneer_school_participants"; id: string; invite: PublicInvite };

type Fail = { error: Extract<SchoolReply, { ok: false }>["error"] };

const DEVICE = "vsc_school_device";
function deviceId(): string {
  const cur = getCookie(DEVICE);
  if (cur && /^[0-9a-f-]{36}$/.test(cur)) return cur;
  const id = crypto.randomUUID();
  setCookie(DEVICE, id, { httpOnly: true, secure: true, sameSite: "none", partitioned: true, maxAge: 60 * 60 * 24 * 90, path: "/" });
  return id;
}
function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) { console.error("[Escola] consulta:", r.error.message); throw new Error("unavailable"); }
  return r.data;
}
const span = (a: string | null, b: string | null) => (a && b ? `${a} – ${b}` : a || b || null);
const publicClass = (c: ClassRow): PublicClass => ({
  name: c.name, start_date: c.start_date, end_date: c.end_date, location: c.location,
  instructors: [c.instructor_1, c.instructor_2].filter((x): x is string => !!x?.trim()),
  week: span(c.week_start, c.week_end), saturday: span(c.saturday_start, c.saturday_end), lunch: span(c.lunch_start, c.lunch_end),
  breaks: [c.break_1, c.break_2].filter(Boolean).join(" / ") || null, book_date: c.book_date, book_location: c.book_location,
});

export async function resolveInvite(code: string, pin: string | undefined): Promise<Found | Fail> {
  if (!SCHOOL_CODE_RE.test(code)) return { error: "notfound" };
  let student: StudentRow | null = null, participant: ParticipantRow | null = null, school: SchoolRow | null = null;
  const schoolOf = async (id: string) => check(await db.from("pioneer_schools").select("*").eq("id", id).maybeSingle());
  const cls = check(await db.from("pioneer_school_classes").select("*").eq("code", code).maybeSingle());
  if (cls) {
    school = await schoolOf(cls.school_id);
    if (!school || school.link_mode !== "pin") return { error: "notfound" };
    if (!pin) return { error: "needpin" };
    const device = deviceId();
    // A tentativa é contada antes de conferir: pedidos simultâneos não escapam do limite.
    if (!check(await db.rpc("pioneer_school_pin_gate", { _school_id: school.id, _device_id: device }))) return { error: "locked" };
    const hash = await hashPin(pin, school.id);
    student = check(await db.from("pioneer_school_students").select("*").eq("school_id", school.id).eq("pin_hash", hash).maybeSingle());
    if (!student) participant = check(await db.from("pioneer_school_participants").select("*").eq("school_id", school.id).eq("pin_hash", hash).maybeSingle());
    if (!student && !participant) return { error: "invalid" };
    check(await db.rpc("pioneer_school_pin_ok", { _school_id: school.id, _device_id: device }));
  } else {
    student = check(await db.from("pioneer_school_students").select("*").eq("code", code).maybeSingle());
    if (!student) participant = check(await db.from("pioneer_school_participants").select("*").eq("code", code).maybeSingle());
    const id = student?.school_id ?? participant?.school_id;
    school = id ? await schoolOf(id) : null;
    if (!school || school.link_mode !== "personal") return { error: "notfound" };
  }
  const classId = student?.class_id ?? participant?.class_id;
  if (!classId) return { error: "noclass" };
  const own = check(await db.from("pioneer_school_classes").select("*").eq("id", classId).maybeSingle());
  if (!own || own.school_id !== school.id || own.superintendent_id !== school.superintendent_id) return { error: "noclass" };
  if (student) {
    return { table: "pioneer_school_students", id: student.id, invite: {
      kind: "student", school: school.name, cls: publicClass(own), name: student.full_name, congregation: student.congregation, phone: student.phone, no_phone: student.no_phone,
      book_format: student.book_format, lodging: student.lodging, nickname: student.nickname, status: student.status,
    } };
  }
  if (!participant) return { error: "notfound" };
  const p = participant;
  const task = check(await db.from("pioneer_school_tasks").select("*").eq("id", p.task_id).maybeSingle());
  if (!task || task.class_id !== own.id || task.school_id !== school.id) return { error: "notfound" };
  // Telefones dos colegas ficam só na carta; aqui vão nome, congregação e papel.
  const partners = check(await db.from("pioneer_school_participants").select("id,name,congregation,role,role_other").eq("task_id", task.id).eq("school_id", school.id).eq("class_id", own.id).order("sort_order")) ?? [];
  return { table: "pioneer_school_participants", id: p.id, invite: {
    kind: "task", school: school.name, cls: publicClass(own), name: p.name, role: p.role, role_other: p.role_other, title: task.title, unit: task.unit, weekday: task.weekday,
    duration: task.duration, scene: task.scene, instructions: task.instructions, notes: task.notes,
    partners: partners.filter((x) => x.id !== p.id).map(({ id, name, congregation, role, role_other }) => ({ id, name, congregation, role, role_other })), status: p.status,
    all_participants_accepted: p.all_participants_accepted ?? null, not_accepted_participant_ids: p.not_accepted_participant_ids ?? [],
  } };
}

export async function saveAnswer(found: Found, a: ParsedAnswer): Promise<SchoolReply | { ok: false; error: "phone" | "book" | "errParticipants" | "errParticipantNames" }> {
  const { invite } = found;
  // Já respondeu: devolve a resposta guardada; só o superintendente libera outra.
  if (invite.status !== "pending") return { ok: true, invite };
  const now = new Date().toISOString();
  const status = a.action === "confirm" ? "confirmed" : "declined";
  const common = { status, responded_at: now, decline_reason: a.action === "decline" ? a.reason : null };
  if (found.table === "pioneer_school_participants") {
    if (invite.kind !== "task") return { ok: false, error: "notfound" };
    const patch: Partial<ParticipantRow> = { ...common, all_participants_accepted: null, not_accepted_participant_ids: [] };
    if (a.action === "confirm") {
      const problem = participantReportProblem(invite.role, invite.partners.map(p => p.id), a);
      if (problem) return { ok: false, error: problem };
      if (invite.role === "pioneer") Object.assign(patch, { all_participants_accepted: a.all_participants_accepted, not_accepted_participant_ids: a.not_accepted_participant_ids ?? [] });
    }
    check(await db.from("pioneer_school_participants").update(patch).eq("id", found.id).eq("status", "pending"));
    const saved = check(await db.from("pioneer_school_participants").select("status,all_participants_accepted,not_accepted_participant_ids").eq("id", found.id).maybeSingle());
    return saved ? { ok: true, invite: { ...invite, ...saved } } : { ok: false, error: "notfound" };
  }
  if (invite.kind !== "student") return { ok: false, error: "notfound" };
  const patch: Partial<StudentRow> = { ...common };
  if (a.action === "confirm") {
    const problem = replyProblem(a);
    if (problem) return { ok: false, error: problem };
    Object.assign(patch, { phone: a.no_phone ? null : a.phone, no_phone: a.no_phone, book_format: a.book_format, lodging: a.lodging, nickname: a.nickname || null, invite_stale: false });
  }
  check(await db.from("pioneer_school_students").update(patch).eq("id", found.id).eq("status", "pending"));
  // Dois aparelhos respondendo juntos: mostra a resposta que realmente ficou salva, nunca a tentativa que perdeu.
  const saved = check(await db.from("pioneer_school_students").select("status,phone,no_phone,book_format,lodging,nickname").eq("id", found.id).maybeSingle());
  return saved ? { ok: true, invite: { ...invite, ...saved } } : { ok: false, error: "notfound" };
}
