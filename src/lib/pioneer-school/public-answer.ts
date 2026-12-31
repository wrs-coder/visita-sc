// Regras compartilhadas pela página pública e pela validação do servidor.
import type { BookFormat } from "./model";
export function selectedBookFormat(print: boolean, digital: boolean): BookFormat | null {
  return print && digital ? "both" : print ? "print" : digital ? "digital" : null;
}
export function schoolPeriod(start: string | null, end: string | null, language: string): string {
  const format = (iso: string | null) => iso ? new Intl.DateTimeFormat(language, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)) : "";
  return [format(start), format(end)].filter(Boolean).join(" — ");
}
export function participantReportProblem(role: string, partners: readonly string[], answer: { all_participants_accepted?: boolean | null; not_accepted_participant_ids?: readonly string[] }): "errParticipants" | "errParticipantNames" | null {
  const all = answer.all_participants_accepted;
  const ids = answer.not_accepted_participant_ids ?? [];
  if (role !== "pioneer") return all != null || ids.length ? "errParticipants" : null;
  if (typeof all !== "boolean") return "errParticipants";
  if (all) return ids.length ? "errParticipantNames" : null;
  if (!ids.length || ids.length > 100 || new Set(ids).size !== ids.length || ids.some(id => !partners.includes(id))) return "errParticipantNames";
  return null;
}
