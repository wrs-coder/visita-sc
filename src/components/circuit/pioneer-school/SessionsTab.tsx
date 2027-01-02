import { TaskLetterEditor } from "./TaskLetterEditor";
import type { LetterTemplate } from "@/lib/big-events/letter-template";
import { ReorderParticipants } from "./ReorderParticipants";
import { PARTICIPANT_FILTERS, matchesParticipantFilter, type ParticipantFilter, sortAvailableStudents, studentHasNoPhone } from "@/lib/pioneer-school/task-settings";
import { SchoolMenu } from "./SchoolMenu";
import { TaskRecipients } from "./TaskRecipients";
import { ListExport } from "./ListExport";
import { sessionList } from "@/lib/pioneer-school/list-export";
// "Sessões de treino": as 18 designações, participantes com papel e resposta, e o controle de partes por aluno.
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, ChevronDown, Copy, Download, KeyRound, MessageCircle, MoreHorizontal, Pencil, Pin, PinOff, Plus, RotateCcw, Trash2, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { appConfirm } from "@/components/ui/app-dialogs";
import { FloatingDock } from "@/components/notes/FloatingDock";
import { cn } from "@/lib/utils";
import { ROLES, orderedParticipants, byName, congLabel, dateOfWeekday, foldName, needsReplacement, partsByStudent, type ClassRow, type ParticipantRow, type PartUse, type Role, type SchoolData, type SchoolRow, type StudentRow, type TaskRow } from "@/lib/pioneer-school/model";
import { readTaskFiles, taskChanges, type TaskChange } from "@/lib/pioneer-school/session-import";
import type { SchoolStore } from "./use-pioneer-schools";
import type { SchoolInvites } from "./invites";
import { Fold, Pills, StatusIcon, useSchoolLabels } from "./parts";
import { useFileError } from "./ImportStudents";

const FLOAT_KEY = "pioneerSchool.partsFloat";
interface Props { store: SchoolStore; school: SchoolRow; cls: ClassRow; students: StudentRow[]; all: StudentRow[]; invites: SchoolInvites; templates:LetterTemplate[]; visible: boolean }

