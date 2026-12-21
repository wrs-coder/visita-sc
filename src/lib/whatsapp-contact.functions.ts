// Quem assina a confirmação por WhatsApp: o superintendente (com o nome da
// esposa) ou, para os anciãos com conta, o contato do superintendente do circuito.
import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface WaSenderInfo { kind: "sc" | "elder"; scName: string; wifeName: string; scPhone: string }

export const getWaSender = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WaSenderInfo> => {
    const { userId } = context;
    const [{ data: roles }, { data: me }] = await Promise.all([
      supabaseAdmin.from("user_roles").select("role,congregation_id").eq("user_id", userId),
      supabaseAdmin.from("profiles").select("full_name,phone,wife_display_name,congregation_id").eq("id", userId).maybeSingle(),
    ]);
    if ((roles ?? []).some((r) => r.role === "superintendent")) {
      return { kind: "sc", scName: me?.full_name?.trim() ?? "", wifeName: me?.wife_display_name?.trim() ?? "", scPhone: me?.phone?.trim() ?? "" };
    }
    const congregationId = me?.congregation_id ?? (roles ?? []).find((r) => r.congregation_id)?.congregation_id ?? null;
    if (!congregationId) return { kind: "elder", scName: "", wifeName: "", scPhone: "" };
    const { data: cong } = await supabaseAdmin.from("congregations").select("superintendent_id").eq("id", congregationId).maybeSingle();
    if (!cong?.superintendent_id) return { kind: "elder", scName: "", wifeName: "", scPhone: "" };
    const { data: sc } = await supabaseAdmin.from("profiles").select("full_name,phone").eq("id", cong.superintendent_id).maybeSingle();
    // O ancião só recebe o que vai na mensagem: nome e telefone de contato do superintendente.
    return { kind: "elder", scName: sc?.full_name?.trim() ?? "", wifeName: "", scPhone: sc?.phone?.trim() ?? "" };
  });
