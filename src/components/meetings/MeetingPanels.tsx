import { ElderSuggestions } from "./ElderSuggestions";
import { toast } from "sonner";
import { useEffect, useState, useId } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { getVisitWeekendThemes } from "@/lib/meeting-talk-templates.functions";
import { setVisitTemplateOverride } from "@/lib/visit-template-extras.functions";
import { useSingleRow } from "./SingleRowPanel";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Undo2 } from "lucide-react";
import { useVisitTemplateExtras } from "@/hooks/use-visit-template-extras";
import { TemplateExtraBlock, TemplateExtraEditable } from "./TemplateExtraBlock";
import { useMeetingsEditMode, ReadOnlyValue } from "./meetings-edit-mode";
import { EldersSubtitle } from "@/components/templates/TemplateChrome";
import { AskField, AskedSubtitle } from "@/components/visit-week/AskField";

function formatScheduleText(t: (k: string) => string, weekday: number | null | undefined, time: string | null | undefined): string | null {
  if (weekday == null && !time) return null;
  const dayLabel = weekday != null ? t(`templates.weekdays.${weekday}`) : "—";
  const timeLabel = time ? time.slice(0, 5) : "—";
  return `${dayLabel} — ${timeLabel}`;
}

function formatDayTime(t: (k: string) => string, iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
  const dayLabel = t(`meetingsTalks.weekdays.${dayKeys[d.getDay()]}`);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dayLabel} — ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">
      {children}
      {required && <span className="text-destructive"> *</span>}
    </label>
  );
}

function NoVisit() {
  const { t } = useTranslation();
  return <Card><CardContent className="p-6 text-sm text-muted-foreground">{t("meetingsTalks.field.noActiveVisit")}</CardContent></Card>;
}

function LoadingCard() {
  const { t } = useTranslation();
  return <div className="p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin inline mr-2" />{t("meetingsTalks.loading")}</div>;
}

// Pequeno editor de campo: digita e salva no blur quando muda.
function FieldText({
  value, onSave, readOnly, placeholder, type = "text", pending = false, invalid = false, names = false,
}: {
  names?: boolean;
  invalid?: boolean;
  value: string | null;
  /** Campo com alteração ainda não salva no servidor (rascunho). */
  pending?: boolean;
  onSave: (v: string | null) => void | Promise<void>;
  readOnly?: boolean;
  placeholder?: string;
  type?: string;
}) {
  const { t } = useTranslation();
  const {visit}=useActiveVisit({allowPlaceholder:false,enabled:names});
  const suggestionId=useId();
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => { setLocal(value ?? ""); }, [value]);
  return (
    <> {names && <ElderSuggestions congregationId={visit?.congregation_id} id={suggestionId} />}<Input
      list={names?suggestionId:undefined}
      type={type}
      value={local}
      readOnly={readOnly}
      placeholder={placeholder}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => { if (local !== (value ?? "")) onSave(local || null); }}
      className={cn("h-9 mt-0.5", pending && "border-timer-warn ring-1 ring-timer-warn/40", invalid && !pending && !readOnly && "border-destructive")}
      title={pending ? t("meetingsTalks.draft.fieldPending", { defaultValue: "Alteração ainda não salva" }) : undefined}
    /></>
  );
}

/**
 * Tema de discurso/reunião em cartão azul (mesmo formato dos cânticos).
 * Sempre mostra o texto completo, com quebra de linha. Só o superintendente
 * (com Modo edição) digita; para os demais é apenas leitura.
 */
function ThemeCard({
  label, value, editable, pending = false, onSave,
}: {
  label: string;
  value: string | null;
  editable: boolean;
  pending?: boolean;
  onSave: (v: string | null) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => { setLocal(value ?? ""); }, [value]);
  if (!editable) return <TemplateExtraBlock label={label} value={value} variant="blue" />;
  return (
    <div className="rounded-md border px-3 py-2 text-blue-600 dark:text-blue-400 border-blue-500/30 bg-blue-500/5 min-w-0">
      <div className="text-[11px] uppercase tracking-wide font-medium opacity-80">{label}</div>
      <Textarea
        rows={1}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => { if (local !== (value ?? "")) onSave(local.trim() === "" ? null : local); }}
        className={cn(
          "mt-1 min-h-9 py-1.5 resize-none bg-background/60 text-sm break-words [field-sizing:content] [overflow-wrap:anywhere]",
          pending && "border-timer-warn ring-1 ring-timer-warn/40",
        )}
        title={pending ? t("meetingsTalks.draft.fieldPending", { defaultValue: "Alteração ainda não salva" }) : undefined}
      />
    </div>
  );
}