export function SessionsTab({ store, school, cls, students, all, invites, templates, visible }: Props) {
  const { t } = useTranslation();
  const labels = useSchoolLabels();
  const qc = useQueryClient();
  const fail = useFileError();
  const file = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<TaskRow | null>(null);
  const [exportList,setExportList]=useState(false),[letterEditor,setLetterEditor]=useState(false);
  const [recipients,setRecipients]=useState(false);
  const [reordering,setReordering]=useState<TaskRow|null>(null);
  const [editing, setEditing] = useState<TaskRow | null>(null);
  const [review, setReview] = useState<TaskChange[] | null>(null);
  const [float, setFloat] = useState(false);
  const [partsOpen, setPartsOpen] = useState(false);
  useEffect(() => { try { setFloat(localStorage.getItem(FLOAT_KEY) === "1"); } catch (err) { console.error("[Escola] controle de partes:", err); } }, []);
  const switchFloat = () => setFloat((v) => { try { localStorage.setItem(FLOAT_KEY, v ? "0" : "1"); } catch (err) { console.error("[Escola] controle de partes:", err); } return !v; });

  const tasks = useMemo(() => store.data.tasks.filter((x) => x.class_id === cls.id).sort((a, b) => a.weekday - b.weekday || a.number - b.number), [store.data.tasks, cls.id]);
  const people = useMemo(() => store.data.participants.filter((x) => x.class_id === cls.id).sort((a, b) => a.sort_order - b.sort_order), [store.data.participants, cls.id]);
  const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
  const uses = useMemo(() => partsByStudent(tasks, people), [tasks, people]);
  const replace = people.filter((p) => needsReplacement(p, byId)).length;
  const active = students.filter((s) => s.status !== "declined");
  const useText = (u: PartUse) => `${labels.day(u.task.weekday)} ${u.task.number} ${labels.role(u.participant)}`;

  const openFiles = async (list: FileList | null) => {
    const files = [...(list ?? [])];
    if (file.current) file.current.value = "";
    if (!files.length) return;
    try {
      const c = taskChanges(await readTaskFiles(files), tasks).filter((x) => x.fields.length);
      if (c.length) setReview(c); else toast.info(t("pioneerSchool.tasksSame"));
    } catch (err) { fail(err); }
  };
  const flip = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const release = async (p: ParticipantRow) => { if (await appConfirm(t("pioneerSchool.releaseAsk", { name: p.name }))) await store.patch("participants", p.id, { status: "pending", responded_at: null, decline_reason: null, all_participants_accepted: null, not_accepted_participant_ids: [] }); };
  const drop = async (p: ParticipantRow) => { if (await appConfirm({ description: t("pioneerSchool.removeParticipantAsk", { name: p.name }), destructive: true })) await store.remove("participants", p.id); };

  const person = (p: ParticipantRow) => {
    const bad = needsReplacement(p, byId);
    return (
      <li key={p.id} className="flex items-start gap-2 py-2">
        <span className="min-w-0 flex-1 text-sm">
          <span className="block break-words font-medium"><span className="mr-1 inline-block rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs font-medium text-primary">{labels.role(p)}</span>{p.name}</span>
          <span className="block break-words text-xs text-muted-foreground">{[p.congregation, p.phone].filter(Boolean).join(" · ")}</span>
          {bad && <span className="mt-1 inline-block rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">{t("pioneerSchool.replace")}</span>}
          {p.role === "pioneer" && p.all_participants_accepted != null && <span className={cn("mt-1 block text-xs", p.all_participants_accepted ? "text-muted-foreground" : "text-destructive")}>
            {t(p.all_participants_accepted ? "pioneerSchool.public.reportAll" : "pioneerSchool.public.reportNot")}{!p.all_participants_accepted && ` ${(p.not_accepted_participant_ids ?? []).map(id => people.find(x => x.id === id && x.task_id === p.task_id)?.name ?? t("pioneerSchool.public.removedParticipant")).join(", ")}`}
          </span>}
          {p.status === "declined" && p.decline_reason && <span className="block text-xs text-muted-foreground">{p.decline_reason}</span>}
        </span>
        <span className="pt-0.5"><StatusIcon status={p.status} /></span>
        <Button size="icon" variant="ghost" className="h-8 w-8 text-success" disabled={invites.busy} aria-label={t("pioneerSchool.waTo", { name: p.name })} onClick={() => void invites.openWa("participants", [p])}><MessageCircle className="h-4 w-4" /></Button>
        <SchoolMenu label={t("pioneerSchool.optionsOf", { name: p.name })}>
            {p.phone && <DropdownMenuItem onClick={()=>void invites.shareTask(p)}>{t("schoolChanges.sendPdf")}</DropdownMenuItem>}
            <DropdownMenuItem onClick={() => void invites.copy("participants", [p])}><Copy className="mr-2 h-4 w-4" />{t("pioneerSchool.copyInvite")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => void invites.exportTaskLetters([p], p.name)}><Download className="mr-2 h-4 w-4" />{t("pioneerSchool.taskPdf")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => void invites.renew("participants", p)}><KeyRound className="mr-2 h-4 w-4" />{t(school.link_mode === "pin" ? "pioneerSchool.newPin" : "pioneerSchool.newLink")}</DropdownMenuItem>
            {p.status !== "pending" && <DropdownMenuItem onClick={() => void release(p)}><RotateCcw className="mr-2 h-4 w-4" />{t("pioneerSchool.release")}</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={() => void drop(p)}><Trash2 className="mr-2 h-4 w-4" />{t("pioneerSchool.remove")}</DropdownMenuItem>
          </SchoolMenu>
      </li>
    );
  };

  const currentAdding = adding ? tasks.find(task => task.id === adding.id) : null;
  const counter = <PartsList students={active} uses={uses} text={useText} />;
  const covered = active.filter((s) => uses.get(s.id)?.length).length;
  let unit = "";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input ref={file} type="file" multiple className="hidden" data-testid="school-tasks-file" onChange={(e) => void openFiles(e.target.files)} />
        <SchoolMenu showLabel label={t("schoolChanges.export")}><DropdownMenuItem onClick={()=>setExportList(true)}>{t("schoolChanges.exportList")}</DropdownMenuItem><DropdownMenuItem disabled={invites.busy||!people.length} onClick={()=>setRecipients(true)}>{t("pioneerSchool.exportTasks")}</DropdownMenuItem></SchoolMenu>
        <Button size="sm" variant="outline" className="h-9 gap-1 rounded-full" onClick={() => file.current?.click()}><Upload className="h-4 w-4" />{t("pioneerSchool.importTasks")}</Button>
        <Button size="sm" variant="outline" className="h-11 gap-1 rounded-full" onClick={()=>setLetterEditor(true)}><Pencil className="h-4 w-4"/>{t("schoolChanges.editLetter")}</Button>
        <Button size="sm" variant="outline" className="h-9 gap-1 rounded-full" disabled={invites.busy || !people.some((p) => p.status === "pending" && !needsReplacement(p, byId))} onClick={() => void invites.openWa("participants", people.filter((p) => p.status === "pending" && !needsReplacement(p, byId)))}><MessageCircle className="h-4 w-4" />{t("pioneerSchool.remind", { count: people.filter((p) => p.status === "pending" && !needsReplacement(p, byId)).length })}</Button>
      </div>
      <ListExport controlledOpen={exportList} onOpenChange={setExportList} full={sessionList(school.name,cls,tasks,people,students)} filtered={sessionList(school.name,cls,tasks,people,students)}/>
      {letterEditor&&<TaskLetterEditor store={store} school={school} cls={cls} templates={templates} onClose={()=>setLetterEditor(false)}/>}
      {recipients && <TaskRecipients people={people.filter(p=>!needsReplacement(p,byId))} busy={invites.busy} onClose={()=>setRecipients(false)} onExport={rows=>invites.exportTaskLetters(rows,`Designações ${school.name} - ${cls.name}`)} />}
      {replace > 0 && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{t("pioneerSchool.replaceCount", { count: replace })}</p>}
      {!float && (
        <Fold open={partsOpen} onToggle={() => setPartsOpen((v) => !v)} className="sticky top-2 z-10 bg-card shadow-sm ring-1 ring-border" title={<span className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /><span className="flex-1">{t("pioneerSchool.partsTitle")}</span><span className="text-xs tabular-nums text-muted-foreground">{t("pioneerSchool.partsCovered", { done: covered, total: active.length })}</span></span>}
          right={<Button size="icon" variant="ghost" className="h-9 w-9" aria-label={t("pioneerSchool.floatParts")} title={t("pioneerSchool.floatParts")} onClick={switchFloat}><PinOff className="h-4 w-4" /></Button>}>
          <div className="max-h-[45dvh] overflow-y-auto border-t">{counter}</div>
        </Fold>
      )}
      {float && visible && (
        <FloatingDock storageKey="pioneerSchool.partsDock" mode="free" defaultPos={{ side: "right", y: 420 }}>
          <button type="button" onClick={() => setPartsOpen(true)} className="flex min-h-12 items-center gap-2 rounded-full border bg-background/95 px-4 text-sm font-semibold shadow-lg"><Users className="h-4 w-4 text-primary" />{t("pioneerSchool.parts")} <span className="tabular-nums">{covered}/{active.length}</span></button>
        </FloatingDock>
      )}
      {float && <Dialog open={partsOpen && visible} onOpenChange={setPartsOpen}><DialogContent className="flex max-h-[80dvh] max-w-sm flex-col overflow-hidden">
        <DialogHeader className="text-left"><DialogTitle>{t("pioneerSchool.partsTitle")}</DialogTitle><DialogDescription>{t("pioneerSchool.partsCovered", { done: covered, total: active.length })}</DialogDescription></DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">{counter}</div>
        <Button variant="outline" className="gap-2" onClick={() => { setPartsOpen(false); switchFloat(); }}><Pin className="h-4 w-4" />{t("pioneerSchool.pinParts")}</Button>
      </DialogContent></Dialog>}

      {tasks.map((task) => {
        const list = orderedParticipants(people.filter((p) => p.task_id === task.id)), isOpen = open.has(task.id), date = dateOfWeekday(cls.start_date, task.weekday);
        const head = `${task.weekday}|${task.unit}`, first = head !== unit;
        unit = head;
        return (
          <div key={task.id} className="space-y-2">
            {first && <p className="px-1 pt-2 text-xs font-semibold text-primary"><span className="uppercase">{labels.day(task.weekday)}{date ? ` ${date.slice(8)}/${date.slice(5, 7)}` : ""}</span> · {task.unit}</p>}
            <Fold open={isOpen} onToggle={() => flip(task.id)} className="bg-card ring-1 ring-border"
              title={<span className="block py-2"><span className="block">{task.title}<span className="font-normal text-muted-foreground"> · {task.duration}</span></span>
                {!isOpen && <span className={cn("block truncate text-xs font-normal", list.some((p) => needsReplacement(p, byId)) ? "text-destructive" : "text-muted-foreground")}>{list.length ? list.map((p) => `${p.name} (${labels.role(p)})`).join(", ") : t("pioneerSchool.noParticipants")}</span>}</span>}
              right={<Button size="icon" variant="ghost" className="h-9 w-9" aria-label={t("pioneerSchool.editTask", { n: task.number })} onClick={() => setEditing(task)}><Pencil className="h-4 w-4" /></Button>}>
              <div className="space-y-3 border-t border-border/60 p-3">
                {task.scene && <p className="text-sm"><b>{t("pioneerSchool.scene")}:</b> {task.scene}</p>}
                <Instructions text={task.instructions} />
                <ul className="divide-y divide-border/60">{list.map(person)}</ul>
                <Button variant="outline" className="h-11 w-full gap-1 rounded-2xl" onClick={() => setAdding(task)}><Plus className="h-4 w-4" />{t("pioneerSchool.addParticipant")}</Button>
                {list.length>1&&<Button variant="outline" className="h-11 w-full rounded-2xl" onClick={()=>setReordering(task)}>{t("schoolChanges.reorder")}</Button>}
                <div className="space-y-1"><Label htmlFor={`notes-${task.id}`} className="text-xs">{t("pioneerSchool.taskNotes")}</Label>
                  <Textarea id={`notes-${task.id}`} key={task.notes} rows={2} maxLength={1000} defaultValue={task.notes} onBlur={(e) => { const v = e.target.value.trim(); if (v !== task.notes) void store.patch("tasks", task.id, { notes: v }); }} /></div>
              </div>
            </Fold>
          </div>
        );
      })}
      {adding && currentAdding && <AddParticipant task={currentAdding} tasks={tasks} participants={people} cls={cls} elderlyAge={school.elderly_age} students={active} uses={uses} text={useText}
        onNavigate={setAdding} onAdd={async (p) => {
          const before = new Set(people.map(person => person.id));
          let ok = false;
          try { ok = await store.addParticipant(adding, p); return ok; }
          finally { if (!ok) qc.setQueryData<SchoolData>(["pioneer-schools", store.uid], data => data && ({ ...data, participants: data.participants.filter(person => before.has(person.id) || person.task_id !== adding.id || (p.student_id ? person.student_id !== p.student_id : person.name !== p.name)) })); }
        }} onRemove={async (p) => {
          let ok = false;
          try { ok = await store.remove("participants", p.id); return ok; }
          finally {
            if (ok) {
              // A fila pode invalidar a consulta antes de a remoção terminar na cópia local.
              await qc.cancelQueries({ queryKey: ["pioneer-schools", store.uid] });
              qc.setQueryData<SchoolData>(["pioneer-schools", store.uid], data => data && ({ ...data, participants: data.participants.filter(person => person.id !== p.id) }));
            } else qc.setQueryData<SchoolData>(["pioneer-schools", store.uid], data => data && ({ ...data, participants: data.participants.some(person => person.id === p.id) ? data.participants : [...data.participants, p] }));
          }
        }} onClose={() => setAdding(null)} />}
      {reordering&&<ReorderParticipants people={people.filter(p=>p.task_id===reordering.id)} onSave={ids=>store.reorder(reordering.id,ids)} onClose={()=>setReordering(null)}/>}
      {editing && <EditTask task={editing} onSave={async (p) => { if (await store.patch("tasks", editing.id, p)) { setEditing(null); toast.success(t("pioneerSchool.saved")); } }} onClose={() => setEditing(null)} />}
      {review && <Dialog open onOpenChange={(o) => { if (!o) setReview(null); }}><DialogContent className="flex max-h-[90dvh] max-w-md flex-col overflow-hidden">
        <DialogHeader className="text-left"><DialogTitle>{t("pioneerSchool.importTasks")}</DialogTitle><DialogDescription>{t("pioneerSchool.importTasksHint")}</DialogDescription></DialogHeader>
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto rounded-2xl bg-muted/40">{review.map((c) => <li key={c.model.number} className="px-3 py-2 text-sm"><b>{c.model.title}</b><span className="block text-xs text-muted-foreground">{c.current ? c.fields.map((f) => t(`pioneerSchool.taskField.${f}`)).join(", ") : t("pioneerSchool.newTask")}</span></li>)}</ul>
        <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => setReview(null)}>{t("common.cancel")}</Button><Button onClick={() => { const c = review; setReview(null); void store.applyTasks(cls, c).then((ok) => { if (ok) toast.success(t("pioneerSchool.tasksUpdated", { count: c.length })); }); }}>{t("pioneerSchool.updateTasks", { count: review.length })}</Button></div>
      </DialogContent></Dialog>}
    </div>
  );
}

