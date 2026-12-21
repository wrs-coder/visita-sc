// Atualização de visitas pelos modelos: prévia (somente leitura), aplicação e listas.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pendingVisitIds, runVisitUpdate, visitsUsingTemplate } from "./visit-update.server";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const templateType = z.enum(["program", "field_meeting", "meeting_talk", "checklist", "elder_program"]);
const updateInput = z.object({
  visitId: z.string().uuid(),
  startDate: date.optional(),
  endDate: date.optional(),
  templates: z.object({
    program: z.string().uuid().optional(), field_meeting: z.string().uuid().optional(), meeting_talk: z.string().uuid().optional(),
    checklist: z.string().uuid().optional(), elder_program: z.string().uuid().optional(),
  }).optional(),
});
export type VisitUpdateRequest = z.infer<typeof updateInput>;

/** O que mudaria na visita, sem gravar nada. */
export const previewVisitUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => updateInput.parse(input))
  .handler(async ({ data, context }) => runVisitUpdate(context.userId, data, false));

/** Aplica a atualização já confirmada pelo superintendente e devolve o que foi alterado. */
export const applyVisitUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => updateInput.parse(input))
  .handler(async ({ data, context }) => runVisitUpdate(context.userId, data, true));

export const listTemplateVisits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ type: templateType, templateId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => ({ ok: true as const, visits: await visitsUsingTemplate(context.userId, data.type, data.templateId) }));

export const listPendingVisitUpdates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ ok: true as const, visitIds: await pendingVisitIds(context.userId) }));