/* ============ MEIO DE SEMANA ============ */
interface MidweekRow { id: string; visit_id: string; meeting_at: string | null; service_talk_theme: string | null; chairman: string | null; closing_prayer: string | null }

export function MidweekPanel() {
  const { t } = useTranslation();
  const { visit } = useActiveVisit();
  const { role, canEdit } = useAuth();
  const isSuper = role === "superintendent";
  const { editEnabled } = useMeetingsEditMode();
  const editAllowed = !isSuper || editEnabled;
  const showInputs = canEdit && editAllowed;
  const extras = useVisitTemplateExtras(visit?.id);
  const { row, loading, save, pending } = useSingleRow<MidweekRow>(
    "midweek_meetings",
    "id,visit_id,meeting_at,service_talk_theme,chairman,closing_prayer",
    visit,
  );
  if (!visit) return <NoVisit />;
  if (loading || !row) return <LoadingCard />;
  return (
    <Card><CardContent className="p-4 grid gap-3 max-w-xl">
      <TemplateExtraEditable
        label={t("meetingsTalks.fromTemplate.observations")}
        value={extras.midweek?.observations}
        templateValue={extras.templateExtras.midweek?.observations}
        visitId={visit.id} field="midweek_observations"
        editable={isSuper && editAllowed} type="textarea"
        onSaved={extras.reload}
      />
      <AskedSubtitle part="midweek" values={{ chairman: row.chairman, closing_prayer: row.closing_prayer }} plusFilled={row.meeting_at ? 2 : 0} plusTotal={2} />
      {showInputs ? (
        <fieldset className="grid gap-3 border-0 p-0 m-0">
          <DayTimePicker
            value={row.meeting_at}
            onChange={(iso) => save({ meeting_at: iso })}
            dayLabel={t("meetingsTalks.midweek.meetingDay")}
            timeLabel={t("meetingsTalks.midweek.meetingTime")}
          />
          <AskField part="midweek" field="chairman">
            <Label>{t("meetingsTalks.midweek.chairman")}</Label>
            <FieldText invalid={!row.chairman} pending={pending.has("chairman")} value={row.chairman} onSave={(v) => save({ chairman: v })} placeholder={t("meetingsTalks.midweek.chairmanPlaceholder")} />
          </AskField>
          <AskField part="midweek" field="closing_prayer">
            <Label>{t("meetingsTalks.midweek.closingPrayer")}</Label>
            <FieldText invalid={!row.closing_prayer} pending={pending.has("closing_prayer")} value={row.closing_prayer} onSave={(v) => save({ closing_prayer: v })} placeholder={t("meetingsTalks.midweek.closingPrayerPlaceholder")} />
          </AskField>
          <ThemeCard
            label={t("meetingsTalks.midweek.serviceTalk")}
            value={row.service_talk_theme}
            editable={isSuper}
            pending={pending.has("service_talk_theme")}
            onSave={(v) => save({ service_talk_theme: v })}
          />
        </fieldset>
      ) : (
        <div className="grid gap-3">
          <ReadOnlyValue label={`${t("meetingsTalks.midweek.meetingDay")} / ${t("meetingsTalks.midweek.meetingTime")}`} value={formatDayTime(t, row.meeting_at)} />
          <AskField part="midweek" field="chairman"><ReadOnlyValue label={t("meetingsTalks.midweek.chairman")} value={row.chairman} /></AskField>
          <AskField part="midweek" field="closing_prayer"><ReadOnlyValue label={t("meetingsTalks.midweek.closingPrayer")} value={row.closing_prayer} /></AskField>
          <ThemeCard label={t("meetingsTalks.midweek.serviceTalk")} value={row.service_talk_theme} editable={false} onSave={() => {}} />
        </div>
      )}
      <TemplateExtraEditable
        label={t("meetingsTalks.fromTemplate.finalSong")}
        value={extras.midweek?.final_song}
        templateValue={extras.templateExtras.midweek?.final_song}
        visitId={visit.id} field="midweek_final_song"
        editable={isSuper && editAllowed}
        onSaved={extras.reload}
      />
      {!canEdit && <p className="text-xs text-muted-foreground">{t("meetingsTalks.midweek.elderEditNote")}</p>}
    </CardContent></Card>
  );
}


