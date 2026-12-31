// Página pública da Escola do Serviço de Pioneiro (/e/<código>): convite do aluno e designação das sessões de treino.
// Sem login: tudo é validado no servidor e só voltam os dados da própria pessoa.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { BOOK_FORMATS, DECLINE_REASONS } from "./model";

const base = z.object({ code: z.string().max(40), pin: z.string().regex(/^\d{6}$/).optional() });

export interface PublicClass {
  name: string; start_date: string | null; end_date: string | null; location: string | null; instructors: string[];
  week: string | null; saturday: string | null; lunch: string | null; breaks: string | null; book_date: string | null; book_location: string | null;
}
export interface PublicStudent {
  kind: "student"; school: string; cls: PublicClass; name: string; congregation: string; phone: string | null; no_phone: boolean;
  book_format: string | null; lodging: boolean; nickname: string | null; status: string;
}
export interface PublicTask {
  kind: "task"; school: string; cls: PublicClass; name: string; role: string; role_other: string | null; title: string; unit: string; weekday: number;
  duration: string; scene: string; instructions: string; notes: string; partners: { id: string; name: string; congregation: string | null; role: string; role_other: string | null }[]; status: string; all_participants_accepted: boolean | null; not_accepted_participant_ids: string[];
}
export type PublicInvite = PublicStudent | PublicTask;
export type SchoolReply = { ok: true; invite: PublicInvite } | { ok: false; error: "notfound" | "needpin" | "invalid" | "locked" | "noclass" };

export const getSchoolInvite = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => base.parse(d))
  .handler(async ({ data }): Promise<SchoolReply> => {
    const { resolveInvite } = await import("./confirm.server");
    const r = await resolveInvite(data.code, data.pin);
    return "error" in r ? { ok: false, error: r.error } : { ok: true, invite: r.invite };
  });

const answer = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("confirm"), phone: z.string().trim().max(40).regex(/^[+\d\s().-]*$/).default(""), no_phone: z.boolean().default(false),
    book_format: z.enum(BOOK_FORMATS).nullable().default(null), lodging: z.boolean().default(false), nickname: z.string().trim().max(60).default(""),
    all_participants_accepted: z.boolean().nullable().optional(), not_accepted_participant_ids: z.array(z.string().uuid()).max(100).optional(),
  }),
  z.object({ action: z.literal("decline"), reason: z.string().trim().min(1).max(1000) }),
]);
export const respondSchoolInvite = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => base.extend({ answer }).parse(d))
  .handler(async ({ data }): Promise<SchoolReply | { ok: false; error: "phone" | "book" | "reason" | "errParticipants" | "errParticipantNames" }> => {
    const { resolveInvite, saveAnswer } = await import("./confirm.server");
    const r = await resolveInvite(data.code, data.pin);
    if ("error" in r) return { ok: false, error: r.error };
    if (r.invite.kind === "student" && data.answer.action === "decline" && !(DECLINE_REASONS as readonly string[]).includes(data.answer.reason)) return { ok: false, error: "reason" };
    return saveAnswer(r, data.answer);
  });
export type SchoolAnswer = z.input<typeof answer>;
export type ParsedAnswer = z.output<typeof answer>;
