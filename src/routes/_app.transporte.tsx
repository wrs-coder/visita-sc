import { describeError } from "@/lib/error-messages";
import { WaBatchButton, WaConfirmButton } from "@/components/whatsapp/WaConfirm";
import { transportWaItem } from "@/lib/whatsapp-confirm";
import { cn } from "@/lib/utils";
import { EldersSubtitle, countFilled, emptyRing } from "@/components/templates/TemplateChrome";
import { VisitProgramTabs } from "@/components/visit-week/VisitProgramTabs";
import { useVisitDay, VisitDayPills } from "@/components/visit-week/VisitDayPills";
import { useVisitAccess } from "@/hooks/use-visit-access";
import { HiddenFromEldersBadge, countAsked } from "@/components/visit-week/AskField";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { useAuth } from "@/hooks/use-auth";
import { CollapseProvider, CollapseBody, CollapseItem, CollapseAllButton, CollapseIdToggle } from "@/components/ui/collapsible-blocks";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Trash2, Phone, Car, Clock } from "lucide-react";
import { format, parseISO, eachDayOfInterval } from "date-fns";
import { getDateLocale } from "@/lib/date-locale";
import { toast } from "sonner";
import { SupervisorEditToggle } from "@/components/SupervisorEditToggle";
import { TransportReportDialog } from "@/components/visit-week/TransportReportDialog";
import { VisitWeekReportButton } from "@/components/visit-week/VisitWeekReportDialog";
import { readWithMirror } from "@/lib/local-first";
import { offlineInsert, offlineUpdate, offlineDelete } from "@/lib/local-write";

export const Route = createFileRoute("/_app/transporte")({ component: Page });

interface Transport {
  id: string;
  visit_id: string;
  driver_name: string;
  contact_phone: string | null;
  weekday: number | null;
  event_date: string | null;
  event_type: string | null;
  direction: string | null;
  all_day: boolean;
  departure_time: string | null;
  return_time: string | null;
  description: string | null;
  notes: string | null;
  is_active: boolean;
}