function Instructions({ text }: { text: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return <div className="text-sm"><p className={cn("whitespace-pre-wrap break-words", !open && "line-clamp-3")}><b>{t("pioneerSchool.instructions")}:</b> {text}</p><button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-9 items-center gap-1 text-xs font-medium text-primary">{t(open ? "pioneerSchool.less" : "pioneerSchool.more")}<ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} /></button></div>;
}

/** Quem ainda não recebeu nada vem primeiro. */
function PartsList({ students, uses, text }: { students: StudentRow[]; uses: Map<string, PartUse[]>; text: (u: PartUse) => string }) {
  const { t } = useTranslation();
  const list = sortAvailableStudents(students,uses);
  if (!list.length) return <p className="p-4 text-center text-sm text-muted-foreground">{t("pioneerSchool.emptyStudents")}</p>;
  return <ul className="divide-y divide-border/60">{list.map((s) => { const u = uses.get(s.id) ?? []; return (
    <li key={s.id} className={cn("flex items-start gap-2 px-3 py-2",u.length&&"bg-primary/5")}><span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums", u.length ? "bg-primary/15 text-primary" : "bg-warning/25 text-foreground")}>{u.length}</span>
      <span className="min-w-0 flex-1 text-sm"><span className={cn("block break-words font-medium",u.length&&"text-primary")}>{s.full_name}</span><span className="block break-words text-xs text-muted-foreground">{congLabel(s)}</span><span className="block break-words text-xs text-muted-foreground">{u.length ? u.map(text).join(" · ") : t("pioneerSchool.noPart")}</span></span></li>
  ); })}</ul>;
}

type NewParticipant = Pick<ParticipantRow, "name" | "congregation" | "phone" | "role" | "role_other" | "student_id">;
interface ParticipantDraft { who: "student" | "guest"; role: Role; other: string; guest: { name: string; congregation: string; phone: string } }
interface AddParticipantProps {
  task: TaskRow; tasks: TaskRow[]; participants: ParticipantRow[]; cls: ClassRow; elderlyAge: number;
  students: StudentRow[]; uses: Map<string, PartUse[]>; text: (u: PartUse) => string;
  onAdd: (p: NewParticipant) => Promise<boolean>; onRemove: (p: ParticipantRow) => Promise<boolean>;
  onNavigate: (task: TaskRow) => void; onClose: () => void;
}
export function AddParticipant({ task, tasks, participants, cls, elderlyAge, students, uses, text, onAdd, onRemove, onNavigate, onClose }: AddParticipantProps) {
  const { t } = useTranslation();
  const labels = useSchoolLabels();
  const taken = orderedParticipants(participants.filter(person => person.task_id === task.id));
  const initialIds = useRef(new Set(participants.map(person => person.id)));
  const newKeys = useRef(new Set<string>());
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, ParticipantDraft>>({});
  const draft = drafts[task.id] ?? { who: "student", role: taken.some(person => person.role === "pioneer") ? "householder" : "pioneer", other: "", guest: { name: "", congregation: "", phone: "" } };
  const update = (patch: Partial<ParticipantDraft>) => setDrafts(current => ({ ...current, [task.id]: { ...draft, ...patch } }));
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<ParticipantFilter>("all");
  const [participantsOpen, setParticipantsOpen] = useState(true);
  const [infoOpen, setInfoOpen] = useState(true);
  const keyOf = (person: Pick<ParticipantRow, "student_id" | "name" | "congregation" | "phone" | "role" | "role_other">) => JSON.stringify([task.id, person.student_id || [person.name, person.congregation, person.phone, person.role, person.role_other]]);
  const perform = async (operation: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { await operation(); }
    catch (err) { console.error("[Escola] seleção de participante:", err); toast.error(t("pioneerSchool.picker.failed")); }
    finally { locked.current = false; setBusy(false); }
  };
  const add = (person: Pick<NewParticipant, "name" | "congregation" | "phone" | "student_id">) => perform(async () => {
    if (person.student_id && taken.some(current => current.student_id === person.student_id)) return;
    if (draft.role === "other" && !draft.other.trim()) { toast.error(t("pioneerSchool.needRole")); return; }
    if (person.name.trim().length < 3) { toast.error(t("pioneerSchool.needName")); return; }
    const row: NewParticipant = { ...person, name: person.name.trim(), congregation: person.congregation?.trim() || null, phone: person.phone?.trim() || null, role: draft.role, role_other: draft.role === "other" ? draft.other.trim() : null };
    update({});
    const key = keyOf(row);
    newKeys.current.add(key);
    try {
      if (!await onAdd(row)) { newKeys.current.delete(key); return; }
      if (!person.student_id) update({ guest: { name: "", congregation: "", phone: "" } });
    } catch (err) { newKeys.current.delete(key); throw err; }
  });
  const remove = (person: ParticipantRow) => perform(async () => {
    if (initialIds.current.has(person.id) || !newKeys.current.has(keyOf(person)) || person.invite_sent || person.status !== "pending" || person.responded_at) {
      if (!await appConfirm({ title: t("pioneerSchool.picker.removeTitle"), description: t("pioneerSchool.picker.removeAsk", { name: person.name }), destructive: true, confirmLabel: t("pioneerSchool.remove") })) return;
    }
    if (await onRemove(person)) newKeys.current.delete(keyOf(person));
  });
  const list = sortAvailableStudents(students.filter(student => matchesParticipantFilter(student, filter, task.id, elderlyAge, uses) && foldName(`${student.full_name} ${congLabel(student)}`).includes(foldName(q))), uses);
  const index = tasks.findIndex(current => current.id === task.id);
  const date = dateOfWeekday(cls.start_date, task.weekday);
  return (
    <Dialog open onOpenChange={open => { if (!open && !locked.current) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] max-w-lg flex-col gap-3 overflow-hidden" onEscapeKeyDown={event => { if (locked.current) event.preventDefault(); }} onInteractOutside={event => { if (locked.current) event.preventDefault(); }}>
        <DialogHeader className="shrink-0 text-left"><DialogTitle>{t("pioneerSchool.addParticipant")}</DialogTitle><DialogDescription>{t("pioneerSchool.picker.hint")}</DialogDescription></DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain" data-testid="school-picker-scroll">
          <Fold open={participantsOpen} onToggle={() => setParticipantsOpen(open => !open)} title={t("pioneerSchool.picker.participants", { count: taken.length })} className="bg-card ring-1 ring-border">
            <ul className="divide-y divide-border/60 border-t" data-testid="school-picker-participants">
              {taken.map(person => <li key={person.id} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium">{person.name}</span><span className="block break-words text-xs text-muted-foreground">{person.congregation || "—"}</span>
                  <span className="mr-1 inline-block rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs text-primary">{labels.role(person)}</span>
                  {person.student_id && <span className="text-xs text-muted-foreground">{t("pioneerSchool.picker.total", { count: uses.get(person.student_id)?.length ?? 0 })}</span>}
                </span>
                <Button type="button" size="icon" variant="ghost" className="h-11 w-11 shrink-0 text-primary" disabled={busy} aria-label={t("pioneerSchool.picker.unselect", { name: person.name })} onClick={() => void remove(person)}><Check className="h-5 w-5" /></Button>
              </li>)}
              {!taken.length && <li className="p-3 text-sm text-muted-foreground">{t("pioneerSchool.noParticipants")}</li>}
            </ul>
          </Fold>
          <Fold open={infoOpen} onToggle={() => setInfoOpen(open => !open)} title={t("pioneerSchool.picker.info")} className="bg-card ring-1 ring-border">
            <div className="space-y-2 border-t p-3" data-testid="school-picker-info">
              <p className="text-xs font-medium text-primary">{labels.day(task.weekday)}{date ? ` ${date.slice(8)}/${date.slice(5, 7)}` : ""} · {task.unit} · {t("pioneerSchool.picker.number", { n: task.number })}</p>
              <p className="break-words text-sm font-semibold">{task.title}</p>
              {task.duration && <p className="text-sm"><b>{t("pioneerSchool.taskField.duration")}:</b> {task.duration}</p>}
              {task.scene && <p className="whitespace-pre-wrap break-words text-sm"><b>{t("pioneerSchool.scene")}:</b> {task.scene}</p>}
              {task.instructions && <Instructions key={task.id} text={task.instructions} />}
              {task.notes && <p className="whitespace-pre-wrap break-words text-sm"><b>{t("pioneerSchool.taskNotes")}:</b> {task.notes}</p>}
            </div>
          </Fold>
          <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.picker.nextRole")}</p>
            <Pills label={t("pioneerSchool.role")} value={draft.role} onChange={role => update({ role })} options={ROLES.map(role => [role, t(`pioneerSchool.roles.${role}`)] as const)} />
            {draft.role === "other" && <Input value={draft.other} maxLength={60} onChange={event => update({ other: event.target.value })} placeholder={t("pioneerSchool.roleOther")} aria-label={t("pioneerSchool.roleOther")} />}
          </div>
          <div className="flex gap-1 rounded-full bg-muted p-1" role="tablist">{(["student", "guest"] as const).map(who => <button key={who} type="button" role="tab" aria-selected={draft.who === who} onClick={() => update({ who })} className={cn("min-h-11 flex-1 rounded-full text-sm font-medium", draft.who === who ? "bg-background shadow-sm" : "text-muted-foreground")}>{t(`pioneerSchool.who.${who}`)}</button>)}</div>
          <div hidden={draft.who !== "student"} className="space-y-2">
            <Input value={q} onChange={event => setQ(event.target.value)} placeholder={t("pioneerSchool.search")} aria-label={t("pioneerSchool.search")} />
            <div role="radiogroup" aria-label={t("pioneerSchool.picker.filters")} className="flex gap-1.5 overflow-x-auto pb-1">
              {PARTICIPANT_FILTERS.map(value => <button key={value} type="button" role="radio" aria-checked={filter === value} onClick={() => setFilter(value)} className={cn("min-h-11 shrink-0 rounded-full border px-3 text-xs font-medium", filter === value ? "border-primary bg-primary text-primary-foreground" : "bg-background text-foreground")}>{t(`pioneerSchool.picker.filter.${value}`)}</button>)}
            </div>
            <ul className="divide-y overflow-hidden rounded-2xl bg-muted/40" data-testid="school-picker-students">
              {list.map(student => { const u = uses.get(student.id) ?? [], selected = taken.find(person => person.student_id === student.id); return <li key={student.id} className={cn("flex min-h-12 items-center gap-2 px-3 py-2", u.length && "bg-primary/5")}>
                <span className="min-w-0 flex-1"><span className={cn("block break-words text-sm font-medium", u.length && "text-primary")}>{student.full_name}{studentHasNoPhone(student) && <span className="ml-1" role="img" aria-label={t("schoolChanges.noPhone")} title={t("schoolChanges.noPhone")}>📵</span>}</span>
                  <span className="block break-words text-xs text-muted-foreground">{congLabel(student)}</span><span className="block break-words text-xs text-muted-foreground">{u.length ? `${t("pioneerSchool.partsCount", { count: u.length })}: ${u.map(text).join(" · ")}` : t("pioneerSchool.noPart")}</span>
                  {selected && <span className="block text-xs font-medium text-primary">{t("pioneerSchool.picker.currentRole", { role: labels.role(selected) })}</span>}
                </span>
                <Button type="button" size="icon" variant="ghost" disabled={busy} aria-pressed={!!selected} aria-label={t(selected ? "pioneerSchool.picker.unselect" : "pioneerSchool.picker.select", { name: student.full_name })} className="h-11 w-11 shrink-0 text-primary" onClick={() => void (selected ? remove(selected) : add({ name: student.full_name, congregation: congLabel(student), phone: student.phone, student_id: student.id }))}>{selected ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}</Button>
              </li>; })}
              {!list.length && <li className="p-4 text-center text-sm text-muted-foreground">{t("pioneerSchool.nothing")}</li>}
            </ul>
          </div>
          <form hidden={draft.who !== "guest"} className="space-y-3" onSubmit={event => { event.preventDefault(); void add({ ...draft.guest, student_id: null }); }}>
            {(["name", "congregation", "phone"] as const).map(field => <div key={field} className="space-y-1"><Label htmlFor={`guest-${field}`} className="text-xs">{t(`pioneerSchool.${field === "name" ? "fullName" : field}`)}</Label><Input id={`guest-${field}`} value={draft.guest[field]} maxLength={field === "phone" ? 40 : 160} type={field === "phone" ? "tel" : "text"} onChange={event => update({ guest: { ...draft.guest, [field]: event.target.value } })} /></div>)}
            <Button type="submit" className="h-11 w-full" disabled={busy}>{t("pioneerSchool.add")}</Button>
          </form>
        </div>
        <div className="shrink-0 space-y-2 border-t pt-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Button type="button" variant="outline" className="h-11 gap-1 rounded-full px-2" disabled={busy || index <= 0} onClick={() => { const previous = tasks[index - 1]; if (previous && !locked.current) onNavigate(previous); }}><ChevronLeft className="h-4 w-4 shrink-0" />{t("pioneerSchool.picker.previous")}</Button>
            <span className="text-xs tabular-nums text-muted-foreground" aria-label={t("pioneerSchool.picker.position", { current: index + 1, total: tasks.length })}>{index + 1}/{tasks.length}</span>
            <Button type="button" variant="outline" className="h-11 gap-1 rounded-full px-2" disabled={busy || index < 0 || index >= tasks.length - 1} onClick={() => { const next = tasks[index + 1]; if (next && !locked.current) onNavigate(next); }}>{t("pioneerSchool.picker.next")}<ChevronRight className="h-4 w-4 shrink-0" /></Button>
          </div>
          <Button type="button" className="h-11 w-full rounded-full" disabled={busy} onClick={onClose}>{t("pioneerSchool.picker.done")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditTask({ task, onSave, onClose }: { task: TaskRow; onSave: (p: Partial<TaskRow>) => Promise<void>; onClose: () => void }) {
  const { t } = useTranslation();
  const labels = useSchoolLabels();
  const [f, setF] = useState({ weekday: String(task.weekday), unit: task.unit, title: task.title, duration: task.duration, scene: task.scene, instructions: task.instructions });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto">
        <DialogHeader className="text-left"><DialogTitle>{t("pioneerSchool.editTask", { n: task.number })}</DialogTitle><DialogDescription>{t("pioneerSchool.editTaskHint")}</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.title.trim()) return; void onSave({ weekday: Number(f.weekday), unit: f.unit.trim(), title: f.title.trim(), duration: f.duration.trim(), scene: f.scene.trim(), instructions: f.instructions.trim() }); }}>
          <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.taskField.weekday")}</p><Pills label={t("pioneerSchool.taskField.weekday")} value={f.weekday} onChange={(v) => setF({ ...f, weekday: v })} options={[1, 2, 3, 4, 5, 6].map((n) => [String(n), labels.day(n)] as const)} /></div>
          {(["unit", "title", "duration", "scene", "instructions"] as const).map((k) => <div key={k} className="space-y-1"><Label htmlFor={`task-${k}`} className="text-xs">{t(`pioneerSchool.taskField.${k}`)}</Label>
            {k === "instructions" || k === "scene" ? <Textarea id={`task-${k}`} rows={k === "scene" ? 2 : 9} maxLength={6000} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <Input id={`task-${k}`} maxLength={300} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}</div>)}
          <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="h-11" onClick={onClose}>{t("common.cancel")}</Button><Button type="submit" className="h-11">{t("common.save")}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
