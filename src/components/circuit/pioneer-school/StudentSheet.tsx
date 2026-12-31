// Ficha do aluno: dados do JW Hub, resposta do convite, edição e ações do convite.
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Copy, Download, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { appConfirm } from "@/components/ui/app-dialogs";
import { congLabel, foldName, congKey, studentTags, type ClassRow, type SchoolRow, type StudentRow } from "@/lib/pioneer-school/model";
import { decideSex } from "@/lib/pioneer-school/name-sex";
import type { SchoolStore } from "./use-pioneer-schools";
import type { SchoolInvites } from "./invites";
import { Pills, StatusIcon, Tag, useSchoolLabels } from "./parts";

interface Props { store: SchoolStore; school: SchoolRow; cls: ClassRow | null; student: StudentRow | null; all: StudentRow[]; invites: SchoolInvites; onMove: (s: StudentRow) => void; onClose: () => void }
export function StudentSheet({ store, school, cls, student: s, all, invites, onMove, onClose }: Props) {
  const { t } = useTranslation();
  const labels = useSchoolLabels();
  const [editing, setEditing] = useState(!s);
  const family = s?.family_id ? all.filter((x) => x.family_id === s.family_id && x.id !== s.id) : [];
  const line = (label: string, value: ReactNode) => (value == null || value === "" ? null : <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 border-t border-border/60 px-3 py-2 text-sm first:border-t-0"><dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words font-medium">{value}</dd></div>);
  const release = async () => { if (s && (await appConfirm(t("pioneerSchool.releaseAsk", { name: s.full_name }))) && (await store.patch("students", s.id, { status: "pending", responded_at: null, decline_reason: null }))) toast.success(t("pioneerSchool.released")); };
  const del = async () => { if (s && (await appConfirm({ description: t("pioneerSchool.deleteStudentAsk", { name: s.full_name }), destructive: true })) && (await store.remove("students", s.id))) onClose(); };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] max-w-md overflow-y-auto">
        <DialogHeader className="text-left"><DialogTitle className="break-words pr-6">{s?.full_name ?? t("pioneerSchool.addStudent")}</DialogTitle><DialogDescription>{s ? congLabel(s) : cls?.name ?? t("pioneerSchool.noClass")}</DialogDescription></DialogHeader>
        {editing ? <StudentForm store={store} school={school} cls={cls} student={s} all={all} onDone={() => (s ? setEditing(false) : onClose())} onCancel={() => (s ? setEditing(false) : onClose())} /> : s && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">{studentTags(s, school.elderly_age).map((x) => <Tag key={x} tag={x} />)}{!s.sex && <span className="text-xs text-warning-foreground dark:text-warning">{t("pioneerSchool.checkSex")}</span>}</div>
            {s.check_reason && <div className="space-y-2 rounded-2xl bg-warning/15 p-3 text-sm"><p>⚠ {s.check_reason === "—" ? t("pioneerSchool.toCheckOne") : s.check_reason}</p><Button size="sm" variant="outline" onClick={() => void store.patch("students", s.id, { check_reason: null })}>{t("pioneerSchool.markChecked")}</Button></div>}
            <div className="flex items-center gap-2 rounded-2xl bg-muted/50 p-3 text-sm"><StatusIcon status={s.status} /><span className="min-w-0 flex-1"><b>{t(`pioneerSchool.status.${s.status}`)}</b>{s.status === "declined" && ` · ${labels.reason(s.decline_reason)}`}{s.responded_at && <span className="block text-xs text-muted-foreground">{new Date(s.responded_at).toLocaleString()}</span>}</span>
              {s.status !== "pending" && <Button size="sm" variant="outline" onClick={() => void release()}>{t("pioneerSchool.release")}</Button>}</div>
            <dl className="rounded-2xl bg-muted/30">
              {line(t("pioneerSchool.phone"), s.no_phone ? t("pioneerSchool.noPhone") : s.phone)}
              {line(t("pioneerSchool.email"), s.email)}
              {line(t("pioneerSchool.age"), s.age)}
              {line(t("pioneerSchool.pioneerStart"), s.pioneer_start)}
              {line(t("pioneerSchool.lastSchool"), s.last_school ?? (s.attended === false ? t("pioneerSchool.neverOne") : null))}
              {line(t("pioneerSchool.familyOf"), family.map((x) => x.full_name).join(", "))}
              {s.status === "confirmed" && <>{line(t("pioneerSchool.book"), s.book_format ? t(`pioneerSchool.bookFormat.${s.book_format}`) : null)}{line(t("pioneerSchool.lodging"), t(s.lodging ? "common.yes" : "common.no"))}{line(t("pioneerSchool.nickname"), s.nickname)}</>}
              {line(t("pioneerSchool.notes"), s.notes)}
            </dl>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className="h-11 gap-1 px-2" disabled={invites.busy} onClick={() => void invites.openWa("students", [s])}><MessageCircle className="h-4 w-4" />WhatsApp</Button>
              <Button variant="outline" className="h-11 gap-1 px-2" disabled={invites.busy} onClick={() => void invites.copy("students", [s])}><Copy className="h-4 w-4" />{t("pioneerSchool.copy")}</Button>
              <Button variant="outline" className="h-11 gap-1 px-2" disabled={invites.busy} onClick={() => void invites.exportLetters([s], s.full_name, false)}><Download className="h-4 w-4" />PDF</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button className="h-11" onClick={() => setEditing(true)}>{t("common.edit")}</Button>
              <Button variant="outline" className="h-11" onClick={() => onMove(s)}>{t("pioneerSchool.move")}</Button>
              <Button variant="ghost" onClick={() => void invites.renew("students", s)}>{t(school.link_mode === "pin" ? "pioneerSchool.newPin" : "pioneerSchool.newLink")}</Button>
              <Button variant="ghost" className="text-destructive" onClick={() => void del()}>{t("common.delete")}</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StudentForm({ store, school, cls, student: s, all, onDone, onCancel }: { store: SchoolStore; school: SchoolRow; cls: ClassRow | null; student: StudentRow | null; all: StudentRow[]; onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({
    full_name: s?.full_name ?? "", congregation: s?.congregation ?? "", congregation_number: s?.congregation_number ?? "", phone: s?.phone ?? "", email: s?.email ?? "", age: s?.age != null ? String(s.age) : "",
    pioneer_start: s?.pioneer_start ?? "", last_school: s?.last_school ?? "", notes: s?.notes ?? "", sex: s?.sex ?? "", privilege: s?.privilege ?? "", attended: s?.attended == null ? "" : s.attended ? "yes" : "no",
  });
  const [sexTouched, setSexTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const priv = f.privilege === "elder" || f.privilege === "ms" ? f.privilege : null;
  const guess = decideSex({ privilege: priv, hubSex: null, fullName: f.full_name });
  // Ancião e servo são homens; em aluno novo o nome sugere, até você escolher.
  const sex = priv ? "m" : !s && !sexTouched ? guess.sex ?? "" : f.sex;
  const field = (k: "full_name" | "congregation" | "congregation_number" | "phone" | "email" | "age" | "pioneer_start" | "last_school", label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="min-w-0 space-y-1"><Label htmlFor={`st-${k}`} className="text-xs">{label}</Label><Input id={`st-${k}`} value={f[k]} maxLength={160} onChange={(e) => set({ [k]: e.target.value })} {...props} /></div>
  );
  const pickCong = (v: string) => { const hit = all.find((x) => foldName(x.congregation) === foldName(v)); set({ congregation: v, ...(hit?.congregation_number && !f.congregation_number ? { congregation_number: hit.congregation_number } : {}) }); };
  const save = async () => {
    const full_name = f.full_name.replace(/\s+/g, " ").trim(), congregation = f.congregation.trim();
    if (full_name.length < 3 || !congregation) { toast.error(t("pioneerSchool.needNameCong")); return; }
    const dup = all.find((x) => x.id !== s?.id && foldName(x.full_name) === foldName(full_name) && congKey(x) === congKey({ congregation, congregation_number: f.congregation_number }));
    if (dup && !(await appConfirm(t("pioneerSchool.duplicateAsk", { name: dup.full_name })))) return;
    const age = Number(f.age.replace(",", "."));
    const row = {
      full_name, congregation, congregation_number: f.congregation_number.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null, age: f.age.trim() && age >= 0 && age <= 120 ? age : null,
      pioneer_start: f.pioneer_start.trim() || null, last_school: f.attended === "no" ? null : f.last_school.trim() || null, attended: f.attended === "" ? (f.last_school.trim() ? true : null) : f.attended === "yes",
      privilege: priv as "elder" | "ms" | null, sex: sex === "m" || sex === "f" ? (sex as "m" | "f") : null, sex_source: priv ? "privilege" : sexTouched || s ? (sexTouched ? "manual" : s?.sex_source ?? null) : guess.sex_source,
    };
    setBusy(true);
    const notes = f.notes.trim() || null;
    const ok = s ? await store.patch("students", s.id, { ...row, notes, ...(row.phone ? { no_phone: false } : {}) }) : await store.addStudents(school.id, [{ draft: { ...row, check_reason: null }, classId: cls?.id ?? null, notes }]);
    setBusy(false);
    if (ok) { toast.success(t("pioneerSchool.saved")); onDone(); }
  };
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {field("full_name", t("pioneerSchool.fullName"), { autoComplete: "off" })}
      <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        {field("congregation", t("pioneerSchool.congregation"), { list: "school-congs", onChange: (e) => pickCong(e.target.value) })}{field("congregation_number", t("pioneerSchool.number"), { inputMode: "numeric", maxLength: 12 })}
      </div>
      <datalist id="school-congs">{[...new Set(all.map((x) => x.congregation))].map((c) => <option key={c} value={c} />)}</datalist>
      <div className="grid grid-cols-2 gap-2">{field("phone", t("pioneerSchool.phone"), { type: "tel", inputMode: "tel", maxLength: 40 })}{field("age", t("pioneerSchool.age"), { inputMode: "decimal", maxLength: 5 })}</div>
      {field("email", t("pioneerSchool.email"), { type: "email" })}
      <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.privilege")}</p><Pills label={t("pioneerSchool.privilege")} value={f.privilege} onChange={(v) => set({ privilege: v })} options={[["", t("pioneerSchool.noPrivilege")], ["ms", t("pioneerSchool.tags.ms")], ["elder", t("pioneerSchool.tags.elder")]]} /></div>
      <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.sex")}</p>
        {priv ? <p className="text-xs text-muted-foreground">{t("pioneerSchool.sexByPrivilege")}</p> : <Pills label={t("pioneerSchool.sex")} value={sex} onChange={(v) => { setSexTouched(true); set({ sex: v }); }} options={[["m", t("pioneerSchool.brother")], ["f", t("pioneerSchool.sister")], ["", t("pioneerSchool.unmarked")]]} />}</div>
      <div className="space-y-1"><p className="text-xs font-medium">{t("pioneerSchool.alreadyAttended")}</p><Pills label={t("pioneerSchool.alreadyAttended")} value={f.attended} onChange={(v) => set({ attended: v })} options={[["no", t("common.no")], ["yes", t("common.yes")], ["", t("pioneerSchool.unknown")]]} /></div>
      <div className="grid grid-cols-2 gap-2">{field("pioneer_start", t("pioneerSchool.pioneerStart"), { placeholder: "01/09/2020" })}{f.attended !== "no" && field("last_school", t("pioneerSchool.lastSchool"), { placeholder: "10/08/2021" })}</div>
      <div className="space-y-1"><Label htmlFor="st-notes" className="text-xs">{t("pioneerSchool.notes")}</Label><Textarea id="st-notes" rows={2} maxLength={1000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="h-11" onClick={onCancel}>{t("common.cancel")}</Button><Button type="submit" className="h-11" disabled={busy}>{t("common.save")}</Button></div>
    </form>
  );
}
