import { readCacheMiddleware } from "@/lib/local-first-fn";
import { fieldModalityText } from "@/lib/enum-labels";
// Server fn que retorna o snapshot do "Resumo da Semana" para o
// Superintendente autenticado, usando o MESMO shape do guest snapshot
// (apenas leitura — RLS já permite o super ler tudo da própria
// congregação via policies existentes).
import { createServerFn } from "@tanstack/react-start";
import { applyAccessToSnapshot } from "@/lib/visit-features";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  congregationId: z.string().uuid(),
});

export const getSuperVisitSummary = createServerFn({ method: "POST" })
  .middleware([readCacheMiddleware, requireSupabaseAuth])
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Verifica que o caller é superintendente desta congregação.
    const { data: cong, error: congErr } = await supabase
      .from("congregations")
      .select("id,name,is_active,superintendent_id")
      .eq("id", data.congregationId)
      .maybeSingle();
    if (congErr || !cong) {
      return { ok: false as const, error: "Congregação não encontrada." };
    }
    if (cong.superintendent_id !== userId) {
      // Comissão / anciãos da própria congregação: leitura apenas (RLS continua valendo).
      const { data: elderRole } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "elder")
        .eq("congregation_id", cong.id)
        .maybeSingle();
      if (!elderRole) {
        return { ok: false as const, error: "Acesso negado." };
      }
    }

    const { data: visits } = await supabase
      .from("visits")
      .select("id,title,start_date,end_date,is_active")
      .eq("congregation_id", cong.id)
      .eq("is_active", true)
      .order("start_date", { ascending: false })
      .limit(1);
    const visit = visits?.[0] ?? null;

    // Eventos do circuito visíveis para esta congregação.
    const todayIso = new Date().toISOString().slice(0, 10);
    const { data: circuitRaw } = await supabase
      .from("circuit_schedule_events")
      .select(
        "id,event_date,start_time,end_time,title,location,event_type,notes,scope,congregation_ids,visible_to_spouse,superintendent_id,status",
      )
      .neq("scope", "personal")
      .neq("status", "completed")
      .gte("event_date", todayIso)
      .order("event_date")
      .order("start_time");

    const circuitFiltered = (circuitRaw ?? []).filter((e) => {
      if (e.scope === "all") return e.superintendent_id === cong.superintendent_id;
      return Array.isArray(e.congregation_ids) && e.congregation_ids.includes(cong.id);
    });
    const circuitAsSchedule = circuitFiltered.map((e) => ({
      id: `cse_${e.id}`,
      event_date: e.event_date,
      start_time: e.start_time,
      end_time: e.end_time,
      title: e.title,
      location: e.location,
      type: e.event_type,
      notes: e.notes,
    }));

    if (!visit) {
      return {
        ok: true as const,
        wifeMode: false,
        congregation: { id: cong.id, name: cong.name },
        visit: null,
        schedule: circuitAsSchedule,
        meals: [],
        mealDayNotes: [],
        field: [],
        fieldMeetings: [],
        transport: [],
        checklist: [],
        midweek: [],
        weekend: [],
        pioneer: [],
        elders: [],
        elderProgram: null,
      };
    }

    const [
      { data: schedule },
      { data: meals },
      { data: mealDayNotes },
      { data: field },
      { data: fieldMeetings },
      { data: transport },
      { data: checklist },
      { data: midweek },
      { data: weekend },
      { data: pioneer },
      { data: elders },
    ] = await Promise.all([
      supabase
        .from("schedule_events")
        .select("id,event_date,start_time,end_time,title,location,type,notes")
        .eq("visit_id", visit.id)
        .eq("is_active", true)
        .order("event_date")
        .order("start_time"),
      supabase
        .from("meals")
        .select("id,meal_date,type,host_name,location,meal_time,contact_phone,notes")
        .eq("visit_id", visit.id)
        .eq("is_active", true)
        .order("meal_date"),
      supabase.from("meal_day_notes").select("meal_date,notes").eq("visit_id", visit.id),
      supabase
        .from("field_assignments")
        .select("id,event_date,period,meeting_point,meeting_time,acompanhante,acompanhante_for,contact_phone,notes,ministry_modality")
        .eq("visit_id", visit.id)
        .eq("is_active", true)
        .order("event_date"),
      supabase
        .from("field_meetings")
        .select("id,event_date,period,modality,modality_other,meeting_time,meeting_location,territory_number,territory_location,auxiliary_leaders,closing_prayer,observations,requested_fields")
        .eq("visit_id", visit.id)
        .eq("is_active", true)
        .order("event_date")
        .order("period"),
      supabase
        .from("transport_schedule")
        .select("id,event_date,weekday,event_type,direction,all_day,departure_time,return_time,driver_name,contact_phone,description,notes")
        .eq("visit_id", visit.id)
        .eq("is_active", true)
        .order("event_date"),
      supabase
        .from("checklist_items")
        .select("id,title,status,description,link_or_notes,info_text")
        .eq("visit_id", visit.id)
        .order("sort_order")
        .order("created_at"),
      supabase
        .from("midweek_meetings")
        .select("id,meeting_at,chairman,service_talk_theme,closing_prayer")
        .eq("visit_id", visit.id),
      supabase
        .from("weekend_meetings")
        .select("id,meeting_at,chairman,public_talk_theme,talk_theme_title")
        .eq("visit_id", visit.id)
        .order("meeting_at"),
      supabase
        .from("pioneer_meetings")
        .select("id,meeting_at,super_meeting_at,location,theme,opening_prayer,closing_prayer")
        .eq("visit_id", visit.id)
        .order("meeting_at"),
      supabase
        .from("elders_servants_meetings")
        .select("id,meeting_at,location,theme,opening_prayer,closing_prayer")
        .eq("visit_id", visit.id),
    ]);

    const mergedSchedule = [...(schedule ?? []), ...circuitAsSchedule].sort((a, b) => {
      const d = a.event_date.localeCompare(b.event_date);
      if (d !== 0) return d;
      return (a.start_time ?? "").localeCompare(b.start_time ?? "");
    });

    // Programa de Anciãos (Pastoreios / Encorajamento / Recomendações / Assuntos locais).
    // Cada tabela tem colunas distintas — projeções separadas para não quebrar o PostgREST.
    const pastoralCols = "id,source,sort_order,slot_label,companion,family_name,address,family_members,spiritual_info";
    const encouragementCols = "id,source,sort_order,category,person_name,address,contact,health_info,spiritual_info";
    const recommendationCols = "id,source,sort_order,purpose,full_name,family_members,field_group,info";
    const localMatterCols = "id,source,sort_order,suggested_by,subject,sources,info";
    const [epSecs, epSlots, epPas, epEnc, epRec, epLoc] = await Promise.all([
      supabase.from("elder_program_visit_sections").select("section,additional_info").eq("visit_id", visit.id),
      supabase.from("elder_program_visit_slots").select("id,label,sort_order").eq("visit_id", visit.id).order("sort_order"),
      supabase.from("elder_pastoral_visits").select(pastoralCols).eq("visit_id", visit.id).order("sort_order").order("created_at"),
      supabase.from("elder_encouragements").select(encouragementCols).eq("visit_id", visit.id).order("sort_order").order("created_at"),
      supabase.from("elder_recommendations").select(recommendationCols).eq("visit_id", visit.id).order("sort_order").order("created_at"),
      supabase.from("elder_local_matters").select(localMatterCols).eq("visit_id", visit.id).order("sort_order").order("created_at"),
    ]);
    type ElderEventRow = {
      id: string;
      source: "manual" | "template" | null;
      sort_order: number;
      slot_label: string | null;
      companion: string | null;
      family_name: string | null;
      address: string | null;
      family_members: string | null;
      spiritual_info: string | null;
      category: "inactive" | "sick" | "special_privileges" | null;
      person_name: string | null;
      contact: string | null;
      health_info: string | null;
      purpose: "ministerial_servant" | "elder" | "redesignation" | "removal" | "cca_change" | null;
      full_name: string | null;
      field_group: string | null;
      info: string | null;
      suggested_by: string | null;
      subject: string | null;
      sources: string | null;
    };
    const epSections = { pastoral: "", encouragement: "", recommendations: "", local: "" };
    ((epSecs.data ?? []) as Array<{ section: string; additional_info: string | null }>).forEach((r) => {
      if (r.section === "pastoral" || r.section === "encouragement" || r.section === "recommendations" || r.section === "local") {
        epSections[r.section as keyof typeof epSections] = r.additional_info ?? "";
      }
    });
    const mapRows = (rows: unknown): ElderEventRow[] =>
      ((rows ?? []) as Array<Partial<ElderEventRow>>).map((r) => ({
        id: r.id as string,
        source: (r.source as ElderEventRow["source"]) ?? "manual",
        sort_order: r.sort_order ?? 0,
        slot_label: r.slot_label ?? null,
        companion: r.companion ?? null,
        family_name: r.family_name ?? null,
        address: r.address ?? null,
        family_members: r.family_members ?? null,
        spiritual_info: r.spiritual_info ?? null,
        category: r.category ?? null,
        person_name: r.person_name ?? null,
        contact: r.contact ?? null,
        health_info: r.health_info ?? null,
        purpose: r.purpose ?? null,
        full_name: r.full_name ?? null,
        field_group: r.field_group ?? null,
        info: r.info ?? null,
        suggested_by: r.suggested_by ?? null,
        subject: r.subject ?? null,
        sources: r.sources ?? null,
      }));
    const elderProgram = {
      sections: epSections,
      slots: ((epSlots.data ?? []) as Array<{ id: string; label: string }>).map((s) => ({ id: s.id, label: s.label })),
      pastoral: mapRows(epPas.data),
      encouragement: mapRows(epEnc.data),
      recommendations: mapRows(epRec.data),
      local: mapRows(epLoc.data),
    };

    const { data: vLinks } = await supabase
      .from("visits")
      .select("meeting_talk_template_id,field_meeting_template_id,template_id")
      .eq("id", visit.id)
      .maybeSingle();
    const { loadMergedVisitExtras } = await import("./visit-template-extras.server");
    const templateExtras = await loadMergedVisitExtras(supabase, {
      id: visit.id,
      meeting_talk_template_id: vLinks?.meeting_talk_template_id ?? null,
      field_meeting_template_id: vLinks?.field_meeting_template_id ?? null,
      template_id: vLinks?.template_id ?? null,
    });

    const payload = {
      ok: true as const,
      wifeMode: false,
      congregation: { id: cong.id, name: cong.name },
      visit,
      schedule: mergedSchedule,
      meals: meals ?? [],
      mealDayNotes: mealDayNotes ?? [],
      field: field ?? [],
      fieldMeetings: (fieldMeetings ?? []).map((f) => ({ ...f, modality: fieldModalityText(f.modality, f.modality_other) })),
      transport: transport ?? [],
      checklist: checklist ?? [],
      midweek: midweek ?? [],
      weekend: weekend ?? [],
      pioneer: pioneer ?? [],
      elders: elders ?? [],
      elderProgram,
      templateExtras,
    };
    // Recursos desligados somem para todos; campos não pedidos somem para os anciãos.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { loadVisitAccess } = await import("./visit-features.server");
    const access = await loadVisitAccess(supabaseAdmin, visit.id);
    const shaped = applyAccessToSnapshot({ ...payload, templateExtras: { ...templateExtras, access } }, access, { stripFields: cong.superintendent_id !== userId });
    return JSON.parse(JSON.stringify(shaped)) as typeof shaped;
  });
