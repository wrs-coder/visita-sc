import { SchoolMenu } from "./SchoolMenu";
import { TaskShare } from "./TaskShare";
// Cartões "Escola do Serviço de Pioneiro" em Grandes Eventos: turmas, detalhes, alunos e sessões de treino.
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronDown, GraduationCap, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { appConfirm } from "@/components/ui/app-dialogs";
import { WaTextSheet } from "@/components/whatsapp/WaConfirm";
import { cn } from "@/lib/utils";
import type { LetterTemplate } from "@/lib/big-events/letter-template";
import { congColors, periodLabel, type SchoolRow } from "@/lib/pioneer-school/model";
import type { SchoolStore } from "./use-pioneer-schools";
import { useSchoolInvites } from "./invites";
import { ClassDetails } from "./ClassDetails";
import { StudentsTab } from "./StudentsTab";
import { SessionsTab } from "./SessionsTab";
import { ScreenGuide } from "@/components/guide/ScreenGuide";
import { clearSchoolGuideRequest, schoolGuideRequested } from "@/lib/screen-guide";

const UI_KEY = "pioneerSchool.ui";
type UiState = Record<string, { open?: boolean; cls?: string; tab?: "students" | "sessions"; details?: boolean }>;
const readUi = (): UiState => { try { return JSON.parse(localStorage.getItem(UI_KEY) ?? "{}") as UiState; } catch (err) { console.error("[Escola] posição da tela:", err); return {}; } };

