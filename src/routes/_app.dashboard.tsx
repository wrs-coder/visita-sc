import { useVisitAccess } from "@/hooks/use-visit-access";
import { listActions, subscribeActions } from "@/lib/action-queue";
import { coupleScope, overlayProgram, overlayThreads, programScope } from "@/lib/visit-week-pending";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ministryModalityLabel } from "@/lib/ministry-modality";
import { telHref } from "@/lib/contact-format";
import { setVisibleInterval } from "@/lib/visible-interval";
import { readFnWithMirrorSafe, readOneWithMirror, readWithMirror } from "@/lib/local-first";
import { useEffect, useState, useCallback, useMemo, lazy, Suspense } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  ListChecks,
  MapPin,
  Clock,
  ChevronRight,
  ChevronLeft,
  UtensilsCrossed,
  Building2,
  Car,
  BookOpen,
  Users,
  UserCheck,
  CloudOff,
  FileText,
  AlertTriangle,
  Heart,
  Eye,
} from "lucide-react";

// Ícone customizado: ovelhinha fofinha.
function CuteSheepIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Corpinho fofo com nuvenzinhas de lã */}
      <path d="M4 15a3 3 0 0 1 2.2-2.9 3 3 0 0 1 2.6-3.2 3 3 0 0 1 6.4 0 3 3 0 0 1 2.6 3.2A3 3 0 0 1 20 15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
      {/* Cabecinha */}
      <ellipse cx="12" cy="9" rx="2.6" ry="2.4" />
      {/* Orelhinhas */}
      <path d="M9.6 8.4c-1 0-1.6.6-1.6 1.4" />
      <path d="M14.4 8.4c1 0 1.6.6 1.6 1.4" />
      {/* Olhinhos */}
      <circle cx="11" cy="8.8" r="0.5" fill="currentColor" stroke="none" />
      <circle cx="13" cy="8.8" r="0.5" fill="currentColor" stroke="none" />
      {/* Perninhas */}
      <path d="M9 18v2.5" />
      <path d="M15 18v2.5" />

    </svg>
  );
}
import { useActiveVisit } from "@/hooks/use-active-visit";
import {
  useActiveCongregation,
  setActiveCongregationOverride,
  getActiveCongregationOverride,
} from "@/hooks/use-active-congregation";
import { format, parseISO, startOfWeek, endOfWeek, addDays } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { ptBR } from "date-fns/locale";
import { PwaInstallButton } from "@/components/PwaInstall";
import { UpcomingVisitsButton } from "@/components/dashboard/UpcomingVisitsDialog";
import { CoupleMessagesButton } from "@/components/dashboard/CoupleMessagesButton";
import { DayPillsStrip } from "@/components/visit-summary/DayPillsStrip";
import { FinishVisitDialog } from "@/components/FinishVisitDialog";
import { withoutFinished, withinFinishWindow } from "@/lib/finished-visits";
import { SCREEN_SYNC_EVENT } from "@/lib/screen-sync";
import { FullVisitReportDialog } from "@/components/visit-week/FullVisitReportDialog";
import { subscribe as subscribeQueue } from "@/lib/offline-queue";
import { useTranslation } from "react-i18next";
import { listCoupleMessages, type CoupleThread } from "@/lib/couple-messages.functions";
import { listElderProgramForVisit, type ElderVisitEventDTO } from "@/lib/elder-program.functions";

import { listNotesByType, FIXED_FOLDER_WEEK_CONSIDERATIONS, FIXED_FOLDER_WEEK_OUTLINES, type FieldNote } from "@/lib/bible-notes-store";
import { CollapsibleCard } from "@/components/dashboard/CollapsibleCard";
import { TemplateUpdatesBadge } from "@/components/dashboard/TemplateUpdatesBadge";
import { DayDetailsDialog } from "@/components/dashboard/DayDetailsDialog";
import { useVisitTemplateExtras } from "@/hooks/use-visit-template-extras";
import { FieldNoteFullscreenDialog } from "@/components/dashboard/FieldNoteFullscreenDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Maximize2, PencilLine, MoreVertical, Printer as PrinterIcon, Flag as FlagIcon, ChevronUp, ChevronDown, LayoutPanelTop } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDistanceToNow } from "date-fns";
import { DashboardPager } from "@/components/dashboard/DashboardPager";
// Carregados só quando usados: não pesam na abertura do Início.
const ToCommentDashboardCard = lazy(() => import("@/components/dashboard/ToCommentDashboardCard"));
const ElderAgendaDashboardCard = lazy(() => import("@/components/elder-agenda/ElderAgendaDashboardCard"));
const MeetingTimerButton = lazy(() => import("@/components/meeting/MeetingTimerButton"));
const BoardProgramSheet = lazy(() => import("@/components/visit-week/BoardProgramSheet"));
import { buildDayTimeline, groupByDate, resolveWeekdaySlot, type TimelineKind, type TimelineSource } from "@/lib/today-timeline";
import { encouragementCategoryLabel, fieldModalityText, recommendationPurposeLabel } from "@/lib/enum-labels";
import { EventReminderSync } from "@/components/reminders/EventReminders";



export const Route = createFileRoute("/_app/dashboard")({
  component: Dashboard,
});

interface ScheduleEvent {
  id: string;
  event_date: string;
  start_time: string | null;
  title: string;
  location: string | null;
  type: string;
}
interface ChecklistItem {
  id: string;
  status: string;
  title: string | null;
  description: string | null;
  link_or_notes: string | null;
  info_text: string | null;
  sort_order: number | null;
}
interface Meal {
  id: string;
  meal_date: string;
  meal_time: string | null;
  type: string;
  host_name: string | null;
  location: string | null;
  contact_phone: string | null;
  notes: string | null;
}
interface Transport {
  id: string;
  event_date: string;
  driver_name: string;
  contact_phone: string | null;
  description: string | null;
  notes: string | null;
  event_type: string | null;
  direction: string | null;
  departure_time: string | null;
  return_time: string | null;
  all_day: boolean | null;
}
interface FieldAssignment {
  id: string;
  event_date: string;
  period: string;
  meeting_point: string | null;
  meeting_time: string | null;
  acompanhante: string | null;
  acompanhante_for: string | null;
  ministry_modality?: string | null;
  contact_phone: string | null;
  notes: string | null;
}
interface FieldMeetingToday {
  id: string;
  event_date: string;
  period: string;
  modality: string;
  modality_other?: string | null;
  meeting_time: string | null;
  meeting_location: string | null;
  territory_number: string | null;
  territory_location: string | null;
  auxiliary_leaders: string | null;
  closing_prayer: string | null;
  observations: string | null;
}
interface MeetingTodayItem {
  kind: "midweek" | "weekend" | "pioneer" | "elders";
  meeting_at: string;
  date: string;
  theme: string | null;
  location: string | null;
  chairman?: string | null;
  opening_prayer?: string | null;
  closing_prayer?: string | null;
  public_talk_theme?: string | null;
  final_talk?: string | null;
  final_song?: string | null;
  opening_song?: string | null;
  closing_song?: string | null;
}


const ACOMPANHANTE_FOR_LABEL: Record<string, string> = {
  superintendente: "Superintendente",
  esposa: "Esposa do superintendente",
  sc_substituto: "S.C Substituto",
  esposa_sc_substituto: "Esposa do S.C Substituto",
  sc_pastor: "S.C Pastor",
  esposa_sc_pastor: "Esposa do S.C Pastor",
};

const NO_CURRENT_VISIT_VALUE = "__sem-visita__";

