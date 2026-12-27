import { describeError } from "@/lib/error-messages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { sanitizeIntlPhone, isValidEmail, telHref } from "@/lib/contact-format";
import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { listMyCongregations } from "@/lib/congregations.functions";
import { listTemplates, applyTemplateToVisit } from "@/lib/templates.functions";
import {
  applyFieldMeetingTemplateForVisit,
  listFieldMeetingTemplates,
} from "@/lib/field-meeting-templates.functions";
import {
  applyChecklistTemplateForVisit,
  listChecklistTemplates,
} from "@/lib/checklist-templates.functions";
import {
  listMeetingTalkTemplates,
  applyMeetingTalkTemplateForVisit,
} from "@/lib/meeting-talk-templates.functions";
import {
  listElderProgramTemplates,
  applyElderProgramTemplateToVisit,
} from "@/lib/elder-program-templates.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ImportItineraryDialog } from "@/components/itinerary/ImportItineraryDialog";
import { parseItineraryFile, type ImportRow } from "@/lib/itinerary-import";
import { Plus, Upload, Share2, Trash2, KeyRound, Calendar, Building2, Pencil, UserCheck, Phone, AlertTriangle, ChevronDown, Flag } from "lucide-react";
import { currentMonthKey, isMonthOpen, useOpenMap } from "@/lib/open-months";
import { hasAnyTemplate, isSubstituteVisit } from "@/lib/visit-template-reminder";
import { useCircuits } from "@/hooks/use-circuits";
import { activeCircuitId, getCircuitState, keepActiveCongs, keepActiveVisits, otherCircuitMarks, type OtherCircuitMark } from "@/lib/circuits";
import { offWeekTitle } from "@/lib/itinerary-export";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { offlineInsert, offlineUpdate, offlineDelete } from "@/lib/local-write";
import { useTranslation } from "react-i18next";
import { maskPhone } from "@/lib/masks";
import { SavingIndicator } from "@/components/SavingIndicator";
import { VisitDeletionGuardDialog } from "@/components/VisitDeletionGuardDialog";
import { AppAboutCard } from "@/components/AppAboutCard";
import { CircuitHeader } from "@/components/circuit/CircuitHeader";
import { ScreenGuide } from "@/components/guide/ScreenGuide";
import { ItineraryWeeks } from "@/components/itinerary/ItineraryWeeks";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ItineraryExportSheet } from "@/components/itinerary/ItineraryExportSheet";
import { reviewVisitUpdate } from "@/components/visit-update/VisitUpdateHost";
import { VisitUpdateChip, usePendingVisitUpdates, forgetPendingVisitUpdates } from "@/components/visit-update/VisitUpdateChip";
import { loadPackages, fetchPackages, missingFields, packageToForm, type VisitPackage } from "@/lib/visit-packages";

export const Route = createFileRoute("/_app/configuracoes")({
  component: Page,
  validateSearch: (s: Record<string, unknown>): { edit?: string } =>
    typeof s.edit === "string" && s.edit ? { edit: s.edit } : {},
});

const VISIT_TITLE_OPTIONS = [
  "Visita",
  "Visita + Pastoreio",
  "Visita + Treinamento SCS",
  "Visita SCS",
] as const;

interface Visit {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  congregation_id: string;
  checklist_template_id?: string | null;
  field_meeting_template_id?: string | null;
  template_id?: string | null;
  meeting_talk_template_id?: string | null;
  elder_program_template_id?: string | null;
  substitute_name?: string | null;
  substitute_phone?: string | null;
  substitute_email?: string | null;
}
interface Cong {
  id: string;
  name: string;
  invite_code: string;
  superintendent_id: string;
}

