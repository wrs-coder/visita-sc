import { useQueryClient } from "@tanstack/react-query";
import { runOrQueue } from "@/lib/action-queue";
import { appPrompt, appConfirm } from "@/components/ui/app-dialogs";
import { ModalityOtherPicker } from "@/components/ModalityOtherPicker";
import { MINISTRY_MODALITIES, splitMinistryModality, ministryModalityLabel } from "@/lib/ministry-modality";
import { createFileRoute } from "@tanstack/react-router";
import { TemplatesTabs } from "@/components/templates/TemplatesTabs";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/use-auth";
import { listTemplates, upsertTemplate, replaceTemplateItems, deleteTemplate } from "@/lib/templates.functions";
import { freshIfEmpty } from "@/lib/fresh-if-empty";
import { exportProgramTemplate, importProgramTemplate } from "@/lib/template-io.functions";
import { RequestedFieldsPicker } from "@/components/visit-features/RequestedFieldsPicker";
import { TemplateHeaderRow, InfoDisclosure, TemplateFooterBar, EldersFillSection, countFilled } from "@/components/templates/TemplateChrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, FileStack, Save, Check } from "lucide-react";
import { askTemplateSaved } from "@/components/visit-update/VisitUpdateHost";
import { toast } from "sonner";
import { CollapseProvider, CollapseBody, CollapseItem, CollapseAllButton, CollapseIdToggle } from "@/components/ui/collapsible-blocks";
import { DayPills, SectionPills, useTemplateDays } from "@/components/templates/DayPills";
import { MONDAY_OFFSET, readPref, writePref } from "@/lib/template-day-pills";

export const Route = createFileRoute("/_app/modelos")({ component: Page });

type Kind = "study" | "meal" | "transport";
type PayloadValue = string | number | boolean | null;
type Payload = Record<string, PayloadValue>;
interface ItemDraft { kind: Kind; day_offset: number; payload: Payload; sort_order: number; }
interface TemplateRow { id: string; slot: number; name: string; meal_day_notes?: Record<string, string> | null; general_observations?: string | null; study_day_notes?: Record<string, string> | null; study_general_observations?: string | null }
interface TemplateItemRow { id: string; template_id: string; kind: string; day_offset: number; payload: Payload; sort_order: number; }

