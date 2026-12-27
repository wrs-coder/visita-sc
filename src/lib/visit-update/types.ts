// Tipos da atualização de visita, usados no servidor e nas telas.
import type { FilledItem, PlanItem } from "./plan";

export const TEMPLATE_COLUMN = {
  program: "template_id",
  field_meeting: "field_meeting_template_id",
  meeting_talk: "meeting_talk_template_id",
  checklist: "checklist_template_id",
  elder_program: "elder_program_template_id",
} as const;
export type UpdateTemplateType = keyof typeof TEMPLATE_COLUMN;

export interface VisitUpdateInput {
  visitId: string;
  startDate?: string | undefined;
  endDate?: string | undefined;
  /** Modelo novo por tipo; ausente = o que a visita já usa. */
  templates?: Partial<Record<UpdateTemplateType, string | undefined>> | undefined;
}
export interface VisitUpdateResult {
  visit: { id: string; title: string; congregation: string; startDate: string; endDate: string; newStartDate: string; newEndDate: string };
  shiftDays: number;
  changes: PlanItem[];
  discards: PlanItem[];
  kept: number;
  /** Gravações necessárias mesmo sem linha visível em "Muda": modelo ligado à visita, campos vazios preenchidos. */
  pending: number;
  filled: FilledItem[];
}
