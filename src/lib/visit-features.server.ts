// Monta, no servidor, o que está desligado e o que foi pedido aos anciãos
// para uma visita. Precisa do cliente com permissão total porque o ancião
// não lê o perfil do superintendente nem os modelos.
import {
  OPEN_ACCESS, effectiveDisabled, normalizeDisabled, normalizeOverrides, normalizeRequested,
  type RequestedMap, type VisitAccess,
} from "./visit-features";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = { from: (t: string) => any };
type Row = Record<string, unknown> | null;

export async function loadVisitAccess(admin: AnyClient, visitId: string): Promise<VisitAccess> {
  try {
    const { data: visit } = (await admin
      .from("visits")
      .select("id,congregation_id,template_id,meeting_talk_template_id,elder_program_template_id,checklist_template_id")
      .eq("id", visitId)
      .maybeSingle()) as { data: Row };
    if (!visit) return OPEN_ACCESS;
    const none = Promise.resolve({ data: null });
    const tpl = (table: string, id: unknown) =>
      typeof id === "string" && id ? admin.from(table).select("requested_fields").eq("id", id).maybeSingle() : none;
    const [cong, ov, prog, meet, eld, chk] = (await Promise.all([
      admin.from("congregations").select("superintendent_id").eq("id", visit["congregation_id"]).maybeSingle(),
      admin.from("visit_template_overrides").select("feature_overrides").eq("visit_id", visitId).maybeSingle(),
      tpl("program_templates", visit["template_id"]),
      tpl("meeting_talk_templates", visit["meeting_talk_template_id"]),
      tpl("elder_program_templates", visit["elder_program_template_id"]),
      tpl("checklist_templates", visit["checklist_template_id"]),
    ])).map((r: { data: Row }) => r.data) as Row[];
    const superId = cong?.["superintendent_id"];
    let account: Row = null;
    if (typeof superId === "string") {
      const { data } = (await admin.from("profiles").select("visit_features").eq("id", superId).maybeSingle()) as { data: Row };
      account = data;
    }
    const overrides = normalizeOverrides(ov?.["feature_overrides"]);
    const requested: RequestedMap = {
      ...normalizeRequested(prog?.["requested_fields"], "program"),
      ...normalizeRequested(meet?.["requested_fields"], "meetings"),
      ...normalizeRequested(eld?.["requested_fields"], "elderProgram"),
      ...normalizeRequested(chk?.["requested_fields"], "checklist"),
    };
    return { disabled: effectiveDisabled(normalizeDisabled(account?.["visit_features"]), overrides), overrides, requested };
  } catch (err) {
    console.error("[visit-features] Erro ao ler os recursos da visita:", err);
    return OPEN_ACCESS;
  }
}