/* ============ FINAL DE SEMANA ============ */
interface WeekendRow {
  chairman?: string | null;
  id: string; visit_id: string;
  meeting_at: string | null;
  talk_theme_id: string | null;
  talk_theme_title: string | null;
  public_talk_theme: string | null;
}
interface Theme { id: string; title: string }

/* ============ Helpers de Dia + Hora (timestamptz âncora) ============ */
// Usamos uma data âncora fixa (2024-01-07 = domingo) + offset do dia da semana
// + HH:MM para serializar em `timestamptz`. Assim, ao reler, recuperamos
// `weekday` (0=Dom..6=Sáb) e `HH:MM` de forma estável e sem deriva de fuso.
const WEEKDAY_ANCHOR_SUNDAY = "2024-01-07";

function isoFromWeekdayTime(weekday: number, hhmm: string): string | null {
  if (weekday == null || Number.isNaN(weekday)) return null;
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const d = new Date(`${WEEKDAY_ANCHOR_SUNDAY}T${hhmm}:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + weekday);
  return d.toISOString();
}
function weekdayFromIso(ts: string | null): number | null {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d.getDay();
}
function hhmmFromIso(ts: string | null): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Bloco reutilizável "Dia + Hora" para Meio de Semana e Fim de Semana.
function DayTimePicker({
  value, onChange, disabled, dayLabel, timeLabel,
}: {
  value: string | null;
  onChange: (iso: string | null) => void | Promise<void>;
  disabled?: boolean;
  dayLabel: string;
  timeLabel: string;
}) {
  const { t } = useTranslation();
  const weekday = weekdayFromIso(value);
  const time = hhmmFromIso(value);
  const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

  const commit = (nextWeekday: number | null, nextTime: string) => {
    if (nextWeekday == null || !nextTime) {
      // só persiste quando ambos estão definidos; senão mantém valor anterior
      // (evita gravar timestamp incompleto).
      return;
    }
    const iso = isoFromWeekdayTime(nextWeekday, nextTime);
    if (iso) onChange(iso);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <Label>{dayLabel}</Label>
        <Select
          value={weekday != null ? String(weekday) : ""}
          onValueChange={(v) => commit(Number(v), time || "00:00")}
          disabled={disabled}
        >
          <SelectTrigger className="h-9 mt-0.5">
            <SelectValue placeholder={dayLabel} />
          </SelectTrigger>
          <SelectContent>
            {dayKeys.map((k, idx) => (
              <SelectItem key={k} value={String(idx)}>
                {t(`meetingsTalks.weekdays.${k}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>{timeLabel}</Label>
        <Input
          type="time"
          defaultValue={time}
          key={`${value ?? ""}`}
          disabled={disabled}
          onBlur={(e) => {
            if (weekday == null) return; // exige dia escolhido
            const next = e.target.value;
            if (next && next !== time) commit(weekday, next);
          }}
          className="h-9 mt-0.5"
        />
      </div>
    </div>
  );
}

/**
 * Editor de "Dia + Hora" sobreposto ao modelo (apenas Super).
 * Quando não editável, exibe o `TemplateExtraBlock` original.
 */
