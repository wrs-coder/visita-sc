// Importar alunos: arquivo da extensão, Excel ou Word. Nada é gravado antes de conferir e confirmar.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Puzzle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { congKey, congLabel, type ClassRow, type SchoolRow, type StudentRow } from "@/lib/pioneer-school/model";
import { matchStudents, readStudentFile, type StudentMatch } from "@/lib/pioneer-school/student-import";
import { SchoolFileError } from "@/lib/pioneer-school/files";
import type { SchoolStore } from "./use-pioneer-schools";
import { JwHubExtensionGuideDialog } from "@/components/congregations/JwHubExtensionGuideDialog";
import { isNativeApp } from "@/lib/whatsapp-open";
import { Fold, Tag } from "./parts";

export function useFileError() {
  const { t } = useTranslation();
  return (err: unknown) => { console.error("[Escola] importação:", err); toast.error(t(`pioneerSchool.fileError.${err instanceof SchoolFileError ? err.code : "format"}`), { duration: 7000 }); };
}
export function ImportStudents({ store, school, classes, cls, all, colors, onClose }: { store: SchoolStore; school: SchoolRow; classes: ClassRow[]; cls: ClassRow | null; all: StudentRow[]; colors: Map<string, number>; onClose: () => void }) {
  const { t } = useTranslation();
  const fail = useFileError();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<StudentMatch[] | null>(null);
  const [file, setFile] = useState("");
  const [off, setOff] = useState<Set<number>>(new Set());
  const [target, setTarget] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [howOpen, setHowOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const fallback = cls?.id ?? classes[0]?.id ?? "none";
  const open = async (f: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!f) return;
    setBusy(true);
    try { setItems(matchStudents(await readStudentFile(f), all)); setFile(f.name); setOff(new Set()); setTarget({}); } catch (err) { fail(err); } finally { setBusy(false); }
  };
  const groups = new Map<string, { label: string; rows: { m: StudentMatch; i: number }[] }>();
  (items ?? []).forEach((m, i) => { const k = congKey(m.draft), g = groups.get(k) ?? { label: congLabel(m.draft), rows: [] }; g.rows.push({ m, i }); groups.set(k, g); });
  const list = [...groups].sort((a, b) => a[1].label.localeCompare(b[1].label, "pt-BR", { numeric: true }));
  const usable = (m: StudentMatch, i: number) => !off.has(i) && (m.kind === "new" || m.kind === "update");
  const total = (items ?? []).filter(usable).length;
  const apply = async () => {
    if (!items) return;
    setBusy(true);
    const r = await store.applyImport(school.id, items.flatMap((m, i) => { const c = target[congKey(m.draft)] ?? fallback; return usable(m, i) ? [{ m, classId: c === "none" ? null : c }] : []; }));
    setBusy(false);
    if (r) { toast.success(t("pioneerSchool.imported", { added: r.added, updated: r.updated })); onClose(); }
  };
  const flip = (ids: number[], on: boolean) => setOff((s) => { const n = new Set(s); for (const i of ids) { if (on) n.delete(i); else n.add(i); } return n; });
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] max-w-lg flex-col overflow-hidden">
        <DialogHeader className="text-left"><DialogTitle>{t("pioneerSchool.importTitle")}</DialogTitle><DialogDescription className="break-words">{items ? t("pioneerSchool.importFound", { count: items.length, file }) : t("pioneerSchool.importHint")}</DialogDescription></DialogHeader>
        <input ref={input} type="file" className="hidden" data-testid="school-students-file" onChange={(e) => void open(e.target.files?.[0])} />
        {!items ? <>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
            <Fold open={howOpen} onToggle={() => setHowOpen((v) => !v)} title={t("pioneerSchool.jwhub.title")}>
              <div className="space-y-3 border-t border-border/60 p-3">
                <ol className="ml-4 list-decimal space-y-2 text-sm text-muted-foreground">
                  {([1, 2, 3, 4, 5] as const).map((n) => <li key={n}>{t(`pioneerSchool.jwhub.step${n}`)}</li>)}
                </ol>
                {/* No celular (aplicativo ou site em tela pequena): o arquivo nasce no computador. */}
                <p className={cn("rounded-xl bg-warning/15 p-2.5 text-xs", !isNativeApp() && "sm:hidden")}>{t("pioneerSchool.jwhub.phone")}</p>
              </div>
            </Fold>
            <Button type="button" variant="outline" className="h-11 w-full gap-1 rounded-full text-xs sm:text-sm" onClick={() => setGuideOpen(true)}><Puzzle className="h-4 w-4" />{t(isNativeApp() ? "guestAccess.list.extensionGuide.buttonApp" : "guestAccess.list.extensionGuide.button")}</Button>
          </div>
          <Button className="h-12 shrink-0 gap-2 rounded-2xl" disabled={busy} onClick={() => input.current?.click()}><Upload className="h-5 w-5" />{t(busy ? "pioneerSchool.reading" : "pioneerSchool.chooseFile")}</Button>
          {guideOpen && <JwHubExtensionGuideDialog purpose="school" onClose={() => setGuideOpen(false)} />}
        </> : <>
          <p className="text-xs text-muted-foreground">{t("pioneerSchool.importReview")}</p>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
            {list.map(([k, g], n) => {
              const color = colors.get(k) ?? (n % 12) + 1, ids = g.rows.filter((r) => r.m.kind === "new" || r.m.kind === "update").map((r) => r.i);
              return (
                <section key={k} className="overflow-hidden rounded-2xl ring-1 ring-border">
                  <div className="space-y-2 p-2.5" style={{ background: `var(--school-cong-${color})`, borderLeft: `5px solid var(--school-edge-${color})` }}>
                    <label className="flex items-center gap-2 text-sm font-semibold"><Checkbox checked={ids.length > 0 && ids.every((i) => !off.has(i))} disabled={!ids.length || busy} onCheckedChange={(v) => flip(ids, v === true)} /><span className="min-w-0 flex-1 break-words">{g.label}</span><span className="text-xs">{g.rows.length}</span></label>
                    <select aria-label={t("pioneerSchool.classFor", { name: g.label })} value={target[k] ?? fallback} disabled={busy} onChange={(e) => setTarget((m) => ({ ...m, [k]: e.target.value }))} className="h-9 w-full rounded-lg border bg-background px-2 text-sm">
                      {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="none">{t("pioneerSchool.noClass")}</option>
                    </select>
                  </div>
                  <ul className="divide-y">{g.rows.map(({ m, i }) => { const d = m.draft, can = m.kind === "new" || m.kind === "update"; return (
                    <li key={i}><label className={cn("flex min-h-11 items-start gap-2 px-2.5 py-2 text-sm", !can && "opacity-60")}><Checkbox className="mt-0.5" checked={can && !off.has(i)} disabled={!can || busy} onCheckedChange={(v) => flip([i], v === true)} />
                      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-1.5"><span className="break-words font-medium">{d.full_name}</span>{d.privilege ? <Tag tag={d.privilege} /> : d.sex === "m" ? <Tag tag="brother" /> : null}</span>
                        <span className="block text-xs text-muted-foreground">{[d.attended === false ? t("pioneerSchool.neverOne") : d.last_school, d.phone].filter(Boolean).join(" · ")}</span>
                        {d.check_reason && <span className="block text-xs text-warning-foreground dark:text-warning">⚠ {d.check_reason === "—" ? t("pioneerSchool.toCheckOne") : d.check_reason}</span>}
                        {!d.sex && <span className="block text-xs text-warning-foreground dark:text-warning">{t("pioneerSchool.checkSex")}</span>}
                        {m.kind !== "new" && <span className="block text-xs font-medium">{t(`pioneerSchool.match.${m.kind}`)}</span>}</span></label></li>
                  ); })}</ul>
                </section>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-11" disabled={busy} onClick={onClose}>{t("common.cancel")}</Button><Button className="h-11" disabled={busy || !total} onClick={() => void apply()}>{busy ? t("pioneerSchool.saving") : t("pioneerSchool.importApply", { count: total })}</Button></div>
        </>}
      </DialogContent>
    </Dialog>
  );
}
