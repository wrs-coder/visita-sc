// Dados da semana da visita para a data da reunião: discurso de serviço de terça,
// cântico final de terça (Programa da visita) e nome do superintendente.
// Lê pelos clientes de sempre (cópia do aparelho primeiro); sem visita = null.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useVisitTemplateExtras } from "@/hooks/use-visit-template-extras";
import type { VisitWeekInfo } from "@/lib/meeting/visit-week-meeting";

export function useVisitWeekInfo(userId: string, date: string | null): VisitWeekInfo | null {
  const [visit, setVisit] = useState<{ id: string; talk: string | null; sc: string | null; chair: string | null; closer: string | null; cong: string | null; congId:string|null } | null>(null);
  useEffect(() => {
    if (!date) { setVisit(null); return; }
    let off = false;
    (async () => {
      try {
        const { data: v } = await supabase.from("visits").select("id,congregation_id").lte("start_date", date).gte("end_date", date).limit(1).maybeSingle();
        if (!v?.id) { if (!off) setVisit(null); return; }
        const [mw, pr, cg] = await Promise.all([
          supabase.from("midweek_meetings").select("service_talk_theme,chairman,closing_prayer").eq("visit_id", v.id).maybeSingle(),
          supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
          v.congregation_id ? supabase.from("congregations").select("name").eq("id", v.congregation_id).maybeSingle() : Promise.resolve({ data: null }),
        ]);
        if (!off) setVisit({ congId:v.congregation_id, id: v.id, talk: mw.data?.service_talk_theme ?? null, sc: (pr.data as { full_name?: string | null } | null)?.full_name ?? null, chair: mw.data?.chairman ?? null, closer: mw.data?.closing_prayer ?? null, cong: (cg.data as { name?: string | null } | null)?.name ?? null });
      } catch { if (!off) setVisit(null); }
    })();
    return () => { off = true; };
  }, [userId, date]);
  const extras = useVisitTemplateExtras(visit?.id ?? null);
  if (!visit) return null;
  return { congregationId:visit.congId, serviceTalk: visit.talk, finalSong: extras.midweek?.final_song ?? null, scName: visit.sc, chairman: visit.chair, closingPrayer: visit.closer, congregation: visit.cong };
}
