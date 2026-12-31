// Todas as gravações da escola passam pelo servidor; a tela usa a fila de ações quando a nuvem não está disponível.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { schoolWriteSchema, schoolPatchSchema, schoolReorderSchema, KINDS } from "./write-schema";

export const writeSchoolRows = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => schoolWriteSchema.parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.from("user_roles").select("id").eq("user_id", context.userId).eq("role", "superintendent").limit(1);
    if (role.error || !role.data?.length) return { ok: false, error: "Somente o superintendente gerencia a escola." };
    const { writeRows } = await import("./write.server");
    return writeRows(context.userId, data.kind, data.rows);
  });
export const patchSchoolRow = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => schoolPatchSchema.parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.from("user_roles").select("id").eq("user_id", context.userId).eq("role", "superintendent").limit(1);
    if (role.error || !role.data?.length) return { ok: false, error: "Somente o superintendente gerencia a escola." };
    const { patchRow } = await import("./write.server");
    return patchRow(context.userId, data.kind, data.id, data.patch);
  });
export const deleteSchoolRow = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: z.enum(KINDS), id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.from("user_roles").select("id").eq("user_id", context.userId).eq("role", "superintendent").limit(1);
    if (role.error || !role.data?.length) return { ok: false, error: "Somente o superintendente gerencia a escola." };
    const { deleteRow } = await import("./write.server");
    return deleteRow(context.userId, data.kind, data.id);
  });

export const reorderSchoolParticipants = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
 .inputValidator((d: unknown) => schoolReorderSchema.parse(d))
 .handler(async ({data,context})=>{
  const role=await context.supabase.from("user_roles").select("id").eq("user_id",context.userId).eq("role","superintendent").limit(1);
  if(role.error||!role.data?.length) return {ok:false,error:"Somente o superintendente gerencia a escola."};
  const {reorderParticipants}=await import("./write.server");
  return reorderParticipants(context.userId,data.task_id,data.ids);
 });
