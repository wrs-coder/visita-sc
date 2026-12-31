import { ListExport } from "./ListExport";
import { studentList } from "@/lib/pioneer-school/list-export";
// "Pioneiros Convidados": congregações com cor própria, nunca cursaram → já cursaram, e "A conferir" no fim.
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AlertTriangle, BellRing, BookOpen, Copy, Download, House, MessageCircle, MoreHorizontal, Plus, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { congLabel, familyLeftBehind, foldName, groupStudents, studentTags, type ClassRow, type SchoolRow, type StudentRow } from "@/lib/pioneer-school/model";
import type { SchoolStore } from "./use-pioneer-schools";
import type { SchoolInvites } from "./invites";
import { Fold, StatusIcon, Tag } from "./parts";
import { StudentSheet } from "./StudentSheet";
import { ImportStudents } from "./ImportStudents";

type Filter = "all" | "confirmed" | "pending" | "declined" | "lodging" | "stale";
interface Props { store: SchoolStore; school: SchoolRow; cls: ClassRow | null; classes: ClassRow[]; students: StudentRow[]; all: StudentRow[]; colors: Map<string, number>; invites: SchoolInvites }

export function StudentsTab({ store, school, cls, classes, students, all, colors, invites }: Props) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [sheet, setSheet] = useState<string | "new" | null>(null);
  const [importing, setImporting] = useState(false);
  const [moving, setMoving] = useState<StudentRow[] | null>(null);

  const count = (f: Filter) => students.filter((s) => matches(s, f)).length;
  const q = foldName(search);
  const shown = useMemo(() => students.filter((s) => matches(s, filter) && (!q || foldName(`${s.full_name} ${s.congregation} ${s.congregation_number ?? ""}`).includes(q))), [students, filter, q]);
  const { groups, check } = useMemo(() => groupStudents(shown, colors), [shown, colors]);
  const chosen = students.filter((s) => picked.has(s.id));
  const flip = (k: string) => setClosed((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const pick = (ids: string[], on: boolean) => setPicked((s) => { const n = new Set(s); for (const i of ids) { if (on) n.add(i); else n.delete(i); } return n; });
  const stopPicking = () => { setPicking(false); setPicked(new Set()); };
  const current = sheet && sheet !== "new" ? all.find((s) => s.id === sheet) ?? null : null;
  const pending = students.filter((s) => s.status === "pending");
  const zipBase = [school.name, cls?.name].filter(Boolean).join(" - ");

  const makeFamily = async () => {
    const same = chosen[0]?.family_id && chosen.every((s) => s.family_id === chosen[0]?.family_id);
    if (chosen.length < 2 && !same) { toast.info(t("pioneerSchool.familyNeedsTwo")); return; }
    const id = same ? null : chosen.find((s) => s.family_id)?.family_id ?? crypto.randomUUID();
    for (const s of chosen) if (!(await store.patch("students", s.id, { family_id: id }))) return;
    toast.success(t(same ? "pioneerSchool.familyRemoved" : "pioneerSchool.familyDone"));
    stopPicking();
  };

  const row = (s: StudentRow, showCong = false) => (
    <li key={s.id} className="flex items-center gap-2 border-t border-border/50 first:border-t-0">
      {picking && <Checkbox className="ml-3 h-5 w-5" checked={picked.has(s.id)} onCheckedChange={(v) => pick([s.id], v === true)} aria-label={t("pioneerSchool.selectName", { name: s.full_name })} />}
      <button type="button" onClick={() => (picking ? pick([s.id], !picked.has(s.id)) : setSheet(s.id))} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left active:bg-accent/40">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1"><span className="break-words text-sm font-medium">{s.full_name}</span>{studentTags(s, school.elderly_age).map((x) => <Tag key={x} tag={x} />)}</span>
          {showCong && <span className="block text-xs text-muted-foreground">{congLabel(s)}</span>}
          {s.check_reason && <span className="block text-xs text-warning-foreground dark:text-warning">{s.check_reason === "—" ? t("pioneerSchool.toCheckOne") : s.check_reason}</span>}
          {s.invite_stale && s.status !== "declined" && <span className="block text-xs font-medium text-warning-foreground dark:text-warning">↻ {t("pioneerSchool.resend")}</span>}
        </span>
        {s.status === "confirmed" && s.lodging && <House className="h-4 w-4 shrink-0 text-muted-foreground" aria-label={t("pioneerSchool.lodging")} />}
        {s.status === "confirmed" && s.book_format && <span className="flex shrink-0 items-center gap-0.5 text-[10px] text-muted-foreground"><BookOpen className="h-3.5 w-3.5" />{t(`pioneerSchool.bookShort.${s.book_format}`)}</span>}
        <StatusIcon status={s.status} />
      </button>
    </li>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={t("pioneerSchool.replies")}>
        {([["confirmed", "bg-primary/10 text-primary"], ["pending", "bg-warning/15 text-foreground"], ["declined", "bg-destructive/10 text-destructive"], ["lodging", "bg-muted text-foreground"]] as const).map(([f, tone]) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(filter === f ? "all" : f)} className={cn("flex min-w-0 flex-col items-center rounded-2xl px-1 py-1.5", tone, filter === f && "ring-2 ring-primary")}>
            <span className="text-base font-semibold leading-tight tabular-nums">{count(f)}</span><span className="w-full truncate text-center text-[10px] leading-tight">{t(`pioneerSchool.filter.${f}`)}</span>
          </button>
        ))}
      </div>
      {count("stale") > 0 && <button type="button" onClick={() => setFilter(filter === "stale" ? "all" : "stale")} className={cn("w-full rounded-xl bg-warning/15 px-3 py-2 text-left text-xs font-medium", filter === "stale" && "ring-2 ring-primary")}>↻ {t("pioneerSchool.staleCount", { count: count("stale") })}</button>}
      <div className="flex gap-2">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("pioneerSchool.search")} aria-label={t("pioneerSchool.search")} className="h-10 min-w-0 flex-1 rounded-full" />
        <Button variant={picking ? "secondary" : "outline"} className="h-10 rounded-full" disabled={!students.length} onClick={() => (picking ? stopPicking() : setPicking(true))}>{t(picking ? "pioneerSchool.done" : "pioneerSchool.select")}</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" className="h-9 gap-1 rounded-full" onClick={() => setImporting(true)}><Upload className="h-4 w-4" />{t("pioneerSchool.import")}</Button>
        <Button size="sm" variant="outline" className="h-9 gap-1 rounded-full" onClick={() => setSheet("new")}><Plus className="h-4 w-4" />{t("pioneerSchool.addStudent")}</Button>
        {cls && students.length > 0 && <>
          {cls && <ListExport full={studentList(school.name, cls, students, r => r ? t(`pioneerSchool.declineReason.${r}`, {defaultValue:r}) : "")} filtered={studentList(school.name, cls, shown, r => r ? t(`pioneerSchool.declineReason.${r}`, {defaultValue:r}) : "")} />}
          <Button size="sm" variant="outline" className="h-9 gap-1 rounded-full" disabled={invites.busy} onClick={() => void invites.exportLetters(students.filter((s) => s.status !== "declined"), `Convites ${zipBase}`, true)}><Download className="h-4 w-4" />{t(invites.busy ? "pioneerSchool.working" : "pioneerSchool.exportLetters")}</Button>
          <Button size="sm" variant="outline" className="h-9 gap-1 rounded-full" disabled={invites.busy || !pending.length} onClick={() => void invites.openWa("students", pending)}><BellRing className="h-4 w-4" />{t("pioneerSchool.remind", { count: pending.length })}</Button>
        </>}
      </div>

      {!students.length ? <p className="rounded-2xl bg-muted/40 p-6 text-center text-sm text-muted-foreground">{t("pioneerSchool.emptyStudents")}</p>
        : !shown.length && <p className="p-4 text-center text-sm text-muted-foreground">{t("pioneerSchool.nothing")}</p>}
      {groups.map((g) => (
        <Fold key={g.key} open={!closed.has(g.key)} onToggle={() => flip(g.key)} className="bg-card ring-1 ring-border" style={{ background: `var(--school-cong-${g.color})`, borderLeft: `5px solid var(--school-edge-${g.color})` }}
          title={<span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-semibold">{g.label}</span><span className="text-xs tabular-nums">{g.all.filter((s) => s.status === "confirmed").length}/{g.all.length}</span></span>}
          right={<>
            {picking && <Checkbox className="h-5 w-5" checked={g.all.every((s) => picked.has(s.id))} onCheckedChange={(v) => pick(g.all.map((s) => s.id), v === true)} aria-label={t("pioneerSchool.selectName", { name: g.label })} />}
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-9 w-9" aria-label={t("pioneerSchool.optionsOf", { name: g.label })}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={!cls || invites.busy} onClick={() => void invites.exportLetters(g.all.filter((s) => s.status !== "declined"), `${g.label} - ${zipBase}`, true)}><Download className="mr-2 h-4 w-4" />{t("pioneerSchool.congZip")}</DropdownMenuItem>
                <DropdownMenuItem disabled={!cls} onClick={() => void invites.openWa("students", g.all.filter((s) => s.status === "pending"))}><MessageCircle className="mr-2 h-4 w-4" />{t("pioneerSchool.congWa")}</DropdownMenuItem>
                <DropdownMenuItem disabled={!cls} onClick={() => void invites.copy("students", g.all.filter((s) => s.status === "pending"))}><Copy className="mr-2 h-4 w-4" />{t("pioneerSchool.congCopy")}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setMoving(g.all)}><Users className="mr-2 h-4 w-4" />{t("pioneerSchool.congMove")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>}>
          {g.never.length > 0 && <><p className="px-3 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("pioneerSchool.never")}</p><ul>{g.never.map((s) => row(s))}</ul></>}
          {g.attended.length > 0 && <><p className="border-t border-border/50 px-3 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("pioneerSchool.attended")}</p><ul>{g.attended.map((s) => row(s))}</ul></>}
        </Fold>
      ))}
      {check.length > 0 && (
        <Fold open={!closed.has("check")} onToggle={() => flip("check")} className="bg-card ring-1 ring-warning/60" style={{ background: "color-mix(in oklab, var(--warning) 18%, var(--card))" }}
          title={<span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /><span className="flex-1 font-semibold">{t("pioneerSchool.toCheck")}</span><span className="text-xs">{check.length}</span></span>}>
          <ul>{check.map((s) => row(s, true))}</ul>
        </Fold>
      )}

      {picking && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-2xl border bg-background/95 p-2 shadow-lg">
          <span className="min-w-0 flex-1 px-2 text-sm font-medium">{t("pioneerSchool.selected", { count: chosen.length })}</span>
          <Button size="sm" className="h-10 rounded-full" disabled={!chosen.length} onClick={() => setMoving(chosen)}>{t("pioneerSchool.move")}</Button>
          <Button size="sm" variant="outline" className="h-10 rounded-full" disabled={!chosen.length} onClick={() => void makeFamily()}>{t("pioneerSchool.family")}</Button>
          <Button size="sm" variant="outline" className="h-10 rounded-full" disabled={!chosen.length || !cls || invites.busy} onClick={() => void invites.exportLetters(chosen, `Convites ${zipBase}`, false)}>PDF</Button>
        </div>
      )}
      {sheet && (sheet === "new" || current) && <StudentSheet key={sheet} store={store} school={school} cls={cls} student={current} all={all} invites={invites} onMove={(s) => { setSheet(null); setMoving([s]); }} onClose={() => setSheet(null)} />}
      {importing && <ImportStudents store={store} school={school} classes={classes} cls={cls} all={all} colors={colors} onClose={() => setImporting(false)} />}
      {moving && <MoveDialog store={store} classes={classes} from={cls} list={moving} all={all} onClose={() => { setMoving(null); stopPicking(); }} />}
    </div>
  );
}
function matches(s: StudentRow, f: Filter) { return f === "all" || (f === "lodging" ? s.lodging && s.status === "confirmed" : f === "stale" ? s.invite_stale && s.status !== "declined" : s.status === f); }

