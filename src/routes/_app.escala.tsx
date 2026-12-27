import { describeError } from "@/lib/error-messages";
import { WaBatchButton, WaConfirmButton } from "@/components/whatsapp/WaConfirm";
import { fieldWaItem } from "@/lib/whatsapp-confirm";
import { cn } from "@/lib/utils";
import { ModalityOtherPicker } from "@/components/ModalityOtherPicker";
import { MINISTRY_MODALITIES, splitMinistryModality, joinMinistryModality, ministryModalityLabel } from "@/lib/ministry-modality";
import { EldersSubtitle, countFilled, emptyRing } from "@/components/templates/TemplateChrome";
import { VisitDayPills, useVisitDay } from "@/components/visit-week/VisitDayPills";
import { VisitProgramTabs } from "@/components/visit-week/VisitProgramTabs";
import { AskField, VisitAccessProvider, useAsk } from "@/components/visit-week/AskField";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { supabase } from "@/integrations/supabase/client";
import { readWithMirror } from "@/lib/local-first";
import { createPendingPatches } from "@/lib/pending-patches";
import { patchMirrorRow } from "@/lib/local-db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Loader2, Check } from "lucide-react";
import { format, parseISO, eachDayOfInterval } from "date-fns";
import { getDateLocale } from "@/lib/date-locale";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { CollapseProvider, CollapseBody, CollapseItem, CollapseAllButton, CollapseIdToggle } from "@/components/ui/collapsible-blocks";
import { SupervisorEditToggle } from "@/components/SupervisorEditToggle";
import { offlineUpdate, offlineInsert, offlineDelete } from "@/lib/local-write";
import { FieldStudiesReportDialog } from "@/components/visit-week/FieldStudiesReportDialog";
import { VisitWeekReportButton } from "@/components/visit-week/VisitWeekReportDialog";

export const Route = createFileRoute("/_app/escala")({ component: Page });

interface Row {
  id: string;
  visit_id: string;
  event_date: string;
  period: string;
  meeting_point: string | null;
  meeting_time: string | null;
  acompanhante: string | null;
  acompanhante_for: string | null;
  ministry_modality?: string | null;
  contact_phone: string | null;
  is_active: boolean;
}