function ScheduleOverride({
  visitId, label, weekday, time, templateWeekday, templateTime, weekdayField, timeField, editable, onSaved,
}: {
  visitId: string;
  label: string;
  weekday: number | null | undefined;
  time: string | null | undefined;
  templateWeekday: number | null | undefined;
  templateTime: string | null | undefined;
  weekdayField: "pioneer_weekday" | "elders_weekday";
  timeField: "pioneer_meeting_time" | "elders_meeting_time";
  editable: boolean;
  onSaved?: () => void;
}) {
  const { t } = useTranslation();
  const saveRaw = useServerFn(setVisitTemplateOverride);
  const save = async (args: Parameters<typeof saveRaw>[0]) => {
    try {
      const r = await saveRaw(args);
      if (r && r.ok === false) toast.error(r.error || "Não foi possível salvar o horário.");
      return r;
    } catch {
      toast.error("Não foi possível salvar o horário. Verifique a internet e tente de novo.");
      return null;
    }
  };
  const scheduleText = (() => {
    if (weekday == null && !time) return null;
    const dayLabel = weekday != null ? t(`templates.weekdays.${weekday}`) : "—";
    const timeLabel = time ? time.slice(0, 5) : "—";
    return `${dayLabel} — ${timeLabel}`;
  })();
  if (!editable) return <TemplateExtraBlock label={label} value={scheduleText} collapsible={false} />;

  const dayKeys = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
  const timeValue = time ? time.slice(0, 5) : "";
  const hasOverride = (templateWeekday ?? null) !== (weekday ?? null) || (templateTime ?? "") !== (time ?? "");

  return (
    <div className="rounded-md border px-3 py-2 text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] uppercase tracking-wide font-medium opacity-80">{label}</div>
        {hasOverride && (
          <Button
            type="button" size="sm" variant="ghost" className="h-6 px-2 text-[11px]"
            onClick={async () => {
              await save({ data: { visitId, patch: { [weekdayField]: null, [timeField]: null } as Record<string, number | string | null> } });
              onSaved?.();
            }}
          >
            <Undo2 className="h-3 w-3 mr-1" />{t("meetingsTalks.fromTemplate.restoreFromTemplate")}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-1">
        <Select
          value={weekday != null ? String(weekday) : ""}
          onValueChange={async (v) => {
            await save({ data: { visitId, patch: { [weekdayField]: v === "" ? null : Number(v) } as Record<string, number | string | null> } });
            onSaved?.();
          }}
        >
          <SelectTrigger className="h-9 bg-background/60"><SelectValue placeholder="—" /></SelectTrigger>
          <SelectContent>
            {dayKeys.map((k, idx) => (
              <SelectItem key={k} value={String(idx)}>{t(`meetingsTalks.weekdays.${k}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="time"
          defaultValue={timeValue}
          key={timeValue}
          className="h-9 bg-background/60"
          onBlur={async (e) => {
            const next = e.target.value;
            if (next === timeValue) return;
            await save({ data: { visitId, patch: { [timeField]: next || null } as Record<string, number | string | null> } });
            onSaved?.();
          }}
        />
      </div>
      {hasOverride && (
        <div className="text-[10px] mt-1 opacity-70">{t("meetingsTalks.fromTemplate.overrideHint")}</div>
      )}
    </div>
  );
}



export function WeekendPanel() {
  const { t } = useTranslation();
  const { visit } = useActiveVisit();
  const { canEdit, role } = useAuth();
  const isSuper = role === "superintendent";
  const { editEnabled } = useMeetingsEditMode();
  const editAllowed = !isSuper || editEnabled;
  const showInputs = canEdit && editAllowed;
  const extras = useVisitTemplateExtras(visit?.id);
  const { row, loading, save, pending } = useSingleRow<WeekendRow>(
    "weekend_meetings",
    "id,visit_id,meeting_at,talk_theme_id,talk_theme_title,public_talk_theme,chairman",
    visit,
  );
  const [themes, setThemes] = useState<Theme[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await getVisitWeekendThemes({ data: { visitId: visit?.id ?? null } });
        if (cancelled) return;
        if (res.ok) setThemes(res.themes as Theme[]);
      } catch {
        if (!cancelled) setThemes([]);
      }
    };
    load();
    const ch = supabase.channel(`weekend-themes-${visit?.id ?? "none"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "meeting_talk_template_weekend_themes" }, load)
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [visit?.id]);

  if (!visit) return <NoVisit />;
  if (loading || !row) return <LoadingCard />;

  const onPickTheme = async (id: string) => {
    const th = themes.find((x) => x.id === id);
    await save({ talk_theme_id: id, talk_theme_title: th?.title ?? null });
  };

  return (
    <div className="space-y-3 min-w-0 max-w-full">
      <Card className="max-w-full"><CardContent className="p-4 grid gap-3 max-w-xl min-w-0">
        <TemplateExtraEditable
          label={t("meetingsTalks.fromTemplate.observations")}
          value={extras.weekend?.observations}
          templateValue={extras.templateExtras.weekend?.observations}
          visitId={visit.id} field="weekend_observations"
          editable={isSuper && editAllowed} type="textarea"
          onSaved={extras.reload}
        />
      <EldersSubtitle filled={row.meeting_at ? 2 : 0} total={2} />
        {showInputs ? (
          <fieldset className="grid gap-3 border-0 p-0 m-0 min-w-0">
            <DayTimePicker
              value={row.meeting_at}
              onChange={(iso) => save({ meeting_at: iso })}
              dayLabel={t("meetingsTalks.weekend.meetingDay")}
              timeLabel={t("meetingsTalks.weekend.meetingTime")}
            />
          </fieldset>
        ) : (
          <div className="grid gap-3">            <ReadOnlyValue label={`${t("meetingsTalks.weekend.meetingDay")} / ${t("meetingsTalks.weekend.meetingTime")}`} value={formatDayTime(t, row.meeting_at)} /></div>
        )}
        {showInputs ? (
          <AskField part="weekend" field="chairman" className="min-w-0">
            <Label>{t("meetingsTalks.weekend.chairman", { defaultValue: "Presidente" })}</Label>
            <FieldText names pending={pending.has("chairman")} value={row.chairman ?? null} onSave={(v) => save({ chairman: v })} placeholder={t("meetingsTalks.midweek.chairmanPlaceholder")} />
          </AskField>
        ) : (
          <AskField part="weekend" field="chairman"><ReadOnlyValue label={t("meetingsTalks.weekend.chairman", { defaultValue: "Presidente" })} value={row.chairman ?? null} /></AskField>
        )}
        <div className="mt-1 border-t" aria-hidden />
        <TemplateExtraEditable
          label={t("meetingsTalks.fromTemplate.openingSong")}
          value={extras.weekend?.opening_song}
          templateValue={extras.templateExtras.weekend?.opening_song}
          visitId={visit.id} field="weekend_opening_song"
          editable={isSuper && editAllowed}
          onSaved={extras.reload}
        />
        {showInputs ? (
          <fieldset className="grid gap-3 border-0 p-0 m-0 min-w-0">

            <div className="min-w-0">
              <ThemeCard
                label={t("meetingsTalks.weekend.publicTalk")}
                value={row.public_talk_theme}
                editable={isSuper}
                pending={pending.has("public_talk_theme")}
                onSave={(v) => save({ public_talk_theme: v || null })}
              />
              {!isSuper && (
                <p className="text-xs text-muted-foreground mt-1 break-words whitespace-normal [overflow-wrap:anywhere]">{t("meetingsTalks.weekend.readOnlyNote")}</p>
              )}
            </div>
            <div className="min-w-0">
              <Label>{t("meetingsTalks.weekend.finalTalk")}</Label>
              {themes.length === 0 ? (
                <p className="text-xs text-muted-foreground mt-1 break-words whitespace-normal [overflow-wrap:anywhere]">
                  {isSuper
                    ? t("meetingsTalks.weekend.noThemesSuper")
                    : t("meetingsTalks.weekend.noThemesElder")}
                </p>
              ) : (
                <Select value={row.talk_theme_id ?? ""} onValueChange={onPickTheme}>
                  <SelectTrigger className="h-9 mt-0.5 w-full min-w-0"><SelectValue placeholder={t("meetingsTalks.weekend.pickTheme")} /></SelectTrigger>
                  <SelectContent className="max-w-[90vw]">
                    {themes.map((th) => <SelectItem key={th.id} value={th.id} className="whitespace-normal break-words [overflow-wrap:anywhere]">{th.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {row.talk_theme_title && themes.length > 0 && !themes.find((th) => th.id === row.talk_theme_id) && (
                <p className="text-xs text-muted-foreground mt-1 break-words whitespace-normal [overflow-wrap:anywhere]">{t("meetingsTalks.weekend.selectedTheme", { title: row.talk_theme_title })}</p>
              )}
            </div>
          </fieldset>
        ) : (
          <div className="grid gap-3">
            <ThemeCard label={t("meetingsTalks.weekend.publicTalk")} value={row.public_talk_theme} editable={false} onSave={() => {}} />
            <ReadOnlyValue label={t("meetingsTalks.weekend.finalTalk")} value={row.talk_theme_title} />
          </div>
        )}
        <TemplateExtraEditable
          label={t("meetingsTalks.fromTemplate.closingSong")}
          value={extras.weekend?.closing_song}
          templateValue={extras.templateExtras.weekend?.closing_song}
          visitId={visit.id} field="weekend_closing_song"
          editable={isSuper && editAllowed}
          onSaved={extras.reload}
        />
      </CardContent></Card>
    </div>
  );
}

/* ============ PIONEIROS ============ */
interface PioneerRow {
  id: string; visit_id: string;
  theme: string | null;
  opening_prayer: string | null;
  closing_prayer: string | null;
  location: string | null;
  meeting_at: string | null;
  super_meeting_at: string | null;
}

export function PioneerPanel() {
  const { t } = useTranslation();
  const { visit } = useActiveVisit();
  const { role, canEdit } = useAuth();
  const isSuper = role === "superintendent";
  const { editEnabled } = useMeetingsEditMode();
  const editAllowed = !isSuper || editEnabled;
  const showInputs = canEdit && editAllowed;
  const extras = useVisitTemplateExtras(visit?.id);
  const { row, loading, save, pending } = useSingleRow<PioneerRow>(
    "pioneer_meetings",
    "id,visit_id,theme,opening_prayer,closing_prayer,location,meeting_at,super_meeting_at",
    visit,
  );
  if (!visit) return <NoVisit />;
  if (loading || !row) return <LoadingCard />;

  return (
    <Card><CardContent className="p-4 grid gap-3 max-w-xl">
      <TemplateExtraEditable
        label={t("meetingsTalks.fromTemplate.observations")}
        value={extras.pioneer?.observations}
        templateValue={extras.templateExtras.pioneer?.observations}
        visitId={visit.id} field="pioneer_observations"
        editable={isSuper && editAllowed} type="textarea"
        onSaved={extras.reload}
      />
      <ScheduleOverride
        visitId={visit.id}
        label={t("meetingsTalks.fromTemplate.schedule")}
        weekday={extras.pioneer?.weekday}
        time={extras.pioneer?.meeting_time}
        templateWeekday={extras.templateExtras.pioneer?.weekday}
        templateTime={extras.templateExtras.pioneer?.meeting_time}
        weekdayField="pioneer_weekday"
        timeField="pioneer_meeting_time"
        editable={isSuper && editAllowed}
        onSaved={extras.reload}
      />
      {showInputs ? (
        <fieldset className="grid gap-3 border-0 p-0 m-0">
          <ThemeCard
            label={t("meetingsTalks.pioneer.theme")}
            value={row.theme}
            editable={isSuper}
            pending={pending.has("theme")}
            onSave={(v) => save({ theme: v })}
          />
      <AskedSubtitle part="pioneer" values={{ opening_prayer: row.opening_prayer, closing_prayer: row.closing_prayer, location: row.location }} />
          <AskField part="pioneer" field="opening_prayer">
            <Label>{t("meetingsTalks.pioneer.openingPrayer")}</Label>
            <FieldText names pending={pending.has("opening_prayer")} invalid={!row.opening_prayer} value={row.opening_prayer} onSave={(v) => save({ opening_prayer: v })} />
          </AskField>
          <AskField part="pioneer" field="closing_prayer">
            <Label>{t("meetingsTalks.pioneer.closingPrayer")}</Label>
            <FieldText names pending={pending.has("closing_prayer")} invalid={!row.closing_prayer} value={row.closing_prayer} onSave={(v) => save({ closing_prayer: v })} />
          </AskField>
          <AskField part="pioneer" field="location">
            <Label>{t("meetingsTalks.pioneer.location")}</Label>
            <FieldText pending={pending.has("location")} invalid={!row.location} value={row.location} onSave={(v) => save({ location: v })} />
          </AskField>
        </fieldset>
      ) : (
        <div className="grid gap-3">
          <ThemeCard label={t("meetingsTalks.pioneer.theme")} value={row.theme} editable={false} onSave={() => {}} />
      <AskedSubtitle part="pioneer" values={{ opening_prayer: row.opening_prayer, closing_prayer: row.closing_prayer, location: row.location }} />
          <AskField part="pioneer" field="opening_prayer"><ReadOnlyValue label={t("meetingsTalks.pioneer.openingPrayer")} value={row.opening_prayer} /></AskField>
          <AskField part="pioneer" field="closing_prayer"><ReadOnlyValue label={t("meetingsTalks.pioneer.closingPrayer")} value={row.closing_prayer} /></AskField>
          <AskField part="pioneer" field="location"><ReadOnlyValue label={t("meetingsTalks.pioneer.location")} value={row.location} /></AskField>
        </div>
      )}
    </CardContent></Card>
  );
}

/* ============ ANCIÃOS E SERVOS ============ */
interface EldersRow {
  id: string;
  visit_id: string;
  theme: string | null;
  opening_prayer: string | null;
  closing_prayer: string | null;
  location: string | null;
  meeting_at: string | null;
}

export function EldersServantsPanel() {
  const { t } = useTranslation();
  const { visit } = useActiveVisit();
  const { role, canEdit } = useAuth();
  const isSuper = role === "superintendent";
  const { editEnabled } = useMeetingsEditMode();
  const editAllowed = !isSuper || editEnabled;
  const showInputs = canEdit && editAllowed;
  const extras = useVisitTemplateExtras(visit?.id);
  const { row, loading, save, pending } = useSingleRow<EldersRow>(
    "elders_servants_meetings",
    "id,visit_id,theme,opening_prayer,closing_prayer,location,meeting_at",
    visit,
  );
  if (!visit) return <NoVisit />;
  if (loading || !row) return <LoadingCard />;
  return (
    <Card><CardContent className="p-4 grid gap-3 max-w-xl">
      <TemplateExtraEditable
        label={t("meetingsTalks.fromTemplate.observations")}
        value={extras.elders?.observations}
        templateValue={extras.templateExtras.elders?.observations}
        visitId={visit.id} field="elders_observations"
        editable={isSuper && editAllowed} type="textarea"
        onSaved={extras.reload}
      />
      <ScheduleOverride
        visitId={visit.id}
        label={t("meetingsTalks.fromTemplate.schedule")}
        weekday={extras.elders?.weekday}
        time={extras.elders?.meeting_time}
        templateWeekday={extras.templateExtras.elders?.weekday}
        templateTime={extras.templateExtras.elders?.meeting_time}
        weekdayField="elders_weekday"
        timeField="elders_meeting_time"
        editable={isSuper && editAllowed}
        onSaved={extras.reload}
      />
      {showInputs ? (
        <fieldset className="grid gap-3 border-0 p-0 m-0">
          <ThemeCard
            label={t("meetingsTalks.elders.theme")}
            value={row.theme}
            editable={isSuper}
            pending={pending.has("theme")}
            onSave={(v) => save({ theme: v })}
          />
      <AskedSubtitle part="elders" values={{ opening_prayer: row.opening_prayer, closing_prayer: row.closing_prayer, location: row.location }} />
          <AskField part="elders" field="opening_prayer">
            <Label>{t("meetingsTalks.elders.openingPrayer")}</Label>
            <FieldText names pending={pending.has("opening_prayer")} invalid={!row.opening_prayer} value={row.opening_prayer} onSave={(v) => save({ opening_prayer: v })} />
          </AskField>
          <AskField part="elders" field="closing_prayer">
            <Label>{t("meetingsTalks.elders.closingPrayer")}</Label>
            <FieldText names pending={pending.has("closing_prayer")} invalid={!row.closing_prayer} value={row.closing_prayer} onSave={(v) => save({ closing_prayer: v })} />
          </AskField>
          <AskField part="elders" field="location">
            <Label>{t("meetingsTalks.elders.location", { defaultValue: t("meetingsTalks.pioneer.location") })}</Label>
            <FieldText pending={pending.has("location")} invalid={!row.location} value={row.location} onSave={(v) => save({ location: v })} />
          </AskField>
        </fieldset>
      ) : (
        <div className="grid gap-3">
          <ThemeCard label={t("meetingsTalks.elders.theme")} value={row.theme} editable={false} onSave={() => {}} />
      <AskedSubtitle part="elders" values={{ opening_prayer: row.opening_prayer, closing_prayer: row.closing_prayer, location: row.location }} />
          <AskField part="elders" field="opening_prayer"><ReadOnlyValue label={t("meetingsTalks.elders.openingPrayer")} value={row.opening_prayer} /></AskField>
          <AskField part="elders" field="closing_prayer"><ReadOnlyValue label={t("meetingsTalks.elders.closingPrayer")} value={row.closing_prayer} /></AskField>
          <AskField part="elders" field="location"><ReadOnlyValue label={t("meetingsTalks.elders.location", { defaultValue: t("meetingsTalks.pioneer.location") })} value={row.location} /></AskField>
        </div>
      )}
    </CardContent></Card>
  );
}