const DAY_OPTS = [0, 1, 2, 3, 4, 5, 6];
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function Page() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const DAY_LABEL: Record<number, string> = useMemo(() => ({
    0: t("templates.days.0"), 1: t("templates.days.1"), 2: t("templates.days.2"),
    3: t("templates.days.3"), 4: t("templates.days.4"), 5: t("templates.days.5"), 6: t("templates.days.6"),
  }), [t]);
  const DEFAULT_NAMES: Record<number, string> = useMemo(
    () => Object.fromEntries(SLOTS.map((s) => [s, t("templates.templateNumber", { n: s })])),
    [t]
  );
  const { role, user } = useAuth();
  const fnList = useServerFn(listTemplates);
  const fnUpsert = useServerFn(upsertTemplate);
  const fnDelete = useServerFn(deleteTemplate);
  const fnReplace = useServerFn(replaceTemplateItems);
  const fnExport = useServerFn(exportProgramTemplate);
  const fnImport = useServerFn(importProgramTemplate);
  const [tpls, setTpls] = useState<TemplateRow[]>([]);
  const [itemsByTpl, setItemsByTpl] = useState<Record<string, ItemDraft[]>>({});
  const [namesBySlot, setNamesBySlot] = useState<Record<number, string>>({});
  const [notesBySlot, setNotesBySlot] = useState<Record<number, Record<string, string>>>({});
  const [genObsBySlot, setGenObsBySlot] = useState<Record<number, string>>({});
  const [studyNotesBySlot, setStudyNotesBySlot] = useState<Record<number, Record<string, string>>>({});
  const [studyGenObsBySlot, setStudyGenObsBySlot] = useState<Record<number, string>>({});
  const [activeSlot, setActiveSlot] = useState("1");
  const [busy, setBusy] = useState(false);

  const tplsCount = useRef(0);
  const load = useCallback(async () => {
    const r = await freshIfEmpty(() => fnList(), (x) => !x.templates.length);
    if (!r || !r.ok) return;
    // Nunca troca uma lista com modelos por uma vazia sem confirmação.
    if (!r.templates.length && tplsCount.current > 0) return;
    tplsCount.current = r.templates.length;
    setTpls(r.templates as TemplateRow[]);
    const map: Record<string, ItemDraft[]> = {};
    for (const t of r.templates) map[t.id] = [];
    const items = r.items as TemplateItemRow[];
    for (const it of items) {
      map[it.template_id] = map[it.template_id] || [];
      map[it.template_id].push({ kind: it.kind as Kind, day_offset: it.day_offset, payload: it.payload, sort_order: it.sort_order });
    }
    setItemsByTpl(map);
    const names: Record<number, string> = { ...DEFAULT_NAMES };
    const notesMap: Record<number, Record<string, string>> = {};
    const obsMap: Record<number, string> = {};
    const studyNotesMap: Record<number, Record<string, string>> = {};
    const studyObsMap: Record<number, string> = {};
    for (const t of r.templates) {
      names[t.slot] = t.name;
      const raw = (t as TemplateRow).meal_day_notes;
      notesMap[t.slot] = (raw && typeof raw === "object" ? raw : {}) as Record<string, string>;
      obsMap[t.slot] = ((t as TemplateRow).general_observations) ?? "";
      const rawStudy = (t as TemplateRow).study_day_notes;
      studyNotesMap[t.slot] = (rawStudy && typeof rawStudy === "object" ? rawStudy : {}) as Record<string, string>;
      studyObsMap[t.slot] = ((t as TemplateRow).study_general_observations) ?? "";
    }
    setNamesBySlot(names);
    setNotesBySlot(notesMap);
    setGenObsBySlot(obsMap);
    setStudyNotesBySlot(studyNotesMap);
    setStudyGenObsBySlot(studyObsMap);
  }, [fnList]);

  useEffect(() => { load(); }, [load, user?.id]);
  useEffect(() => {
    const on = () => void load();
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [load]);

  const [section, setSectionState] = useState<Kind>("study");
  useEffect(() => { setSectionState(readPref<Kind>("tpl-program:section", "study")); }, []);
  const setSection = (k: Kind) => { setSectionState(k); writePref("tpl-program:section", k); };
  const activeTpl = tpls.find((tp) => tp.slot === Number(activeSlot));
  const activeItems = activeTpl ? (itemsByTpl[activeTpl.id] ?? []) : [];
  const dayState = useTemplateDays(
    `tpl-program:${activeSlot}:${section}`,
    activeItems.some((it) => it.kind === section && it.day_offset === MONDAY_OFFSET)
      || (section === "study" && !!(studyNotesBySlot[Number(activeSlot)]?.[String(MONDAY_OFFSET)] ?? "").trim())
      || (section === "meal" && !!(notesBySlot[Number(activeSlot)]?.[String(MONDAY_OFFSET)] ?? "").trim()),
    activeItems.some((it) => it.kind === section && it.day_offset === 0)
      || (section === "study" && !!(studyNotesBySlot[Number(activeSlot)]?.["0"] ?? "").trim())
      || (section === "meal" && !!(notesBySlot[Number(activeSlot)]?.["0"] ?? "").trim()),
  );

  if (role !== "superintendent") return <Card><CardContent className="p-6 text-sm">{t("templates.restricted")}</CardContent></Card>;

  const createdSlots = useMemo(() => [...tpls].sort((a, b) => a.slot - b.slot), [tpls]);
  const freeSlot = SLOTS.find((s) => !tpls.some((tp) => tp.slot === s)) ?? null;
  useEffect(() => {
    if (createdSlots.length && !createdSlots.some((tp) => String(tp.slot) === activeSlot)) setActiveSlot(String(createdSlots[0].slot));
  }, [createdSlots, activeSlot]);
  const handleNew = async () => {
    if (!freeSlot) return;
    const v = await appPrompt(t("templates.chrome.newTemplate", { defaultValue: "Novo modelo" }), t("templates.templateNumber", { n: freeSlot }));
    if (!v || !v.trim()) return;
    setBusy(true);
    const r = await fnUpsert({ data: { slot: freeSlot, name: v.trim() } });
    setBusy(false);
    if (!r.ok) { toast.error(r.error); return; }
    await load();
    setActiveSlot(String(freeSlot));
  };
  const ensureTemplate = async (slot: number): Promise<string | null> => {
    const existing = tpls.find((t) => t.slot === slot);
    if (existing) return existing.id;
    const r = await fnUpsert({ data: { slot, name: namesBySlot[slot] || `Modelo ${slot}` } });
    if (!r.ok) { toast.error(r.error); return null; }
    await load();
    return r.id;
  };

  const renameSlot = async (slot: number, name: string) => {
    setNamesBySlot({ ...namesBySlot, [slot]: name });
    const r = await fnUpsert({ data: { slot, name } });
    if (!r.ok) toast.error(r.error);
  };

  const saveItems = async (slot: number) => {
    setBusy(true);
    const id = await ensureTemplate(slot);
    if (!id) { setBusy(false); return; }
    const items = (itemsByTpl[id] ?? []).map((it, i) => ({ ...it, sort_order: i }));
    const r = await fnReplace({ data: { templateId: id, items } });
    setBusy(false);
    if (!r.ok) toast.error(r.error);
    else { toast.success(t("templates.templateSaved")); load(); void askTemplateSaved("program", id, namesBySlot[slot] || `Modelo ${slot}`); }
  };

  const duplicateSlot = async (fromSlot: number, toSlot: number) => {
    setBusy(true);
    const fromTpl = tpls.find((t) => t.slot === fromSlot);
    const fromItems = fromTpl ? (itemsByTpl[fromTpl.id] ?? []) : [];
    const fromNotes = notesBySlot[fromSlot] ?? {};
    const fromStudyNotes = studyNotesBySlot[fromSlot] ?? {};
    const fromGenObs = genObsBySlot[fromSlot] ?? "";
    const fromStudyGenObs = studyGenObsBySlot[fromSlot] ?? "";
    const fromName = namesBySlot[fromSlot] || DEFAULT_NAMES[fromSlot];
    const copyPrefix = t("templates.program.copyPrefix", { defaultValue: "Cópia de" });
    const toName = `${copyPrefix} ${fromName}`;
    const r = await fnUpsert({ data: { slot: toSlot, name: toName, meal_day_notes: fromNotes, study_day_notes: fromStudyNotes, general_observations: fromGenObs || null, study_general_observations: fromStudyGenObs || null } });
    if (!r.ok) { toast.error(r.error); setBusy(false); return; }
    const itemsCopy = fromItems.map((it, i) => ({ ...it, sort_order: i }));
    const r2 = await fnReplace({ data: { templateId: r.id!, items: itemsCopy } });
    setBusy(false);
    if (!r2.ok) { toast.error(r2.error); return; }
    // A cópia leva também a escolha "O que os anciãos preenchem".
    const fromRequested = fromTpl ? qc.getQueryData<Record<string, string[]> | null>(["template-requested-fields", "program", fromTpl.id]) : null;
    if (fromRequested && Object.keys(fromRequested).length > 0 && r.id) {
      await runOrQueue("features.requested", { kind: "program", templateId: r.id, requested: fromRequested }, { area: "settings", coalesceKey: `features.requested:program:${r.id}`, queuedResult: { ok: true } as { ok: boolean; error?: string | null } });
    }
    toast.success(t("templates.program.duplicated", { defaultValue: "Modelo duplicado" }));
    setActiveSlot(String(toSlot));
    await load();
  };

  const updateDraft = (tplId: string, idx: number, patch: Partial<ItemDraft>) => {
    setItemsByTpl((m) => ({
      ...m,
      [tplId]: (m[tplId] ?? []).map((it, i) => (i === idx ? { ...it, ...patch, payload: { ...it.payload, ...(patch.payload ?? {}) } } : it)),
    }));
  };

  const addItem = async (slot: number, kind: Kind, day = 0) => {
    const id = await ensureTemplate(slot);
    if (!id) return;
    const defaults: Payload =
      kind === "study" ? { ministry_modality: "estudos_revisitas", period: "Manhã", meeting_point: "", meeting_time: "", acompanhante: "", acompanhante_for: "", contact_phone: "" }
      : kind === "meal" ? { type: "lunch", host_name: "", location: "", meal_time: "", notes: "" }
      : {
          all_day: false,
          events_json: JSON.stringify([
            { event_type: "field_service", event_type_other: "", direction: "round_trip", departure_time: "", return_time: "", driver_name: "", contact_phone: "", notes: "" },
          ]),
        };
    setItemsByTpl((m) => ({ ...m, [id]: [...(m[id] ?? []), { kind, day_offset: day, payload: defaults, sort_order: (m[id]?.length ?? 0) }] }));
  };

  const removeItem = (tplId: string, idx: number) => {
    setItemsByTpl((m) => ({ ...m, [tplId]: (m[tplId] ?? []).filter((_, i) => i !== idx) }));
  };

  const saveMealNote = async (slot: number, dayOffsetKey: string, value: string) => {
    const current = notesBySlot[slot] ?? {};
    const next = { ...current };
    if (value.trim()) next[dayOffsetKey] = value;
    else delete next[dayOffsetKey];
    setNotesBySlot({ ...notesBySlot, [slot]: next });
    const r = await fnUpsert({ data: { slot, name: namesBySlot[slot] || `Modelo ${slot}`, meal_day_notes: next } });
    if (!r.ok) toast.error(r.error);
  };

  const saveStudyNote = async (slot: number, dayOffsetKey: string, value: string) => {
    const current = studyNotesBySlot[slot] ?? {};
    const next = { ...current };
    if (value.trim()) next[dayOffsetKey] = value;
    else delete next[dayOffsetKey];
    setStudyNotesBySlot({ ...studyNotesBySlot, [slot]: next });
    const r = await fnUpsert({ data: { slot, name: namesBySlot[slot] || `Modelo ${slot}`, study_day_notes: next } });
    if (!r.ok) toast.error(r.error);
  };

  return (
    <div className="space-y-5">
      <TemplatesTabs />
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h1 className="sr-only text-2xl md:text-3xl font-bold flex items-center gap-2"><FileStack className="h-6 w-6" /> {t("templates.program.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("templates.program.subtitle")}</p>
        </div>
      </div>

      <TemplateHeaderRow
        items={createdSlots.map((tp) => ({ id: String(tp.slot), name: namesBySlot[tp.slot] || tp.name }))}
        activeId={activeSlot}
        onPick={setActiveSlot}
        onNew={handleNew}
        newDisabled={!freeSlot}
        disabled={busy}
        onRename={async () => {
          const v = await appPrompt(t("common.rename", { defaultValue: "Renomear" }), namesBySlot[Number(activeSlot)] ?? "");
          if (v && v.trim()) { setNamesBySlot({ ...namesBySlot, [Number(activeSlot)]: v.trim() }); renameSlot(Number(activeSlot), v.trim()); }
        }}
        onDuplicate={() => { if (freeSlot) duplicateSlot(Number(activeSlot), freeSlot); }}
        onDelete={activeTpl ? async () => {
          const name = namesBySlot[activeTpl.slot] || activeTpl.name;
          if (!await appConfirm(t("templates.deleteConfirm", { name }))) return;
          setBusy(true);
          const r = await fnDelete({ data: { id: activeTpl.id } });
          setBusy(false);
          if (!r.ok) { toast.error(r.error); return; }
          toast.success(t("templates.deleted"));
          tplsCount.current = Math.max(0, tplsCount.current - 1);
          setTpls((list) => list.filter((x) => x.id !== activeTpl.id));
          await load();
        } : undefined}
        duplicateDisabled={!freeSlot}
        io={{
          filenameBase: namesBySlot[Number(activeSlot)] ?? t("templates.exportProgram", { n: activeSlot }),
          onExport: async () => {
            const tpl = tpls.find((tp) => tp.slot === Number(activeSlot));
            if (!tpl) return { ok: false, error: t("templates.exportFirst") };
            return fnExport({ data: { id: tpl.id } });
          },
          onImport: async (file) => {
            const target = activeTpl ? Number(activeSlot) : (freeSlot ?? Number(activeSlot));
            const r = await fnImport({ data: { file: file as never, slot: target } });
            if (r.ok) { await load(); setActiveSlot(String(target)); }
            return r;
          },
        }}
      />

      <Tabs value={activeSlot} onValueChange={setActiveSlot}>
        {SLOTS.map((slot) => {
          const tpl = tpls.find((tp) => tp.slot === slot);
          const items = tpl ? (itemsByTpl[tpl.id] ?? []) : [];
          const notes = notesBySlot[slot] ?? {};
          return (
            <TabsContent key={slot} value={String(slot)} className="space-y-4">
              <CollapseProvider scope="tpl-program" visitId={`tpl:${slot}`} closedByDefault={["study:ev:", "meal:ev:", "transport:ev:"]}>
              <RequestedFieldsPicker kind="program" templateId={tpl?.id} />
              <div className="flex justify-end">
                <CollapseAllButton ids={(["study", "meal", "transport"] as Kind[]).flatMap((k) => [
                  ...DAY_OPTS.map((d) => `${k}:day:${d}`),
                  ...items.map((it, i) => (it.kind === k ? `${k}:ev:${i}` : null)).filter((x): x is string => !!x),
                ])} />
              </div>
              <Card><CardContent className="p-4 space-y-3">
                <SectionPills<Kind>
                  ariaLabel={t("templates.dayPills.sections")}
                  value={section}
                  onChange={setSection}
                  options={[
                    { value: "study", label: t("templates.program.studiesTitle") },
                    { value: "meal", label: t("templates.program.mealsTitle") },
                    { value: "transport", label: t("templates.program.transportTitle") },
                  ]}
                />
                <DayPills
                  days={dayState.days}
                  activeDay={dayState.activeDay}
                  onPick={dayState.setActiveDay}
                  dayLabel={DAY_LABEL}
                  hasItems={(d) => items.some((it) => it.kind === section && it.day_offset === d)}
                  showMonday={dayState.showMonday}
                  mondayLocked={dayState.mondayLocked}
                  onToggleMonday={dayState.setShowMonday}
                  showTuesday={dayState.showTuesday}
                  tuesdayHasItems={dayState.tuesdayHasItems}
                  onToggleTuesday={dayState.setShowTuesday}
                />

                {section === "study" && (<>
                <InfoDisclosure label="Informações adicionais do superintendente" filled={!!(studyGenObsBySlot[slot] ?? "").trim()}>
                  <p className="text-xs text-muted-foreground">Observações exibidas aos anciãos junto da programação de Companhia (Ministério).</p>
                  <div>
                    <Label className="text-xs">Informações adicionais do superintendente (gerais)</Label>
                    <Textarea
                      className="mt-1 text-red-600 dark:text-red-400"
                      placeholder="Observações gerais sobre Companhia (Ministério)"
                      value={studyGenObsBySlot[slot] ?? ""}
                      maxLength={4000}
                      onChange={(e) => setStudyGenObsBySlot({ ...studyGenObsBySlot, [slot]: e.target.value })}
                      onBlur={async (e) => {
                        const v = e.target.value;
                        const r = await fnUpsert({ data: { slot, name: namesBySlot[slot] || `Modelo ${slot}`, study_general_observations: v || null } });
                        if (!r.ok) toast.error(r.error);
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-1">Aparecem em vermelho no topo da aba Companhia (Ministério) dos anciãos.</p>
                  </div>
                </InfoDisclosure>

                <KindBlock title={t("templates.program.studiesTitle")} kind="study" tplId={tpl?.id} items={items} onAdd={() => addItem(slot, "study", dayState.activeDay)} onUpdate={updateDraft} onRemove={removeItem} dayLabel={DAY_LABEL} onlyDay={dayState.activeDay} dayOptions={dayState.days}
                  dayExtra={(d) => (
                    <Input
                      className="h-9"
                      placeholder="Informações adicionais do superintendente"
                      value={(studyNotesBySlot[slot] ?? {})[String(d)] ?? ""}
                      onChange={(e) => setStudyNotesBySlot({ ...studyNotesBySlot, [slot]: { ...(studyNotesBySlot[slot] ?? {}), [String(d)]: e.target.value } })}
                      onBlur={(e) => saveStudyNote(slot, String(d), e.target.value)}
                    />
                  )} />

                </>)}

                {section === "meal" && (<>
                <InfoDisclosure label={t("templates.program.mealNotesTitle")} filled={!!(genObsBySlot[slot] ?? "").trim()}>
                  <p className="text-xs text-muted-foreground">{t("templates.program.mealNotesHelp")}</p>
                  <div>
                    <Label className="text-xs">{t("templates.program.generalObservations")}</Label>
                    <Textarea
                      className="mt-1 text-red-600 dark:text-red-400"
                      placeholder={t("templates.program.generalObservationsPlaceholder")}
                      value={genObsBySlot[slot] ?? ""}
                      maxLength={4000}
                      onChange={(e) => setGenObsBySlot({ ...genObsBySlot, [slot]: e.target.value })}
                      onBlur={async (e) => {
                        const v = e.target.value;
                        const r = await fnUpsert({ data: { slot, name: namesBySlot[slot] || `Modelo ${slot}`, general_observations: v || null } });
                        if (!r.ok) toast.error(r.error);
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-1">{t("templates.program.generalObservationsHint")}</p>
                  </div>
                </InfoDisclosure>

                <KindBlock title={t("templates.program.mealsTitle")} kind="meal" tplId={tpl?.id} items={items} onAdd={() => addItem(slot, "meal", dayState.activeDay)} onUpdate={updateDraft} onRemove={removeItem} dayLabel={DAY_LABEL} onlyDay={dayState.activeDay} dayOptions={dayState.days}
                  dayExtra={(d) => (
                    <Input
                      className="h-9"
                      placeholder={t("templates.program.mealNotesPlaceholder")}
                      value={notes[String(d)] ?? ""}
                      onChange={(e) => setNotesBySlot({ ...notesBySlot, [slot]: { ...(notesBySlot[slot] ?? {}), [String(d)]: e.target.value } })}
                      onBlur={(e) => saveMealNote(slot, String(d), e.target.value)}
                    />
                  )} />

                </>)}

                {section === "transport" && (
                <KindBlock title={t("templates.program.transportTitle")} kind="transport" tplId={tpl?.id} items={items} onAdd={() => addItem(slot, "transport", dayState.activeDay)} onUpdate={updateDraft} onRemove={removeItem} dayLabel={DAY_LABEL} onlyDay={dayState.activeDay} dayOptions={dayState.days} />
                )}

              </CardContent></Card>
              <TemplateFooterBar>
                <Button variant="outline" className="flex-1 rounded-full" onClick={() => addItem(slot, section, dayState.activeDay)} disabled={busy}>
                  <Plus className="h-4 w-4 mr-1" /> {t("templates.chrome.add", { defaultValue: "Adicionar" })}
                </Button>
                <Button className="flex-1 rounded-full" onClick={() => saveItems(slot)} disabled={busy}>
                  <Save className="h-4 w-4 mr-1" /> {t("common.save", { defaultValue: "Salvar" })}
                </Button>
              </TemplateFooterBar>
              </CollapseProvider>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

function summarize(kind: Kind, p: Payload, t: (k: string) => string): string {
  const v = (k: string) => (p[k] == null || p[k] === "" ? null : String(p[k]));
  const time = (k: string) => v(k)?.slice(0, 5) ?? null;
  if (kind === "study") return [ministryModalityLabel(v("ministry_modality")), v("period"), time("meeting_time"), v("acompanhante")].filter(Boolean).join(" · ");
  if (kind === "meal") return [v("type") ? t(`templates.program.meal.${v("type")}`) : null, time("meal_time"), v("host_name")].filter(Boolean).join(" · ");
  return [v("driver_name"), time("departure_time")].filter(Boolean).join(" · ");
}

function KindBlock({ title, kind, tplId, items, onAdd, onUpdate, onRemove, dayLabel, dayExtra, onlyDay, dayOptions = DAY_OPTS }: {
  title: string; kind: Kind; tplId: string | undefined; items: ItemDraft[];
  onAdd: () => void;
  onUpdate: (tplId: string, idx: number, patch: Partial<ItemDraft>) => void;
  onRemove: (tplId: string, idx: number) => void;
  dayLabel: Record<number, string>;
  dayExtra?: (d: number) => React.ReactNode;
  /** Quando informado, mostra só este dia (escolhido nas pílulas). */
  onlyDay?: number;
  dayOptions?: number[];
}) {
  const { t } = useTranslation();
  const filtered = items.map((it, i) => ({ it, i })).filter(({ it }) => it.kind === kind);
  const days = onlyDay !== undefined ? [onlyDay] : DAY_OPTS.filter((d) => dayExtra || filtered.some(({ it }) => it.day_offset === d));
  return (
    <div className="border rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Button size="sm" variant="outline" onClick={onAdd}><Plus className="h-3 w-3 mr-1" />{t("common.add")}</Button>
      </div>
      {filtered.length === 0 && !dayExtra && <p className="text-xs text-muted-foreground">{t("templates.program.noItems")}</p>}
      <div className="space-y-3">
        {days.map((d) => {
          const dayItems = filtered.filter(({ it }) => it.day_offset === d);
          const dayId = `${kind}:day:${d}`;
          return (
            <section key={d}>
              {onlyDay === undefined && (
                <div className="flex items-center gap-1 mb-1">
                  <CollapseIdToggle id={dayId} />
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{dayLabel[d]}</div>
                </div>
              )}
              <CollapseBody id={onlyDay === undefined ? dayId : `${kind}:day:only`} className="space-y-2">
                {dayExtra?.(d)}
                {dayItems.map(({ it, i }) => (
                  <CollapseItem key={i} id={`${kind}:ev:${i}`} summary={summarize(kind, it.payload, t) || "—"}>
                    <div className="bg-muted/30 rounded-md p-2 space-y-2">
                      <div className="flex items-center gap-2">
                        {onlyDay === undefined && (
                          <Select value={String(it.day_offset)} onValueChange={(v) => tplId && onUpdate(tplId, i, { day_offset: Number(v) })}>
                            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>{DAY_OPTS.filter((dd) => dayOptions.includes(dd) || dd === it.day_offset).map((dd) => <SelectItem key={dd} value={String(dd)}>{dayLabel[dd]}</SelectItem>)}</SelectContent>
                          </Select>
                        )}
                        <div className="flex-1" />
                        <Button size="icon" variant="ghost" onClick={() => tplId && onRemove(tplId, i)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                      </div>
                      <PayloadEditor kind={kind} payload={it.payload} onChange={(p) => tplId && onUpdate(tplId, i, { payload: p })} />
                    </div>
                  </CollapseItem>
                ))}
              </CollapseBody>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function PayloadEditor({ kind, payload, onChange }: { kind: Kind; payload: Payload; onChange: (p: Payload) => void }) {
  const { t } = useTranslation();
  const set = (k: string, v: PayloadValue) => onChange({ ...payload, [k]: v });
  if (kind === "study") return (
    <div className="grid grid-cols-2 gap-2">
      <ModalityOtherPicker
        className="col-span-2"
        scope="ministry"
        options={MINISTRY_MODALITIES}
        value={splitMinistryModality(payload.ministry_modality as string | null).key}
        other={splitMinistryModality(payload.ministry_modality as string | null).other}
        onChange={(k, o) => set("ministry_modality", k === "outro" ? `outro:${o}` : k)}
      />
      <Select value={String(payload.period ?? "Manhã")} onValueChange={(v) => set("period", v)}>
        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="Manhã">{t("templates.program.study.morning")}</SelectItem><SelectItem value="Tarde">{t("templates.program.study.afternoon")}</SelectItem></SelectContent>
      </Select>
      <Input className="h-9" type="time" value={String(payload.meeting_time ?? "")} onChange={(e) => set("meeting_time", e.target.value)} />
      <Select value={String(payload.acompanhante_for ?? "")} onValueChange={(v) => set("acompanhante_for", v)}>
        <SelectTrigger className="h-9 col-span-2"><SelectValue placeholder={t("templates.program.study.companionFor")} /></SelectTrigger>
        <SelectContent>
          <SelectItem value="superintendente">{t("templates.program.study.superintendent")}</SelectItem>
          <SelectItem value="esposa">{t("templates.program.study.wife")}</SelectItem>
          <SelectItem value="sc_substituto">{t("templates.program.study.scSub")}</SelectItem>
          <SelectItem value="esposa_sc_substituto">{t("templates.program.study.wifeScSub")}</SelectItem>
          <SelectItem value="sc_pastor">{t("templates.program.study.scPastor")}</SelectItem>
          <SelectItem value="esposa_sc_pastor">{t("templates.program.study.wifeScPastor")}</SelectItem>
        </SelectContent>
      </Select>
      <EldersFillSection className="col-span-2" filled={countFilled([String(payload.meeting_point ?? ""), String(payload.contact_phone ?? ""), String(payload.acompanhante ?? "")])} total={3}>
        <Input className="h-9" placeholder={t("templates.program.study.meetingPoint")} value={String(payload.meeting_point ?? "")} onChange={(e) => set("meeting_point", e.target.value)} />
        <Input className="h-9" placeholder={t("templates.program.study.contactPhone")} value={String(payload.contact_phone ?? "")} onChange={(e) => set("contact_phone", e.target.value)} />
        <Input className="h-9" placeholder={t("templates.program.study.companion")} value={String(payload.acompanhante ?? "")} onChange={(e) => set("acompanhante", e.target.value)} />
      </EldersFillSection>
    </div>
  );
  if (kind === "meal") return (
    <div className="grid grid-cols-2 gap-2">
      <Select value={String(payload.type ?? "lunch")} onValueChange={(v) => set("type", v)}>
        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="breakfast">{t("templates.program.meal.breakfast")}</SelectItem>
          <SelectItem value="lunch">{t("templates.program.meal.lunch")}</SelectItem>
          <SelectItem value="dinner">{t("templates.program.meal.dinner")}</SelectItem>
        </SelectContent>
      </Select>
      <Input className="h-9" type="time" value={String(payload.meal_time ?? "")} onChange={(e) => set("meal_time", e.target.value)} />
      <EldersFillSection className="col-span-2" filled={countFilled([String(payload.host_name ?? ""), String(payload.location ?? "")])} total={2}>
        <Input className="h-9" placeholder={t("templates.program.meal.host")} value={String(payload.host_name ?? "")} onChange={(e) => set("host_name", e.target.value)} />
        <Input className="h-9" placeholder={t("templates.program.meal.location")} value={String(payload.location ?? "")} onChange={(e) => set("location", e.target.value)} />
      </EldersFillSection>
    </div>
  );
  return <TransportEditor payload={payload} onChange={onChange} />;
}

const EVENT_TYPES = ["field_service", "congregation_meeting", "pioneer_meeting", "elders_meeting", "home_return", "other"] as const;
const DIRECTIONS = ["pickup", "dropoff", "round_trip"] as const;

interface TransportEvent {
  event_type?: string;
  event_type_other?: string;
  direction?: string;
  departure_time?: string;
  return_time?: string;
  driver_name?: string;
  contact_phone?: string;
  notes?: string;
}

function parseEvents(payload: Payload): TransportEvent[] {
  const raw = payload.events_json;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr as TransportEvent[];
    } catch { /* ignore */ }
  }
  // Legacy single-event fallback
  if (payload.event_type || payload.direction || payload.departure_time || payload.return_time || payload.driver_name) {
    return [{
      event_type: String(payload.event_type ?? "field_service"),
      event_type_other: String(payload.event_type_other ?? ""),
      direction: String(payload.direction ?? "round_trip"),
      departure_time: String(payload.departure_time ?? ""),
      return_time: String(payload.return_time ?? ""),
      driver_name: String(payload.driver_name ?? ""),
      contact_phone: String(payload.contact_phone ?? ""),
      notes: String(payload.notes ?? ""),
    }];
  }
  return [];
}

function TransportEditor({ payload, onChange }: { payload: Payload; onChange: (p: Payload) => void }) {
  const { t } = useTranslation();
  const set = (k: string, v: PayloadValue) => onChange({ ...payload, [k]: v });
  const events = parseEvents(payload);
  const allDay = !!payload.all_day;
  const updateEvents = (next: TransportEvent[]) => onChange({ ...payload, events_json: JSON.stringify(next) });
  const updateEvent = (idx: number, patch: Partial<TransportEvent>) => updateEvents(events.map((e, i) => i === idx ? { ...e, ...patch } : e));
  const addEvent = () => updateEvents([...events, { event_type: "field_service", direction: "round_trip", departure_time: "", return_time: "", driver_name: "", contact_phone: "", notes: "" }]);
  const removeEvent = (idx: number) => updateEvents(events.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={allDay} onChange={(e) => set("all_day", e.target.checked)} />
        {t("templates.program.transport.allDay")}
      </label>

      <div className="space-y-2">
        {events.map((ev, idx) => {
          const evType = String(ev.event_type ?? "field_service");
          const showDriver = !allDay || idx === 0;
          return (
            <div key={idx} className="border rounded-md p-2 bg-background/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("templates.program.transport.eventLabel", { n: idx + 1, defaultValue: `Evento ${idx + 1}` })}</span>
                {events.length > 1 && (
                  <Button size="icon" variant="ghost" onClick={() => removeEvent(idx)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("templates.program.transport.eventType")}</label>
                  <Select value={evType} onValueChange={(v) => updateEvent(idx, { event_type: v })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EVENT_TYPES.map((k) => <SelectItem key={k} value={k}>{t(`templates.program.transport.eventTypes.${k}`)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("templates.program.transport.direction")}</label>
                  <Select value={String(ev.direction ?? "round_trip")} onValueChange={(v) => updateEvent(idx, { direction: v })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DIRECTIONS.map((k) => <SelectItem key={k} value={k}>{t(`templates.program.transport.directions.${k}`)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {evType === "other" && (
                  <Input className="h-9 col-span-2" placeholder={t("templates.program.transport.otherPlaceholder")}
                    value={String(ev.event_type_other ?? "")} onChange={(e) => updateEvent(idx, { event_type_other: e.target.value })} />
                )}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("templates.program.transport.departure")}</label>
                  <Input className="h-9" type="time" value={String(ev.departure_time ?? "")} onChange={(e) => updateEvent(idx, { departure_time: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("templates.program.transport.return")}</label>
                  <Input className="h-9" type="time" value={String(ev.return_time ?? "")} onChange={(e) => updateEvent(idx, { return_time: e.target.value })} />
                </div>
                {showDriver && (
                  <EldersFillSection className="col-span-2" filled={countFilled([String(ev.driver_name ?? ""), String(ev.contact_phone ?? ""), String(ev.notes ?? "")])} total={3}>
                    <Input className="h-9 col-span-2" placeholder={t("templates.program.transport.driverName")} value={String(ev.driver_name ?? "")} onChange={(e) => updateEvent(idx, { driver_name: e.target.value })} />
                    <Input className="h-9 col-span-2" placeholder={t("templates.program.transport.phone")} value={String(ev.contact_phone ?? "")} onChange={(e) => updateEvent(idx, { contact_phone: e.target.value })} />
                    <Input className="h-9 col-span-2" placeholder={t("templates.program.transport.notes")} value={String(ev.notes ?? "")} onChange={(e) => updateEvent(idx, { notes: e.target.value })} />
                  </EldersFillSection>
                )}
              </div>
            </div>
          );
        })}
        <Button size="sm" variant="outline" className="w-full" onClick={addEvent}>
          <Plus className="h-3 w-3 mr-1" />{t("templates.program.transport.addEvent", { defaultValue: "Adicionar evento" })}
        </Button>
      </div>
    </div>
  );
}
