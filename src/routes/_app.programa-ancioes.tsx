import { MissingBadge } from "@/components/templates/TemplateChrome";
import { appConfirm } from "@/components/ui/app-dialogs";
import { VisitProgramTabs } from "@/components/visit-week/VisitProgramTabs";
import { ChecklistPanel } from "@/components/visit-week/ChecklistPanel";
import { slotDay, slotDays } from "@/lib/slot-day";
import { slotState, nextEventWithoutSlot, pickElderSlot, NO_SLOT, visitSlotOptions, slotTaken } from "@/lib/pastoral-slots";
import { PastoralSlotEditor } from "@/components/elder-program/PastoralSlotEditor";
import { useQueryClient } from "@tanstack/react-query";
import { getRow, patchMirrorRow } from "@/lib/local-db";
import { useVisitAccess } from "@/hooks/use-visit-access";
import { AskField, VisitAccessProvider } from "@/components/visit-week/AskField";
import { createFileRoute } from "@tanstack/react-router";
import { readFnWithMirrorSafe } from "@/lib/local-first";
import { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { CollapseProvider, CollapseBody, CollapseItem, CollapseAllButton, CollapseIdToggle } from "@/components/ui/collapsible-blocks";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { listElderProgramForVisit, type ElderVisitEventDTO } from "@/lib/elder-program.functions";
import { listActions, runOrQueue, subscribeActions } from "@/lib/action-queue";
import { blankProgramRow, newActionId, overlayProgram, programScope, queuedOk } from "@/lib/visit-week-pending";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Plus, Trash2, Loader2, FileDown, CalendarPlus, StickyNote, Check, Hourglass } from "lucide-react";
import { ElderExecutiveReportDialog } from "@/components/elder-program/ElderExecutiveReportDialog";
import { TemplateExtraBlock } from "@/components/meetings/TemplateExtraBlock";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ProgramDispatchSheet } from "@/components/elder-program/ProgramDispatchSheet";
import { loadDispatched, saveDispatched } from "@/lib/pastoral-dispatch";
import { ElderTabPasswordCard } from "@/components/elder-program/ElderTabPasswordCard";
import { SupervisorEditToggle } from "@/components/SupervisorEditToggle";