function Page() {
  const { visit } = useActiveVisit();
  const { role } = useAuth();
  const { t, i18n } = useTranslation();
  const dateLocale = getDateLocale(i18n.language);
  const isSuper = role === "superintendent";
  const [rows, setRows] = useState<Row[]>([]);
  const pending = useMemo(() => createPendingPatches(), []);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editEnabled, setEditEnabled] = useState(false);
  const editAllowed = !isSuper || editEnabled;
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    if (!visit) return;
    const load = async () => {
      const res = await readWithMirror<Row & Record<string, unknown>>({
        table: "field_assignments",
        remote: () => supabase
          .from("field_assignments")
          .select("id,visit_id,event_date,period,meeting_point,meeting_time,acompanhante,acompanhante_for,contact_phone,is_active,ministry_modality")
          .eq("visit_id", visit.id)
          .order("event_date")
          .order("period") as never,
        filter: (r) => r.visit_id === visit.id,
        sort: (a, b) =>
          String(a.event_date).localeCompare(String(b.event_date)) ||
          String(a.period).localeCompare(String(b.period)),
      });
      setRows(pending.overlay(res.rows as Row[]));
    };
    load();
    const ch = supabase
      .channel(`fa-${visit.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "field_assignments", filter: `visit_id=eq.${visit.id}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [visit, pending]);

  const update = useCallback(async (id: string, patch: Partial<Row>) => {
    setSavingId(id);
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    pending.set(id, patch);
    const { error, queued } = await offlineUpdate("field_assignments", patch, { id });
    setSavingId(null);
    if (error) { pending.drop(id); toast.error(describeError(error)); return; }
    void patchMirrorRow("field_assignments", id, patch);
    if (queued) toast.success(t("common.savedOffline"));
  }, [t, pending]);

  const add = async (date: string, period: string) => {
    if (!visit) return;
    const { error } = await offlineInsert("field_assignments", { visit_id: visit.id, event_date: date, period });
    if (error) toast.error(describeError(error));
  };

  const remove = async (id: string) => {
    const { error } = await offlineDelete("field_assignments", { id });
    if (error) toast.error(describeError(error));
  };

  const dayKeys = visit ? eachDayOfInterval({ start: parseISO(visit.start_date), end: parseISO(visit.end_date) }).map((d) => format(d, "yyyy-MM-dd")) : [];
  const [activeDay, setActiveDay] = useVisitDay(dayKeys);
  if (!visit) return <Card><CardContent className="p-6 text-sm text-muted-foreground">{t("fieldStudies.noActiveVisit")}</CardContent></Card>;

  const days = eachDayOfInterval({ start: parseISO(visit.start_date), end: parseISO(visit.end_date) });


  return (
    <VisitAccessProvider visitId={visit.id}>
    <div className="space-y-5">
      <VisitProgramTabs />
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="sr-only text-2xl md:text-3xl font-bold">{t("fieldStudies.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isSuper ? t("fieldStudies.subtitleSuper") : t("fieldStudies.subtitleElder")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <WaBatchButton items={rows.filter((r) => r.is_active !== false).map(fieldWaItem)} />
          <VisitWeekReportButton variant="icon" onClick={() => setReportOpen(true)} />
        </div>
      </div>

      {isSuper && <SupervisorEditToggle enabled={editEnabled} onChange={setEditEnabled} />}

      <CollapseProvider scope="field-studies" visitId={visit.id}>
      <VisitDayPills days={days} active={activeDay} onPick={setActiveDay} hasItems={(k) => rows.some((r) => r.event_date === k)} />
      <div className="flex justify-end">
        <CollapseAllButton ids={[...days.map((d) => `day:${format(d, "yyyy-MM-dd")}`), ...rows.map((r) => `ev:${r.id}`)]} />
      </div>
      <fieldset disabled={!editAllowed} className="space-y-5 disabled:opacity-70 min-w-0 border-0 p-0 m-0">
        {days.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const dayRows = rows.filter((r) => r.event_date === key);
          return (
            <section key={key} hidden={key !== activeDay}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex min-w-0 items-center gap-1">
                  <CollapseIdToggle id={`day:${key}`} />
                  <h2 className="truncate text-sm font-semibold uppercase tracking-wide text-muted-foreground">{format(d, "EEEE, d MMM", { locale: dateLocale })}</h2>
                </div>
                {isSuper && (
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => add(key, "Manhã")}><Plus className="h-3 w-3 mr-1" />{t("fieldStudies.morning")}</Button>
                    <Button size="sm" variant="outline" onClick={() => add(key, "Tarde")}><Plus className="h-3 w-3 mr-1" />{t("fieldStudies.afternoon")}</Button>
                  </div>
                )}
              </div>
              <CollapseBody id={`day:${key}`}>
              {dayRows.length === 0 ? (
                <Card><CardContent className="p-4 text-sm text-muted-foreground">{t("fieldStudies.noShifts")}</CardContent></Card>
              ) : (
                dayRows.map((r) => (
                  <CollapseItem key={r.id} id={`ev:${r.id}`} summary={[r.period, r.meeting_time?.slice(0, 5), r.acompanhante].filter(Boolean).join(" · ")}>
                    <RowCard row={r} isSuper={isSuper} saving={savingId === r.id} update={update} remove={remove} />
                  </CollapseItem>
                ))
              )}
              </CollapseBody>
            </section>
          );
        })}
      </fieldset>
      </CollapseProvider>

      <FieldStudiesReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        visitId={visit.id}
        visitTitle={visit.title}
      />
    </div>
    </VisitAccessProvider>
  );
}