function MoveDialog({ store, classes, from, list, all, onClose }: { store: SchoolStore; classes: ClassRow[]; from: ClassRow | null; list: StudentRow[]; all: StudentRow[]; onClose: () => void }) {
  const { t } = useTranslation();
  const targets = classes.filter((c) => c.id !== from?.id);
  const [to, setTo] = useState<string>(targets[0]?.id ?? "none");
  const [busy, setBusy] = useState(false);
  const relatives = familyLeftBehind(all, new Set(list.map((s) => s.id))).filter((s) => s.class_id !== (to === "none" ? null : to));
  const [withFamily, setWithFamily] = useState(true);
  const answered = list.filter((s) => s.status !== "pending").length;
  const tasks = store.data.participants.filter((p) => p.student_id && list.some((s) => s.id === p.student_id)).length;
  const go = async () => {
    setBusy(true);
    const moved = withFamily ? [...list, ...relatives] : list;
    const ok = await store.moveStudents(moved, to === "none" ? null : to);
    setBusy(false);
    if (ok) { toast.success(t("pioneerSchool.moved", { count: moved.length })); onClose(); }
  };
  const options = [...targets.map((c) => [c.id, c.name] as const), ...(from ? [["none", t("pioneerSchool.noClass")] as const] : [])];
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{t("pioneerSchool.moveTitle", { count: list.length })}</DialogTitle><DialogDescription>{t("pioneerSchool.moveHint")}</DialogDescription></DialogHeader>
        <div role="radiogroup" aria-label={t("pioneerSchool.moveTo")} className="divide-y overflow-hidden rounded-2xl bg-muted/50">
          {options.map(([id, name]) => (
            <button key={id} type="button" role="radio" aria-checked={to === id} onClick={() => setTo(id)} className="flex min-h-12 w-full items-center gap-3 px-3 text-left text-sm font-medium">
              <span className={cn("h-4 w-4 rounded-full border-2", to === id ? "border-[5px] border-primary" : "border-muted-foreground/40")} />{name}
            </button>
          ))}
        </div>
        {relatives.length > 0 && <label className="flex items-start gap-2 rounded-2xl bg-success/10 p-3 text-sm"><Checkbox checked={withFamily} onCheckedChange={(v) => setWithFamily(v === true)} className="mt-0.5" /><span>{t("pioneerSchool.moveFamily", { names: relatives.map((s) => s.full_name).join(", ") })}</span></label>}
        {answered > 0 && <p className="text-xs text-muted-foreground">{t("pioneerSchool.moveAnswered", { count: answered })}</p>}
        {tasks > 0 && <p className="text-xs text-muted-foreground">{t("pioneerSchool.moveTasks", { count: tasks })}</p>}
        <DialogFooter className="gap-2"><Button variant="outline" disabled={busy} onClick={onClose}>{t("common.cancel")}</Button><Button disabled={busy} onClick={() => void go()}>{t("pioneerSchool.move")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