function Dashboard() {
  const { profile, role, user } = useAuth();
  const { t } = useTranslation();
  useActiveCongregation(); // mantém o hook montado para sincronizar contexto
  const [selected, setSelected] = useState<string | null>(null);
  const [fullReportOpen, setFullReportOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [eventDetail, setEventDetail] = useState<{ item: import("@/lib/today-timeline").TimelineItem; to: string } | null>(null);
  const { visit } = useActiveVisit({
    enabled: role !== "superintendent" || !!selected,
    allowPlaceholder: role !== "superintendent",
    congregationId: role === "superintendent" ? selected : undefined,
  });
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [mealsRaw, setMeals] = useState<Meal[]>([]);
  const [transportsRaw, setTransports] = useState<Transport[]>([]);
  const [assignmentsRaw, setAssignments] = useState<FieldAssignment[]>([]);
  const [fieldMeetingsRaw, setFieldMeetings] = useState<FieldMeetingToday[]>([]);
  const [meetingsRaw, setMeetingsToday] = useState<MeetingTodayItem[]>([]);
  const meetingExtras = useVisitTemplateExtras(visit?.id);
  // Recursos desligados pelo superintendente somem do Início (nada é apagado).
  const access = useVisitAccess(visit?.id);
  const mealsWeek = useMemo(() => (access.on("meals") ? mealsRaw : []), [access.on, mealsRaw]);
  const transportsWeek = useMemo(() => (access.on("transport") ? transportsRaw : []), [access.on, transportsRaw]);
  const assignmentsWeek = useMemo(() => (access.on("studies") ? assignmentsRaw : []), [access.on, assignmentsRaw]);
  const fieldMeetingsWeek = useMemo(() => (access.on("field") ? fieldMeetingsRaw : []), [access.on, fieldMeetingsRaw]);
  const meetingsWeek = useMemo(() => meetingsRaw.filter((m) => access.on(m.kind)), [access.on, meetingsRaw]);
  const [congs, setCongs] = useState<Array<{ id: string; name: string }>>([]);
  const [pendingCount, setPendingCount] = useState(0);
  type DetailsKey =
    | "field" | "studies" | "meals" | "meetings" | "transport" | "checklist"
    | "elder-pastoral" | "elder-encouragement" | "elder-recommendations" | "elder-local";
  const [openDetails, setOpenDetails] = useState<DetailsKey | null>(null);
  const [selectedElderItem, setSelectedElderItem] = useState<ElderItemLike | null>(null);
  useEffect(() => subscribeQueue(setPendingCount), []);
  const [overdueVisits, setOverdueVisits] = useState<
    Array<{ id: string; title: string; end_date: string; congregation_id: string }>
  >([]);
  const [overdueDialogId, setOverdueDialogId] = useState<string | null>(null);
  const today = format(new Date(), "yyyy-MM-dd");
  // Ajuste 02: alterna entre hoje (0) e amanhã (1) para os 6 cartões diários.
  const dayOffset = 0;
  const viewedDate = addDays(new Date(), dayOffset);
  const viewedIso = format(viewedDate, "yyyy-MM-dd");
  // Aba "Agenda": dia escolhido nas pílulas (hoje por padrão).
  const [agendaIso, setAgendaIso] = useState(today);
  // Data de referência do Painel (calendário da Agenda). Não é salva: ao reabrir volta para hoje.
  const [refIso, setRefIso] = useState(today);
  const pickRef = (iso: string) => { setRefIso(iso); setAgendaIso(iso); };
  // Dias da visita ativa; sem visita, os próximos 7 dias.
  const agendaDays = useMemo(() => {
    const from = visit?.start_date && visit.start_date < refIso ? visit.start_date : refIso;
    const to = visit?.end_date && visit.end_date >= refIso ? visit.end_date : format(addDays(parseISO(refIso), 6), "yyyy-MM-dd");
    const days: string[] = [];
    for (let d = parseISO(from); format(d, "yyyy-MM-dd") <= to && days.length < 31; d = addDays(d, 1)) days.push(format(d, "yyyy-MM-dd"));
    return days;
  }, [visit?.start_date, visit?.end_date, refIso]);
  const agendaRange = { from: agendaDays[0] ?? today, to: agendaDays[agendaDays.length - 1] ?? today };
  const agendaPills = useMemo(
    () => agendaDays.map((iso) => {
      const d = parseISO(iso);
      return { iso, weekday: format(d, "EEE", { locale: ptBR }).replace(".", ""), day: format(d, "dd/MM") };
    }),
    [agendaDays],
  );

  // Mission 2: eventos do circuito (circuit_schedule_events) do dia vigente.
  const [circuitToday, setCircuitToday] = useState<Array<{
    id: string;
    title: string;
    start_time: string | null;
    location: string | null;
    event_type: string;
    event_date: string;
  }>>([]);

  // Mission 1: recados da esposa (preview no dashboard).
  const listCoupleFn = useServerFn(listCoupleMessages);
  const [coupleThreads, setCoupleThreads] = useState<CoupleThread[]>([]);
  const [coupleUnread, setCoupleUnread] = useState(0);

  const loadCouple = useCallback(async () => {
    if (!user || role !== "superintendent") return;
    try {
      const { data: r } = await readFnWithMirrorSafe("couple-messages:super", () => listCoupleFn());
      if (r?.ok) {
        const shown = overlayThreads(r.threads, listActions(coupleScope("super")), "super").threads;
        setCoupleThreads(shown);
        setCoupleUnread(shown.flatMap((t) => [t.root, ...t.replies]).filter((m) => m.author === "wife" && !m.read_by_super).length);
      }
    } catch (err) {
      console.warn("[dashboard] couple load failed", err);
    }
  }, [listCoupleFn, role, user]);

  useEffect(() => {
    // Recados não são urgentes na abertura: deixa a tela aparecer primeiro.
    const first = window.setTimeout(() => void loadCouple(), 1500);
    const stop = setVisibleInterval(loadCouple, 30_000);
    const offQueue = subscribeActions(() => { void loadCouple(); });
    return () => { window.clearTimeout(first); stop(); offQueue(); };
  }, [loadCouple]);

  // Eventos do circuito de hoje (escopos visíveis ao super = todos os próprios).
  useEffect(() => {
    if (role !== "superintendent" || !user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("circuit_schedule_events")
        .select("id, title, start_time, location, event_type, event_date")
        .eq("superintendent_id", user.id)
        .gte("event_date", agendaRange.from)
        .lte("event_date", agendaRange.to)
        .neq("status", "completed")
        .order("start_time");
      if (!cancelled) setCircuitToday(data ?? []);
    })();
    return () => { cancelled = true; };
  }, [role, user, agendaRange.from, agendaRange.to]);

  // Mission: cartão "Esboços e Notas" — aba "Considerações de campo".
  // Mostra apenas notas locais da pasta fixa "Considerações da Semana".
  // Evita chamadas ao Supabase aqui (economia × milhares de usuários).
  type OutlinePreview = {
    key: string;
    id: string;
    title: string;
    updated_at: number;
  };
  type RecomendadoPreview = {
    id: string;
    title: string | null;
    content: string | null;
    payload: Record<string, string> | null;
    updated_at: string;
    congregation_id: string;
  };
  const [outlinesPreview, setOutlinesPreview] = useState<OutlinePreview[]>([]);
  const [expandedAgenda, setExpandedAgenda] = useState<Set<string>>(() => new Set());
  const [weekOutlinesPreview, setWeekOutlinesPreview] = useState<OutlinePreview[]>([]);
  const [recomendadosPreview, setRecomendadosPreview] = useState<RecomendadoPreview[]>([]);
  const [recomendadoOpen, setRecomendadoOpen] = useState<RecomendadoPreview | null>(null);

  // Nota aberta em tela cheia no próprio Dashboard (overlay).
  const [fullscreenNoteId, setFullscreenNoteId] = useState<string | null>(null);
  // Lembra a última preferência ("fullscreen" | "outline") para 1-clique futuro.
  // Persistido em localStorage — zero custo de banco.
  const PREF_KEY = "dashboard.outline-open-pref";
  type OpenPref = "fullscreen" | "outline";
  const [openPref, setOpenPrefState] = useState<OpenPref>(() => {
    if (typeof window === "undefined") return "fullscreen";
    const v = window.localStorage.getItem(PREF_KEY);
    return v === "outline" ? "outline" : "fullscreen";
  });
  const setOpenPref = (p: OpenPref) => {
    setOpenPrefState(p);
    try { window.localStorage.setItem(PREF_KEY, p); } catch { /* quota */ }
  };

  const loadOutlines = useCallback(async () => {
    if (role !== "superintendent") return;
    try {
      const [localField, localOutline] = await Promise.all([
        listNotesByType("field_consideration", FIXED_FOLDER_WEEK_CONSIDERATIONS).catch(() => [] as FieldNote[]),
        listNotesByType("outline", FIXED_FOLDER_WEEK_OUTLINES).catch(() => [] as FieldNote[]),
      ]);
      const toPreview = (arr: FieldNote[]): OutlinePreview[] => arr
        .map((n) => ({
          key: `local:${n.id}`,
          id: n.id,
          title: n.title || "(sem título)",
          updated_at: n.updated_at ?? n.created_at ?? 0,
          sort_order: n.sort_order ?? Number.POSITIVE_INFINITY,
        }))
        // Mesma ordem da pasta original em "Esboços pessoais":
        // sort_order asc, com fallback updated_at desc.
        .sort((a, b) => {
          if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
          return b.updated_at - a.updated_at;
        })
        .map(({ sort_order: _s, ...rest }) => rest);
      setOutlinesPreview(toPreview(localField));
      setWeekOutlinesPreview(toPreview(localOutline));
    } catch (err) {
      console.warn("[dashboard] outlines load failed", err);
    }
  }, [role]);

  useEffect(() => {
    loadOutlines();
    const onFocus = () => loadOutlines();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadOutlines]);

  useEffect(() => {
    if (role !== "superintendent" || !user || !selected) {
      setRecomendadosPreview([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("private_notes")
        .select("id, title, content, payload, updated_at, congregation_id")
        .eq("superintendent_id", user.id)
        .eq("congregation_id", selected)
        .eq("note_type", "recomendados")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(3);
      if (!cancelled) setRecomendadosPreview((data ?? []) as RecomendadoPreview[]);
    })();
    return () => { cancelled = true; };
  }, [role, user, selected]);

  // Mission 2: "Pastoreiem o Rebanho de Deus" — carrega as 4 seções da
  // aba "Pastoreios, Recomendações e outros" para a visita ativa.
  const fnLoadElder = useServerFn(listElderProgramForVisit);
  const [elderPastoral, setElderPastoral] = useState<ElderVisitEventDTO[]>([]);
  const [elderEncouragement, setElderEncouragement] = useState<ElderVisitEventDTO[]>([]);
  const [elderRecommendations, setElderRecommendations] = useState<ElderVisitEventDTO[]>([]);
  const [elderLocal, setElderLocal] = useState<ElderVisitEventDTO[]>([]);
  useEffect(() => {
    if (role !== "superintendent" || !visit?.id) {
      setElderPastoral([]); setElderEncouragement([]);
      setElderRecommendations([]); setElderLocal([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data: r } = await readFnWithMirrorSafe(`elder-program:${visit.id}`, () => fnLoadElder({ data: { visitId: visit.id } }));
        if (cancelled || !r?.ok) return;
        const shown = overlayProgram({ slots: r.slots.map((x) => x.label), pastoral: r.pastoral, encouragement: r.encouragement, recommendations: r.recommendations, local: r.local }, listActions(programScope(visit.id))).lists;
        setElderPastoral(shown.pastoral);
        setElderEncouragement(shown.encouragement);
        setElderRecommendations(shown.recommendations);
        setElderLocal(shown.local);
      } catch (err) {
        console.warn("[dashboard] elder program load failed", err);
      }
    })();
    return () => { cancelled = true; };
  }, [role, visit?.id, fnLoadElder]);



  // Outro aparelho mudou algo: relê as visitas encerradas (cópia já atualizada).
  const [liveTick, setLiveTick] = useState(0);
  useEffect(() => {
    const on = () => setLiveTick((n) => n + 1);
    window.addEventListener(SCREEN_SYNC_EVENT, on);
    return () => window.removeEventListener(SCREEN_SYNC_EVENT, on);
  }, []);

  // Detecta visitas encerradas (end_date < hoje) cujos dados operacionais
  // ainda não foram limpos via "Finalizar Visita". Consulta única e leve por
  // entrada no painel, escopada por RLS às congregações do superintendente.
  useEffect(() => {
    if (role !== "superintendent" || !user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("visits")
        .select("id, title, end_date, congregation_id")
        .lt("end_date", today)
        .order("end_date", { ascending: false });
      if (cancelled) return;
      setOverdueVisits(withinFinishWindow(withoutFinished(data ?? []), today));
    })();
    return () => { cancelled = true; };
  }, [role, user, today, selected, liveTick]);


  useEffect(() => {
    if (role !== "superintendent" || !user) return;
    void readWithMirror<{ id: string; name: string; superintendent_id?: string }>({
      table: "congregations",
      remote: async () =>
        await supabase
          .from("congregations")
          .select("id,name,superintendent_id")
          .eq("superintendent_id", user.id)
          .order("name"),
      filter: (r) => r.superintendent_id === user.id,
      sort: (a, b) => a.name.localeCompare(b.name),
    }).then(({ rows }) => setCongs(rows.map((r) => ({ id: r.id, name: r.name }))));
  }, [role, user]);

  // Auto-seleção pela SEMANA VIGENTE (segunda a domingo). Roda ao montar o
  // Dashboard e quando o dia muda. NÃO depende de `dayOffset`/`viewedIso` —
  // o botão "Ver dia seguinte" não interfere na congregação ativa.
  useEffect(() => {
    if (role !== "superintendent" || !user) return;
    const now = parseISO(refIso);
    const isToday = refIso === today;
    const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
    const weekEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
    let cancelled = false;
    (async () => {
      // Visitas que se sobrepõem à semana vigente. Garante que já na
      // segunda-feira o seletor mostre a congregação cuja visita só começa
      // mais tarde na semana (ex.: terça).
      const { rows: list } = await readWithMirror<{ congregation_id: string; start_date: string; end_date: string; is_active?: boolean }>({
        table: "visits",
        remote: async () =>
          await supabase
            .from("visits")
            .select("congregation_id, start_date, end_date")
            .lte("start_date", weekEnd)
            .gte("end_date", weekStart)
            .eq("is_active", true)
            .order("start_date", { ascending: true }),
        filter: (v) => v.is_active !== false && v.start_date <= weekEnd && v.end_date >= weekStart,
        sort: (a, b) => a.start_date.localeCompare(b.start_date),
      });
      if (cancelled) return;
      // 1º) visita que cobre HOJE; 2º) próxima a começar na semana.
      const covering = list.find((v) => v.start_date <= refIso && v.end_date >= refIso);
      const upcoming = list.find((v) => v.start_date >= refIso) ?? list[0];
      const match = (covering ?? upcoming)?.congregation_id ?? null;
      if (match) {
        setSelected(match);
        if (isToday) setActiveCongregationOverride(match);
      } else {
        // Sem visita na semana: antecipa a PRÓXIMA visita agendada (evita
        // cair na 1ª congregação alfabética e criar "Programação geral").
        const { data: next } = await supabase
          .from("visits")
          .select("congregation_id")
          .gt("start_date", weekEnd)
          .eq("is_active", true)
          .order("start_date", { ascending: true })
          .limit(1)
          .maybeSingle();
        if (cancelled) return;
        const nextCong = (next as { congregation_id?: string } | null)?.congregation_id ?? null;
        if (nextCong) {
          setSelected(nextCong);
          if (isToday) setActiveCongregationOverride(nextCong);
        } else {
          setSelected(getActiveCongregationOverride());
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role, user, today, refIso]);

  const handleSelectCong = (id: string) => {
    if (id === NO_CURRENT_VISIT_VALUE) {
      setSelected(null);
      setActiveCongregationOverride(null);
      return;
    }
    setSelected(id);
    setActiveCongregationOverride(id);
  };

  useEffect(() => {
    if (!visit) {
      setEvents([]);
      setChecklist([]);
      setMeals([]);
      setTransports([]);
      setAssignments([]);
      setFieldMeetings([]);
      return;
    }
    const fetchAll = async () => {
      const [{ data: e }, { data: c }, { data: m }, { data: t }, { data: a }, { data: fm }] =
        await Promise.all([
          supabase
            .from("schedule_events")
            .select("id, event_date, start_time, title, location, type")
            .eq("visit_id", visit.id)
            .order("event_date")
            .order("start_time"),
          supabase
            .from("checklist_items")
            .select("id, status, title, description, link_or_notes, info_text, sort_order")
            .eq("visit_id", visit.id)
            .order("sort_order")
            .order("created_at"),
          supabase
            .from("meals")
            .select("id, meal_date, meal_time, type, host_name, location, contact_phone, notes")
            .eq("visit_id", visit.id)
            .eq("is_active", true)
            .order("meal_date")
            .order("meal_time"),
          supabase
            .from("transport_schedule")
            .select("id, event_date, driver_name, contact_phone, description, notes, event_type, direction, departure_time, return_time, all_day")
            .eq("visit_id", visit.id)
            .eq("is_active", true)
            .order("event_date"),
          supabase
            .from("field_assignments")
            .select(
              "id, event_date, period, meeting_point, meeting_time, acompanhante, acompanhante_for, contact_phone, notes, ministry_modality",
            )
            .eq("visit_id", visit.id)
            .eq("is_active", true)
            .order("event_date")
            .order("period"),
          supabase
            .from("field_meetings")
            .select(
              "id, event_date, period, modality, modality_other, meeting_time, meeting_location, territory_number, territory_location, auxiliary_leaders, closing_prayer, observations",
            )
            .eq("visit_id", visit.id)
            .eq("is_active", true)
            .order("event_date")
            .order("period"),
        ]);
      setEvents(e ?? []);
      setChecklist((c ?? []) as ChecklistItem[]);
      setMeals((m ?? []) as Meal[]);
      setTransports((t ?? []) as Transport[]);
      setAssignments((a ?? []) as FieldAssignment[]);
      setFieldMeetings((fm ?? []) as FieldMeetingToday[]);
    };
    fetchAll();
    const ch = supabase
      .channel(`dash-${visit.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "checklist_items",
          filter: `visit_id=eq.${visit.id}`,
        },
        fetchAll,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "schedule_events",
          filter: `visit_id=eq.${visit.id}`,
        },
        fetchAll,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transport_schedule",
          filter: `visit_id=eq.${visit.id}`,
        },
        fetchAll,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "field_assignments",
          filter: `visit_id=eq.${visit.id}`,
        },
        fetchAll,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "field_meetings",
          filter: `visit_id=eq.${visit.id}`,
        },
        fetchAll,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [visit, viewedIso]);

  // "Reuniões de hoje" — busca leituras leves das 4 tabelas (1 linha por visita)
  // alimentadas pela aba "Reuniões e Discursos". Filtra por dia-da-semana
  // (meetings recorrentes usam data-âncora) ou data exata.
  useEffect(() => {
    if (!visit) { setMeetingsToday([]); return; }
    let cancelled = false;
    (async () => {
      const visitDays: string[] = [];
      for (let d = parseISO(visit.start_date); format(d, "yyyy-MM-dd") <= visit.end_date && visitDays.length < 31; d = addDays(d, 1)) visitDays.push(format(d, "yyyy-MM-dd"));
      const byVisit = (r: Record<string, unknown>) => r.visit_id === visit.id;
      const [mw, we, pi] = await Promise.all([
        readOneWithMirror<Record<string, unknown>>({
          table: "midweek_meetings",
          remote: () => supabase.from("midweek_meetings").select("meeting_at, service_talk_theme, chairman, closing_prayer").eq("visit_id", visit.id).maybeSingle() as never,
          filter: byVisit,
        }).then((r) => ({ data: r.row as { meeting_at?: string | null; service_talk_theme?: string | null; chairman?: string | null; closing_prayer?: string | null } | null })),
        readOneWithMirror<Record<string, unknown>>({
          table: "weekend_meetings",
          remote: () => supabase.from("weekend_meetings").select("meeting_at, talk_theme_title, public_talk_theme").eq("visit_id", visit.id).maybeSingle() as never,
          filter: byVisit,
        }).then((r) => ({ data: r.row as { meeting_at?: string | null; talk_theme_title?: string | null; public_talk_theme?: string | null } | null })),
        readOneWithMirror<Record<string, unknown>>({
          table: "pioneer_meetings",
          remote: () => supabase.from("pioneer_meetings").select("meeting_at, super_meeting_at, theme, location, opening_prayer, closing_prayer").eq("visit_id", visit.id).maybeSingle() as never,
          filter: byVisit,
        }).then((r) => ({ data: r.row as { meeting_at?: string | null; super_meeting_at?: string | null; theme?: string | null; location?: string | null; opening_prayer?: string | null; closing_prayer?: string | null } | null })),
      ]);
      const el = await readOneWithMirror<Record<string, unknown>>({
        table: "elders_servants_meetings",
        remote: () => supabase.from("elders_servants_meetings").select("theme, location, opening_prayer, closing_prayer").eq("visit_id", visit.id).maybeSingle() as never,
        filter: byVisit,
      }).then((r) => ({ data: r.row as { theme?: string | null; location?: string | null; opening_prayer?: string | null; closing_prayer?: string | null } | null }))
        .catch(() => ({ data: null }));
      const out: MeetingTodayItem[] = [];
      const pushAt = (item: Omit<MeetingTodayItem, "date" | "meeting_at">, slot: { date: string; at: string } | null) => {
        if (slot) out.push({ ...item, date: slot.date, meeting_at: slot.at });
      };
      const push = (
        kind: MeetingTodayItem["kind"],
        at: string | null | undefined,
        theme: string | null | undefined,
        location: string | null | undefined,
        extra: Partial<MeetingTodayItem> = {},
      ) => {
        if (!at) return;
        const d = new Date(at);
        if (Number.isNaN(d.getTime())) return;
        const date = visitDays.find((iso) => parseISO(iso).getDay() === d.getDay());
        if (!date) return;
        out.push({ kind, date, meeting_at: at, theme: theme ?? null, location: location ?? null, ...extra });
      };
      const ex = meetingExtras;
      push("midweek", mw.data?.meeting_at, mw.data?.service_talk_theme, null, {
        chairman: mw.data?.chairman ?? null,
        closing_prayer: mw.data?.closing_prayer ?? null,
        final_song: ex.midweek?.final_song ?? ex.templateExtras.midweek?.final_song ?? null,
      });
      push("weekend", we.data?.meeting_at, we.data?.talk_theme_title ?? we.data?.public_talk_theme, null, {
        public_talk_theme: we.data?.public_talk_theme ?? null,
        final_talk: we.data?.talk_theme_title ?? null,
        opening_song: ex.weekend?.opening_song ?? ex.templateExtras.weekend?.opening_song ?? null,
        closing_song: ex.weekend?.closing_song ?? ex.templateExtras.weekend?.closing_song ?? null,
      });
      // Pioneiros e Anciãos: "Dia e Horário (definido pelo Superintendente)".
      const piWd = ex.pioneer?.weekday ?? ex.templateExtras.pioneer?.weekday;
      const piTm = ex.pioneer?.meeting_time ?? ex.templateExtras.pioneer?.meeting_time;
      const piSlot = resolveWeekdaySlot(piWd, piTm, visitDays);
      const piExtra = {
        opening_prayer: pi.data?.opening_prayer ?? null,
        closing_prayer: pi.data?.closing_prayer ?? null,
      };
      if (piSlot) {
        pushAt({ kind: "pioneer", theme: pi.data?.theme ?? null, location: pi.data?.location ?? null, ...piExtra }, piSlot);
      } else {
        push("pioneer", pi.data?.super_meeting_at ?? pi.data?.meeting_at, pi.data?.theme, pi.data?.location, piExtra);
      }
      const elWd = ex.elders?.weekday ?? ex.templateExtras.elders?.weekday;
      const elTm = ex.elders?.meeting_time ?? ex.templateExtras.elders?.meeting_time;
      pushAt({
        kind: "elders",
        theme: el.data?.theme ?? null,
        location: el.data?.location ?? null,
        opening_prayer: el.data?.opening_prayer ?? null,
        closing_prayer: el.data?.closing_prayer ?? null,
      }, resolveWeekdaySlot(elWd, elTm, visitDays));
      out.sort((x, y) => x.date.localeCompare(y.date) || x.meeting_at.localeCompare(y.meeting_at));
      if (!cancelled) setMeetingsToday(out);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit, viewedIso, meetingExtras.midweek, meetingExtras.weekend, meetingExtras.pioneer, meetingExtras.elders, meetingExtras.templateExtras]);

  const meals = mealsWeek.filter((m) => m.meal_date === viewedIso);
  const transports = transportsWeek.filter((x) => x.event_date === viewedIso);
  const assignments = assignmentsWeek.filter((x) => x.event_date === viewedIso);
  const fieldMeetings = fieldMeetingsWeek.filter((x) => x.event_date === viewedIso);
  const meetingsToday = meetingsWeek.filter((x) => x.date === viewedIso);
  // todayEvents removed: replaced by "Hoje no cronograma" (circuit-scoped) card.
  const doneCount = checklist.filter((c) => c.status === "done").length;
  const total = checklist.length;
  const progress = total ? Math.round((doneCount / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PwaInstallButton />
      <header className="space-y-2">
        <div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </p>
            <h1 className="mt-1 font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
              {t("dashboard.greeting", { name: profile?.full_name?.split(" ")[0] ?? t("dashboard.brother") })}
            </h1>
          </div>
        </div>
        <div>
          <TemplateUpdatesBadge
            congregationId={
              role === "superintendent"
                ? (selected ?? visit?.congregation_id ?? null)
                : (profile?.congregation_id ?? null)
            }
          />
        </div>
      </header>


      {pendingCount > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 px-3 py-2 text-xs">
          <CloudOff className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            <strong>{pendingCount}</strong>{" "}
            {pendingCount === 1 ? t("dashboard.pendingOne") : t("dashboard.pendingMany")}{" "}
            {t("dashboard.pendingSuffix")}
          </span>
          <span className="hidden sm:inline opacity-70">{t("dashboard.pendingHint")}</span>
        </div>
      )}

      {role === "superintendent" && overdueVisits.length > 0 && (
        <div className="rounded-md border-2 border-amber-500/60 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 px-4 py-3 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-sm font-semibold">
                {overdueVisits.length === 1
                  ? t("dashboard.overdueTitle1")
                  : t("dashboard.overdueTitleN", { count: overdueVisits.length })}
              </p>
              <p className="text-xs leading-relaxed opacity-90">
                {t("dashboard.overdueHint")}
              </p>
              <ul className="space-y-1.5 pt-1">
                {overdueVisits.map((v) => (
                  <li
                    key={v.id}
                    className="flex flex-wrap items-center gap-2 text-xs bg-amber-100/60 dark:bg-amber-900/30 rounded px-2 py-1.5"
                  >
                    <span className="font-medium flex-1 min-w-0 truncate">
                      {v.title}
                      <span className="opacity-70 font-normal">
                        {" · "}{t("dashboard.endedOn")}{" "}
                        {format(parseISO(v.end_date), "dd/MM/yyyy")}
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-7 text-xs"
                      onClick={() => setOverdueDialogId(v.id)}
                    >
                      {t("dashboard.finishNow")}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {overdueVisits.map((v) => (
            <FinishVisitDialog
              key={`dlg-${v.id}`}
              visitId={v.id}
              visitTitle={v.title}
              hideTrigger
              open={overdueDialogId === v.id}
              onOpenChange={(o) => setOverdueDialogId(o ? v.id : null)}
              onFinished={() => {
                setOverdueVisits((prev) => prev.filter((x) => x.id !== v.id));
                setOverdueDialogId(null);
                if (selected === v.congregation_id) {
                  setSelected(null);
                  setActiveCongregationOverride(null);
                }
              }}
            />
          ))}
        </div>
      )}



      {((role === "superintendent" && congs.length > 0) || visit) && (
        <div className="flex items-center justify-between gap-2 print:hidden">
          {role === "superintendent" && congs.length > 0 ? (
            <Select value={selected ?? NO_CURRENT_VISIT_VALUE} onValueChange={handleSelectCong}>
              <SelectTrigger
                aria-label={t("dashboard.activeCongregation")}
                title={t("dashboard.activeCongregation")}
                className="h-8 w-auto max-w-[70%] min-w-0 gap-1.5 rounded-full border-primary/20 bg-primary/5 px-3 text-sm font-medium shadow-none"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate"><SelectValue /></span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CURRENT_VISIT_VALUE}>{t("dashboard.noVisit")}</SelectItem>
                {congs.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : <span />}
          {!visit && (
            <span className="mr-auto text-xs text-muted-foreground truncate">
              {t("dashboard.noActiveVisit")}
            </span>
          )}
          <div className="flex items-center gap-1.5 shrink-0">
          {role === "superintendent" && user && <Suspense fallback={null}><MeetingTimerButton userId={user.id} /></Suspense>}
          {role === "superintendent" && <CoupleMessagesButton threads={coupleThreads} unread={coupleUnread} onChanged={loadCouple} />}
          {role === "superintendent" && <UpcomingVisitsButton congregations={congs} />}
          {visit && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 rounded-full p-0 shrink-0"
                    aria-label={t("dashboard.visitActions", { defaultValue: "Ações" })}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onSelect={() => setFullReportOpen(true)}>
                    <FileText className="h-4 w-4 mr-2" /> {t("dashboard.executiveReport")}
                  </DropdownMenuItem>
                  {role === "superintendent" && user && (
                    <DropdownMenuItem onSelect={() => setBoardOpen(true)}>
                      <LayoutPanelTop className="h-4 w-4 mr-2" /> {t("dashboard.boardProgram", { defaultValue: "Quadro de anúncios" })}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link to="/relatorio/$visitId" params={{ visitId: visit.id }}>
                      <PrinterIcon className="h-4 w-4 mr-2" /> {t("report.print")}
                    </Link>
                  </DropdownMenuItem>
                  {role === "superintendent" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() => setFinishOpen(true)}
                      >
                        <FlagIcon className="h-4 w-4 mr-2" />
                        {t("finishVisit.trigger", { defaultValue: "Finalizar Visita" })}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {role === "superintendent" && user && boardOpen && (
                <Suspense fallback={null}>
                  <BoardProgramSheet open={boardOpen} onOpenChange={setBoardOpen} visitId={visit.id} userId={user.id} />
                </Suspense>
              )}
              <FullVisitReportDialog
                open={fullReportOpen}
                onOpenChange={setFullReportOpen}
                visitId={visit.id}
                visitTitle={visit.title}
                congregationName={congs.find((c) => c.id === visit.congregation_id)?.name}
              />
              {role === "superintendent" && (
                <FinishVisitDialog
                  visitId={visit.id}
                  visitTitle={visit.title}
                  hideTrigger
                  open={finishOpen}
                  onOpenChange={setFinishOpen}
                  onFinished={() => {
                    setOverdueVisits((prev) => prev.filter((x) => x.id !== visit.id));
                    setSelected(null);
                    setActiveCongregationOverride(null);
                  }}
                />
              )}
            </>
          )}
          </div>
        </div>
      )}

      <Dialog open={!!eventDetail} onOpenChange={(o) => { if (!o) setEventDetail(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="break-words pr-6">{eventDetail?.item.title}</DialogTitle>
          </DialogHeader>
          {eventDetail && (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                <Clock className="h-3 w-3" />
                {eventDetail.item.time ?? t("dashboard.pager.noTime", { defaultValue: "Sem horário" })}
              </div>
              {eventDetail.item.details && eventDetail.item.details.length > 0 ? (
                <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1.5">
                  {eventDetail.item.details.map((d) => (
                    <div key={d.label} className="contents">
                      <dt className="text-xs text-muted-foreground pt-0.5">{d.label}</dt>
                      <dd className="text-sm break-words whitespace-pre-wrap">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : eventDetail.item.subtitle ? (
                <p className="text-sm whitespace-pre-wrap break-words">{eventDetail.item.subtitle}</p>
              ) : null}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setEventDetail(null)}>
              {t("common.close", { defaultValue: "Fechar" })}
            </Button>
            {eventDetail && (
              <Button asChild>
                <Link to={eventDetail.to as "/cronograma"} search={{} as never} onClick={() => setEventDetail(null)}>
                  {t("dashboard.openPage", { defaultValue: "Abrir página" })}
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {(() => {
        // Etapa 4 — telas deslizantes. "Hoje"/"Amanhã" trazem a linha do tempo
        // do dia; os cartões da tela "Visita" mostram a semana inteira.
        const meetingLabels: Record<MeetingTodayItem["kind"], string> = {
          midweek: t("meetingsTalks.tabMeio", { defaultValue: "Meio de Semana" }),
          weekend: t("meetingsTalks.tabFim", { defaultValue: "Fim de Semana" }),
          pioneer: t("meetingsTalks.tabPioneiros", { defaultValue: "Pioneiros" }),
          elders: t("meetingsTalks.tabAncios", { defaultValue: "Anciãos e Servos" }),
        };
        const meetingTime = (at: string) => {
          const d = new Date(at);
          return Number.isNaN(d.getTime()) ? null : format(d, "HH:mm");
        };
        const mealLabel = (type: string) =>
          type === "lunch" ? t("dashboard.meals.lunch") : type === "dinner" ? t("dashboard.meals.dinner") : t("dashboard.meals.breakfast");
        const L = (k: string, d: string) => t(k, { defaultValue: d });
        const toDetails = (rows: Array<[string, string | null | undefined]>) =>
          rows
            .filter(([, v]) => v != null && String(v).trim())
            .map(([label, value]) => ({ label: label.replace(/:$/, ""), value: String(value) }));
        const brief = (...parts: Array<[string, string | null | undefined] | string | null | undefined>) => {
          const out: string[] = [];
          for (const p of parts) {
            if (!p) continue;
            if (typeof p === "string") { if (p.trim()) out.push(p.trim()); continue; }
            const [l, v] = p; if (v && String(v).trim()) out.push(`${l}: ${String(v).trim()}`);
          }
          return out;
        };
        const join = (...xs: Array<string | null | undefined>) => xs.filter((x) => x && x.trim()).join(" · ") || null;
        // Temas sempre primeiro; o cartão mostra 2 linhas e o resto em "Mais detalhes".
        const meetingLines = (mt: MeetingTodayItem): string[] =>
          mt.kind === "weekend" ? brief(
            mt.public_talk_theme || mt.theme ? `1) ${mt.public_talk_theme || mt.theme}` : null,
            mt.final_talk ? `2) ${mt.final_talk}` : null,
            ["Presidente", mt.chairman], ["Cântico inicial", mt.opening_song], ["Cântico final", mt.closing_song])
          : mt.kind === "midweek" ? brief(["Tema", mt.theme], ["Presidente", mt.chairman], ["Cântico final", mt.final_song], ["Oração final", mt.closing_prayer])
          : brief(["Tema", mt.theme], ["Oração inicial", mt.opening_prayer], ["Oração final", mt.closing_prayer]);
        const meetingDetailRows = (mt: MeetingTodayItem): Array<[string, string | null | undefined]> =>
          mt.kind === "midweek" ? [
            [L("meetingsTalks.midweek.chairman", "Presidente da Reunião"), mt.chairman],
            [L("meetingsTalks.midweek.serviceTalk", "Tema: Discurso de serviço"), mt.theme],
            [L("meetingsTalks.fromTemplate.finalSong", "Cântico final"), mt.final_song],
            [L("meetingsTalks.midweek.closingPrayer", "Oração Final"), mt.closing_prayer],
            [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
          ] : mt.kind === "weekend" ? [
            [L("meetingsTalks.fromTemplate.openingSong", "Cântico inicial"), mt.opening_song],
            [L("meetingsTalks.weekend.publicTalk", "Discurso Público"), mt.public_talk_theme],
            [L("meetingsTalks.weekend.finalTalk", "Discurso Final"), mt.final_talk],
            [L("meetingsTalks.fromTemplate.closingSong", "Cântico final"), mt.closing_song],
            [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
          ] : [
            [L(`meetingsTalks.${mt.kind}.theme`, "Tema:"), mt.theme],
            [L(`meetingsTalks.${mt.kind}.openingPrayer`, "Oração Inicial"), mt.opening_prayer],
            [L(`meetingsTalks.${mt.kind}.closingPrayer`, "Oração Final"), mt.closing_prayer],
            [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
          ];
        const sources: TimelineSource[] = [
          ...(role === "superintendent"
            ? circuitToday.map((e) => ({
                id: `c-${e.id}`, kind: "schedule" as const, date: e.event_date, time: e.start_time,
                title: e.title, subtitle: e.location,
                details: toDetails([[L("schedule.location", "Local"), e.location]]),
              }))
            : events.map((e) => ({
                id: `s-${e.id}`, kind: "schedule" as const, date: e.event_date, time: e.start_time,
                title: e.title, subtitle: e.location,
                details: toDetails([[L("schedule.location", "Local"), e.location]]),
              }))),
          ...fieldMeetingsWeek.map((f) => ({
            id: `f-${f.id}`, kind: "field" as const, date: f.event_date, time: f.meeting_time,
            title: `${t("dashboard.fieldMeeting")} · ${fieldModalityText(f.modality, f.modality_other)}`,
            subtitle: f.meeting_location,
            lines: brief(join(f.territory_number ? `Território ${f.territory_number}` : null, f.territory_location), join(f.auxiliary_leaders ? `Dirige: ${f.auxiliary_leaders}` : null, f.closing_prayer ? `Oração: ${f.closing_prayer}` : null)),
            details: toDetails([
              [L("meetingsTalks.field.location", "Local da Reunião de Campo"), f.meeting_location],
              [`${L("dashboard.territory", "Território")} S-13`, f.territory_number],
              [L("meetingsTalks.field.territoryLocation", "Localização do território"), f.territory_location],
              [L("meetingsTalks.field.auxiliaryLeaders", "Dirigentes auxiliares"), f.auxiliary_leaders],
              [L("meetingsTalks.field.closingPrayer", "Oração final"), f.closing_prayer],
            ]),
          })),
          ...assignmentsWeek.map((a) => ({
            id: `a-${a.id}`, kind: "study" as const, date: a.event_date, time: a.meeting_time,
            title: `${ministryModalityLabel(a.ministry_modality)}${a.acompanhante ? ` · ${a.acompanhante}` : ""}`,
            subtitle: a.meeting_point,
            details: toDetails([
              [L("fieldStudies.meetingPoint", "Local de encontro"), a.meeting_point],
              [L("fieldStudies.companion", "Acompanhante para estudos"), a.acompanhante],
              [L("fieldStudies.companionFor", "Acompanhante para"), a.acompanhante_for ? (ACOMPANHANTE_FOR_LABEL[a.acompanhante_for] ?? a.acompanhante_for) : null],
              [L("fieldStudies.contactPhone", "Telefone de contato"), a.contact_phone],
              [L("schedule.notes", "Observações"), a.notes],
            ]),
          })),
          ...mealsWeek.map((m) => ({
            id: `m-${m.id}`, kind: "meal" as const, date: m.meal_date, time: m.meal_time,
            title: `${mealLabel(m.type)}${m.host_name ? ` · ${m.host_name}` : ""}`,
            subtitle: m.location,
            lines: brief(["Telefone", m.contact_phone]),
            details: toDetails([
              [L("meals.host", "Anfitrião"), m.host_name],
              [L("schedule.location", "Local"), m.location],
              [L("fieldStudies.contactPhone", "Telefone de contato"), m.contact_phone],
              [L("schedule.notes", "Observações"), m.notes],
            ]),
          })),
          ...meetingsWeek.map((mt) => ({
            id: `r-${mt.kind}`, kind: "meeting" as const, date: mt.date, time: meetingTime(mt.meeting_at),
            title: meetingLabels[mt.kind],
            subtitle: mt.location,
            lines: meetingLines(mt),
            details: toDetails(meetingDetailRows(mt)),
          })),
          ...transportsWeek.map((tr) => ({
            id: `t-${tr.id}`, kind: "transport" as const, date: tr.event_date, time: tr.departure_time,
            title: `${t("sidebar.transport")} · ${tr.driver_name}`,
            subtitle: tr.description,
            lines: brief(join(tr.departure_time ? `Saída ${tr.departure_time.slice(0, 5)}` : null, tr.return_time ? `Retorno ${tr.return_time.slice(0, 5)}` : null), ["Telefone", tr.contact_phone]),
            details: toDetails([
              [L("transport.driver", "Motorista"), tr.driver_name],
              [L("transport.departure", "Saída"), tr.departure_time?.slice(0, 5)],
              [L("transport.return", "Retorno"), tr.return_time?.slice(0, 5)],
              [L("fieldStudies.contactPhone", "Telefone de contato"), tr.contact_phone],
              [L("transport.description", "Descrição"), tr.description],
              [L("schedule.notes", "Observações"), tr.notes],
            ]),
          })),
        ];
        const KIND_META: Record<TimelineKind, { icon: React.ComponentType<{ className?: string }>; to: string }> = {
          schedule: { icon: CalendarDays, to: "/cronograma" },
          field: { icon: Users, to: "/reunioes-discursos" },
          study: { icon: BookOpen, to: "/escala" },
          meal: { icon: UtensilsCrossed, to: "/refeicoes" },
          meeting: { icon: CalendarDays, to: "/reunioes-discursos" },
          transport: { icon: Car, to: "/transporte" },
        };
        const renderTimeline = (dateIso: string, id: string, title: string) => {
          const items = buildDayTimeline(sources, dateIso);
          return (
            <CollapsibleCard
              id={id}
              accent="visit"
              icon={<CalendarDays className="h-4 w-4 text-primary" />}
              title={`${title} · ${format(parseISO(dateIso), "EEE, dd/MM", { locale: ptBR })}`}
              headerRight={
                <Link to="/cronograma" search={{ event: undefined, action: undefined, title: undefined, location: undefined, notes: undefined, companion: undefined, congId: undefined, view: undefined }} className="text-primary text-xs font-medium inline-flex items-center hover:underline shrink-0">
                  {t("common.viewAll")} <ChevronRight className="h-3 w-3" />
                </Link>
              }
            >
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("dashboard.todayBlockEmpty")}</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((it, i) => {
                    const meta = KIND_META[it.kind];
                    const Icon = meta.icon;
                    const showNoTime = it.time === null && (i === 0 || items[i - 1].time !== null);
                    return (
                      <li key={it.id}>
                        {showNoTime && (
                          <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold mb-1 mt-2">
                            {t("dashboard.pager.noTime", { defaultValue: "Sem horário" })}
                          </div>
                        )}
                        <div className="rounded-md border bg-card">
                        <button type="button" onClick={() => setEventDetail({ item: it, to: meta.to })} className="w-full text-left flex items-start gap-3 p-2 rounded-md hover:bg-accent/40 transition-colors">
                          <div className="text-xs font-semibold text-primary px-2 py-1 rounded bg-primary/10 min-w-[58px] text-center">
                            <Clock className="inline h-3 w-3 mr-0.5" />
                            {it.time ?? "—"}
                          </div>
                          <Icon className="h-4 w-4 text-primary shrink-0 mt-1" />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm break-words">{it.title}</div>
                            {it.subtitle && (
                              <div className="text-xs text-muted-foreground flex items-start gap-1 break-words">
                                <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                                <span className="whitespace-pre-wrap">{it.subtitle}</span>
                              </div>
                            )}
                            {(expandedAgenda.has(it.id) ? it.lines : it.lines?.slice(0, 2))?.map((ln, i) => (
                              <div key={i} className="text-xs text-muted-foreground break-words">{ln}</div>
                            ))}
                          </div>
                        </button>
                        {(it.lines?.length ?? 0) > 2 && (
                          <button
                            type="button"
                            aria-expanded={expandedAgenda.has(it.id)}
                            onClick={() => setExpandedAgenda((prev) => {
                              const next = new Set(prev);
                              if (next.has(it.id)) next.delete(it.id); else next.add(it.id);
                              return next;
                            })}
                            className="w-full min-h-[44px] pl-[104px] pr-2 text-left text-xs font-medium text-primary inline-flex items-center gap-1 border-t"
                          >
                            {expandedAgenda.has(it.id)
                              ? <>{t("common.less", { defaultValue: "Menos" })} <ChevronUp className="h-3 w-3" /></>
                              : <>{t("common.moreDetails", { defaultValue: "Mais detalhes" })} <ChevronDown className="h-3 w-3" /></>}
                          </button>
                        )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CollapsibleCard>
          );
        };
        function WeekGroups<T>({ items, getDate, render }: { items: T[]; getDate: (x: T) => string; render: (x: T) => React.ReactNode }) {
          const groups = groupByDate(items, getDate);
          if (groups.length === 0) {
            return <p className="text-sm text-muted-foreground">{t("dashboard.pager.noActivityWeek", { defaultValue: "Nada registrado nesta semana." })}</p>;
          }
          return (
            <div className="space-y-4">
              {groups.map((g) => (
                <div key={g.date} className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {format(parseISO(g.date), "EEEE, dd/MM", { locale: ptBR })}
                    {g.date === today && (
                      <span className="normal-case tracking-normal px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px]">
                        {t("dashboard.pager.today", { defaultValue: "Hoje" })}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-3">{g.items.map(render)}</ul>
                </div>
              ))}
            </div>
          );
        }
        const viewAll = (to: string) => (
          <Link to={to} className="text-primary text-xs font-medium inline-flex items-center hover:underline shrink-0">
            {t("common.viewAll")} <ChevronRight className="h-3 w-3" />
          </Link>
        );
        const meetingsWeekCard = visit && (
          <CollapsibleCard
            id="visit-meetings-today"
            accent="meetings"
            icon={<CalendarDays className="h-4 w-4 text-primary" />}
            title={t("dashboard.pager.meetingsWeek", { defaultValue: "Reuniões da semana" })}
            headerRight={viewAll("/reunioes-discursos")}
          >
            <WeekGroups
              items={meetingsWeek}
              getDate={(mt) => mt.date}
              render={(mt) => {
                const time = meetingTime(mt.meeting_at);
                const L = (k: string, d: string) => t(k, { defaultValue: d });
                const rows: Array<[string, string | null | undefined]> =
                  mt.kind === "midweek" ? [
                    [L("meetingsTalks.midweek.chairman", "Presidente da Reunião"), mt.chairman],
                    [L("meetingsTalks.midweek.serviceTalk", "Tema: Discurso de serviço"), mt.theme],
                    [L("meetingsTalks.fromTemplate.finalSong", "Cântico final"), mt.final_song],
                    [L("meetingsTalks.midweek.closingPrayer", "Oração Final"), mt.closing_prayer],
                  ] : mt.kind === "weekend" ? [
                    [L("meetingsTalks.fromTemplate.openingSong", "Cântico inicial"), mt.opening_song],
                    [L("meetingsTalks.weekend.publicTalk", "Discurso Público"), mt.public_talk_theme],
                    [L("meetingsTalks.weekend.finalTalk", "Discurso Final"), mt.final_talk],
                    [L("meetingsTalks.fromTemplate.closingSong", "Cântico final"), mt.closing_song],
                  ] : [
                    [L(`meetingsTalks.${mt.kind}.theme`, "Tema:"), mt.theme],
                    [L(`meetingsTalks.${mt.kind}.openingPrayer`, "Oração Inicial"), mt.opening_prayer],
                    [L(`meetingsTalks.${mt.kind}.closingPrayer`, "Oração Final"), mt.closing_prayer],
                    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
                  ];
                const filled = rows.filter(([, v]) => v && String(v).trim());
                return (
                  <li key={mt.kind} className="text-sm space-y-1.5 pb-2 border-b border-border/50 last:border-b-0 last:pb-0">
                    <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                      {meetingLabels[mt.kind]}{time && time !== "00:00" ? ` · ${time}` : ""}
                    </span>
                    {filled.length > 0 && (
                      <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1">
                        {filled.map(([label, value]) => (
                          <div key={label} className="contents">
                            <dt className="text-xs text-muted-foreground pt-0.5">{label.replace(/:$/, "")}</dt>
                            <dd className="text-sm break-words whitespace-normal">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                );
              }}
            />
          </CollapsibleCard>
        );
        const visitWeekCards = visit && (
          <div className="space-y-6 lg:contents">
            {access.on("field") && (<CollapsibleCard id="visit-field-meeting" accent="meetings" icon={<Users className="h-4 w-4 text-primary" />} title={t("dashboard.fieldMeeting")} headerRight={viewAll("/reunioes-discursos")}>
              <WeekGroups
                items={fieldMeetingsWeek}
                getDate={(f) => f.event_date}
                render={(f) => {
                  const L = (k: string, d: string) => t(k, { defaultValue: d });
                  const rows: Array<[string, string | null]> = [
                    [L("meetingsTalks.field.location", "Local da Reunião de Campo"), f.meeting_location],
                    [`${t("dashboard.territory", { defaultValue: "Território" })} S-13`, f.territory_number],
                    [L("meetingsTalks.field.territoryLocation", "Localização do território"), f.territory_location],
                    [L("meetingsTalks.field.auxiliaryLeaders", "Dirigentes auxiliares"), f.auxiliary_leaders],
                    [L("meetingsTalks.field.closingPrayer", "Oração final"), f.closing_prayer],
                  ];
                  const filled = rows.filter(([, v]) => v && v.trim());
                  return (
                    <li key={f.id} className="text-sm space-y-1.5 pb-2 border-b border-border/50 last:border-b-0 last:pb-0">
                      <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                        {f.period}{f.meeting_time ? ` · ${f.meeting_time.slice(0, 5)}` : ""} · {fieldModalityText(f.modality, f.modality_other)}
                      </span>
                      {filled.length > 0 && (
                        <dl className="grid grid-cols-1 gap-y-1 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-x-3">
                          {filled.map(([label, value]) => (
                            <div key={label} className="contents">
                              <dt className="text-xs text-muted-foreground pt-0.5">{label.replace(/:$/, "")}</dt>
                              <dd className="text-sm break-words whitespace-pre-wrap">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </li>
                  );
                }}
              />
            </CollapsibleCard>)}

            {access.on("studies") && (<CollapsibleCard id="visit-studies" accent="elder" icon={<BookOpen className="h-4 w-4 text-primary" />} title={t("dashboard.studiesVisits")} headerRight={viewAll("/escala")}>
              <WeekGroups
                items={assignmentsWeek}
                getDate={(a) => a.event_date}
                render={(a) => {
                  const L = (k: string, d: string) => t(k, { defaultValue: d });
                  const rows: Array<[string, string | null]> = [
                    ["Modalidade", ministryModalityLabel(a.ministry_modality)],
                    [L("fieldStudies.meetingPoint", "Local de encontro"), a.meeting_point],
                    [L("fieldStudies.companion", "Acompanhante para estudos"), a.acompanhante],
                    [L("fieldStudies.companionFor", "Acompanhante para"), a.acompanhante_for ? (ACOMPANHANTE_FOR_LABEL[a.acompanhante_for] ?? a.acompanhante_for) : null],
                    [L("fieldStudies.contactPhone", "Telefone de contato"), a.contact_phone],
                    [L("schedule.notes", "Observações"), a.notes],
                  ];
                  const filled = rows.filter(([, v]) => v && v.trim());
                  return (
                    <li key={a.id} className="text-sm space-y-1.5 pb-2 border-b border-border/50 last:border-b-0 last:pb-0">
                      <span className="inline-flex px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs">
                        {a.period}{a.meeting_time ? ` · ${a.meeting_time.slice(0, 5)}` : ""}
                      </span>
                      {filled.length > 0 && (
                        <dl className="grid grid-cols-1 gap-y-1 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-x-3">
                          {filled.map(([label, value]) => (
                            <div key={label} className="contents">
                              <dt className="text-xs text-muted-foreground pt-0.5">{label}</dt>
                              <dd className="text-sm break-words whitespace-pre-wrap">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </li>
                  );
                }}
              />
            </CollapsibleCard>)}

            {access.on("meals") && (<CollapsibleCard id="visit-meals" accent="meals" icon={<UtensilsCrossed className="h-4 w-4 text-primary" />} title={t("dashboard.pager.mealsWeek", { defaultValue: "Refeições da semana" })} headerRight={viewAll("/refeicoes")}>
              <WeekGroups
                items={mealsWeek}
                getDate={(m) => m.meal_date}
                render={(m) => (
                  <li key={m.id} className="text-sm flex items-start gap-2">
                    <span className="inline-flex shrink-0 px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs">
                      {mealLabel(m.type)}{m.meal_time ? ` · ${m.meal_time.slice(0, 5)}` : ""}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {m.host_name && <div className="font-medium break-words">{m.host_name}</div>}
                      {m.location && (
                        <div className="text-xs text-muted-foreground break-words flex items-start gap-1">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0" /><span>{m.location}</span>
                        </div>
                      )}
                      {m.contact_phone && <div className="text-xs text-muted-foreground break-words">📞 {m.contact_phone}</div>}
                      {m.notes && <div className="text-xs text-muted-foreground break-words whitespace-pre-wrap">{m.notes}</div>}
                    </div>
                  </li>
                )}
              />
            </CollapsibleCard>)}

            {access.on("transport") && (<CollapsibleCard id="visit-transport" accent="checklist" icon={<Car className="h-4 w-4 text-primary" />} title={t("dashboard.pager.transportWeek", { defaultValue: "Transporte da semana" })} headerRight={viewAll("/transporte")}>
              <WeekGroups
                items={transportsWeek}
                getDate={(tr) => tr.event_date}
                render={(tr) => (
                  <li key={tr.id} className="text-sm space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      {(tr.departure_time || tr.return_time) && (
                        <span className="inline-flex shrink-0 px-2 py-0.5 rounded bg-accent text-accent-foreground text-xs">
                          {tr.departure_time?.slice(0, 5) ?? "—"}{tr.return_time ? ` → ${tr.return_time.slice(0, 5)}` : ""}
                        </span>
                      )}
                      <span className="font-medium break-words">{tr.driver_name}</span>
                    </div>
                    {tr.contact_phone && <div className="text-xs text-muted-foreground break-words">📞 {tr.contact_phone}</div>}
                    {tr.description && <div className="text-xs text-muted-foreground break-words whitespace-pre-wrap">{tr.description}</div>}
                    {tr.notes && <div className="text-xs text-muted-foreground break-words whitespace-pre-wrap">{tr.notes}</div>}
                  </li>
                )}
              />
            </CollapsibleCard>)}
          </div>
        );
        const pages = [
          {
            id: "hoje",
            label: t("dashboard.pager.tabAgenda", { defaultValue: "Agenda" }),
            content: (
              <>
      {refIso !== today && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-3 py-2">
          <span className="text-xs font-medium">
            Vendo semana de {format(startOfWeek(parseISO(refIso), { weekStartsOn: 1 }), "dd/MM")} – {format(endOfWeek(parseISO(refIso), { weekStartsOn: 1 }), "dd/MM")}
          </span>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => pickRef(today)}>
            {t("dashboard.pager.backToToday", { defaultValue: "Voltar para hoje" })}
          </Button>
        </div>
      )}
      {(
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-1 min-w-0">
            <DayPillsStrip
              pills={agendaPills}
              viewedIso={agendaIso}
              todayIso={today}
              todayLabel={t("dashboard.today", { defaultValue: "Hoje" })}
              ariaLabel={t("dashboard.pager.agendaDays", { defaultValue: "Dias da agenda" })}
              onPick={setAgendaIso}
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="icon" className="shrink-0 h-8 w-8" aria-label="Escolher data">
                <CalendarDays className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                locale={ptBR}
                selected={parseISO(refIso)}
                onSelect={(d) => d && pickRef(format(d, "yyyy-MM-dd"))}
                initialFocus
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
          {agendaIso !== today && refIso === today && (
            <Button type="button" variant="outline" size="sm" className="shrink-0 h-8 text-xs" onClick={() => setAgendaIso(today)}>
              {t("dashboard.pager.backToToday", { defaultValue: "Voltar para hoje" })}
            </Button>
          )}
        </div>
      )}
      {!visit && (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">
              {t("dashboard.noActiveVisitMsg")}{" "}
              {role === "superintendent" ? (
                <Link to="/configuracoes" className="text-primary font-medium hover:underline">
                  {t("dashboard.registerNewVisit")}
                </Link>
              ) : (
                t("dashboard.waitSuper")
              )}
            </p>
          </CardContent>
        </Card>
      )}
      {visit &&
        visit.title === "Visita SCS" &&
        (() => {
          const v = visit as unknown as {
            substitute_name?: string | null;
            substitute_phone?: string | null;
            substitute_email?: string | null;
          };
          if (!v.substitute_name && !v.substitute_phone && !v.substitute_email) return null;
          return (
            <Card className="shadow-card border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                    {t("dashboard.scsSubstitute")}
                  </div>
                  {v.substitute_name && (
                    <div className="text-lg font-bold mt-0.5 break-words">{v.substitute_name}</div>
                  )}
                  <p className="text-sm text-muted-foreground mt-2">{t("dashboard.scsContactHint")}</p>
                  <div className="mt-3 rounded-xl bg-background/70 divide-y divide-border overflow-hidden">
                    {v.substitute_phone && (
                      <a href={telHref(v.substitute_phone)} className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium active:bg-muted">
                        <span>📞</span><span className="flex-1 break-all">{v.substitute_phone}</span><span className="text-muted-foreground">›</span>
                      </a>
                    )}
                    {v.substitute_email && (
                      <a href={`mailto:${v.substitute_email}`} className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium active:bg-muted">
                        <span>✉</span><span className="flex-1 break-all">{v.substitute_email}</span><span className="text-muted-foreground">›</span>
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}
                {renderTimeline(agendaIso, "super-today-circuit", t("dashboard.todayBlockTitle"))}
              </>
            ),
          },
          ...(role === "superintendent"
            ? [{
                id: "esbocos",
                label: t("dashboard.pager.tabOutlines", { defaultValue: "Esboços" }),
                content: (
                  <>
        {user && <Suspense fallback={null}><ToCommentDashboardCard userId={user.id} /></Suspense>}
        <CollapsibleCard id="notes-field" accent="notes" icon={<BookOpen className="h-4 w-4 text-primary" />} title={t("dashboard.studyNotesOutlinesTab")}>
              {outlinesPreview.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("dashboard.studyNotesEmptyOutlines")}</p>
              ) : (
                <div className="relative">
                  {/* Lista vertical: ~3 itens visíveis, rola por todas. */}
                  <ul
                    className="space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]"
                    style={{ maxHeight: "min(18rem, 60vh)" }}
                  >
                    {outlinesPreview.map((o) => (
                      <li key={o.key}>
                        <OutlinePreviewRow
                          note={o}
                          openPref={openPref}
                          onSetPref={setOpenPref}
                          onOpenFullscreen={() => setFullscreenNoteId(o.id)}
                        />
                      </li>
                    ))}
                  </ul>
                  {outlinesPreview.length > 3 && (
                    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-background to-transparent" />
                  )}
                </div>
              )}
        </CollapsibleCard>
        <CollapsibleCard id="notes-week" accent="notes" icon={<BookOpen className="h-4 w-4 text-primary" />} title={t("dashboard.studyNotesWeekOutlinesTab")}>
              {weekOutlinesPreview.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("dashboard.studyNotesEmptyWeekOutlines")}</p>
              ) : (
                <div className="relative">
                  <ul
                    className="space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]"
                    style={{ maxHeight: "min(18rem, 60vh)" }}
                  >
                    {weekOutlinesPreview.map((o) => (
                      <li key={o.key}>
                        <OutlinePreviewRow
                          note={o}
                          openPref={openPref}
                          onSetPref={setOpenPref}
                          onOpenFullscreen={() => setFullscreenNoteId(o.id)}
                        />
                      </li>
                    ))}
                  </ul>
                  {weekOutlinesPreview.length > 3 && (
                    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-background to-transparent" />
                  )}
                </div>
              )}
        </CollapsibleCard>
                  </>
                ),
              }]
            : []),
          ...(visit
            ? [{ id: "visita", label: t("dashboard.pager.tabVisit", { defaultValue: "Visita" }), content: <>{meetingsWeekCard}{visitWeekCards}</> }]
            : []),
          ...(visit
            ? [{
                id: "pastoreio",
                label: t("dashboard.pager.tabPastoral", { defaultValue: "Anciãos" }),
                content: (
                  <>
      <Suspense fallback={null}><ElderAgendaDashboardCard visitId={visit.id} /></Suspense>
      {role === "superintendent" && visit && (
        <CollapsibleCard
          id="super-elder-program"
          accent="elder"
          icon={<CuteSheepIcon className="h-4 w-4 text-primary" />}
          title="Pastoreiem o Rebanho de Deus"
          headerRight={
            <Link
              to="/programa-ancioes"
              className="text-primary text-xs font-medium inline-flex items-center hover:underline shrink-0"
            >
              {t("common.viewAll")} <ChevronRight className="h-3 w-3" />
            </Link>
          }
        >
          <Tabs defaultValue="pastoral" className="w-full min-w-0 overflow-hidden">
            <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4 items-stretch gap-1">
              <TabsTrigger value="pastoral" className="h-auto min-h-9 whitespace-normal break-words px-1.5 py-1.5 text-[11px] leading-tight sm:px-3 sm:text-sm">
                Pastoreio
              </TabsTrigger>
              <TabsTrigger value="encouragement" className="h-auto min-h-9 whitespace-normal break-words px-1.5 py-1.5 text-[11px] leading-tight sm:px-3 sm:text-sm">
                Encorajamento
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="h-auto min-h-9 whitespace-normal break-words px-1.5 py-1.5 text-[11px] leading-tight sm:px-3 sm:text-sm">
                Recomendações
              </TabsTrigger>
              <TabsTrigger value="local" className="h-auto min-h-9 whitespace-normal break-words px-1.5 py-1.5 text-[11px] leading-tight sm:px-3 sm:text-sm">
                Assuntos Locais
              </TabsTrigger>
            </TabsList>
            {([
              { key: "pastoral", items: elderPastoral, detailsKey: "elder-pastoral" as const, label: "Pastoreio" },
              { key: "encouragement", items: elderEncouragement, detailsKey: "elder-encouragement" as const, label: "Encorajamento" },
              { key: "recommendations", items: elderRecommendations, detailsKey: "elder-recommendations" as const, label: "Recomendações" },
              { key: "local", items: elderLocal, detailsKey: "elder-local" as const, label: "Assuntos Locais" },
            ] as const).map(({ key, items, detailsKey, label }) => (
              <TabsContent key={key} value={key} className="mt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenDetails(detailsKey)}
                    aria-label={t("dashboard.viewDayDetails", { defaultValue: "Ver detalhes" })}
                    title={t("dashboard.viewDayDetails", { defaultValue: "Ver detalhes" })}
                    className="text-muted-foreground hover:text-primary"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum item registrado.</p>
                ) : (
                  <div className="relative">
                    <ul
                      className="space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]"
                      style={{ maxHeight: "min(18rem, 60vh)" }}
                    >
                      {items.map((ev) => {
                        const primary =
                          ev.section === "pastoral"
                            ? (ev.family_name || ev.slot_label || "Família")
                            : ev.section === "encouragement"
                            ? (ev.person_name || "—")
                            : ev.section === "recommendations"
                            ? (ev.full_name || "—")
                            : (ev.subject || "—");
                        const secondary =
                          ev.section === "pastoral"
                            ? [ev.slot_label, ev.address].filter(Boolean).join(" · ")
                            : ev.section === "encouragement"
                            ? [encouragementCategoryLabel(ev.category), ev.contact].filter(Boolean).join(" · ")
                            : ev.section === "recommendations"
                            ? [recommendationPurposeLabel(ev.purpose), ev.field_group, ev.info].filter(Boolean).join(" · ")
                            : [ev.suggested_by, ev.info].filter(Boolean).join(" · ");
                        return (
                          <li
                            key={ev.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedElderItem(ev as unknown as ElderItemLike)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setSelectedElderItem(ev as unknown as ElderItemLike);
                              }
                            }}
                            className="flex items-start gap-2 p-2 rounded-md border bg-card min-w-0 cursor-pointer hover:border-primary/50"
                          >
                            <Heart className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm whitespace-normal break-words [overflow-wrap:anywhere]">
                                {primary}
                              </div>
                              {secondary && (
                                <div className="text-xs text-muted-foreground whitespace-normal break-words">
                                  {secondary}
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {items.length > 3 && (
                      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-background to-transparent" />
                    )}
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CollapsibleCard>
      )}
      {role === "superintendent" && visit && (
        <CollapsibleCard id="notes-recommended" accent="notes" icon={<FileText className="h-4 w-4 text-primary" />} title={t("dashboard.recommendedCardTitle", { defaultValue: "Notas do SC – Recomendados" })}>
              {recomendadosPreview.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("dashboard.studyNotesEmptyRecomendados")}</p>
              ) : (
                <ul className="space-y-2">
                  {recomendadosPreview.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => setRecomendadoOpen(n)}
                        className="w-full text-left flex items-start gap-2 p-2 rounded-md border bg-card hover:bg-accent/40 transition-colors min-w-0"
                      >
                        <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm whitespace-normal break-words [overflow-wrap:anywhere]">
                            {(n.payload?.nome?.trim() || n.title || "(sem título)")}
                          </div>
                          {n.payload?.tipo && (
                            <div className="text-xs text-muted-foreground whitespace-normal break-words">
                              {n.payload.tipo}
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(n.updated_at), { addSuffix: true, locale: ptBR })}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
        </CollapsibleCard>
      )}
      {visit && access.on("checklist") && (
        <div className="grid gap-4">
          <CollapsibleCard
            id="visit-checklist"
          accent="checklist"
            icon={<ListChecks className="h-4 w-4 text-primary" />}
            title={t("dashboard.checklistTitle")}
            headerRight={
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenDetails("checklist")}
                  aria-label={t("dashboard.viewDayDetails", { defaultValue: "Ver detalhes do dia" })}
                  title={t("dashboard.viewDayDetails", { defaultValue: "Ver detalhes do dia" })}
                  className="text-muted-foreground hover:text-primary"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <Link
                  to="/checklist"
                  className="text-primary text-xs font-medium inline-flex items-center hover:underline"
                >
                  {t("common.viewAll")} <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            }
          >
            <div className="flex items-end justify-between mb-2">
              <div>
                <div className="text-3xl font-bold">{progress}%</div>
                <div className="text-xs text-muted-foreground">
                  {t("dashboard.doneOf", { done: doneCount, total })}
                </div>
              </div>
            </div>
            <Progress value={progress} className="h-2" />
          </CollapsibleCard>
        </div>
      )}
                  </>
                ),
              }]
            : []),
        ];
        return (
          <>
            {user && <EventReminderSync items={sources} scope={user.id} role={role === "elder" ? "elder" : "superintendent"} />}
            <DashboardPager pages={pages} unreadLabel={t("dashboard.pager.unreadMessages", { defaultValue: "Recados não lidos" })} />
          </>
        );
      })()}


      {/* Popups "Ver detalhes do dia" — somente leitura, reaproveitam os dados já carregados. */}
      {(() => {
        const dayLabel = format(viewedDate, "dd/MM/yyyy");
        const closeDetails = () => setOpenDetails(null);
        return (
          <>
            <DayDetailsDialog
              open={openDetails === "field"}
              onOpenChange={(o) => !o && closeDetails()}
              title={`${t("dashboard.fieldMeeting")} · ${dayLabel}`}
            >
              {fieldMeetings.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-4">
                  {fieldMeetings.map((f) => (
                    <li key={f.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                      <div className="font-medium">
                        {f.period}
                        {f.meeting_time ? ` · ${f.meeting_time.slice(0, 5)}` : ""}
                        {" · "}
                        <span className="text-xs text-muted-foreground">
                          {fieldModalityText(f.modality, f.modality_other)}
                        </span>
                      </div>
                      {f.meeting_location && (
                        <div className="text-xs text-muted-foreground flex items-start gap-1">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                          <span className="whitespace-pre-wrap break-words">{f.meeting_location}</span>
                        </div>
                      )}
                      {(f.territory_number || f.territory_location) && (
                        <div className="text-xs">
                          <span className="text-muted-foreground font-medium">{t("dashboard.territory")} S-13: </span>
                          {f.territory_number || "—"}
                          {f.territory_location ? ` · ${f.territory_location}` : ""}
                        </div>
                      )}
                      {f.auxiliary_leaders && (
                        <div className="text-xs whitespace-pre-wrap break-words">
                          <span className="text-muted-foreground">{t("dashboard.arrangements")} </span>
                          {f.auxiliary_leaders}
                        </div>
                      )}
                      {f.closing_prayer && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">{t("dashboard.closingPrayer")} </span>
                          {f.closing_prayer}
                        </div>
                      )}
                      {f.observations && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">
                          {f.observations}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DayDetailsDialog>

            <DayDetailsDialog
              open={openDetails === "studies"}
              onOpenChange={(o) => !o && closeDetails()}
              title={`${t("dashboard.studiesVisits")} · ${dayLabel}`}
            >
              {assignments.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-4">
                  {assignments.map((a) => (
                    <li key={a.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                      <div className="font-medium">
                        {a.period}
                        {a.meeting_time ? ` · ${a.meeting_time.slice(0, 5)}` : ""}
                        {` · ${ministryModalityLabel(a.ministry_modality)}`}
                      </div>
                      {a.acompanhante && (
                        <div>
                          {a.acompanhante}
                          {a.acompanhante_for
                            ? ` → ${ACOMPANHANTE_FOR_LABEL[a.acompanhante_for] ?? a.acompanhante_for}`
                            : ""}
                        </div>
                      )}
                      {a.meeting_point && (
                        <div className="text-xs text-muted-foreground flex items-start gap-1">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                          <span className="whitespace-pre-wrap break-words">{a.meeting_point}</span>
                        </div>
                      )}
                      {a.contact_phone && (
                        <div className="text-xs">📞 {a.contact_phone}</div>
                      )}
                      {a.notes && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{a.notes}</div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DayDetailsDialog>

            <DayDetailsDialog
              open={openDetails === "meals"}
              onOpenChange={(o) => !o && closeDetails()}
              title={`${t("dashboard.mealsToday")} · ${dayLabel}`}
            >
              {meals.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-4">
                  {meals.map((m) => (
                    <li key={m.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                      <div className="font-medium">
                        {m.type === "lunch"
                          ? t("dashboard.meals.lunch")
                          : m.type === "dinner"
                            ? t("dashboard.meals.dinner")
                            : t("dashboard.meals.breakfast")}
                        {m.meal_time ? ` · ${m.meal_time.slice(0, 5)}` : ""}
                      </div>
                      {m.host_name && <div>{m.host_name}</div>}
                      {m.location && (
                        <div className="text-xs text-muted-foreground flex items-start gap-1">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                          <span className="whitespace-pre-wrap break-words">{m.location}</span>
                        </div>
                      )}
                      {m.contact_phone && (
                        <div className="text-xs">📞 {m.contact_phone}</div>
                      )}
                      {m.notes && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{m.notes}</div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DayDetailsDialog>

            <DayDetailsDialog
              open={openDetails === "meetings"}
              onOpenChange={(o) => !o && closeDetails()}
              title={`${t("dashboard.meetingsToday", { defaultValue: "Reuniões de hoje" })} · ${dayLabel}`}
            >
              {meetingsToday.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-4">
                  {meetingsToday.map((mt) => {
                    const labels: Record<MeetingTodayItem["kind"], string> = {
                      midweek: t("meetingsTalks.tabMeio", { defaultValue: "Meio de Semana" }),
                      weekend: t("meetingsTalks.tabFim", { defaultValue: "Fim de Semana" }),
                      pioneer: t("meetingsTalks.tabPioneiros", { defaultValue: "Pioneiros" }),
                      elders: t("meetingsTalks.tabAncios", { defaultValue: "Anciãos e Servos" }),
                    };
                    const time = (() => {
                      try {
                        const d = new Date(mt.meeting_at);
                        return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
                      } catch { return ""; }
                    })();
                    return (
                      <li key={mt.kind} className="space-y-1 border-l-2 border-primary/30 pl-3">
                        <div className="font-medium">
                          {labels[mt.kind]}
                          {time ? ` · ${time}` : ""}
                        </div>
                        {mt.theme && (
                          <div className="whitespace-pre-wrap break-words">{mt.theme}</div>
                        )}
                        {mt.public_talk_theme && mt.public_talk_theme !== mt.theme && (
                          <div className="text-xs whitespace-pre-wrap break-words">
                            <span className="text-muted-foreground">{t("dashboard.publicTalk", { defaultValue: "Discurso público:" })} </span>
                            {mt.public_talk_theme}
                          </div>
                        )}
                        {mt.chairman && (
                          <div className="text-xs">
                            <span className="text-muted-foreground">{t("dashboard.chairman", { defaultValue: "Presidência:" })} </span>
                            {mt.chairman}
                          </div>
                        )}
                        {mt.opening_prayer && (
                          <div className="text-xs">
                            <span className="text-muted-foreground">{t("dashboard.openingPrayer", { defaultValue: "Oração inicial:" })} </span>
                            {mt.opening_prayer}
                          </div>
                        )}
                        {mt.closing_prayer && (
                          <div className="text-xs">
                            <span className="text-muted-foreground">{t("dashboard.closingPrayer")} </span>
                            {mt.closing_prayer}
                          </div>
                        )}
                        {mt.location && (
                          <div className="text-xs text-muted-foreground flex items-start gap-1">
                            <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                            <span className="whitespace-pre-wrap break-words">{mt.location}</span>
                          </div>
                        )}
                        {(() => {
                          const songLabel = t("meetingsTalks.fromTemplate.openingSong", { defaultValue: "Cântico inicial" });
                          const closeSongLabel = t("meetingsTalks.fromTemplate.closingSong", { defaultValue: "Cântico final" });
                          const finalSongLabel = t("meetingsTalks.fromTemplate.finalSong", { defaultValue: "Cântico Final" });
                          const obsLabel = t("meetingsTalks.fromTemplate.observations", { defaultValue: "Informações adicionais do superintendente" });
                          let openingSong: string | null = null;
                          let closingSong: string | null = null;
                          let finalSong: string | null = null;
                          let observations: string | null = null;
                          if (mt.kind === "midweek") {
                            finalSong = meetingExtras.midweek?.final_song ?? null;
                            observations = meetingExtras.midweek?.observations ?? null;
                          } else if (mt.kind === "weekend") {
                            openingSong = meetingExtras.weekend?.opening_song ?? null;
                            closingSong = meetingExtras.weekend?.closing_song ?? null;
                            observations = meetingExtras.weekend?.observations ?? null;
                          } else if (mt.kind === "pioneer") {
                            observations = meetingExtras.pioneer?.observations ?? null;
                          } else if (mt.kind === "elders") {
                            observations = meetingExtras.elders?.observations ?? null;
                          }
                          return (
                            <>
                              {openingSong && (
                                <div className="text-xs">
                                  <span className="text-muted-foreground">{songLabel}: </span>
                                  {openingSong}
                                </div>
                              )}
                              {closingSong && (
                                <div className="text-xs">
                                  <span className="text-muted-foreground">{closeSongLabel}: </span>
                                  {closingSong}
                                </div>
                              )}
                              {finalSong && (
                                <div className="text-xs">
                                  <span className="text-muted-foreground">{finalSongLabel}: </span>
                                  {finalSong}
                                </div>
                              )}
                              {observations && (
                                <div className="text-xs">
                                  <div className="text-muted-foreground">{obsLabel}:</div>
                                  <div className="whitespace-pre-wrap break-words">{observations}</div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </li>
                    );
                  })}
                </ul>
              )}
            </DayDetailsDialog>

            <DayDetailsDialog
              open={openDetails === "transport"}
              onOpenChange={(o) => !o && closeDetails()}
              title={`${t("dashboard.transportToday")} · ${dayLabel}`}
            >
              {transports.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-4">
                  {transports.map((tr) => (
                    <li key={tr.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                      <div className="font-medium">{tr.driver_name}</div>
                      {tr.event_type && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">{t("dashboard.transportType", { defaultValue: "Tipo:" })} </span>
                          {t(`transport.eventType.${tr.event_type}`, { defaultValue: tr.event_type })}
                        </div>
                      )}
                      {tr.direction && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">{t("dashboard.transportDirection", { defaultValue: "Direção:" })} </span>
                          {t(`transport.direction.${tr.direction}`, { defaultValue: tr.direction })}
                        </div>
                      )}
                      {tr.all_day && (
                        <div className="text-xs text-primary font-medium">
                          {t("dashboard.transportAllDay", { defaultValue: "Apoia todos os eventos do dia" })}
                        </div>
                      )}
                      {tr.departure_time && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">{t("dashboard.transportDeparture", { defaultValue: "Ida:" })} </span>
                          {tr.departure_time.slice(0, 5)}
                        </div>
                      )}
                      {tr.return_time && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">{t("dashboard.transportReturn", { defaultValue: "Volta:" })} </span>
                          {tr.return_time.slice(0, 5)}
                        </div>
                      )}
                      {tr.contact_phone && (
                        <div className="text-xs">📞 {tr.contact_phone}</div>
                      )}
                      {tr.description && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{tr.description}</div>
                      )}
                      {tr.notes && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{tr.notes}</div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DayDetailsDialog>

            <DayDetailsDialog
              open={openDetails === "checklist"}
              onOpenChange={(o) => !o && closeDetails()}
              title={t("dashboard.checklistTitle")}
              subtitle={t("dashboard.doneOf", { done: doneCount, total })}
            >
              {checklist.length === 0 ? (
                <p className="text-muted-foreground">{t("dashboard.noActivityToday")}</p>
              ) : (
                <ul className="space-y-3">
                  {checklist.map((c) => (
                    <li key={c.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium whitespace-pre-wrap break-words flex-1">
                          {c.title || "—"}
                        </div>
                        <span className="text-[10px] uppercase tracking-wide rounded px-1.5 py-0.5 bg-muted text-muted-foreground shrink-0">
                          {c.status}
                        </span>
                      </div>
                      {c.description && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{c.description}</div>
                      )}
                      {c.info_text && (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{c.info_text}</div>
                      )}
                      {c.link_or_notes && (
                        <div className="text-xs text-primary whitespace-pre-wrap break-all">{c.link_or_notes}</div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </DayDetailsDialog>

            {/* Pastoreiem o Rebanho de Deus — 4 subabas */}
            {([
              { key: "elder-pastoral" as const, items: elderPastoral, title: "Pastoreio" },
              { key: "elder-encouragement" as const, items: elderEncouragement, title: "Encorajamento" },
              { key: "elder-recommendations" as const, items: elderRecommendations, title: "Recomendações" },
              { key: "elder-local" as const, items: elderLocal, title: "Assuntos Locais" },
            ]).map(({ key, items, title }) => (
              <DayDetailsDialog
                key={key}
                open={openDetails === key}
                onOpenChange={(o) => !o && closeDetails()}
                title={`Pastoreiem o Rebanho · ${title}`}
                subtitle={`${items.length} item(ns)`}
              >
                {items.length === 0 ? (
                  <p className="text-muted-foreground">Nenhum item registrado.</p>
                ) : (
                  <ul className="space-y-4">
                    {items.map((ev) => {
                      const heading =
                        ev.section === "pastoral"
                          ? (ev.family_name || ev.slot_label || "Família")
                          : ev.section === "encouragement"
                          ? (ev.person_name || "—")
                          : ev.section === "recommendations"
                          ? (ev.full_name || "—")
                          : (ev.subject || "—");
                      const rows: Array<[string, string | null]> =
                        ev.section === "pastoral"
                          ? [
                              ["Slot", ev.slot_label],
                              ["Acompanhante", ev.companion],
                              ["Endereço", ev.address],
                              ["Membros da família", ev.family_members],
                              ["Informações espirituais", ev.spiritual_info],
                            ]
                          : ev.section === "encouragement"
                          ? [
                              ["Categoria", encouragementCategoryLabel(ev.category)],
                              ["Contato", ev.contact],
                              ["Saúde", ev.health_info],
                              ["Endereço", ev.address],
                              ["Informações", ev.info],
                            ]
                          : ev.section === "recommendations"
                          ? [
                              ["Propósito", recommendationPurposeLabel(ev.purpose)],
                              ["Grupo de campo", ev.field_group],
                              ["Informações", ev.info],
                              ["Sugerido por", ev.suggested_by],
                            ]
                          : [
                              ["Sugerido por", ev.suggested_by],
                              ["Informações", ev.info],
                              ["Fontes", ev.sources],
                            ];
                      return (
                        <li key={ev.id} className="space-y-1 border-l-2 border-primary/30 pl-3">
                          <div className="font-medium whitespace-normal break-words [overflow-wrap:anywhere]">
                            {heading}
                          </div>
                          {rows
                            .filter(([, v]) => v && String(v).trim().length > 0)
                            .map(([label, v]) => (
                              <div key={label} className="text-xs whitespace-pre-wrap break-words">
                                <span className="text-muted-foreground font-medium">{label}: </span>
                                {v}
                              </div>
                            ))}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </DayDetailsDialog>
            ))}
            <DayDetailsDialog
              open={!!selectedElderItem}
              onOpenChange={(o) => !o && setSelectedElderItem(null)}
              title={selectedElderItem ? elderItemView(selectedElderItem).heading : ""}
              subtitle="Pastoreiem o Rebanho"
            >
              {selectedElderItem && (
                <div className="space-y-2">
                  {elderItemView(selectedElderItem).rows.map(([label, v]) => (
                    <div key={label} className="text-sm whitespace-pre-wrap break-words">
                      <span className="text-muted-foreground font-medium">{label}: </span>
                      {v}
                    </div>
                  ))}
                </div>
              )}
            </DayDetailsDialog>
          </>
        );
      })()}



      <FieldNoteFullscreenDialog
        noteId={fullscreenNoteId}
        onOpenChange={(open) => { if (!open) setFullscreenNoteId(null); }}
        onSaved={() => { void loadOutlines(); }}
      />

      <Dialog open={!!recomendadoOpen} onOpenChange={(o) => { if (!o) setRecomendadoOpen(null); }}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle className="whitespace-normal break-words [overflow-wrap:anywhere]">
              {recomendadoOpen?.payload?.nome?.trim() || recomendadoOpen?.title || "(sem título)"}
            </DialogTitle>
          </DialogHeader>
          <div className="text-sm space-y-3 text-foreground/90">
            {(() => {
              if (!recomendadoOpen) return null;
              const p = recomendadoOpen.payload ?? {};
              const fields: { label: string; value?: string | null }[] = [
                { label: t("notes.structured.recomendados.nome", { defaultValue: "Nome" }), value: p.nome },
                { label: t("notes.structured.recomendados.tipo", { defaultValue: "Tipo" }), value: p.tipo },
                { label: t("notes.structured.recomendados.corpo", { defaultValue: "Recomendação do corpo de anciãos" }), value: p.corpo },
                { label: t("notes.structured.recomendados.super", { defaultValue: "Observações do superintendente" }), value: p.super },
              ].filter((f) => f.value && f.value.trim().length > 0);
              if (fields.length === 0 && !recomendadoOpen.content) {
                return <span className="text-muted-foreground">—</span>;
              }
              return (
                <>
                  {fields.map((f) => (
                    <div key={f.label}>
                      <div className="text-xs font-semibold text-muted-foreground">{f.label}</div>
                      <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{f.value}</div>
                    </div>
                  ))}
                  {recomendadoOpen.content && (
                    <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{recomendadoOpen.content}</div>
                  )}
                </>
              );
            })()}
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col sm:flex-row">
            <Button variant="ghost" onClick={() => setRecomendadoOpen(null)}>
              {t("common.close", { defaultValue: "Fechar" })}
            </Button>
            {recomendadoOpen && (
              <Button asChild>
                <Link
                  to="/notas"
                  search={{ tab: "recomendados", noteId: recomendadoOpen.id, congId: recomendadoOpen.congregation_id }}
                  onClick={() => setRecomendadoOpen(null)}
                >
                  <PencilLine className="h-4 w-4 mr-2" />
                  {t("common.edit", { defaultValue: "Editar" })}
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------
// OutlinePreviewRow
// Linha de nota no cartão "Esboços e Notas" → aba "Considerações de campo".
//
// Comportamento:
// - 1 clique simples: aplica a última preferência do usuário (default:
//   tela cheia, sobreposta ao próprio Dashboard).
// - Duplo clique: sempre abre em tela cheia (atalho rápido).
// - Botão "⋯" (ou Enter no foco): abre popover com as duas opções e
//   memoriza a escolha em localStorage para o próximo 1-clique.
// - Suporta teclado (Enter / Space) com a preferência atual.
// ---------------------------------------------------------------
interface OutlineRowProps {
  note: { id: string; title: string; updated_at: number };
  openPref: "fullscreen" | "outline";
  onSetPref: (p: "fullscreen" | "outline") => void;
  onOpenFullscreen: () => void;
}

function OutlinePreviewRow({
  note,
  openPref,
  onSetPref,
  onOpenFullscreen,
}: OutlineRowProps) {
  const { t } = useTranslation();
  const [popoverOpen, setPopoverOpen] = useState(false);

  const applyPref = (pref: "fullscreen" | "outline") => {
    if (pref === "fullscreen") onOpenFullscreen();
    // "outline" usa <Link> nativo no item do popover; aqui só fechamos.
    setPopoverOpen(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      title={t("dashboard.studyNotesOpenHint")}
      onClick={() => applyPref(openPref)}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenFullscreen();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          applyPref(openPref);
        }
      }}
      className="flex min-h-16 items-start gap-2 p-2 rounded-md border bg-card hover:bg-accent/40 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-0"
    >
      <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm leading-snug whitespace-normal break-words [overflow-wrap:anywhere]">{note.title}</div>
        <div className="text-xs text-muted-foreground break-words">
          {note.updated_at
            ? formatDistanceToNow(new Date(note.updated_at), { addSuffix: true, locale: ptBR })
            : ""}
        </div>
      </div>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 -mr-1"
            aria-label={t("dashboard.studyNotesOpenFullscreen")}
            onClick={(e) => {
              e.stopPropagation();
              setPopoverOpen(true);
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-56 p-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="w-full flex items-center gap-2 px-2 py-2 text-sm rounded-sm hover:bg-accent text-left"
            onClick={() => {
              onSetPref("fullscreen");
              applyPref("fullscreen");
            }}
          >
            <Maximize2 className="h-4 w-4 text-primary" />
            <span className="flex-1">{t("dashboard.studyNotesOpenFullscreen")}</span>
            {openPref === "fullscreen" && (
              <span className="text-[10px] text-muted-foreground">★</span>
            )}
          </button>
          <Link
            to="/consideracoes-campo"
            search={{ noteId: note.id, mode: "outline" }}
            className="w-full flex items-center gap-2 px-2 py-2 text-sm rounded-sm hover:bg-accent text-left"
            onClick={() => {
              onSetPref("outline");
              setPopoverOpen(false);
            }}
          >
            <PencilLine className="h-4 w-4 text-primary" />
            <span className="flex-1">{t("dashboard.studyNotesOpenOutline")}</span>
            {openPref === "outline" && (
              <span className="text-[10px] text-muted-foreground">★</span>
            )}
          </Link>
        </PopoverContent>
      </Popover>
    </div>
  );
}


type ElderItemLike = { section: string } & Record<string, string | null | undefined>;

function elderItemView(ev: ElderItemLike): { heading: string; rows: Array<[string, string]> } {
  const heading =
    ev.section === "pastoral" ? (ev.family_name || ev.slot_label || "Família")
    : ev.section === "encouragement" ? (ev.person_name || "—")
    : ev.section === "recommendations" ? (ev.full_name || "—")
    : (ev.subject || "—");
  const rows: Array<[string, string | null | undefined]> =
    ev.section === "pastoral"
      ? [["Slot", ev.slot_label], ["Acompanhante", ev.companion], ["Endereço", ev.address], ["Membros da família", ev.family_members], ["Informações espirituais", ev.spiritual_info]]
      : ev.section === "encouragement"
      ? [["Categoria", encouragementCategoryLabel(ev.category)], ["Contato", ev.contact], ["Saúde", ev.health_info], ["Endereço", ev.address], ["Informações", ev.info]]
      : ev.section === "recommendations"
      ? [["Propósito", recommendationPurposeLabel(ev.purpose)], ["Grupo de campo", ev.field_group], ["Informações", ev.info], ["Sugerido por", ev.suggested_by]]
      : [["Sugerido por", ev.suggested_by], ["Informações", ev.info], ["Fontes", ev.sources]];
  return {
    heading,
    rows: rows.filter((r): r is [string, string] => !!r[1] && String(r[1]).trim().length > 0),
  };
}