function Page() {
  const { congregation, role, profile, user } = useAuth();
  const { t } = useTranslation();
  const pendingUpdates = usePendingVisitUpdates();
  const fnList = useServerFn(listMyCongregations);
  const fnTpls = useServerFn(listTemplates);
  const fnApply = useServerFn(applyTemplateToVisit);
  const fnApplyField = useServerFn(applyFieldMeetingTemplateForVisit);
  const fnApplyChecklist = useServerFn(applyChecklistTemplateForVisit);
  const fnListField = useServerFn(listFieldMeetingTemplates);
  const fnListChecklist = useServerFn(listChecklistTemplates);
  const fnListMeetingTalk = useServerFn(listMeetingTalkTemplates);
  const fnApplyMeetingTalk = useServerFn(applyMeetingTalkTemplateForVisit);
  const fnListElderProgram = useServerFn(listElderProgramTemplates);
  const fnApplyElderProgram = useServerFn(applyElderProgramTemplateToVisit);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [visitMonthsOpen, setVisitMonthOpen] = useOpenMap("itin.open.visitMonths");
  const [congs, setCongs] = useState<Cong[]>([]);
  const [tpls, setTpls] = useState<{ id: string; slot: number; name: string }[]>([]);
  const [checklistTpls, setChecklistTpls] = useState<{ id: string; name: string }[]>([]);
  const [fieldTpls, setFieldTpls] = useState<{ id: string; name: string }[]>([]);
  const [meetingTalkTpls, setMeetingTalkTpls] = useState<{ id: string; name: string }[]>([]);
  const [elderProgramTpls, setElderProgramTpls] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [guardForId, setGuardForId] = useState<string | null>(null);
  const [guardFromEdit, setGuardFromEdit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "Visita" as string,
    start_date: "",
    end_date: "",
    congregation_id: "",
    template_id: "",
    checklist_template_id: "",
    field_template_id: "",
    meeting_talk_template_id: "",
    elder_program_template_id: "",
    substitute_name: "",
    substitute_phone: "",
    substitute_email: "",
  });
  const isSuper = role === "superintendent";
  // Seção "Modelos da visita": recolhida por padrão, mas abre sozinha se faltar modelo obrigatório.
  const [tplOpen, setTplOpen] = useState(false);
  const tplChosen = [form.template_id, form.checklist_template_id, form.field_template_id, form.meeting_talk_template_id, form.elder_program_template_id].filter(Boolean).length;
  const tplMissing = !form.template_id || !form.checklist_template_id || !form.field_template_id || !form.meeting_talk_template_id;
  const tplSectionOpen = tplOpen || tplMissing;
  const [importing, setImporting] = useState<{ name: string; rows: ImportRow[]; packages: VisitPackage[] } | null>(null);
  const [weeksKey, setWeeksKey] = useState(0);
  // Circuitos: nome do ativo, lista completa das congregações e avisos dos outros circuitos.
  const { name: circuitName, multi: multiCircuit, activeId: activeCircuit, choose: chooseCircuit } = useCircuits();
  const [allCongs, setAllCongs] = useState<Cong[]>([]);
  const [otherMarks, setOtherMarks] = useState<OtherCircuitMark[]>([]);
  useEffect(() => {
    if (!isSuper || !multiCircuit || !allCongs.length) { setOtherMarks([]); return; }
    let cancelled = false;
    (async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const [{ data: vs }, { data: ws }] = await Promise.all([
        supabase.from("visits").select("congregation_id,start_date,end_date,title").gte("end_date", today),
        supabase.from("itinerary_weeks").select("start_date,end_date,week_type,notes,circuit_id").gte("end_date", today),
      ]);
      if (cancelled) return;
      setOtherMarks(otherCircuitMarks({
        visits: vs ?? [],
        weeks: (ws ?? []).map((w) => ({ circuit_id: w.circuit_id, start_date: w.start_date, end_date: w.end_date, label: offWeekTitle({ week_type: w.week_type as "pioneer" | "free", notes: w.notes }) })),
        congNames: Object.fromEntries(allCongs.map((c) => [c.id, c.name])),
      }, getCircuitState(), activeCircuitId(), today));
    })().catch(() => undefined);
    return () => { cancelled = true; };
  }, [isSuper, multiCircuit, activeCircuit, allCongs, weeksKey]);
  const [exportOpen, setExportOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const [packages, setPackages] = useState<VisitPackage[]>([]);
  useEffect(() => { if (open) { setPackages(loadPackages(user?.id)); fetchPackages(user?.id).then(setPackages); } }, [open, user?.id]);

  const loadCongs = useCallback(async () => {
    if (!isSuper) return;
    const res = await fnList();
    // Com mais de um circuito: só as congregações do circuito ativo neste aparelho.
    if (res.ok) { setCongs(keepActiveCongs(res.data as Cong[])); setAllCongs(res.data as Cong[]); }
    const tr = await fnTpls();
    if (tr.ok) setTpls(tr.templates);
    const cr = await fnListChecklist();
    if (cr.ok)
      setChecklistTpls(
        ((cr as { templates?: { id: string; name: string }[] }).templates ?? []).map((t) => ({
          id: t.id,
          name: t.name,
        })),
      );
    const fr = await fnListField();
    if (fr.ok)
      setFieldTpls(
        ((fr as { templates?: { id: string; name: string }[] }).templates ?? []).map((t) => ({
          id: t.id,
          name: t.name,
        })),
      );
    const mr = await fnListMeetingTalk();
    if (mr.ok)
      setMeetingTalkTpls(
        ((mr as { templates?: { id: string; name: string }[] }).templates ?? []).map((t) => ({
          id: t.id,
          name: t.name,
        })),
      );
    const er = await fnListElderProgram();
    if (er.ok)
      setElderProgramTpls(
        ((er as { templates?: { id: string; name: string }[] }).templates ?? []).map((t) => ({
          id: t.id,
          name: t.name,
        })),
      );
  }, [isSuper, fnList, fnTpls, fnListChecklist, fnListField, fnListMeetingTalk, fnListElderProgram]);

  useEffect(() => {
    loadCongs();
  }, [loadCongs]);

  useEffect(() => {
    if (!isSuper && !congregation) return;
    const load = async () => {
      let q = supabase.from("visits").select("*").order("start_date", { ascending: true });
      if (isSuper && congs.length > 0)
        q = q.in(
          "congregation_id",
          congs.map((c) => c.id),
        );
      else if (congregation) q = q.eq("congregation_id", congregation.id);
      const { data } = await q;
      setVisits(isSuper ? keepActiveVisits((data ?? []) as Visit[]) : ((data ?? []) as Visit[]));
    };
    load();
    const ch = supabase
      .channel(`v-all`)
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [congregation, isSuper, congs]);

  const openNew = () => {
    setEditId(null);
    const congId = congregation?.id ?? congs[0]?.id ?? "";
    // Mission 2: default start_date to the first Tuesday AFTER the last visit
    // across ALL congregations in the itinerary (not scoped to selected one).
    // Uses end_date when available, otherwise start_date. Fallback: today.
    const toIso = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${dd}`;
    };
    const tuesdayAfter = (base: Date) => {
      const d = new Date(base);
      // getDay(): 0=Sun..6=Sat — Tuesday = 2. Strictly after base.
      const diff = ((2 - d.getDay() + 7) % 7) || 7;
      d.setDate(d.getDate() + diff);
      return d;
    };
    const lastIso = visits.length
      ? visits.reduce((acc, v) => {
          const cand = v.end_date || v.start_date;
          return cand && cand > acc ? cand : acc;
        }, "")
      : "";
    const baseDate = lastIso ? new Date(lastIso + "T00:00:00") : new Date();
    const tue = tuesdayAfter(baseDate);
    const sun = new Date(tue);
    sun.setDate(sun.getDate() + 5);
    setForm({
      title: "Visita",
      start_date: toIso(tue),
      end_date: toIso(sun),
      congregation_id: congId,
      template_id: "",
      checklist_template_id: "",
      field_template_id: "",
      meeting_talk_template_id: "",
      elder_program_template_id: "",
      substitute_name: "",
      substitute_phone: "",
    substitute_email: "",
    });
    setOpen(true);
  };

  // Mission 5: ao abrir o diálogo "Nova visita", recalcula a próxima terça
  // com base no snapshot mais recente de `visits` (cobre exclusões e edições
  // que ocorreram após o último abrir).
  useEffect(() => {
    if (!open || editId) return;
    const toIso = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${dd}`;
    };
    const tuesdayAfter = (base: Date) => {
      const d = new Date(base);
      const diff = ((2 - d.getDay() + 7) % 7) || 7;
      d.setDate(d.getDate() + diff);
      return d;
    };
    const lastIso = visits.length
      ? visits.reduce((acc, v) => {
          const cand = v.end_date || v.start_date;
          return cand && cand > acc ? cand : acc;
        }, "")
      : "";
    const baseDate = lastIso ? new Date(lastIso + "T00:00:00") : new Date();
    const tue = tuesdayAfter(baseDate);
    const sun = new Date(tue);
    sun.setDate(sun.getDate() + 5);
    setForm((f) => ({ ...f, start_date: toIso(tue), end_date: toIso(sun) }));
  }, [open, editId, visits]);

  const openEdit = (v: Visit) => {
    setEditId(v.id);
    setForm({
      title: VISIT_TITLE_OPTIONS.includes(v.title as typeof VISIT_TITLE_OPTIONS[number])
        ? v.title
        : "Visita",
      start_date: v.start_date,
      end_date: v.end_date,
      congregation_id: v.congregation_id,
      template_id: "",
      checklist_template_id: "",
      field_template_id: "",
      meeting_talk_template_id: "",
      elder_program_template_id: "",
      substitute_name: v.substitute_name ?? "",
      substitute_phone: v.substitute_phone ?? "",
      substitute_email: v.substitute_email ?? "",
    });
    setOpen(true);
  };

  // Abre a visita no modo editar quando chega via ?edit=<id> (pop-up de lembrete).
  const search = Route.useSearch();
  const routeNav = Route.useNavigate();
  useEffect(() => {
    if (!search.edit || !isSuper) return;
    const v = visits.find((x) => x.id === search.edit);
    if (!v) return;
    openEdit(v);
    routeNav({ search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.edit, visits, isSuper]);

  const submit = async () => {
    if (submitting) return;
    if (!form.congregation_id) { toast.error("Selecione a congregação"); return; }
    if (!form.title || !form.start_date || !form.end_date) { toast.error("Preencha todos os campos"); return; }
    if (form.end_date < form.start_date) { toast.error("A data final não pode ser anterior à inicial"); return; }
    const isScs = form.title === "Visita SCS";
    if (isScs && !isValidEmail(form.substitute_email)) { toast.error("E-mail do JW Hub inválido"); return; }
    // Modelos e pacotes são opcionais: a visita pode ser criada sem nenhum.


    setSubmitting(true);
    try {
    const basePayload = {
      title: form.title,
      start_date: form.start_date,
      end_date: form.end_date,
      congregation_id: form.congregation_id,
      substitute_name: isScs ? (form.substitute_name.trim() || null) : null,
      substitute_phone: isScs ? (form.substitute_phone.trim() || null) : null,
      substitute_email: isScs ? (form.substitute_email.trim() || null) : null,
      ...(form.meeting_talk_template_id ? { meeting_talk_template_id: form.meeting_talk_template_id } : {}),
    };

    // TRAVA ANTI-DUPLICAÇÃO: se há editId, é UPDATE estrito. Jamais cai em INSERT.
    if (editId) {
      try {
        // Troca de data ou de modelos: primeiro o alerta com o que muda; só aplica depois da confirmação.
        const original = visits.find((v) => v.id === editId);
        const structural = !!original && (original.start_date !== form.start_date || original.end_date !== form.end_date
          || !!form.template_id || !!form.checklist_template_id || !!form.field_template_id || !!form.meeting_talk_template_id || !!form.elder_program_template_id);
        let payload: Partial<typeof basePayload> = basePayload;
        if (structural) {
          const outcome = typeof navigator !== "undefined" && navigator.onLine === false ? "failed" as const : await reviewVisitUpdate({
            visitId: editId, startDate: form.start_date, endDate: form.end_date,
            templates: {
              ...(form.template_id ? { program: form.template_id } : {}),
              ...(form.field_template_id ? { field_meeting: form.field_template_id } : {}),
              ...(form.meeting_talk_template_id ? { meeting_talk: form.meeting_talk_template_id } : {}),
              ...(form.checklist_template_id ? { checklist: form.checklist_template_id } : {}),
              ...(form.elder_program_template_id ? { elder_program: form.elder_program_template_id } : {}),
            },
          });
          if (outcome === "cancelled") return;
          if (outcome === "applied") forgetPendingVisitUpdates();
          if (outcome === "failed") {
            // Sem a conferência do que muda, data e modelos não são trocados; o restante é salvo.
            toast.warning(t("visitUpdate.needsInternet", { defaultValue: "Para trocar a data ou os modelos é preciso internet, porque o aplicativo mostra antes o que muda. As outras alterações foram salvas." }), { duration: 9000 });
            const { start_date: _s, end_date: _e, meeting_talk_template_id: _m, ...rest } = basePayload as typeof basePayload & { meeting_talk_template_id?: string };
            payload = rest;
          }
        }
        const res = await offlineUpdate("visits", payload, { id: editId });
        if (res.error) { toast.error(describeError(res.error)); return; }
        if (res.queued) {
          toast.success("Visita salva offline — sincronizará quando voltar a ficar online.");
        } else {
          toast.success("Visita atualizada");
        }
        setOpen(false);
      } catch (err) {
        console.warn("[visit:update] erro", err);
        toast.warning("Ligação instável. Os seus dados continuam guardados em segurança no dispositivo.");
      }
      return;
    }

    // INSERT (novo) — tenta online direto para conseguir o id e aplicar modelos.
    try {
      const { data, error } = await supabase
        .from("visits")
        .insert(basePayload)
        .select()
        .single();
      if (error || !data) {
        const fallback = await offlineInsert("visits", basePayload);
        if (fallback.error) { toast.error(describeError(error ?? fallback.error)); return; }
        toast.success("Visita salva offline — sincronizará quando voltar a ficar online.");
        setOpen(false);
        return;
      }
      if (form.template_id) {
        const r = await fnApply({ data: { visitId: data.id, templateId: form.template_id } });
        if (!r.ok) toast.error("Falha ao aplicar modelo: " + r.error);
      }
      if (form.checklist_template_id) {
        const r = await fnApplyChecklist({ data: { visitId: data.id, templateId: form.checklist_template_id } });
        if (!r.ok) toast.error("Falha ao aplicar modelo de checklist: " + r.error);
      }
      if (form.field_template_id) {
        const r = await fnApplyField({ data: { visitId: data.id, templateId: form.field_template_id } });
        if (!r.ok) toast.error("Falha ao aplicar modelo de reuniões de campo: " + r.error);
      }
      if (form.meeting_talk_template_id) {
        const r = await fnApplyMeetingTalk({ data: { visitId: data.id, templateId: form.meeting_talk_template_id } });
        if (!r.ok) toast.error("Falha ao aplicar modelo de reunião e discurso: " + r.error);
      }
      if (form.elder_program_template_id) {
        const r = await fnApplyElderProgram({ data: { visitId: data.id, templateId: form.elder_program_template_id } });
        if (!r.ok) toast.error("Falha ao aplicar modelo de programação dos anciãos: " + r.error);
      }
      toast.success("Visita criada");
      setOpen(false);
    } catch (err) {
      console.warn("[visit:insert] erro", err);
      toast.warning("Ligação instável. Tente novamente quando a rede voltar — nenhum dado foi perdido.");
    }
    } finally {
      setSubmitting(false);
    }
  };

  const onImportFile = async (f: File | undefined) => {
    if (importRef.current) importRef.current.value = "";
    if (!f) return;
    if (f.size > 2_000_000) { toast.error("Arquivo muito grande."); return; }
    try {
      const rows = parseItineraryFile(f.name, await f.text());
      if (!rows.length) { toast.error("Nenhuma semana encontrada no arquivo."); return; }
      let pk = loadPackages(user?.id);
      try { pk = await fetchPackages(user?.id); } catch { /* usa o cache */ }
      setImporting({ name: f.name, rows, packages: pk });
    } catch (e) { toast.error(describeError(e, "Não foi possível ler o arquivo.")); }
  };

  /** Cria uma visita importada pelo mesmo caminho do formulário e aplica o pacote escolhido. */
  const createImportedVisit = async (payload: { title: string; start_date: string; end_date: string; congregation_id: string }, pkg: VisitPackage | null) => {
    const { data, error } = await supabase.from("visits").insert({
      ...payload, substitute_name: null, substitute_phone: null, substitute_email: null,
      ...(pkg?.meeting_talk_template_id ? { meeting_talk_template_id: pkg.meeting_talk_template_id } : {}),
    }).select().single();
    if (error || !data) return false;
    if (pkg) {
      const id = data.id;
      if (pkg.template_id) await fnApply({ data: { visitId: id, templateId: pkg.template_id } }).catch(() => null);
      if (pkg.checklist_template_id) await fnApplyChecklist({ data: { visitId: id, templateId: pkg.checklist_template_id } }).catch(() => null);
      if (pkg.field_template_id) await fnApplyField({ data: { visitId: id, templateId: pkg.field_template_id } }).catch(() => null);
      if (pkg.meeting_talk_template_id) await fnApplyMeetingTalk({ data: { visitId: id, templateId: pkg.meeting_talk_template_id } }).catch(() => null);
      if (pkg.elder_program_template_id) await fnApplyElderProgram({ data: { visitId: id, templateId: pkg.elder_program_template_id } }).catch(() => null);
    }
    return true;
  };

  const removeById = async (id: string) => {
    try {
      const res = await offlineDelete("visits", { id });
      if (res.error) { toast.error(describeError(res.error)); return; }
      if (res.queued) toast.success("Exclusão guardada offline — sincronizará quando voltar a ficar online.");
      else toast.success("Visita excluída");
      if (editId === id) setOpen(false);
    } catch (err) {
      console.warn("[visit:delete] erro", err);
      toast.warning("Ligação instável. Os seus dados continuam guardados em segurança no dispositivo.");
    }
  };

  const copyCode = () => {
    if (!congregation) return;
    navigator.clipboard.writeText(congregation.invite_code);
    toast.success("Código copiado");
  };

  return (
    <div className="space-y-5">
      <CircuitHeader />
      {isSuper ? <ScreenGuide id="itinerary" /> : null}
      {!isSuper && <h1 className="sr-only text-2xl md:text-3xl font-bold">{t("itinerary.title")}</h1>}

      <Card hidden={isSuper}>
        <CardContent className="p-5">
          {isSuper ? (
            <>
              <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                {t("itinerary.circuit")}
              </div>
              <div className="text-lg font-semibold mt-1">
                {circuitName ?? t("itinerary.notSet")}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {t("itinerary.circuitHint")}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                {t("itinerary.yourCongregation")}
              </div>
              <div className="text-lg font-semibold mt-1">{congregation?.name ?? "—"}</div>
              <div className="text-xs text-muted-foreground mt-1">{t("itinerary.youAreElder")}</div>
            </>
          )}
        </CardContent>
      </Card>

      {isSuper && congregation && (
        <Card data-guide="itin-code">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <KeyRound className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
                  {t("itinerary.inviteCode")}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-2xl font-bold font-mono tracking-widest text-primary">
                    {congregation.invite_code}
                  </code>
                  <Button size="sm" variant="outline" onClick={copyCode}>
                    {t("common.copy")}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {t("itinerary.inviteHint")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {isSuper && <ItineraryWeeks key={weeksKey} visits={visits} />}
      {importing && user && (
        <ImportItineraryDialog fileName={importing.name} rows={importing.rows} congs={congs} visits={visits}
          packages={importing.packages} userId={user.id} onClose={() => setImporting(null)}
          onCreateVisit={createImportedVisit} onDone={() => { setImporting(null); setWeeksKey((k) => k + 1); }} />
      )}

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="h-4 w-4" /> {t("itinerary.visits")}
        </h2>
        {isSuper && (
          <div className="flex items-center gap-2">
          <input ref={importRef} type="file" accept=".ics,.csv,text/calendar,text/csv" className="hidden" onChange={(e) => onImportFile(e.target.files?.[0])} />
          <Button variant="outline" onClick={() => setExportOpen(true)} aria-label="Exportar itinerário">
            <Share2 className="h-4 w-4 mr-1" />Exportar
          </Button>
          <ItineraryExportSheet open={exportOpen} onOpenChange={setExportOpen} visits={visits} congs={congs}
            circuit={circuitName} superintendent={(profile as { full_name?: string | null } | null)?.full_name} />
          <Dialog open={open} onOpenChange={setOpen}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button data-guide="itin-add">
                  <Plus className="h-4 w-4 mr-1" />
                  {t("itinerary.newVisit")}
                  <ChevronDown className="h-4 w-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => openNew()}><Plus className="h-4 w-4 mr-2" />Criar nova</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => importRef.current?.click()}><Upload className="h-4 w-4 mr-2" />Importar de arquivo</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DialogContent className="max-w-md max-h-[90dvh] flex flex-col gap-3">
              <DialogHeader className="shrink-0">
                <DialogTitle className="flex items-center gap-2">
                  {editId ? t("itinerary.editVisit") : t("itinerary.newVisit")}
                  <SavingIndicator saving={submitting} />
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 flex-1 min-h-0 overflow-y-auto -mx-6 px-6 pb-1">
                <div>
                  <Label>{t("itinerary.congregation")}</Label>
                  <Select
                    value={form.congregation_id}
                    onValueChange={(v) => setForm({ ...form, congregation_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder={t("itinerary.selectPlaceholder")}/>
                    </SelectTrigger>
                    <SelectContent>
                      {congs.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {congs.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Cadastre uma congregação antes de criar a visita.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Tipo de visita</Label>
                  <Select
                    value={form.title}
                    onValueChange={(v) => setForm({ ...form, title: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {VISIT_TITLE_OPTIONS.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {form.title === "Visita SCS" && (
                  <div className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-primary/40 bg-primary/5 p-3">
                    <div className="text-xs font-medium text-primary">
                      Substituto do Superintendente
                    </div>
                    <div>
                      <Label>Nome do Substituto</Label>
                      <Input
                        className="mt-1"
                        value={form.substitute_name}
                        onChange={(e) => setForm({ ...form, substitute_name: e.target.value })}
                        placeholder="Nome completo"
                      />
                    </div>
                    <div>
                      <Label>Telefone do Substituto</Label>
                      <Input
                        type="tel"
                        inputMode="tel"
                        className="mt-1"
                        value={form.substitute_phone}
                        onChange={(e) => setForm({ ...form, substitute_phone: sanitizeIntlPhone(e.target.value) })}
                        placeholder="+55 11 91234-5678"
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">Qualquer formato de número</p>
                    </div>
                    <div>
                      <Label>E-mail do JW Hub (opcional)</Label>
                      <Input
                        type="email"
                        inputMode="email"
                        autoCapitalize="none"
                        className="mt-1"
                        value={form.substitute_email}
                        onChange={(e) => setForm({ ...form, substitute_email: e.target.value })}
                        placeholder="nome@jwhub.org"
                      />
                      {!isValidEmail(form.substitute_email) && (
                        <p className="mt-1 text-[11px] text-destructive">E-mail inválido</p>
                      )}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Início (terça)</Label>
                    <Input
                      type="date"
                      className="mt-1"
                      value={form.start_date}
                      onChange={(e) => {
                        const start = e.target.value;
                        // Mission 1: auto-snap end_date to Sunday (start + 5 days)
                        let end = "";
                        if (start) {
                          const d = new Date(start + "T00:00:00");
                          d.setDate(d.getDate() + 5);
                          const y = d.getFullYear();
                          const m = String(d.getMonth() + 1).padStart(2, "0");
                          const dd = String(d.getDate()).padStart(2, "0");
                          end = `${y}-${m}-${dd}`;
                        }
                        setForm((f) => ({ ...f, start_date: start, end_date: end || f.end_date }));
                      }}
                    />
                  </div>
                  <div>
                    <Label>Fim (domingo)</Label>
                    <Input
                      type="date"
                      className="mt-1"
                      min={form.start_date || undefined}
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    />
                  </div>
                </div>
                {form.title !== "Visita SCS" && (
                <>

                {packages.length > 0 && (
                  <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
                    <Label>Pacote da visita</Label>
                    <Select
                      value=""
                      onValueChange={(id) => {
                        const pkg = packages.find((p) => p.id === id);
                        if (!pkg) return;
                        const available = {
                          template_id: tpls.map((x) => x.id),
                          checklist_template_id: checklistTpls.map((x) => x.id),
                          field_template_id: fieldTpls.map((x) => x.id),
                          meeting_talk_template_id: meetingTalkTpls.map((x) => x.id),
                          elder_program_template_id: elderProgramTpls.map((x) => x.id),
                        };
                        setForm((f) => ({ ...f, ...packageToForm(pkg, available) }));
                        const miss = missingFields(pkg, available).length;
                        if (miss) toast.warning(`${miss} modelo(s) do pacote não existem mais; escolha abaixo.`);
                        else toast.success(`Pacote "${pkg.name}" aplicado.`);
                      }}
                    >
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Escolher pacote…" /></SelectTrigger>
                      <SelectContent>{packages.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground mt-1">Preenche os 5 modelos abaixo; você ainda pode trocar cada um.</p>
                  </div>
                )}

                <div className="rounded-2xl border bg-card">
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium"
                    aria-expanded={tplSectionOpen}
                    onClick={() => setTplOpen((o) => !o)}
                  >
                    <span>Modelos da visita</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {tplChosen} de 5 escolhidos{tplMissing ? "" : " ✓"}
                      <ChevronDown className={`h-4 w-4 transition-transform ${tplSectionOpen ? "rotate-180" : ""}`} />
                    </span>
                  </button>
                  <div hidden={!tplSectionOpen} className="space-y-3 px-3 pb-3">
                <div>
                  <Label>Modelo de Programação *</Label>
                  <Select
                    value={form.template_id || ""}
                    onValueChange={(v) => setForm({ ...form, template_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {tpls.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {tpls.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Crie um modelo em "Modelos" para aplicá-lo aqui.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Modelo de Checklist *</Label>
                  <Select
                    value={form.checklist_template_id || ""}
                    onValueChange={(v) => setForm({ ...form, checklist_template_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {checklistTpls.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {checklistTpls.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Crie um modelo em "Modelos de Checklist" para aplicá-lo aqui.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Modelo de Reuniões de Campo *</Label>
                  <Select
                    value={form.field_template_id || ""}
                    onValueChange={(v) => setForm({ ...form, field_template_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {fieldTpls.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldTpls.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Crie um modelo em "Modelo Reuniões de Campo" para aplicá-lo aqui.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Modelo de Reunião e Discurso *</Label>
                  <Select
                    value={form.meeting_talk_template_id || ""}
                    onValueChange={(v) => setForm({ ...form, meeting_talk_template_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {meetingTalkTpls.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {meetingTalkTpls.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Crie um modelo em "Modelos de Reunião e Discurso" para aplicá-lo aqui.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Modelo Programação Anciãos</Label>
                  <Select
                    value={form.elder_program_template_id || ""}
                    onValueChange={(v) => setForm({ ...form, elder_program_template_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione… (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {elderProgramTpls.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {elderProgramTpls.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Crie um modelo em "Modelo Programação Anciãos" para aplicá-lo aqui.
                    </p>
                  )}
                </div>
                  </div>
                </div>
                </>
                )}
              </div>
              <div className="shrink-0 border-t pt-3 pb-safe">
                {editId ? (
                  <div className="flex flex-col gap-2 pt-1">
                    <Button className="w-full" onClick={submit} disabled={submitting}>
                      {submitting ? "Atualizando..." : "Atualizar"}
                    </Button>
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={() => {
                        if (!editId) return;
                        setGuardFromEdit(true);
                        setGuardForId(editId);
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Excluir esta visita
                    </Button>
                    <Button variant="ghost" className="w-full" onClick={() => setOpen(false)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <Button className="w-full" onClick={submit} disabled={submitting}>
                    {submitting ? "Agendando visita..." : "Criar"}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {visits.length === 0 && otherMarks.length === 0 && (
          <Card>
            <CardContent className="p-4 text-sm text-muted-foreground">
              Nenhuma visita cadastrada.
            </CardContent>
          </Card>
        )}
        {(() => {
          // Group visits by month (start_date), preserving the already-ASC order
          type Group = { key: string; label: string; items: Visit[]; marks: OtherCircuitMark[] };
          const groups: Group[] = [];
          const byKey = new Map<string, Group>();
          const groupOf = (iso: string) => {
            const d = parseISO(iso);
            const key = format(d, "yyyy-MM");
            let g = byKey.get(key);
            if (!g) {
              const label = format(d, "MMMM 'de' yyyy", { locale: ptBR });
              g = { key, label: label.charAt(0).toUpperCase() + label.slice(1), items: [], marks: [] };
              byKey.set(key, g);
              groups.push(g);
            }
            return g;
          };
          for (const v of visits) groupOf(v.start_date).items.push(v);
          // Semanas ocupadas nos outros circuitos entram só como aviso.
          for (const m of otherMarks) groupOf(m.start).marks.push(m);
          groups.sort((a, b) => a.key.localeCompare(b.key));
          return groups.map((g) => { const gOpen = isMonthOpen(visitMonthsOpen, g.key, currentMonthKey()); return (
            <section key={g.key} className="space-y-2">
              <button type="button" aria-expanded={gOpen} onClick={() => setVisitMonthOpen(g.key, !gOpen)} className="flex w-full items-center gap-3 px-1 text-left">
                <ChevronDown className={`h-4 w-4 shrink-0 text-primary transition-transform ${gOpen ? "" : "-rotate-90"}`} />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
                  {g.label}
                </h3>
                <div className="h-px flex-1 bg-gradient-to-r from-primary/40 via-border to-transparent" />
                <span className="text-[11px] text-muted-foreground font-medium">
                  {g.items.length} {g.items.length === 1 ? "visita" : "visitas"}
                </span>
              </button>
              <div className="space-y-2" hidden={!gOpen}>
                {g.marks.map((m, i) => (
                  <button key={`${m.circuitId}-${m.start}-${i}`} type="button"
                    onClick={() => { chooseCircuit(m.circuitId); toast.success(t("account.circuits.switched", { name: m.circuitName || t("account.circuits.unnamed") })); }}
                    title={t("account.circuits.switchTo", { name: m.circuitName || t("account.circuits.unnamed") })}
                    className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-left text-xs text-muted-foreground">
                    <Flag className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="min-w-0 truncate">
                      <span className="font-semibold text-foreground">{m.circuitName || t("account.circuits.otherCircuit")}</span>
                      {" · "}{format(parseISO(m.start), "d MMM", { locale: ptBR })} – {format(parseISO(m.end), "d MMM", { locale: ptBR })}
                      {m.label ? ` · ${m.label}` : ""}
                    </span>
                  </button>
                ))}
                {g.items.map((v) => {
                  const cong = congs.find((c) => c.id === v.congregation_id);
                  return (
                    <Card key={v.id} className="shadow-card">
                      <CardContent className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <Building2 className="h-4 w-4 text-primary shrink-0" />
                            <div className="text-lg md:text-xl font-bold truncate">
                              {cong?.name ?? "—"}
                            </div>
                          </div>
                          <div className="text-base font-semibold text-foreground mt-1">
                            {format(parseISO(v.start_date), "d MMM", { locale: ptBR })} –{" "}
                            {format(parseISO(v.end_date), "d MMM yyyy", { locale: ptBR })}
                          </div>
                          <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium mt-1 truncate">
                            {v.title}
                          </div>
                          {isSuper && !hasAnyTemplate(v) && !isSubstituteVisit(v) && (
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                              <AlertTriangle className="h-3 w-3" /> {t("visitReminder.badge")}
                            </div>
                          )}
                          {v.title === "Visita SCS" && (v.substitute_name || v.substitute_phone || v.substitute_email) && (
                            <div
                              className="mt-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2"
                              aria-readonly="true"
                            >
                              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                                <UserCheck className="h-3 w-3" />
                                Substituto do Superintendente
                              </div>
                              {v.substitute_name && (
                                <div className="mt-1 text-sm font-semibold text-foreground break-words">
                                  {v.substitute_name}
                                </div>
                              )}
                              {v.substitute_phone && (
                                isSuper ? (
                                  <a
                                    href={telHref(v.substitute_phone)}
                                    className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                                  >
                                    <Phone className="h-3 w-3" />
                                    {v.substitute_phone}
                                  </a>
                                ) : (
                                  <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-foreground/80">
                                    <Phone className="h-3 w-3" />
                                    <span aria-readonly="true">{v.substitute_phone}</span>
                                  </div>
                                )
                              )}
                              {v.substitute_email && (
                                <a href={`mailto:${v.substitute_email}`} className="mt-0.5 flex items-center gap-1 text-sm font-medium text-primary hover:underline break-all">
                                  ✉ {v.substitute_email}
                                </a>
                              )}
                            </div>
                          )}
                          {isSuper && <VisitUpdateChip visitId={v.id} pending={pendingUpdates} className="mt-2" />}
                        </div>
                        {isSuper && (
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" onClick={() => openEdit(v)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setGuardFromEdit(false);
                                setGuardForId(v.id);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ); });
        })()}
      </div>

      {guardForId && (
        <VisitDeletionGuardDialog
          visitId={guardForId}
          visitTitle={visits.find((v) => v.id === guardForId)?.title ?? "esta visita"}
          hideTrigger
          open={!!guardForId}
          onOpenChange={(o) => {
            if (!o) {
              setGuardForId(null);
              setGuardFromEdit(false);
            }
          }}
          onFinished={() => {
            if (guardFromEdit) setOpen(false);
            setGuardForId(null);
            setGuardFromEdit(false);
          }}
        />
      )}

      <AppAboutCard />

      <div className="pt-2 pb-4 text-center">
        <Link
          to="/politica-privacidade"
          className="text-[12px] text-muted-foreground hover:text-primary transition-colors"
        >
          {t("privacy.link")}
        </Link>
      </div>
    </div>
  );
}
