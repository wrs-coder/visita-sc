import { taskTemplate } from "@/lib/pioneer-school/task-settings";
// Convites da escola: PIN/link, textos para WhatsApp, cartas em PDF e ZIP por congregação.
import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import JSZip from "jszip";
import { appConfirm } from "@/components/ui/app-dialogs";
import { describeError } from "@/lib/error-messages";
import { saveBlob } from "@/lib/share";
import type { LetterTemplate } from "@/lib/big-events/letter-template";
import { useWaSender, type WaTextItem } from "@/components/whatsapp/WaConfirm";
import { cleanFile, congLabel, letterFileName, newCode, shortName, uniqueName, type ClassRow, type ParticipantRow, type SchoolRow, type StudentRow, type TaskRow } from "@/lib/pioneer-school/model";
import { roleLabelPt, schoolTemplate, studentLetter, studentText, taskText, taskMessage } from "@/lib/pioneer-school/letters";
import { readSchoolPin, type SchoolStore } from "./use-pioneer-schools";

type Person = StudentRow | ParticipantRow;
type PersonKind = "students" | "participants";
const PDF = "application/pdf";

export function useSchoolInvites(store: SchoolStore, school: SchoolRow, templates: LetterTemplate[]) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const sender=useWaSender(busy);
  const [wa, setWa] = useState<{ kind: PersonKind; items: WaTextItem[] } | null>(null);
  const { data } = store;
  const [pdfShare, setPdfShare] = useState<{file:File;text:string;phone:string}|null>(null);
  const classOf = (id: string | null) => data.classes.find((c) => c.id === id) ?? null;
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (err) { console.error("[Escola] convites:", err); toast.error(describeError(err)); } finally { setBusy(false); } };

  /** PIN de todos os escolhidos. Pergunta uma vez só quando algum foi criado em outro aparelho. */
  const pins = async (kind: PersonKind, rows: Person[]): Promise<Map<string, string | null> | null> => {
    const out = new Map<string, string | null>();
    if (school.link_mode !== "pin") { for (const r of rows) out.set(r.id, null); return out; }
    const unknown = rows.filter((r) => r.pin_hash && !readSchoolPin(r.id)).length;
    if (unknown && !(await appConfirm(t("pioneerSchool.pinOtherDevice")))) return null;
    for (let i = 0; i < rows.length; i += 6) {
      const got = await Promise.all(rows.slice(i, i + 6).map(async (r) => [r.id, await store.ensurePin(school, kind, r, true)] as const));
      for (const [id, pin] of got) { if (!pin) return null; out.set(id, pin); }
    }
    return out;
  };
  const withClass = (rows: StudentRow[]) => {
    const ok = rows.filter((s) => s.class_id);
    if (!ok.length) toast.info(t("pioneerSchool.needClass"));
    return ok;
  };
  const markSent = (kind: PersonKind, id: string) => {
    const row = (kind === "students" ? data.students : data.participants).find((x) => x.id === id);
    if (!row) return;
    if (kind === "students") { const s = row as StudentRow; if (!s.invite_sent || s.invite_stale) void store.patch("students", id, { invite_sent: true, invite_stale: false }); }
    else if (!row.invite_sent) void store.patch("participants", id, { invite_sent: true });
  };
  const studentTexts = async (rows: StudentRow[]): Promise<WaTextItem[] | null> => {
    const list = withClass(rows);
    if (!list.length) return null;
    const p = await pins("students", list);
    return p && list.flatMap((s) => { const c = classOf(s.class_id); return c ? [{ id: s.id, name: s.full_name, phone: s.phone ?? "", text: studentText(school, c, s, p.get(s.id) ?? null) }] : []; });
  };
  const taskTexts = async (rows: ParticipantRow[]): Promise<WaTextItem[] | null> => {
    const p = await pins("participants", rows);
    return p && rows.flatMap((r) => {
      const c = classOf(r.class_id), task = data.tasks.find((x) => x.id === r.task_id);
      return c && task ? [{ id: r.id, name: r.name, phone: r.phone ?? "", text: taskText(school, c, task, r, data.participants.filter((x) => x.task_id === task.id), p.get(r.id) ?? null) }] : [];
    });
  };
  const textsFor = (kind: PersonKind, rows: Person[]) => (kind === "students" ? studentTexts(rows as StudentRow[]) : taskTexts(rows as ParticipantRow[]));

  const openWa = (kind: PersonKind, rows: Person[]) => run(async () => { const items = await textsFor(kind, rows); if (items?.length) setWa({ kind, items }); });
  const copy = (kind: PersonKind, rows: Person[]) => run(async () => {
    const items = await textsFor(kind, rows);
    if (!items?.length) return;
    try { await navigator.clipboard.writeText(items.map((x) => x.text).join("\n\n— — —\n\n")); } catch (err) { console.error("[Escola] copiar:", err); toast.error(t("pioneerSchool.copyFail")); return; }
    toast.success(t("pioneerSchool.copied", { count: items.length }));
    for (const x of items) markSent(kind, x.id);
  });
  const renew = async (kind: PersonKind, row: Person) => {
    if (!(await appConfirm(t(school.link_mode === "pin" ? "pioneerSchool.newPinAsk" : "pioneerSchool.newLinkAsk")))) return;
    if (school.link_mode === "pin") { const pin = await store.setPin(kind, row); if (pin) toast.success(t("pioneerSchool.newPinDone", { pin })); }
    else if (await store.patch(kind, row.id, { code: newCode() })) toast.success(t("pioneerSchool.newLinkDone"));
  };

  /** Cartas dos alunos: uma = PDF; várias = ZIP. "folders" separa a turma em uma pasta por congregação. */
  const exportLetters = (rows: StudentRow[], zipName: string, folders: boolean) => run(async () => {
    const list = withClass(rows);
    if (!list.length) return;
    const p = await pins("students", list);
    if (!p) return;
    const { letterPdfFit, loadLetterFonts } = await import("@/lib/big-events/letter-render");
    const fonts = await loadLetterFonts(), base = schoolTemplate(templates, school.letter_template_id), tpl={...base,signature:base.signature||sender.scName};
    const zip = new JSZip(), used = new Map<string, Set<string>>();
    let long = 0, single: Uint8Array | null = null, singleName = "";
    for (const s of list) {
      const c = classOf(s.class_id);
      if (!c) continue;
      const r = await letterPdfFit(studentLetter(tpl, school, c, s, p.get(s.id) ?? null), fonts);
      if (r.pages > 1) long++;
      const dir = folders ? cleanFile(congLabel(s)) || "Congregação" : "";
      const names = used.get(dir) ?? new Set<string>(); used.set(dir, names);
      singleName = uniqueName(letterFileName(s, c.name), names); single = r.bytes;
      zip.file(`${dir ? `${dir}/` : ""}${singleName}.pdf`, r.bytes);
    }
    if (long) toast.warning(t("pioneerSchool.longLetter", { count: long }), { duration: 8000 });
    if (list.length === 1 && single && !folders) await saveBlob(new Blob([single as BlobPart], { type: PDF }), { filename: `${singleName}.pdf`, mimeType: PDF });
    else await saveBlob(await zip.generateAsync({ type: "blob", mimeType: "application/zip" }), { filename: `${cleanFile(zipName)}.zip`, mimeType: "application/zip" });
  });

  const exportTaskLetters = (rows: ParticipantRow[], zipName: string) => run(async () => {
    if (!rows.length) { toast.info(t("pioneerSchool.noParticipants")); return; }
    const p = await pins("participants", rows);
    if (!p) return;
    const [{ taskLetterPdf }, { loadLetterFonts }] = await Promise.all([import("@/lib/pioneer-school/task-letter"), import("@/lib/big-events/letter-render")]);
    const fonts = await loadLetterFonts(), base = schoolTemplate(templates, school.letter_template_id), tpl=taskTemplate(school,base,sender.scName);
    const zip = new JSZip(), used = new Set<string>();
    let last: { name: string; bytes: Uint8Array } | null = null;
    for (const r of rows) {
      const cls: ClassRow | null = classOf(r.class_id), task: TaskRow | undefined = data.tasks.find((x) => x.id === r.task_id);
      if (!cls || !task) continue;
      const bytes = await taskLetterPdf({ tpl, school, cls, task, participant: r, all: data.participants.filter((x) => x.task_id === task.id).sort((a, b) => a.sort_order - b.sort_order), pin: p.get(r.id) ?? null }, fonts);
      const name = uniqueName(cleanFile(`${String(task.number).padStart(2, "0")} - ${shortName(r.name)} - ${roleLabelPt(r)}`), used);
      zip.file(`${name}.pdf`, bytes); last = { name, bytes };
    }
    if (rows.length === 1 && last) await saveBlob(new Blob([last.bytes as BlobPart], { type: PDF }), { filename: `${last.name}.pdf`, mimeType: PDF });
    else await saveBlob(await zip.generateAsync({ type: "blob", mimeType: "application/zip" }), { filename: `${cleanFile(zipName)}.zip`, mimeType: "application/zip" });
  });

  const shareTask = (r: ParticipantRow) => run(async () => {
    const cls=classOf(r.class_id), task=data.tasks.find(x=>x.id===r.task_id); if(!cls||!task||!r.phone)return;
    const p=await pins("participants",[r]);if(!p)return;
    const {taskLetterPdf}=await import("@/lib/pioneer-school/task-letter");
    const base=schoolTemplate(templates,school.letter_template_id), tpl=taskTemplate(school,base,sender.scName), all=data.participants.filter(x=>x.task_id===task.id);
    const bytes=await taskLetterPdf({tpl,school,cls,task,participant:r,all,pin:p.get(r.id)??null});
    setPdfShare({file:new File([bytes as BlobPart], `${cleanFile(`${task.number} - ${r.name}`)}.pdf`, {type:PDF}),phone:r.phone,text:taskMessage(task,r,all,tpl.signature||sender.scName||cls.instructor_1||"",new Date().getHours(),cls)});
  });
  return { pdfShare, closePdfShare:()=>setPdfShare(null), shareTask, busy, wa, closeWa: () => setWa(null), openWa, copy, renew, markSent, exportLetters, exportTaskLetters };
}
export type SchoolInvites = ReturnType<typeof useSchoolInvites>;