function RowCard({ row: r, isSuper, saving, update, remove }: { row: Row; isSuper: boolean; saving: boolean; update: (id: string, p: Partial<Row>) => Promise<void>; remove: (id: string) => void }) {
  const { t } = useTranslation();
  const ACOMPANHANTE_FOR_LABELS = useMemo<Record<string, string>>(() => ({
    superintendente: t("fieldStudies.companionRoles.superintendente"),
    esposa: t("fieldStudies.companionRoles.esposa"),
    sc_substituto: t("fieldStudies.companionRoles.sc_substituto"),
    esposa_sc_substituto: t("fieldStudies.companionRoles.esposa_sc_substituto"),
    sc_pastor: t("fieldStudies.companionRoles.sc_pastor"),
    esposa_sc_pastor: t("fieldStudies.companionRoles.esposa_sc_pastor"),
  }), [t]);
  const PERIOD_LABELS: Record<string, string> = {
    "Manhã": t("fieldStudies.morning"),
    "Tarde": t("fieldStudies.afternoon"),
  };
  const [meeting_point, setMeetingPoint] = useState(r.meeting_point ?? "");
  const [meeting_time, setMeetingTime] = useState(r.meeting_time ?? "");
  const [acompanhante, setAcompanhante] = useState(r.acompanhante ?? "");
  const [acompanhante_for, setAcompanhanteFor] = useState(r.acompanhante_for ?? "");
  const [contact_phone, setContactPhone] = useState(r.contact_phone ?? "");
  const [modKey, setModKey] = useState(splitMinistryModality(r.ministry_modality).key);
  const [modOther, setModOther] = useState(splitMinistryModality(r.ministry_modality).other);
  const modValue = joinMinistryModality(modKey, modOther);
  const modOrig = joinMinistryModality(splitMinistryModality(r.ministry_modality).key, splitMinistryModality(r.ministry_modality).other);

  useEffect(() => {
    setMeetingPoint(r.meeting_point ?? "");
    setMeetingTime(r.meeting_time ?? "");
    setAcompanhante(r.acompanhante ?? "");
    setAcompanhanteFor(r.acompanhante_for ?? "");
    setContactPhone(r.contact_phone ?? "");
    setModKey(splitMinistryModality(r.ministry_modality).key);
    setModOther(splitMinistryModality(r.ministry_modality).other);
  }, [r.id, r.meeting_point, r.meeting_time, r.acompanhante, r.acompanhante_for, r.contact_phone, r.ministry_modality]);

  const dirty =
    meeting_point !== (r.meeting_point ?? "") ||
    meeting_time !== (r.meeting_time ?? "") ||
    acompanhante !== (r.acompanhante ?? "") ||
    acompanhante_for !== (r.acompanhante_for ?? "") ||
    contact_phone !== (r.contact_phone ?? "") ||
    modValue !== modOrig;

  const ask = useAsk();
  const asked = ask.count("studies", { meeting_point, acompanhante, contact_phone });
  const everSaved = !!(r.meeting_point || r.acompanhante || r.contact_phone);

  const handleSave = () => {
    if (!dirty) return;
    update(r.id, {
      meeting_point: meeting_point || null,
      meeting_time: meeting_time || null,
      acompanhante: acompanhante || null,
      acompanhante_for: acompanhante_for || null,
      contact_phone: contact_phone || null,
      ministry_modality: modValue,
    });
  };

  return (
    <Card className={`shadow-card mb-2 transition ${!r.is_active ? "opacity-50" : ""}`}>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className={`text-xs font-semibold px-2 py-1 rounded ${r.is_active ? "text-primary bg-primary/10" : "text-muted-foreground bg-muted"}`}>
            {PERIOD_LABELS[r.period] ?? r.period}
            {!r.is_active && ` · ${t("fieldStudies.deactivated")}`}
          </div>
          <div className="flex items-center gap-2">
            {isSuper && <Switch checked={r.is_active} onCheckedChange={(v) => update(r.id, { is_active: v })} aria-label={t("fieldStudies.toggleAria")} />}
            {isSuper && (
              <Button size="icon" variant="ghost" onClick={() => remove(r.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Modalidade</label>
            {isSuper ? (
              <ModalityOtherPicker className="mt-0.5" scope="ministry" options={MINISTRY_MODALITIES} value={modKey} other={modOther} onChange={(k, o) => { setModKey(k); setModOther(o); }} />
            ) : (
              <Input readOnly value={ministryModalityLabel(modValue)} className="h-9 mt-0.5" />
            )}
          </div>
          <div className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{t("fieldStudies.time")}</label>
            <Input type="time" value={meeting_time} readOnly={!isSuper} disabled={!isSuper} onChange={(e) => setMeetingTime(e.target.value)} className="h-9 mt-0.5" />
          </div>
          <EldersSubtitle className="col-span-2" filled={asked.filled} total={asked.total} />
          <AskField part="studies" field="meeting_point" className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{t("fieldStudies.meetingPoint")}</label>
            <Input value={meeting_point} onChange={(e) => setMeetingPoint(e.target.value)} className={cn("h-9 mt-0.5", emptyRing(meeting_point))} />
          </AskField>
          <div className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{t("fieldStudies.companion")}</label>
            <Input value={acompanhante} onChange={(e) => setAcompanhante(e.target.value)} className={cn("h-9 mt-0.5", emptyRing(acompanhante))} />
          </div>
          <div className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{t("fieldStudies.companionFor")}</label>
            {isSuper ? (
              <Select value={acompanhante_for} onValueChange={(v) => setAcompanhanteFor(v)}>
                <SelectTrigger className="h-9 mt-0.5"><SelectValue placeholder={t("common.select")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="superintendente">{t("fieldStudies.companionRoles.superintendente")}</SelectItem>
                  <SelectItem value="esposa">{t("fieldStudies.companionRoles.esposa")}</SelectItem>
                  <SelectItem value="sc_substituto">{t("fieldStudies.companionRoles.sc_substituto")}</SelectItem>
                  <SelectItem value="esposa_sc_substituto">{t("fieldStudies.companionRoles.esposa_sc_substituto")}</SelectItem>
                  <SelectItem value="sc_pastor">{t("fieldStudies.companionRoles.sc_pastor")}</SelectItem>
                  <SelectItem value="esposa_sc_pastor">{t("fieldStudies.companionRoles.esposa_sc_pastor")}</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Input readOnly value={ACOMPANHANTE_FOR_LABELS[acompanhante_for] ?? "—"} className="h-9 mt-0.5" />
            )}
          </div>
          <AskField part="studies" field="contact_phone" className="col-span-2">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{t("fieldStudies.contactPhone")}</label>
            <Input type="tel" value={contact_phone} onChange={(e) => setContactPhone(e.target.value)} className={cn("h-9 mt-0.5", emptyRing(contact_phone))} />
            <WaConfirmButton item={fieldWaItem(r)} className="mt-1.5" />
          </AskField>
        </div>
        <div className="flex justify-end pt-1">
          <Button size="sm" disabled={!dirty || saving} onClick={handleSave}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
            {everSaved ? t("fieldStudies.saveChanges") : t("fieldStudies.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