export const Route = createFileRoute("/_app/programa-ancioes")({
  head: () => ({ meta: [
    { title: "Pastoreios e recomendações | Visita SC" },
    { name: "description", content: "Organize os pastoreios, dias e horários, encorajamento e recomendações da semana da visita." },
    { property: "og:title", content: "Pastoreios e recomendações | Visita SC" },
    { property: "og:description", content: "Programa de pastoreios e recomendações da semana da visita." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  validateSearch: (s: Record<string, unknown>): { tab?: ElderTab } => {
    const v = s.tab;
    return typeof v === "string" && (ELDER_TABS as string[]).includes(v) ? { tab: v as ElderTab } : {};
  },
  component: Page,
});

type ElderTab = "questions" | "pastoral" | "encouragement" | "recommendations" | "local";
const ELDER_TABS: ElderTab[] = ["questions", "pastoral", "encouragement", "recommendations", "local"];
const ELDER_TAB_LABELS: Record<ElderTab, string> = {
  questions: "Perguntas do SC", pastoral: "Pastoreio", encouragement: "Encorajamento",
  recommendations: "Recomendações", local: "Assuntos locais",
};
const ELDER_TAB_PREF = "visita-sc:elder-tab";

type Section = "pastoral" | "encouragement" | "recommendations" | "local";

const SECTION_TITLES: Record<Section, string> = {
  pastoral: "Pastoreio",
  encouragement: "Inativos, doentes e privilégios especiais",
  recommendations: "Anciãos e servos ministeriais, incluindo cancelamentos",
  local: "Definidos pelo corpo de anciãos",
};

const SECTIONS: Section[] = ["pastoral", "encouragement", "recommendations", "local"];

const ENC_CATEGORY_OPTIONS: Array<{ value: NonNullable<ElderVisitEventDTO["category"]>; label: string }> = [
  { value: "inactive", label: "Inativo" },
  { value: "sick", label: "Doente" },
  { value: "special_privileges", label: "Privilégios Especiais" },
];

const REC_PURPOSE_OPTIONS: Array<{ value: NonNullable<ElderVisitEventDTO["purpose"]>; label: string }> = [
  { value: "ministerial_servant", label: "Servo Ministerial" },
  { value: "elder", label: "Ancião" },
  { value: "redesignation", label: "Redesignação" },
  { value: "removal", label: "Remoção" },
  { value: "cca_change", label: "Mudança de CCA" },
];

function Page() {
  const { t } = useTranslation();
  const { canEdit: canEditAuth, role } = useAuth();
  const isSuper = role === "superintendent";
  const [editEnabled, setEditEnabled] = useState(false);
  const canEdit = isSuper ? editEnabled : canEditAuth;
  const { visit, loading: visitLoading } = useActiveVisit();
  const access = useVisitAccess(visit?.id);
  const fnLoad = useServerFn(listElderProgramForVisit);
  // Gravações passam pela fila de ações do aparelho: com a nuvem fora ficam
  // guardadas aqui e sobem sozinhas depois.
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  const { user } = useAuth();
  const queryClient = useQueryClient();
  // Envio ao Cronograma / Notas Privadas: fica nesta tela (folha + aviso).
  const [dispatchOpen, setDispatchOpen] = useState<{ events: ElderVisitEventDTO[]; batch: boolean } | null>(null);
  const [dispatchedIds, setDispatchedIds] = useState<Set<string>>(new Set());
  useEffect(() => { if (visit) setDispatchedIds(loadDispatched(visit.id)); }, [visit?.id]);
  const markDispatched = (keys: string[]) => {
    if (!visit || keys.length === 0) return;
    setDispatchedIds((s) => { const n = new Set(s); keys.forEach((k) => n.add(k)); saveDispatched(visit.id, n); return n; });
  };
  const openDispatch = (events: ElderVisitEventDTO[], batch: boolean) => {
    if (!isSuper) { toast.error("Acesso restrito: apenas o superintendente."); return; }
    setDispatchOpen({ events, batch });
  };

  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<Record<Section, string>>({
    pastoral: "", encouragement: "", recommendations: "", local: "",
  });
  const [slots, setSlots] = useState<string[]>([]);
  const [pastoral, setPastoral] = useState<ElderVisitEventDTO[]>([]);
  const [encouragement, setEncouragement] = useState<ElderVisitEventDTO[]>([]);
  const [recommendations, setRecommendations] = useState<ElderVisitEventDTO[]>([]);
  const [local, setLocal] = useState<ElderVisitEventDTO[]>([]);
  const [reportOpen, setReportOpen] = useState(false);

  const reload = useCallback(async () => {
    if (!visit) return;
    setLoading(true);
    const cached = await readFnWithMirrorSafe(`elder-program:${visit.id}`, () => fnLoad({ data: { visitId: visit.id } }));
    const r = cached.data;
    setLoading(false);
    if (!r) { toast.error("Erro"); return; }
    if (!r.ok) { toast.error(r.error ?? "Erro"); return; }
    // O que aparece = cópia do aparelho + mudanças ainda guardadas na fila.
    const shown = overlayProgram(
      { slots: r.slots.map((s) => s.label), pastoral: r.pastoral, encouragement: r.encouragement, recommendations: r.recommendations, local: r.local },
      listActions(programScope(visit.id)),
    );
    setSections(r.sections);
    setSlots(shown.lists.slots);
    setPastoral(shown.lists.pastoral);
    setEncouragement(shown.lists.encouragement);
    setRecommendations(shown.lists.recommendations);
    setLocal(shown.lists.local);
    setPendingIds(shown.pendingIds);
  }, [visit, fnLoad]);

  useEffect(() => { reload(); }, [reload]);

  // A fila mudou (subiu ou recebeu algo): atualiza as marcas "guardado neste
  // aparelho"; quando esvazia, relê para trazer o que ficou no servidor.
  useEffect(() => {
    if (!visit) return;
    let had = listActions(programScope(visit.id)).length;
    return subscribeActions(() => {
      const now = listActions(programScope(visit.id));
      const ids = new Set<string>();
      for (const a of now) { const id = (a.data as { id?: string } | null)?.id; if (id && a.action !== "program.delete") ids.add(id); }
      setPendingIds(ids);
      if (had > 0 && now.length === 0) void reload();
      had = now.length;
    });
  }, [visit, reload]);

  const search = Route.useSearch();
  const [tab, setTab] = useState<ElderTab>(search.tab ?? "pastoral");
  useEffect(() => {
    if (search.tab) { setTab(search.tab); return; }
    try { const v = localStorage.getItem(ELDER_TAB_PREF) as ElderTab | null; if (v && ELDER_TABS.includes(v)) setTab(v); } catch { /* ignore */ }
  }, [search.tab]);
  const pickTab = (k: ElderTab) => { setTab(k); try { localStorage.setItem(ELDER_TAB_PREF, k); } catch { /* ignore */ } };
  const pastoralDays = slotDays(pastoral.map((p) => p.slot_label));
  const [pDay, setPDay] = useState<string>("__all__");
  useEffect(() => { if (pDay !== "__all__" && !pastoralDays.includes(pDay)) setPDay("__all__"); }, [pastoralDays.join(","), pDay]);

  const availableSlots = visitSlotOptions(slots, pastoral);
  const elderUsed = availableSlots.filter((s) => pastoral.some((p) => p.slot_label === s));
  const unslotted = pastoral.filter((p) => !p.slot_label || !availableSlots.includes(p.slot_label));
  const [elderSlotRaw, setElderSlot] = useState<string | null>(null);
  const elderSlot = pickElderSlot(elderUsed, elderSlotRaw, unslotted.length > 0);

  if (visitLoading) return <LoadingPanel />;
  if (!visit) {
    return <Card><CardContent className="p-6 text-sm text-muted-foreground">Nenhuma visita ativa.</CardContent></Card>;
  }

  const listFor = (s: Section) => (
    s === "pastoral" ? pastoral :
    s === "encouragement" ? encouragement :
    s === "recommendations" ? recommendations : local
  );
  const setListFor = (s: Section, v: ElderVisitEventDTO[]) => {
    if (s === "pastoral") setPastoral(v);
    else if (s === "encouragement") setEncouragement(v);
    else if (s === "recommendations") setRecommendations(v);
    else setLocal(v);
  };

  const queueOpts = { area: "program" as const, scope: programScope(visit.id) };

  const saveField = async (ev: ElderVisitEventDTO, patch: Partial<ElderVisitEventDTO>) => {
    // Update local imediato; persiste no servidor.
    const list = listFor(ev.section);
    setListFor(ev.section, list.map((x) => (x.id === ev.id ? { ...x, ...patch } : x)));
    const allowed = [
      "sort_order", "slot_label", "companion", "family_name", "address",
      "family_members", "spiritual_info", "category", "person_name", "contact",
      "health_info", "purpose", "full_name", "field_group", "info",
      "suggested_by", "subject", "sources",
    ] as const;
    const cleanPatch: Record<string, unknown> = {};
    for (const k of allowed) if (k in patch) cleanPatch[k] = (patch as Record<string, unknown>)[k];
    const r = await runOrQueue("program.update", { id: ev.id, visitId: visit.id, section: ev.section, patch: cleanPatch }, { ...queueOpts, coalesceKey: `program:update:${visit.id}:${ev.id}`, queuedResult: queuedOk() });
    if (!r.ok) toast.error(r.error);
  };

  const savePastoralSlot = async (ev: ElderVisitEventDTO, label: string): Promise<boolean> => {
    if (!isSuper || !canEdit || ev.visit_id !== visit.id) return false;
    try {
      const r = await runOrQueue("program.update", { id: ev.id, visitId: visit.id, section: "pastoral", patch: { slot_label: label } }, { ...queueOpts, coalesceKey: `program:update:${visit.id}:${ev.id}`, queuedResult: queuedOk() });
      if (!r.ok) { toast.error(t("elderProgram.slotSaveFailed")); return false; }
      setPastoral((rows) => rows.map((row) => row.id === ev.id ? { ...row, slot_label: label } : row));
      try {
        await patchMirrorRow("elder_pastoral_visits", ev.id, { slot_label: label });
        const key = `elder-program:${visit.id}`;
        const cached = await getRow<{ id: string; payload: { pastoral: ElderVisitEventDTO[] } }>("__fn_cache__", key);
        if (cached?.payload?.pastoral) await patchMirrorRow("__fn_cache__", key, {
          payload: { ...cached.payload, pastoral: cached.payload.pastoral.map((row) => row.id === ev.id ? { ...row, slot_label: label } : row) },
        });
      } catch (error) { console.warn("[pastoreio] Falha ao atualizar cópia local", error); }
      await queryClient.invalidateQueries({ queryKey: ["elder_pastoral_visits"] });
      toast.success(t("elderProgram.slotSaved"));
      return true;
    } catch (error) {
      console.error("[pastoreio] Falha ao salvar dia/horário", error);
      toast.error(t("elderProgram.slotSaveFailed"));
      return false;
    }
  };

  const addRecommendation = async () => {
    const id = newActionId();
    const blank = blankProgramRow("recommendations", visit.id, id, (recommendations[recommendations.length - 1]?.sort_order ?? -1) + 1);
    const r = await runOrQueue("program.createRecommendation", { visitId: visit.id, id }, { ...queueOpts, queuedResult: queuedOk({ row: blank as ElderVisitEventDTO | null }) });
    if (!r.ok || !r.row) { toast.error(r.error ?? "Erro"); return; }
    setRecommendations([...recommendations, r.row]);
  };

  const addLocalMatter = async () => {
    const id = newActionId();
    const blank = blankProgramRow("local", visit.id, id, (local[local.length - 1]?.sort_order ?? -1) + 1);
    const r = await runOrQueue("program.createLocal", { visitId: visit.id, id }, { ...queueOpts, queuedResult: queuedOk({ row: blank as ElderVisitEventDTO | null }) });
    if (!r.ok || !r.row) { toast.error(r.error ?? "Erro"); return; }
    setListFor("local", [...listFor("local"), r.row]);
  };

  const addPastoral = async () => {
    const id = newActionId();
    const blank = blankProgramRow("pastoral", visit.id, id, (pastoral[pastoral.length - 1]?.sort_order ?? -1) + 1);
    const r = await runOrQueue("program.createPastoral", { visitId: visit.id, id }, { ...queueOpts, queuedResult: queuedOk({ row: blank as ElderVisitEventDTO | null }) });
    if (!r.ok || !r.row) { toast.error(r.error ?? "Erro"); return; }
    const row = r.row;
    setPastoral((rows) => [...rows, row]);
    setPDay("__all__");
    toast.success("Pastoreio adicionado");
  };

  const addSlot = async (label: string): Promise<boolean> => {
    if (slots.includes(label)) { toast.success("Este horário já está na lista"); return true; }
    const r = await runOrQueue("program.addSlot", { visitId: visit.id, label }, { ...queueOpts, queuedResult: queuedOk() });
    if (!r.ok) { toast.error(r.error ?? "Erro"); return false; }
    setSlots((s) => [...s, label]);
    toast.success("Horário adicionado");
    return true;
  };

  const deleteEvent = async (ev: ElderVisitEventDTO) => {
    if (!await appConfirm("Excluir este card?")) return;
    const r = await runOrQueue("program.delete", { id: ev.id, visitId: visit.id, section: ev.section }, { ...queueOpts, queuedResult: queuedOk() });
    if (!r.ok) { toast.error(r.error); return; }
    setListFor(ev.section, listFor(ev.section).filter((x) => x.id !== ev.id));
  };

  // Abas desligadas em "Recursos da semana da visita" somem (nada é apagado).
  const shownTabs = ELDER_TABS.filter((k) => access.on(k === "questions" ? "checklist" : k));
  const shown: ElderTab = shownTabs.includes(tab) ? tab : (shownTabs[0] ?? tab);

  return (
    <VisitAccessProvider visitId={visit.id}>
    <div className="space-y-5 max-w-full overflow-x-hidden">
      <VisitProgramTabs />
      <div>
        <h1 className="sr-only text-2xl md:text-3xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> Corpo de Anciãos
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Insira as informações referentes a pastoreio, encorajamento, recomendações, assuntos locais e responda as perguntas adicionais do superintendente de circuito.
        </p>
        <div className="mt-2">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => setReportOpen(true)} aria-label="Relatório executivo" title="Relatório executivo">
            <FileDown className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {isSuper && <SupervisorEditToggle enabled={editEnabled} onChange={setEditEnabled} />}

      {loading ? <LoadingPanel /> : (
        <CollapseProvider scope="elder-program" visitId={visit.id}>
          <div className="flex justify-end">
            <CollapseAllButton ids={[...SECTIONS.map((s) => `sec:${s}`), ...SECTIONS.flatMap((s) => listFor(s).map((e) => `ev:${e.id}`))]} />
          </div>
          {!isSuper && (
            <ElderTabPasswordCard congregationId={visit.congregation_id} />
          )}
          <div role="tablist" className="flex flex-wrap gap-1.5">
            {shownTabs.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={shown === k} onClick={() => pickTab(k)}
                className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors",
                  shown === k ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:bg-muted")}>
                {ELDER_TAB_LABELS[k]}
              </button>
            ))}
          </div>
          {access.on("checklist") && <div className={shown === "questions" ? "" : "hidden"}><ChecklistPanel /></div>}
          {SECTIONS.filter((x) => access.on(x)).map((section) => {
            const events = section === "pastoral" && pDay !== "__all__"
              ? listFor(section).filter((e) => slotDay(e.slot_label) === pDay)
              : listFor(section);
            const canAddManual = (section === "recommendations" || section === "local") && canEdit;
            return (
              <Card key={section} className={shown === section ? "" : "hidden"}>
                <CardContent className="p-4 space-y-4">
                  {section === "pastoral" && !isSuper && availableSlots.length > 0 && (() => {
                    const st = slotState(availableSlots, pastoral);
                    return (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Escolha os dias para pastoreio</p>
                        <div className="flex flex-wrap gap-1.5">
                          {availableSlots.map((s) => {
                            const on = st.used.includes(s);
                            const off = !on && (st.full || !canEdit);
                            return (
                              <button key={s} type="button" disabled={off} aria-pressed={on}
                                onClick={() => {
                                  if (on) { setElderSlot(s); return; }
                                  const ev = nextEventWithoutSlot(availableSlots, pastoral);
                                  if (ev) { saveField(ev, { slot_label: s }); setElderSlot(s); }
                                }}
                                className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                                  on && elderSlot === s ? "bg-primary text-primary-foreground border-primary"
                                    : on ? "bg-secondary text-secondary-foreground border-primary" : "bg-background text-foreground border-border hover:bg-muted",
                                  off && "opacity-40 cursor-not-allowed hover:bg-background")}>
                                {s}{on && " ✓"}
                              </button>
                            );
                          })}
                          {unslotted.length > 0 && (
                            <button type="button" aria-pressed={elderSlot === NO_SLOT} onClick={() => setElderSlot(NO_SLOT)}
                              className={cn("rounded-full border border-dashed px-3 py-1.5 text-xs font-medium transition-colors",
                                elderSlot === NO_SLOT ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:bg-muted")}>
                              Sem dia ({unslotted.length})
                            </button>
                          )}
                        </div>
                        <p className="rounded-lg bg-muted px-3 py-2 text-[11px] text-muted-foreground">
                          {st.total === 0
                            ? "O superintendente ainda não criou pastoreios."
                            : st.full
                              ? `O superintendente tem ${st.total} ${st.total === 1 ? "pastoreio disponível" : "pastoreios disponíveis"}, e ${st.total === 1 ? "ele já foi marcado" : "todos já foram marcados"}. Para usar outro dia, troque um dos dias escolhidos.`
                              : `Restam ${st.remaining} de ${st.total} pastoreios para escolher o dia.`}
                        </p>
                      </div>
                    );
                  })()}
                  {section === "pastoral" && isSuper && pastoralDays.length > 0 && (
                    <div role="tablist" className="flex flex-wrap gap-1.5">
                      {[...pastoralDays, "__all__"].map((d) => (
                        <button key={d} type="button" role="tab" aria-selected={pDay === d} onClick={() => setPDay(d)}
                          className={cn("min-w-[52px] rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                            pDay === d ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:bg-muted")}>
                          {d === "__all__" ? "Todos" : d}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <p className="min-w-0 text-xs text-muted-foreground">{section === "pastoral" ? "" : SECTION_TITLES[section]}</p>
                    <CollapseIdToggle id={`sec:${section}`} />
                  </div>
                  <CollapseBody id={`sec:${section}`} className="space-y-4">

                  <TemplateExtraBlock label="Informações adicionais do superintendente" value={sections[section]} />
                  {section === "local" && !isSuper && (
                    <MissingBadge count={events.reduce((n, e) => n + (e.subject?.trim() ? 0 : 1) + (e.info?.trim() ? 0 : 1), 0)} />
                  )}

                  {section === "pastoral" && isSuper && canEdit && (
                    <div className="flex gap-2">
                      <PastoralSlotEditor addLabel="Novo horário" current={null} start={visit.start_date} end={visit.end_date}
                        used={new Set(availableSlots)} disabled={false} onSave={addSlot} />
                      <Button type="button" variant="outline" size="sm" className="flex-1 rounded-full" onClick={addPastoral}>
                        <Plus className="h-4 w-4 mr-1" /> Pastoreio
                      </Button>
                    </div>
                  )}
                  {isSuper && (section === "pastoral" || section === "recommendations") && events.length > 1 && (
                    <Button type="button" variant="outline" size="sm" className="w-full"
                      onClick={() => openDispatch(events.filter((e) => section !== "pastoral" || !!e.family_name), true)}>
                      <CalendarPlus className="h-3.5 w-3.5 mr-1" /> Salvar todos ({events.length})
                    </Button>
                  )}
                  {events.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">
                      {canAddManual
                        ? "Nenhum evento. Adicione abaixo."
                        : "Nenhum evento criado pelo superintendente."}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {events.map((ev) => {
                        const usedSlots = section === "pastoral"
                          ? new Set(
                              pastoral
                                .filter((p) => p.id !== ev.id && p.slot_label)
                                .map((p) => p.slot_label as string),
                            )
                          : new Set<string>();
                        return (
                          <div key={ev.id} id={`pev-${ev.id}`} className={cn("scroll-mt-4",
                            section === "pastoral" && !isSuper && availableSlots.length > 0 &&
                              (elderSlot === NO_SLOT ? !!ev.slot_label && availableSlots.includes(ev.slot_label) : ev.slot_label !== elderSlot) && "hidden")}>
                          <CollapseItem id={`ev:${ev.id}`} summary={section === "local" ? (ev.subject?.trim() || `Assunto ${events.indexOf(ev) + 1}`) : ([ev.slot_label, ev.family_name ?? ev.person_name].filter(Boolean).join(" · ") || SECTION_TITLES[section])}>
                          <EventCard
                            ev={ev}
                            pending={pendingIds.has(ev.id)}
                            slots={availableSlots}
                            visitStart={visit.start_date}
                            visitEnd={visit.end_date}
                            onSaveSlot={(label) => savePastoralSlot(ev, label)}
                            usedSlots={usedSlots}
                            readOnly={!canEdit}
                            canDelete={canEdit && (ev.section === "recommendations" || isSuper)}
                            onChange={(patch) => saveField(ev, patch)}
                            onDelete={() => deleteEvent(ev)}
                            onScheduleInCronograma={ev.section === "pastoral" && isSuper ? () => openDispatch([ev], false) : undefined}
                            onSaveToPrivateNotes={ev.section === "recommendations" && isSuper ? () => openDispatch([ev], false) : undefined}
                            isSuperintendent={isSuper}
                            alreadyScheduled={dispatchedIds.has(`cron:${ev.id}`)}
                            alreadySavedToNotes={dispatchedIds.has(`notas:${ev.id}`)}
                          />
                          </CollapseItem>
                          </div>

                        );
                      })}
                    </div>
                  )}

                  {section === "pastoral" && isSuper && canEdit && (
                    <Button type="button" variant="outline" size="sm" className="w-full" onClick={addPastoral}>
                      <Plus className="h-4 w-4 mr-1" /> Adicionar visita de pastoreio
                    </Button>
                  )}
                  {canAddManual && (
                    <Button type="button" variant="outline" size="sm" onClick={section === "local" ? addLocalMatter : addRecommendation}>
                      <Plus className="h-4 w-4 mr-1" /> Adicionar
                    </Button>
                  )}
                  </CollapseBody>
                </CardContent>
              </Card>
            );
          })}
        </CollapseProvider>
      )}
      <ElderExecutiveReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        visitTitle={visit.title}
        sections={sections}
        pastoral={pastoral}
        encouragement={encouragement}
        recommendations={recommendations}
        local={local}
      />

      {dispatchOpen && visit && user && (
        <ProgramDispatchSheet
          open
          onOpenChange={(o) => { if (!o) setDispatchOpen(null); }}
          events={dispatchOpen.events}
          batch={dispatchOpen.batch}
          visit={visit}
          userId={user.id}
          dispatched={dispatchedIds}
          onDispatched={markDispatched}
        />
      )}
    </div>
    </VisitAccessProvider>
  );
}


function LoadingPanel() {
  return (
    <div className="flex items-center justify-center py-10 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin mr-2" /> Carregando…
    </div>
  );
}

function ElderSlotSwap({ current, free, readOnly, onPick }: {
  current: string | null; free: string[]; readOnly: boolean; onPick: (s: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2">
      <div className="text-xs">
        <span className="text-muted-foreground">Dia/Horário: </span>
        <span className="font-semibold">{current ?? "Ainda não escolhido"}</span>
      </div>
      {current && !readOnly && (
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setOpen(true)}>
          ⇄ Trocar o dia/hora do pastoreio
        </Button>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Trocar o dia/hora do pastoreio</AlertDialogTitle>
            <AlertDialogDescription>Atual: {current}</AlertDialogDescription>
          </AlertDialogHeader>
          {free.length === 0 ? (
            <p className="text-sm text-muted-foreground">Não há outros dias disponíveis.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Dias disponíveis:</p>
              <div className="flex flex-wrap gap-1.5">
                {free.map((s) => (
                  <button key={s} type="button" onClick={() => { setOpen(false); onPick(s); }}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                    {s}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">As informações vão para o novo dia e “{current}” fica livre.</p>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EventCard({
  ev, pending = false, slots, usedSlots, readOnly, canDelete, onChange, onDelete,
  visitStart, visitEnd, onSaveSlot,
  onScheduleInCronograma, onSaveToPrivateNotes,
  isSuperintendent = true, alreadyScheduled = false, alreadySavedToNotes = false,
}: {
  ev: ElderVisitEventDTO;
  /** Mudança deste card ainda guardada só no aparelho. */
  pending?: boolean;
  slots: string[];
  usedSlots: Set<string>;
  readOnly: boolean;
  canDelete: boolean;
  onChange: (patch: Partial<ElderVisitEventDTO>) => void;
  onDelete: () => void;
  visitStart: string;
  visitEnd: string;
  onSaveSlot: (label: string) => Promise<boolean>;
  onScheduleInCronograma?: () => void;
  onSaveToPrivateNotes?: () => void;
  isSuperintendent?: boolean;
  alreadyScheduled?: boolean;
  alreadySavedToNotes?: boolean;
}) {

  const [pendingSlot, setPendingSlot] = useState<string | null>(null);
  const [hideUsed, setHideUsed] = useState(false);
  const slotConflict = ev.section === "pastoral" && !!ev.slot_label && slotTaken(ev.slot_label, usedSlots);
  const visibleSlots = hideUsed ? slots.filter((s) => !slotTaken(s, usedSlots) || s === ev.slot_label) : slots;
  return (
    <Card className="border-dashed">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          {ev.section === "local" ? (
            <span className="min-w-0 truncate text-sm font-semibold">{ev.subject?.trim() || "Assunto local"}</span>
          ) : ev.source === "manual" && ev.section === "recommendations" ? (
            <span className="text-[10px] uppercase tracking-wide font-medium px-2 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300">
              Adicionado pelos anciãos
            </span>
          ) : <span />}
          {canDelete && (
            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
        {pending && (
          <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Hourglass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Guardado neste aparelho. Sobe sozinho quando a nuvem voltar.
          </p>
        )}

        {ev.section === "pastoral" && (
          <>
            {!isSuperintendent && (
              <ElderSlotSwap current={ev.slot_label} free={slots.filter((s) => !slotTaken(s, usedSlots) && s !== ev.slot_label)} readOnly={readOnly} onPick={(s) => onChange({ slot_label: s })} />
            )}
            <div className={isSuperintendent ? "" : "hidden"}>
            <FieldRow label="Dia/Horário">
              <div className="flex min-w-0 items-center gap-1">
              <Select
                value={ev.slot_label ?? "__none__"}
                onValueChange={(v) => {
                  const next = v === "__none__" ? null : v;
                  if (next && next !== ev.slot_label && slotTaken(next, usedSlots)) {
                    setPendingSlot(next);
                    return;
                  }
                  setHideUsed(false);
                  onChange({ slot_label: next });
                }}
                disabled={readOnly}
              >
                <SelectTrigger
                  className={cn("min-w-0 flex-1", slotConflict && "border-destructive text-destructive focus:ring-destructive")}
                >
                  <SelectValue placeholder={slots.length ? "Selecione um slot" : "Superintendente ainda não definiu slots"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {visibleSlots.map((s, i) => <SelectItem key={i} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              {isSuperintendent && <PastoralSlotEditor current={ev.slot_label} start={visitStart} end={visitEnd}
                used={usedSlots} disabled={readOnly} onSave={onSaveSlot} />}
              </div>
              {slotConflict && (
                <p className="mt-1 text-[11px] text-destructive">
                  Este horário já está em uso por outro evento.
                </p>
              )}
            </FieldRow>
            <AlertDialog open={pendingSlot !== null} onOpenChange={(o) => { if (!o) setPendingSlot(null); }}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Conflito de horário</AlertDialogTitle>
                  <AlertDialogDescription>
                    O horário “{pendingSlot}” já está atribuído a outra visita de pastoreio. Deseja confirmar mesmo assim?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel
                    onClick={() => { setHideUsed(true); setPendingSlot(null); }}
                  >
                    Não, escolher outro
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      const v = pendingSlot;
                      setPendingSlot(null);
                      setHideUsed(false);
                      if (v) onChange({ slot_label: v });
                    }}
                  >
                    Sim, confirmar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            </div>
            <AskField part={ev.section} field="companion"><DebouncedText label="Ancião/S.M acompanhante" value={ev.companion} onSave={(v) => onChange({ companion: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="family_name"><DebouncedText label="Família/Irmão(ã)" value={ev.family_name} onSave={(v) => onChange({ family_name: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="address"><DebouncedText label="Endereço" value={ev.address} onSave={(v) => onChange({ address: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="family_members"><DebouncedArea label="Membros da Família" value={ev.family_members} onSave={(v) => onChange({ family_members: v })} readOnly={readOnly} minH={60} /></AskField>
            <AskField part={ev.section} field="spiritual_info"><DebouncedArea label="Informações Espirituais e Pessoais das ovelhas" value={ev.spiritual_info} onSave={(v) => onChange({ spiritual_info: v })} readOnly={readOnly} minH={100} /></AskField>
          </>
        )}

        {ev.section === "encouragement" && (
          <>
            <FieldRow label="Categoria">
              <Select
                value={ev.category ?? "__none__"}
                onValueChange={(v) => onChange({ category: v === "__none__" ? null : v as ElderVisitEventDTO["category"] })}
                disabled={readOnly}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {ENC_CATEGORY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldRow>
            <AskField part={ev.section} field="person_name"><DebouncedText label="Nome" value={ev.person_name} onSave={(v) => onChange({ person_name: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="address"><DebouncedText label="Endereço" value={ev.address} onSave={(v) => onChange({ address: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="contact"><DebouncedText label="Contato" value={ev.contact} onSave={(v) => onChange({ contact: v })} readOnly={readOnly} /></AskField>
            {ev.category === "sick" && (
              <AskField part={ev.section} field="health_info"><DebouncedArea label="Problemas de Saúde" value={ev.health_info} onSave={(v) => onChange({ health_info: v })} readOnly={readOnly} minH={80} /></AskField>
            )}
            <AskField part={ev.section} field="spiritual_info"><DebouncedArea label="Informações Espirituais e Pessoais das ovelhas" value={ev.spiritual_info} onSave={(v) => onChange({ spiritual_info: v })} readOnly={readOnly} minH={100} /></AskField>
          </>
        )}

        {ev.section === "recommendations" && (
          <>
            <FieldRow label="Recomendação para:">
              <Select
                value={ev.purpose ?? "__none__"}
                onValueChange={(v) => onChange({ purpose: v === "__none__" ? null : v as ElderVisitEventDTO["purpose"] })}
                disabled={readOnly}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {REC_PURPOSE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldRow>
            <AskField part={ev.section} field="full_name"><DebouncedText label="Nome Completo" value={ev.full_name} onSave={(v) => onChange({ full_name: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="family_members"><DebouncedArea label="Membros da Família" value={ev.family_members} onSave={(v) => onChange({ family_members: v })} readOnly={readOnly} minH={60} /></AskField>
            <AskField part={ev.section} field="field_group"><DebouncedText label="Grupo de campo" value={ev.field_group} onSave={(v) => onChange({ field_group: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="info"><DebouncedArea label="Informações espirituais, pessoais e familiares" value={ev.info} onSave={(v) => onChange({ info: v })} readOnly={readOnly} minH={100} /></AskField>
          </>
        )}

        {ev.section === "local" && (
          <>
            <AskField part={ev.section} field="suggested_by"><DebouncedText label="Quem indicou" value={ev.suggested_by} onSave={(v) => onChange({ suggested_by: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="subject"><DebouncedText label="Tema do assunto" value={ev.subject} onSave={(v) => onChange({ subject: v })} readOnly={readOnly} /></AskField>
            <AskField part={ev.section} field="sources"><DebouncedArea label="Fontes de matéria já pesquisadas" value={ev.sources} onSave={(v) => onChange({ sources: v })} readOnly={readOnly} minH={60} /></AskField>
            <AskField part={ev.section} field="info"><DebouncedArea label="Informações sobre o assunto" value={ev.info} onSave={(v) => onChange({ info: v })} readOnly={readOnly} minH={100} /></AskField>
          </>
        )}

        {(onScheduleInCronograma || onSaveToPrivateNotes) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t mt-2">
            {onScheduleInCronograma && (
              <Button
                type="button"
                variant={alreadyScheduled ? "secondary" : "outline"}
                size="sm"
                onClick={onScheduleInCronograma}
                disabled={!ev.family_name || (alreadyScheduled && alreadySavedToNotes)}
                title={
                  alreadyScheduled && alreadySavedToNotes
                    ? "Já agendado e salvo em Notas Privadas"
                    : !ev.family_name
                      ? "Preencha 'Família/Irmão(ã)' antes de agendar"
                      : undefined
                }
              >
                {alreadyScheduled ? (
                  <Check className="h-3.5 w-3.5 mr-1 text-green-600" />
                ) : (
                  <CalendarPlus className="h-3.5 w-3.5 mr-1" />
                )}
                {alreadyScheduled && alreadySavedToNotes ? "Agendado e salvo" : alreadyScheduled ? "Agendado · salvar em Notas" : "Agendar / Salvar em Notas"}
              </Button>
            )}
            {onSaveToPrivateNotes && (
              <Button
                type="button"
                variant={alreadySavedToNotes ? "secondary" : "outline"}
                size="sm"
                onClick={onSaveToPrivateNotes}
                disabled={!ev.full_name || alreadySavedToNotes || !isSuperintendent}
                title={
                  !isSuperintendent
                    ? "Restrito ao superintendente"
                    : alreadySavedToNotes
                      ? "Já salvo em Notas Privadas nesta sessão"
                      : !ev.full_name
                        ? "Preencha 'Nome Completo' antes de salvar"
                        : undefined
                }
              >
                {alreadySavedToNotes ? (
                  <Check className="h-3.5 w-3.5 mr-1 text-green-600" />
                ) : (
                  <StickyNote className="h-3.5 w-3.5 mr-1" />
                )}
                {alreadySavedToNotes ? "Salvo em Notas Privadas" : "Salvar em Notas Privadas"}
              </Button>
            )}
          </div>
        )}

      </CardContent>
    </Card>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function DebouncedText({
  label, value, onSave, readOnly,
}: { label: string; value: string | null; onSave: (v: string | null) => void; readOnly?: boolean }) {
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => { setLocal(value ?? ""); }, [value]);
  return (
    <FieldRow label={label}>
      <Input value={local} readOnly={readOnly}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => { if (local !== (value ?? "")) onSave(local || null); }} />
    </FieldRow>
  );
}

function DebouncedArea({
  label, value, onSave, readOnly, minH = 80,
}: { label: string; value: string | null; onSave: (v: string | null) => void; readOnly?: boolean; minH?: number }) {
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => { setLocal(value ?? ""); }, [value]);
  return (
    <FieldRow label={label}>
      <Textarea value={local} readOnly={readOnly}
        style={{ minHeight: minH }}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => { if (local !== (value ?? "")) onSave(local || null); }} />
    </FieldRow>
  );
}