function Page() {
  const { visit } = useActiveVisit();
  const { role, canEdit } = useAuth();
  const { t, i18n } = useTranslation();
  const dateLocale = getDateLocale(i18n.language);
  const isSuper = role === "superintendent";

  const [items, setItems] = useState<Transport[]>([]);
  const [editing, setEditing] = useState<Partial<Transport> | null>(null);
  const [open, setOpen] = useState(false);
  const [editEnabled, setEditEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const editAllowed = !isSuper || editEnabled;
  const [reportOpen, setReportOpen] = useState(false);
  const access = useVisitAccess(visit?.id);

  useEffect(() => {
    if (!visit) return;
    const load = async () => {
      // Local-first: servidor primeiro; espelho local como reserva offline.
      const res = await readWithMirror<Transport & Record<string, unknown>>({
        table: "transport_schedule",
        remote: () =>
          supabase
            .from("transport_schedule")
            .select("*")
            .eq("visit_id", visit.id)
            .order("event_date", { nullsFirst: false })
            .order("departure_time", { nullsFirst: false }) as never,
        filter: (r) => r.visit_id === visit.id,
        sort: (a, b) =>
          String(a.event_date ?? "").localeCompare(String(b.event_date ?? "")) ||
          String(a.departure_time ?? "").localeCompare(String(b.departure_time ?? "")),
      });
      setItems(res.rows as Transport[]);
    };
    load();
    const ch = supabase
      .channel(`tr-${visit.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transport_schedule", filter: `visit_id=eq.${visit.id}` },
        load,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [visit]);

  // Group rows by event_date (null dates each get their own group keyed by id).
  const groups = useMemo(() => {
    const map = new Map<string, Transport[]>();
    for (const it of items) {
      const key = it.event_date ?? `__none__:${it.id}`;
      const arr = map.get(key) ?? [];
      arr.push(it);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([key, rows]) => ({ key, rows }));
  }, [items]);

  const dayKeys = visit
    ? eachDayOfInterval({ start: parseISO(visit.start_date), end: parseISO(visit.end_date) }).map((d) => format(d, "yyyy-MM-dd"))
    : [];
  const noDayCount = groups.filter((g) => g.key.startsWith("__none__")).reduce((n, g) => n + g.rows.length, 0);
  const pillKeys = noDayCount > 0 ? [...dayKeys, "__none__"] : dayKeys;
  const [activeDay, setActiveDay] = useVisitDay(pillKeys);
  const groupVisible = (key: string) => (key.startsWith("__none__") ? activeDay === "__none__" : key === activeDay);

  if (!visit)
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          {t("transport.noActiveVisit")}
        </CardContent>
      </Card>
    );

  const days = eachDayOfInterval({
    start: parseISO(visit.start_date),
    end: parseISO(visit.end_date),
  });

  const openNew = () => {
    setEditing({});
    setOpen(true);
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const evType = (editing.event_type as string | null) || "field_service";
      const otherDesc = ((editing as Record<string, unknown>).event_type_other as string | undefined)?.trim();
      // Motorista e telefone são preenchidos posteriormente pelos anciãos;
      // gravamos string vazia para satisfazer a coluna NOT NULL sem forçar
      // o superintendente a informar esses dados na criação.
      const payload = {
        visit_id: visit.id,
        driver_name: (editing.driver_name ?? "").trim(),
        contact_phone: editing.contact_phone || null,
        event_date: editing.event_date || null,
        event_type: evType,
        direction: editing.direction || "round_trip",
        all_day: !!editing.all_day,
        departure_time: editing.all_day ? null : (editing.departure_time || null),
        return_time: editing.all_day ? null : (editing.return_time || null),
        description: evType === "other" && otherDesc ? otherDesc : null,
        notes: editing.notes || null,
      };
      const { error } = await offlineInsert("transport_schedule", payload as Record<string, unknown>);
      if (error) {
        toast.error(describeError(error));
        return;
      }
      toast.success(t("common.saved"));
      setActiveDay(payload.event_date ?? "__none__");
      setOpen(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };


  const remove = async (id: string) => {
    const { error } = await offlineDelete("transport_schedule", { id });
    if (error) toast.error(describeError(error));
  };

  // Update shared fields (all_day, event_date) across all rows of a group.
  const updateGroup = async (rows: Transport[], patch: Partial<Transport>) => {
    const ids = rows.map((r) => r.id);
    const update: Partial<Transport> = { ...patch };
    const { error } = await supabase.from("transport_schedule").update(update).in("id", ids);
    if (error) toast.error(describeError(error));
  };

  // Update a single row (per-event driver fields).
  const updateRow = async (id: string, patch: Partial<Transport>) => {
    const { error } = await offlineUpdate("transport_schedule", patch as Record<string, unknown>, { id });
    if (error) toast.error(describeError(error));
  };


  const fmtTime = (s: string | null) => (s ? s.slice(0, 5) : "");
  const eventTypeLabel = (k: string | null) =>
    k ? t(`transport.eventType.${k}`, { defaultValue: k }) : "";
  const directionLabel = (k: string | null) =>
    k ? t(`transport.direction.${k}`, { defaultValue: k }) : "";

  return (
    <div className="space-y-5">
      <VisitProgramTabs />
      <div className="flex justify-between items-start gap-3 flex-wrap">
        <div>
          <h1 className="sr-only text-2xl md:text-3xl font-bold">{t("transport.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("transport.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex shrink-0 items-center gap-2">
            <WaBatchButton items={items.filter((r) => r.is_active !== false).map(transportWaItem)} />
            <VisitWeekReportButton variant="icon" onClick={() => setReportOpen(true)} />
          </div>
          {canEdit && (
          <Dialog
            open={open}
            onOpenChange={(o) => {
              setOpen(o);
              if (!o) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={openNew}>
                <Plus className="h-4 w-4 mr-1" />
                {t("transport.newButton")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("transport.newTitle")}</DialogTitle>
              </DialogHeader>
              {editing && (
                <div className="space-y-3">
                  <div>
                    <Label>{t("transport.day")}</Label>
                    <Select
                      value={editing.event_date ?? "none"}
                      onValueChange={(v) =>
                        setEditing({ ...editing, event_date: v === "none" ? null : v })
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder={t("common.select")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t("transport.noSpecificDay")}</SelectItem>
                        {days.map((d) => {
                          const k = format(d, "yyyy-MM-dd");
                          return (
                            <SelectItem key={k} value={k}>
                              {format(d, "EEE, d MMM", { locale: dateLocale })}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">{t("transport.eventTypeLabel")}</Label>
                      <Select
                        value={(editing.event_type as string) ?? "field_service"}
                        onValueChange={(v) => setEditing({ ...editing, event_type: v })}
                      >
                        <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(["field_service","congregation_meeting","pioneer_meeting","elders_meeting","home_return","other"] as const).map(k => (
                            <SelectItem key={k} value={k}>{t(`transport.eventType.${k}`)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">{t("transport.directionLabel")}</Label>
                      <Select
                        value={(editing.direction as string) ?? "round_trip"}
                        onValueChange={(v) => setEditing({ ...editing, direction: v })}
                      >
                        <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(["pickup","dropoff","round_trip"] as const).map(k => (
                            <SelectItem key={k} value={k}>{t(`transport.direction.${k}`)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {editing.event_type === "other" && (
                    <div>
                      <Label className="text-xs">{t("transport.event")}</Label>
                      <Input
                        className="mt-1 h-9"
                        placeholder={t("transport.eventPlaceholder")}
                        value={((editing as Record<string, unknown>).event_type_other as string) ?? ""}
                        onChange={(e) => setEditing({ ...editing, event_type_other: e.target.value } as typeof editing)}
                      />
                    </div>
                  )}
                  <label className="flex items-center gap-2 text-sm pt-1">
                    <Switch
                      checked={!!editing.all_day}
                      onCheckedChange={(v) => setEditing({ ...editing, all_day: v })}
                    />
                    {t("transport.allDay")}
                  </label>
                  {!editing.all_day && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">{t("transport.departureTime")}</Label>
                        <Input
                          type="time"
                          className="mt-1 h-9"
                          value={(editing.departure_time as string) ?? ""}
                          onChange={(e) => setEditing({ ...editing, departure_time: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">{t("transport.returnTime")}</Label>
                        <Input
                          type="time"
                          className="mt-1 h-9"
                          value={(editing.return_time as string) ?? ""}
                          onChange={(e) => setEditing({ ...editing, return_time: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                  <div>
                    <Label>
                      {t("transport.driverName")}{" "}
                      <span className="text-xs text-muted-foreground font-normal">
                        ({t("common.optional", { defaultValue: "opcional" })})
                      </span>
                    </Label>
                    <Input
                      className="mt-1"
                      placeholder={t("transport.driverPlaceholderElders", { defaultValue: "Será preenchido pelos anciãos" })}
                      value={editing.driver_name ?? ""}
                      onChange={(e) => setEditing({ ...editing, driver_name: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label>
                      {t("transport.contactPhone")}{" "}
                      <span className="text-xs text-muted-foreground font-normal">
                        ({t("common.optional", { defaultValue: "opcional" })})
                      </span>
                    </Label>
                    <Input
                      type="tel"
                      className="mt-1"
                      placeholder={t("transport.driverPlaceholderElders", { defaultValue: "Será preenchido pelos anciãos" })}
                      value={editing.contact_phone ?? ""}
                      onChange={(e) => setEditing({ ...editing, contact_phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{t("transport.notes")}</Label>
                    <Textarea
                      rows={2}
                      className="mt-1"
                      value={editing.notes ?? ""}
                      onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                    />
                  </div>
                  <Button className="w-full" disabled={saving} onClick={save}>
                    {t("transport.save")}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}
        </div>
      </div>

      {isSuper && <SupervisorEditToggle enabled={editEnabled} onChange={setEditEnabled} />}

      <CollapseProvider scope="transport" visitId={visit.id}>
      <div className="flex justify-end">
        <CollapseAllButton ids={[...groups.map((g) => `day:${g.key}`), ...groups.flatMap((g) => g.rows.map((r) => `ev:${r.id}`))]} />
      </div>
      {groups.length > 0 && (
        <div className="space-y-1.5">
          <VisitDayPills days={days} active={activeDay} onPick={setActiveDay} hasItems={(k) => groups.some((g) => g.key === k)} />
          {noDayCount > 0 && (
            <button type="button" aria-pressed={activeDay === "__none__"} onClick={() => setActiveDay("__none__")}
              className={`rounded-full border border-dashed px-3 py-1.5 text-xs font-medium transition-colors ${activeDay === "__none__" ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:bg-muted"}`}>
              {t("transport.noDay")} ({noDayCount})
            </button>
          )}
        </div>
      )}
      <fieldset
        disabled={!editAllowed}
        className="grid gap-3 disabled:opacity-70 min-w-0 border-0 p-0 m-0"
      >
        {groups.length === 0 && (
          <Card>
            <CardContent className="p-4 text-sm text-muted-foreground">
              {t("transport.noTransport")}
            </CardContent>
          </Card>
        )}
        {groups.map(({ key, rows }) => {
          const head = rows[0];
          const allActive = rows.every((r) => r.is_active);
          return (
            <Card key={key} className={`shadow-card ${!allActive ? "opacity-60" : ""} ${groupVisible(key) ? "" : "hidden"}`}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Car className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-muted-foreground">
                      {head.event_date
                        ? format(parseISO(head.event_date), "EEE, d MMM", { locale: dateLocale })
                        : t("transport.noDay")}
                    </div>
                  </div>
                  <CollapseIdToggle id={`day:${key}`} />
                  {isSuper && (
                    <Switch
                      checked={allActive}
                      onCheckedChange={(v) => updateGroup(rows, { is_active: v })}
                      aria-label={t("transport.toggleAria")}
                    />
                  )}
                </div>

                <CollapseBody id={`day:${key}`} className="space-y-3">
                {/* All-day toggle (shared for the day) */}
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={!!head.all_day}
                    onCheckedChange={(v) => updateGroup(rows, { all_day: v })}
                  />
                  {t("transport.allDay")}
                </label>

                {/* Per-event cards */}
                <div className="space-y-3">
                  {rows.map((r, idx) => {
                    const showDriver = !head.all_day || idx === 0;
                    return (
                      <CollapseItem key={r.id} id={`ev:${r.id}`} summary={[r.event_type ? eventTypeLabel(r.event_type) : null, r.direction ? directionLabel(r.direction) : null].filter(Boolean).join(" · ") || "—"}>
                      <div className="rounded-md border bg-muted/20 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-medium">
                            {r.event_type ? eventTypeLabel(r.event_type) : t("transport.noDay")}
                            {r.direction ? ` · ${directionLabel(r.direction)}` : ""}
                          </div>
                          {isSuper && (
                            <Button size="icon" variant="ghost" onClick={() => remove(r.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          )}
                        </div>
                        {isSuper ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs">{t("transport.eventTypeLabel")}</Label>
                                <Select
                                  value={(r.event_type as string) ?? "field_service"}
                                  onValueChange={(v) => updateRow(r.id, { event_type: v })}
                                >
                                  <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {(["field_service","congregation_meeting","pioneer_meeting","elders_meeting","home_return","other"] as const).map(k => (
                                      <SelectItem key={k} value={k}>{t(`transport.eventType.${k}`)}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label className="text-xs">{t("transport.directionLabel")}</Label>
                                <Select
                                  value={(r.direction as string) ?? "round_trip"}
                                  onValueChange={(v) => updateRow(r.id, { direction: v })}
                                >
                                  <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {(["pickup","dropoff","round_trip"] as const).map(k => (
                                      <SelectItem key={k} value={k}>{t(`transport.direction.${k}`)}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <div>
                              <Label className="text-xs">{t("transport.day")}</Label>
                              <Select
                                value={r.event_date ?? "none"}
                                onValueChange={(v) => updateRow(r.id, { event_date: v === "none" ? null : v })}
                              >
                                <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">{t("transport.noSpecificDay")}</SelectItem>
                                  {days.map((d) => {
                                    const k = format(d, "yyyy-MM-dd");
                                    return (
                                      <SelectItem key={k} value={k}>
                                        {format(d, "EEE, d MMM", { locale: dateLocale })}
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs">{t("transport.departureTime")}</Label>
                                <Input
                                  type="time"
                                  className="mt-1 h-9"
                                  defaultValue={r.departure_time ?? ""}
                                  key={`dep-${r.id}-${r.departure_time ?? ""}`}
                                  onBlur={(e) => {
                                    const v = e.target.value;
                                    if (v !== (r.departure_time ?? "")) updateRow(r.id, { departure_time: v || null });
                                  }}
                                />
                              </div>
                              <div>
                                <Label className="text-xs">{t("transport.returnTime")}</Label>
                                <Input
                                  type="time"
                                  className="mt-1 h-9"
                                  defaultValue={r.return_time ?? ""}
                                  key={`ret-${r.id}-${r.return_time ?? ""}`}
                                  onBlur={(e) => {
                                    const v = e.target.value;
                                    if (v !== (r.return_time ?? "")) updateRow(r.id, { return_time: v || null });
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          (r.departure_time || r.return_time) && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {fmtTime(r.departure_time)}
                              {r.return_time ? ` → ${fmtTime(r.return_time)}` : ""}
                            </div>
                          )
                        )}
                        {showDriver && (
                          <div className="space-y-2 pt-1">
                            <EldersSubtitle {...countAsked(access.requested, "transport", { driver_name: r.driver_name, contact_phone: r.contact_phone })} />
                            <div>
                              <Label className="text-xs">{t("transport.driverName")}</Label>
                              <Input
                                className={cn("mt-1 h-9", emptyRing(r.driver_name))}
                                defaultValue={r.driver_name}
                                onBlur={(e) => {
                                  const v = e.target.value.trim();
                                  if (v && v !== r.driver_name) updateRow(r.id, { driver_name: v });
                                }}
                              />
                            </div>
                            {access.asks("transport", "contact_phone") && (<div>
                              <Label className="text-xs">{t("transport.contactPhone")}</Label>
                              <Input
                                type="tel"
                                className={cn("mt-1 h-9", emptyRing(r.contact_phone))}
                                defaultValue={r.contact_phone ?? ""}
                                onBlur={(e) => {
                                  const v = e.target.value;
                                  if (v !== (r.contact_phone ?? "")) updateRow(r.id, { contact_phone: v || null });
                                }}
                              />
                              {r.contact_phone && (
                                <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                  <Phone className="h-3 w-3" />
                                  {r.contact_phone}
                                </div>
                              )}
                              <WaConfirmButton item={transportWaItem(r)} className="mt-1.5" />
                              {access.hidden("transport", "contact_phone") && <HiddenFromEldersBadge />}
                            </div>)}
                            {access.asks("transport", "notes") && (<div>
                              <Label className="text-xs">{t("transport.notes")}</Label>
                              <Textarea
                                rows={2}
                                className="mt-1"
                                defaultValue={r.notes ?? ""}
                                onBlur={(e) => {
                                  const v = e.target.value;
                                  if (v !== (r.notes ?? "")) updateRow(r.id, { notes: v || null });
                                }}
                              />
                              {access.hidden("transport", "notes") && <HiddenFromEldersBadge />}
                            </div>)}
                          </div>
                        )}
                      </div>
                      </CollapseItem>
                    );
                  })}
                  {head.all_day && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1 px-1">
                      <Clock className="h-3 w-3" /> {t("transport.allDay")}
                    </div>
                  )}
                </div>
                </CollapseBody>
              </CardContent>
            </Card>
          );
        })}
      </fieldset>
      </CollapseProvider>

      <TransportReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        visitId={visit.id}
        visitTitle={visit.title}
      />
    </div>
  );
}