export function PioneerSchools({ store, templates, active, selected, onSelect }: { store: SchoolStore; templates: LetterTemplate[]; active: boolean; selected: string | null; onSelect: (id:string)=>void }) {
  const { t } = useTranslation();
  const [ui, setUi] = useState<UiState>({});
  useEffect(() => { setUi(readUi()); }, []);
  const set = (id: string, p: UiState[string]) => setUi((m) => {
    const n = { ...m, [id]: { ...m[id], ...p } };
    try { localStorage.setItem(UI_KEY, JSON.stringify(n)); } catch (err) { console.error("[Escola] posição da tela:", err); }
    return n;
  });
  // Guia pedido pela Ajuda: abre a primeira escola (o guia começa dentro dela) ou mostra como criar uma.
  const [guideNew, setGuideNew] = useState(false);
  const first = store.data.schools[0]?.id ?? null;
  useEffect(() => {
    if (!active || store.loading || !store.uid || store.error || !schoolGuideRequested()) return;
    clearSchoolGuideRequest();
    if (!first) { setGuideNew(true); return; }
    onSelect(first);
    set(first, { open: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage à chegada dos dados
  }, [active, store.loading, store.uid, store.error, first]);
  if (store.error && !store.data.schools.length) return <Card className="p-4 text-sm text-muted-foreground">{t("pioneerSchool.loadError")}</Card>;
  return <>{guideNew && active && !first && <ScreenGuide id="pioneerSchoolNew" />}{store.data.schools.map((s) => <div key={s.id} hidden={!!selected && selected!==s.id}><SchoolCard key={s.id} store={store} school={s} templates={templates} ui={{...ui[s.id], open:selected===s.id ? (ui[s.id]?.open ?? true) : false}} set={(p) => {if(p.open)onSelect(s.id);set(s.id,p);}} active={active} /></div>)}</>;
}

function SchoolCard({ store, school, templates, ui, set, active }: { store: SchoolStore; school: SchoolRow; templates: LetterTemplate[]; ui: UiState[string]; set: (p: UiState[string]) => void; active: boolean }) {
  const { t } = useTranslation();
  const invites = useSchoolInvites(store, school, templates);
  const classes = useMemo(() => store.data.classes.filter((c) => c.school_id === school.id).sort((a, b) => a.sort_order - b.sort_order), [store.data.classes, school.id]);
  const students = useMemo(() => store.data.students.filter((s) => s.school_id === school.id), [store.data.students, school.id]);
  const colors = useMemo(() => congColors(students), [students]);
  const loose = students.filter((s) => !s.class_id);
  const open = ui.open ?? true, tab = ui.tab ?? "students";
  const cls = ui.cls === "none" && loose.length ? null : classes.find((c) => c.id === ui.cls) ?? classes[0] ?? null;
  const confirmed = students.filter((s) => s.status === "confirmed").length;
  const inClass = cls ? students.filter((s) => s.class_id === cls.id) : loose;

  const deleteClass = async () => {
    if (!cls) return;
    const parts = store.data.participants.filter((p) => p.class_id === cls.id).length;
    if (!(await appConfirm({ title: t("pioneerSchool.deleteClassAsk", { name: cls.name }), description: t("pioneerSchool.deleteClassText", { students: inClass.length, parts }), destructive: true }))) return;
    if (await store.remove("classes", cls.id)) set({ cls: undefined });
  };
  const deleteSchool = async () => {
    if (await appConfirm({ title: t("pioneerSchool.deleteSchoolAsk", { name: school.name }), description: t("pioneerSchool.deleteSchoolText"), destructive: true })) { if (await store.remove("schools", school.id)) toast.success(t("pioneerSchool.deleted")); }
  };

  return (
    <Card className="shadow-card" data-testid={`pioneer-school-${school.id}`}>
      {active && open && <ScreenGuide id="pioneerSchool" />}
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={() => set({ open: !open })} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 px-4 py-3 text-left">
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <GraduationCap className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{school.name}</span>
            <span className="block text-xs text-muted-foreground">{t("pioneerSchool.summary", { classes: classes.length, students: students.length, confirmed })}</span>
          </span>
        </button>
        <SchoolMenu label={t("pioneerSchool.schoolOptions")}>
            {cls && <DropdownMenuItem onClick={() => void deleteClass()}><Trash2 className="mr-2 h-4 w-4" />{t("pioneerSchool.deleteClass", { name: cls.name })}</DropdownMenuItem>}
            <DropdownMenuItem className="text-destructive" onClick={() => void deleteSchool()}><Trash2 className="mr-2 h-4 w-4" />{t("pioneerSchool.deleteSchool")}</DropdownMenuItem>
          </SchoolMenu>
      </div>
      <div hidden={!open} className="space-y-3 px-3 pb-4 sm:px-4">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" data-guide="school-classes" aria-label={t("pioneerSchool.classes")}>
          {classes.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={cls?.id === c.id} onClick={() => set({ cls: c.id })}
              className={cn("min-h-11 shrink-0 rounded-2xl border px-4 py-1 text-left", cls?.id === c.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
              <span className="block text-sm font-semibold leading-tight">{c.name}</span>
              <span className="block text-[11px] leading-tight opacity-80">{periodLabel(c.start_date, c.end_date) || t("pioneerSchool.noDate")}</span>
            </button>
          ))}
          {loose.length > 0 && (
            <button type="button" role="tab" aria-selected={!cls} onClick={() => set({ cls: "none" })}
              className={cn("min-h-11 shrink-0 rounded-2xl border border-dashed px-4 text-sm font-medium", !cls ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{t("pioneerSchool.noClass")} ({loose.length})</button>
          )}
          <button type="button" onClick={() => void store.addClass(school).then((id) => { if (id) { set({ cls: id, details: true }); toast.success(t("pioneerSchool.classCreated")); } })}
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-2xl border border-dashed px-4 text-sm font-medium text-primary hover:bg-muted"><Plus className="h-4 w-4" />{t("pioneerSchool.class")}</button>
        </div>
        {cls && <div data-guide="school-details"><ClassDetails key={cls.id} store={store} school={school} cls={cls} templates={templates} open={ui.details ?? !cls.start_date} onToggle={() => set({ details: !(ui.details ?? !cls.start_date) })} /></div>}
        <div className="flex gap-1 rounded-full bg-muted p-1" role="tablist" data-guide="school-tabs">
          {(["students", "sessions"] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => set({ tab: v })}
              className={cn("min-h-10 min-w-0 flex-1 truncate rounded-full px-2 text-sm font-medium transition-colors", tab === v ? "bg-background shadow-sm" : "text-muted-foreground")}>{t(`pioneerSchool.tab.${v}`)}</button>
          ))}
        </div>
        <div hidden={tab !== "students"}><StudentsTab key={cls?.id ?? "none"} store={store} school={school} cls={cls} classes={classes} students={inClass} all={students} colors={colors} invites={invites} /></div>
        <div hidden={tab !== "sessions"}>{cls ? <SessionsTab key={cls.id} store={store} school={school} cls={cls} students={inClass} all={students} invites={invites} templates={templates} visible={active && open && tab === "sessions"} /> : <p className="p-4 text-center text-sm text-muted-foreground">{t("pioneerSchool.pickClass")}</p>}</div>
      </div>
      {invites.pdfShare && <TaskShare {...invites.pdfShare} onClose={invites.closePdfShare} />}
      {invites.wa && <WaTextSheet items={invites.wa.items} onOpened={(id) => invites.wa && invites.markSent(invites.wa.kind, id)} onClose={invites.closeWa} />}
    </Card>
  );
}
