// "Detalhes da escola": o que preenche o quadro da carta. Horários digitados uma vez; a próxima turma copia.
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appConfirm } from "@/components/ui/app-dialogs";
import type { LetterTemplate } from "@/lib/big-events/letter-template";
import { schoolTemplate } from "@/lib/pioneer-school/letters";
import { datesForStart, periodLabel, type ClassRow, type SchoolRow } from "@/lib/pioneer-school/model";
import type { SchoolStore } from "./use-pioneer-schools";
import { RehearsalFields } from "./RehearsalFields";
import { REHEARSAL_KEYS } from "@/lib/pioneer-school/task-settings";
import { Fold, Pills } from "./parts";

export function ClassDetails({ store, school, cls, templates, open, onToggle }: { store: SchoolStore; school: SchoolRow; cls: ClassRow; templates: LetterTemplate[]; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  /** Mudou data, local ou horário depois de enviar: a carta antiga fica marcada para reenviar. */
  const save = async (p: Partial<ClassRow>) => {
    if (Object.entries(p).every(([k, v]) => cls[k as keyof ClassRow] === v)) return true;
    if (!(await store.patch("classes", cls.id, p))) return false;
    if (Object.keys(p).every((k) => k === "name" || REHEARSAL_KEYS.some(field=>field===k))) return true;
    const sent = store.data.students.filter((s) => s.class_id === cls.id && s.invite_sent && !s.invite_stale && s.status !== "declined");
    if (!sent.length) return true;
    for (const s of sent) if (!(await store.patch("students", s.id, { invite_stale: true }))) return false;
    toast.info(t("pioneerSchool.resendAfterChange", { count: sent.length }));
    return true;
  };
  const text = (k: "location" | "instructor_1" | "instructor_2" | "book_location", label: string, placeholder = "") => (
    <div className="min-w-0 space-y-1"><Label htmlFor={`${k}-${cls.id}`} className="text-xs">{label}</Label>
      <Input id={`${k}-${cls.id}`} key={cls[k] ?? ""} defaultValue={cls[k] ?? ""} maxLength={160} placeholder={placeholder} onBlur={(e) => void save({ [k]: e.target.value.trim() || null })} /></div>
  );
  const time = (k: "week_start" | "week_end" | "saturday_start" | "saturday_end" | "lunch_start" | "lunch_end" | "break_1" | "break_2", label: string) => (
    <Input type="time" className="h-10 min-w-0 px-2 text-center" aria-label={label} key={cls[k] ?? ""} defaultValue={cls[k] ?? ""} onBlur={(e) => void save({ [k]: e.target.value || null })} />
  );
  const span = (label: string, a: Parameters<typeof time>[0], b: Parameters<typeof time>[0], sep = "–") => (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
      <span className="text-xs font-medium">{label}</span>{time(a, `${label} 1`)}<span className="text-muted-foreground">{sep}</span>{time(b, `${label} 2`)}
    </div>
  );
  const changeMode = async (mode: string) => {
    if (mode === school.link_mode) return;
    const sent = store.data.students.filter((s) => s.school_id === school.id && s.invite_sent);
    if (sent.length && !(await appConfirm(t("pioneerSchool.linkModeAsk")))) return;
    if (!(await store.patch("schools", school.id, { link_mode: mode }))) return;
    for (const s of sent) if (!s.invite_stale) await store.patch("students", s.id, { invite_stale: true });
  };
  const mine = templates.filter((x) => x.kind === "pioneer_school");
  return (
    <Fold open={open} onToggle={onToggle} title={<span className="block truncate">{t("pioneerSchool.details")}{!open && <span className="font-normal text-muted-foreground"> · {[periodLabel(cls.start_date, cls.end_date), cls.location].filter(Boolean).join(" · ") || t("pioneerSchool.fillIn")}</span>}</span>}>
      <div className="grid gap-3 border-t border-border/60 p-3 md:grid-cols-2 md:gap-x-6">
        <div className="space-y-3">
          <div className="space-y-1"><Label htmlFor={`name-${cls.id}`} className="text-xs">{t("pioneerSchool.className")}</Label>
            <Input id={`name-${cls.id}`} key={cls.name} defaultValue={cls.name} maxLength={60} onBlur={(e) => { const v = e.target.value.trim(); if (v) void save({ name: v }); else e.target.value = cls.name; }} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0 space-y-1"><Label htmlFor={`start-${cls.id}`} className="text-xs">{t("pioneerSchool.start")}</Label>
              <Input id={`start-${cls.id}`} type="date" key={cls.start_date ?? ""} defaultValue={cls.start_date ?? ""} onBlur={(e) => { const v = e.target.value || null; if (v !== cls.start_date) void save(datesForStart(cls, v)); }} /></div>
            <div className="min-w-0 space-y-1"><Label htmlFor={`end-${cls.id}`} className="text-xs">{t("pioneerSchool.end")}</Label>
              <Input id={`end-${cls.id}`} type="date" min={cls.start_date ?? undefined} key={cls.end_date ?? ""} defaultValue={cls.end_date ?? ""} onBlur={(e) => {
                const v = e.target.value || null;
                if (v && cls.start_date && v < cls.start_date) { toast.error(t("pioneerSchool.endBeforeStart")); e.target.value = cls.end_date ?? ""; return; }
                void save({ end_date: v });
              }} /></div>
          </div>
          {text("location", t("pioneerSchool.location"))}
          {text("instructor_1", t("pioneerSchool.instructor", { n: 1 }))}
          {text("instructor_2", t("pioneerSchool.instructor", { n: 2 }))}
        </div>
        <div className="space-y-3">
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">{t("pioneerSchool.schedule")}</p>
            {span(t("pioneerSchool.week"), "week_start", "week_end")}
            {span(t("pioneerSchool.saturday"), "saturday_start", "saturday_end")}
            {span(t("pioneerSchool.lunch"), "lunch_start", "lunch_end")}
            {span(t("pioneerSchool.breaks"), "break_1", "break_2", "/")}
          </div>
          <div className="space-y-1"><Label htmlFor={`book-${cls.id}`} className="text-xs">{t("pioneerSchool.bookDate")}</Label>
            <Input id={`book-${cls.id}`} type="date" key={cls.book_date ?? ""} defaultValue={cls.book_date ?? ""} onBlur={(e) => void save({ book_date: e.target.value || null })} /></div>
          {text("book_location", t("pioneerSchool.bookLocation"), cls.location ?? "")}
        </div>
        <div className="md:col-span-2"><RehearsalFields cls={cls} tasks={store.data.tasks} onSave={save}/></div>
        <div className="space-y-3 border-t border-border/60 pt-3 md:col-span-2">
          <p className="text-xs text-muted-foreground">{t("pioneerSchool.allClasses")}</p>
          <div className="space-y-1"><Label htmlFor={`school-${school.id}`} className="text-xs">{t("pioneerSchool.schoolName")}</Label>
            <Input id={`school-${school.id}`} key={school.name} defaultValue={school.name} maxLength={200} onBlur={(e) => { const v = e.target.value.trim(); if (!v) e.target.value = school.name; else if (v !== school.name) void store.patch("schools", school.id, { name: v }); }} /></div>
          <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.howConfirm")}</p>
            <Pills label={t("pioneerSchool.howConfirm")} value={school.link_mode === "pin" ? "pin" : "personal"} onChange={(v) => void changeMode(v)} options={[["pin", t("pioneerSchool.linkPin")], ["personal", t("pioneerSchool.linkPersonal")]]} /></div>
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
            <div className="min-w-0 space-y-1"><Label htmlFor={`tpl-${school.id}`} className="text-xs">{t("pioneerSchool.letterTemplate")}</Label>
              <select id={`tpl-${school.id}`} className="h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm" value={mine.length ? schoolTemplate(templates, school.letter_template_id).id : ""} onChange={(e) => void store.patch("schools", school.id, { letter_template_id: e.target.value || null })}>
                {!mine.length && <option value="">{t("pioneerSchool.defaultTemplate")}</option>}
                {mine.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select></div>
            <div className="min-w-0 space-y-1"><Label htmlFor={`age-${school.id}`} className="text-xs">{t("pioneerSchool.elderlyFrom")}</Label>
              <Input id={`age-${school.id}`} type="number" inputMode="numeric" min={40} max={110} key={school.elderly_age} defaultValue={school.elderly_age} onBlur={(e) => { const n = Math.round(Number(e.target.value)); if (n >= 40 && n <= 110) { if (n !== school.elderly_age) void store.patch("schools", school.id, { elderly_age: n }); } else e.target.value = String(school.elderly_age); }} /></div>
          </div>
        </div>
      </div>
    </Fold>
  );
}
