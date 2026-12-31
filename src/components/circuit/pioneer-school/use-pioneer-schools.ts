// Dados da Escola de Pioneiros: lê do aparelho primeiro, grava na hora na tela e envia (ou põe na fila) em seguida.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { circuitForInsert, keepActiveRows } from "@/lib/circuits";
import { describeError } from "@/lib/error-messages";
import { appConfirm } from "@/components/ui/app-dialogs";
import { ACTION_QUEUE_EVENT, runOrQueue } from "@/lib/action-queue";
import { generatePin, hashPin } from "@/lib/big-events/invite";
import {
  bookDate, classFromPrevious, movePatch, newCode, schoolEnd,
  type ClassRow, type ParticipantRow, type SchoolData, type SchoolRow, type StudentRow, type TaskRow,
} from "@/lib/pioneer-school/model";
import type { DraftStudent, StudentMatch } from "@/lib/pioneer-school/student-import";
import { emptyRehearsal } from "@/lib/pioneer-school/task-settings";
import { refreshSchoolCopy } from "@/lib/pioneer-school/school-sync";
import { useConnectionMode } from "@/lib/connection-mode";
import type { TaskChange, TaskModel } from "@/lib/pioneer-school/session-import";

const TABLES = { schools: "pioneer_schools", classes: "pioneer_school_classes", students: "pioneer_school_students", tasks: "pioneer_school_tasks", participants: "pioneer_school_participants" } as const;
type Kind = keyof typeof TABLES;
type RowOf = { schools: SchoolRow; classes: ClassRow; students: StudentRow; tasks: TaskRow; participants: ParticipantRow };
const EMPTY: SchoolData = { schools: [], classes: [], students: [], tasks: [], participants: [] };

const pinKey = (id: string) => `pioneerSchool.pin.${id}`;
export const readSchoolPin = (id: string) => { try { return localStorage.getItem(pinKey(id)); } catch (err) { console.error("[Escola] PIN guardado:", err); return null; } };
const writePin = (id: string, pin: string) => { try { localStorage.setItem(pinKey(id), pin); } catch (err) { console.error("[Escola] gravação do PIN:", err); } };

async function loadAll(uid: string): Promise<SchoolData> {
  const { getRows, isTableComplete, markTableComplete, upsertRows } = await import("@/lib/local-db");
  const { withNetworkWindow } = await import("@/lib/net-policy");
  const read = async (kind: Kind) => {
    const table = TABLES[kind];
    const copy = await getRows<Record<string, unknown>>(table, (r) => r["superintendent_id"] === uid);
    if (copy.length || await isTableComplete(table)) return copy;
    // Sem cópia: baixa páginas pelo id; respostas curtas não encerram a leitura.
    return withNetworkWindow(async () => {
      const rows: Record<string, unknown>[] = [];
      let offset = 0;
      for (;;) {
        const r = await supabase.from(table).select("*").eq("superintendent_id", uid).order("id").range(offset, offset + 249);
        if (r.error) throw r.error;
        if (!r.data?.length) break;
        rows.push(...r.data); offset += r.data.length;
      }
      await upsertRows(table, rows, { advanceCursor: false });
      await markTableComplete(table);
      return rows;
    });
  };
  const [schools, classes, students, tasks, participants] = await Promise.all((["schools", "classes", "students", "tasks", "participants"] as const).map(read));
  return { schools: schools as SchoolRow[], classes: classes as ClassRow[], students: students as StudentRow[], tasks: tasks as TaskRow[], participants: participants as ParticipantRow[] };
}

export function usePioneerSchools() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const uid = user?.id ?? null;
  const key = useMemo(() => ["pioneer-schools", uid] as const, [uid]);
  const q = useQuery({ queryKey: key, enabled: !!uid, queryFn: () => loadAll(uid!) });
  const connectionMode = useConnectionMode();
  const refresh = useCallback(async () => {
    const updated = await refreshSchoolCopy(uid!);
    if (updated) await qc.invalidateQueries({ queryKey: key });
    return updated;
  }, [qc, key]);
  useQuery({ queryKey: ["school-background-refresh", uid], enabled: !!uid && connectionMode !== "offline",
    queryFn: refresh, retry: false, staleTime: 0, refetchOnMount: "always", refetchOnWindowFocus: "always", refetchOnReconnect: "always" });
  const edit = useCallback((fn: (d: SchoolData) => SchoolData) => qc.setQueryData<SchoolData>(key, (d) => fn(d ?? EMPTY)), [qc, key]);
  const failed = useCallback((err: { message: string }) => {
    console.error("[Escola] gravação:", err);
    toast.error(describeError(err));
    void qc.invalidateQueries({ queryKey: key });
  }, [qc, key]);

  // Ao vivo: resposta pelo link muda aqui sozinha (e na cópia do aparelho).
  useEffect(() => {
    if (!uid) return;
    const on = (kind: "students" | "participants") => (payload: { new: Record<string, unknown> }) => {
      const row = payload.new as unknown as StudentRow & ParticipantRow;
      void import("@/lib/local-db").then((m) => m.patchMirrorRow(TABLES[kind], row.id, payload.new)).catch((err) => console.error("[Escola] cópia local:", err));
      void import("@/lib/response-cache").then((m) => m.markTableStale(TABLES[kind]));
      edit((d) => ({ ...d, [kind]: (d[kind] as { id: string }[]).map((x) => (x.id === row.id ? { ...x, ...payload.new } : x)) }));
    };
    const ch = supabase.channel(`school-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: TABLES.students, filter: `superintendent_id=eq.${uid}` }, on("students"))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: TABLES.participants, filter: `superintendent_id=eq.${uid}` }, on("participants"))
      .subscribe(status => { if (status === "SUBSCRIBED") void qc.invalidateQueries({ queryKey: ["school-background-refresh", uid] }); });
    const synced = () => void qc.invalidateQueries({ queryKey: key });
    window.addEventListener("visita-sc:screen-synced", synced);
    window.addEventListener(ACTION_QUEUE_EVENT, synced);
    return () => { void supabase.removeChannel(ch); window.removeEventListener("visita-sc:screen-synced", synced); window.removeEventListener(ACTION_QUEUE_EVENT, synced); };
  }, [uid, edit, qc, key]);

  const patch = useCallback(async <K extends Kind>(kind: K, id: string, p: Partial<RowOf[K]>): Promise<boolean> => {
    await qc.cancelQueries({queryKey:key});
    edit((d) => ({ ...d, [kind]: (d[kind] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) }));
    const r = await runOrQueue("school.patch", { kind, id, patch: p }, { area: "schedule", queuedResult: { ok: true } as { ok: boolean; error?: string | null; rows?: Record<string, unknown>[] } });
    if (!r.ok) { failed({ message: r.error ?? "Não foi possível salvar." }); return false; }
    const db = await import("@/lib/local-db");
    if (r.rows?.length) {
      await db.upsertRows(TABLES[kind], r.rows, { advanceCursor: false });
      edit((d) => ({ ...d, [kind]: (d[kind] as { id: string }[]).map((x) => r.rows?.find((v) => v["id"] === x.id) ?? x) }));
    } else if (r.queued) {
      const cur = (await db.getRow<Record<string, unknown>>(TABLES[kind], id)) ?? { id };
      await db.upsertRows(TABLES[kind], [{ ...cur, ...p, id, updated_at: new Date().toISOString() }], { dirty: true });
      await qc.cancelQueries({queryKey:key});
      edit(d=>({...d,[kind]:(d[kind] as {id:string}[]).map(x=>x.id===id?{...x,...p}:x)}));
    }
    return true;
  }, [edit, failed, qc, key]);

  const reorder = useCallback(async (taskId: string, ids: string[]): Promise<boolean> => {
    await qc.cancelQueries({queryKey:key});
    const before = (qc.getQueryData<SchoolData>(key) ?? EMPTY).participants.filter(p=>p.task_id===taskId);
    const rows=ids.flatMap((id,i)=>{const p=before.find(x=>x.id===id);return p?[{...p,sort_order:i}]:[];});
    if(rows.length!==before.length || new Set(ids).size!==ids.length) return false;
    edit(d=>({...d,participants:d.participants.map(p=>rows.find(r=>r.id===p.id)??p)}));
    try {
      const r=await runOrQueue("school.reorder",{task_id:taskId,ids},{area:"schedule",queuedResult:{ok:true} as {ok:boolean;error?:string;rows?:ParticipantRow[]}});
      if(!r.ok) {edit(d=>({...d,participants:d.participants.map(p=>before.find(r=>r.id===p.id)??p)}));failed({message:r.error??"Não foi possível salvar."});return false;}
      const saved=r.rows??rows;
      await import("@/lib/local-db").then(db=>db.upsertRows(TABLES.participants,saved,{...(r.queued?{dirty:true}:{}),advanceCursor:false}));
      edit(d=>({...d,participants:d.participants.map(p=>saved.find(r=>r.id===p.id)??p)}));
      return true;
    } catch(err) {edit(d=>({...d,participants:d.participants.map(p=>before.find(r=>r.id===p.id)??p)}));failed({message:err instanceof Error?err.message:String(err)});return false;}
  },[qc,key,edit,failed]);

  const insert = useCallback(async <K extends Kind>(kind: K, rows: RowOf[K][]): Promise<boolean> => {
    if (!rows.length) return true;
    await qc.cancelQueries({queryKey:key});
    edit((d) => ({ ...d, [kind]: [...(d[kind] as {id:string}[]).filter(x=>!rows.some(r=>r.id===x.id)), ...rows] }));
    for (let i = 0; i < rows.length; i += 50) {
      const chunk = rows.slice(i, i + 50) as unknown as Record<string, unknown>[];
      const r = await runOrQueue("school.insert", { kind, rows: chunk }, { area: "schedule", queuedResult: { ok: true } as { ok: boolean; error?: string | null; rows?: Record<string, unknown>[] } });
      if (!r.ok) { failed({ message: r.error ?? "Não foi possível salvar." }); return false; }
      await import("@/lib/local-db").then((m) => m.upsertRows(TABLES[kind], r.rows ?? chunk, { ...(r.queued ? { dirty: true } : {}), advanceCursor: false }));
      await qc.cancelQueries({queryKey:key});
      const saved=r.rows??chunk;
      edit(d=>({...d,[kind]:[...(d[kind] as {id:string}[]).filter(x=>!saved.some(row=>row["id"]===x.id)),...saved]}));
    }
    return true;
  }, [edit, failed, qc, key]);

  /** Apaga e tira da tela (e do aparelho) o que depende da linha; no servidor sai em cascata. */
  const remove = useCallback(async (kind: Kind, id: string): Promise<boolean> => {
    const d = qc.getQueryData<SchoolData>(key) ?? EMPTY;
    const drop: Record<Kind, Set<string>> = { schools: new Set(), classes: new Set(), students: new Set(), tasks: new Set(), participants: new Set() };
    drop[kind].add(id);
    for (const x of d.classes) if (drop.schools.has(x.school_id)) drop.classes.add(x.id);
    for (const x of d.students) if (drop.schools.has(x.school_id)) drop.students.add(x.id);
    for (const x of d.tasks) if (drop.classes.has(x.class_id)) drop.tasks.add(x.id);
    for (const x of d.participants) if (drop.tasks.has(x.task_id)) drop.participants.add(x.id);
    edit((cur) => ({
      schools: cur.schools.filter((x) => !drop.schools.has(x.id)), classes: cur.classes.filter((x) => !drop.classes.has(x.id)),
      students: cur.students.filter((x) => !drop.students.has(x.id)).map((x) => (x.class_id && drop.classes.has(x.class_id) ? { ...x, class_id: null } : x)),
      tasks: cur.tasks.filter((x) => !drop.tasks.has(x.id)), participants: cur.participants.filter((x) => !drop.participants.has(x.id)).map((x) => (x.student_id && drop.students.has(x.student_id) ? { ...x, student_id: null } : x)),
    }));
    const r = await runOrQueue("school.delete", { kind, id }, { area: "schedule", queuedResult: { ok: true } as { ok: boolean; error?: string | null } });
    if (!r.ok) { failed({ message: r.error ?? "Não foi possível apagar." }); return false; }
    try {
      const { markDeleted } = await import("@/lib/local-db");
      for (const k of Object.keys(TABLES) as Kind[]) if (drop[k].size) await markDeleted(TABLES[k], [...drop[k]]);
    } catch (err) { console.error("[Escola] cópia local:", err); }
    return true;
  }, [qc, key, edit, failed]);

  const classAttempts=useRef(new Map<string,ClassRow>());
  const taskAttempts=useRef(new Map<string,TaskRow[]>());
  const stamp = () => { const now = new Date().toISOString(); return { created_at: now, updated_at: now }; };

  const addClass = useCallback(async (school: SchoolRow, opts?: { start?: string | null; location?: string | null }): Promise<string | null> => {
    if (!uid) return null;
    const d = qc.getQueryData<SchoolData>(key) ?? EMPTY;
    const list = d.classes.filter((c) => c.school_id === school.id).sort((a, b) => a.sort_order - b.sort_order);
    const prev = list[list.length - 1] ?? null;
    const start = opts?.start || null, from = classFromPrevious(prev);
    const cls: ClassRow = classAttempts.current.get(school.id) ?? {
      id: crypto.randomUUID(), school_id: school.id, superintendent_id: uid, name: `Turma ${(prev?.sort_order ?? 0) + 1}`, sort_order: (prev?.sort_order ?? 0) + 1,
      start_date: start, end_date: start ? schoolEnd(start) : null, ...from, location: opts?.location ?? from.location,
      book_date: start ? bookDate(start) : null, code: newCode(), ...emptyRehearsal(), ...stamp(),
    };
    classAttempts.current.set(school.id,cls);
    if (!(await insert("classes", [cls]))) return null;
    // As 18 designações: textos da turma anterior (com as suas edições) ou os modelos prontos.
    const old = prev ? d.tasks.filter((x) => x.class_id === prev.id) : [];
    const models: TaskModel[] = old.length ? old.map(({ number, weekday, unit, title, duration, scene, instructions, notes }) => ({ number, weekday, unit, title, duration, scene, instructions, notes }))
      : (await import("@/lib/pioneer-school/session-models.json")).default;
    const taskRows=taskAttempts.current.get(cls.id) ?? models.map((m) => ({ ...m, id: crypto.randomUUID(), school_id: school.id, class_id: cls.id, superintendent_id: uid, ...stamp() }));
    taskAttempts.current.set(cls.id,taskRows);
    if (!(await insert("tasks",taskRows))) return null;
    taskAttempts.current.delete(cls.id);
    classAttempts.current.delete(school.id);
    return cls.id;
  }, [uid, qc, key, insert]);

  const createSchool = useCallback(async (f: { id?:string; name: string; start: string; location: string; link_mode: string }): Promise<string | null> => {
    if (!uid) return null;
    const school: SchoolRow = {
      id: f.id ?? crypto.randomUUID(), superintendent_id: uid, circuit_id: null, ...circuitForInsert(), name: f.name.trim().slice(0, 200), link_mode: f.link_mode,
      elderly_age: 65, letter_template_id: null, ...stamp(),
    };
    if (!(await insert("schools", [school]))) return null;
    if (!(await addClass(school, { start: f.start || null, location: f.location.trim() || null }))) return null;
    return school.id;
  }, [uid, insert, addClass]);

  const addStudents = useCallback(async (schoolId: string, items: { draft: DraftStudent; classId: string | null; notes?: string | null }[]): Promise<boolean> => {
    if (!uid) return false;
    return insert("students", items.map(({ draft, classId, notes }) => ({
      ...draft, id: crypto.randomUUID(), school_id: schoolId, class_id: classId, superintendent_id: uid, family_id: null, notes: notes ?? null, code: newCode(), pin_hash: null,
      invite_sent: false, invite_stale: false, status: "pending", responded_at: null, decline_reason: null, no_phone: false, book_format: null, lodging: false, nickname: null, ...stamp(),
    })));
  }, [uid, insert]);

  const applyImport = useCallback(async (schoolId: string, items: { m: StudentMatch; classId: string | null }[]): Promise<{ added: number; updated: number } | null> => {
    const fresh = items.filter((x) => x.m.kind === "new"), upd = items.filter((x) => x.m.kind === "update");
    if (!(await addStudents(schoolId, fresh.map((x) => ({ draft: x.m.draft, classId: x.classId }))))) return null;
    for (const { m } of upd) if (m.current && !(await patch("students", m.current.id, m.patch))) return null;
    return { added: fresh.length, updated: upd.length };
  }, [addStudents, patch]);

  const moveStudents = useCallback(async (list: StudentRow[], classId: string | null) => {
    for (const s of list) { const p = movePatch(s, classId); if (Object.keys(p).length && !(await patch("students", s.id, p))) return false; }
    return true;
  }, [patch]);

  const applyTasks = useCallback(async (cls: ClassRow, changes: TaskChange[]) => {
    if (!uid) return false;
    for (const c of changes) {
      if (!c.current || !c.fields.length) continue;
      const p: Record<string, unknown> = {};
      for (const f of c.fields) p[f] = c.model[f as keyof TaskModel];
      if (!(await patch("tasks", c.current.id, p as Partial<TaskRow>))) return false;
    }
    return insert("tasks", changes.filter((c) => !c.current).map((c) => ({ ...c.model, id: crypto.randomUUID(), school_id: cls.school_id, class_id: cls.id, superintendent_id: uid, ...stamp() })));
  }, [uid, patch, insert]);

  const addParticipant = useCallback(async (task: TaskRow, p: Pick<ParticipantRow, "name" | "congregation" | "phone" | "role" | "role_other" | "student_id">) => {
    if (!uid) return false;
    const n = (qc.getQueryData<SchoolData>(key) ?? EMPTY).participants.filter((x) => x.task_id === task.id);
    return insert("participants", [{
      ...p, id: crypto.randomUUID(), school_id: task.school_id, class_id: task.class_id, task_id: task.id, superintendent_id: uid, sort_order: Math.max(0, ...n.map((x) => x.sort_order)) + 1,
      code: newCode(), pin_hash: null, invite_sent: false, status: "pending", responded_at: null, decline_reason: null, ...stamp(),
    }]);
  }, [uid, qc, key, insert]);

  /** PIN de 6 números, único na escola. Só o código embaralhado vai para a nuvem; o número fica neste aparelho. */
  const setPin = useCallback(async (kind: "students" | "participants", row: { id: string; school_id: string }, wanted?: string): Promise<string | null> => {
    const d = qc.getQueryData<SchoolData>(key) ?? EMPTY;
    const used = new Set([...d.students, ...d.participants].filter((x) => x.school_id === row.school_id && x.id !== row.id).map((x) => x.pin_hash));
    for (let i = 0; i < 6; i++) {
      const pin = wanted ?? generatePin(6, () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32);
      const hash = await hashPin(pin, row.school_id);
      if (used.has(hash)) { if (wanted) { toast.error(t("pioneerSchool.pinUsed")); return null; } continue; }
      if (!(await patch(kind, row.id, { pin_hash: hash }))) return null;
      writePin(row.id, pin);
      return pin;
    }
    return null;
  }, [qc, key, patch, t]);
  /** O PIN deste aparelho. Se foi criado em outro, pergunta antes de trocar: o anterior deixaria de funcionar. */
  const ensurePin = useCallback(async (school: SchoolRow, kind: "students" | "participants", row: StudentRow | ParticipantRow, replaceUnknown?: boolean): Promise<string | null> => {
    if (school.link_mode !== "pin") return null;
    const kept = row.pin_hash ? readSchoolPin(row.id) : null;
    if (kept && (await hashPin(kept, row.school_id)) === row.pin_hash) return kept;
    if (row.pin_hash && !replaceUnknown && !(await appConfirm(t("pioneerSchool.pinOtherDevice")))) return null;
    return setPin(kind, row);
  }, [setPin, t]);

  const data = q.data ?? EMPTY;
  return {
    uid, data: { ...data, schools: keepActiveRows(data.schools) }, loading: q.isPending && !!uid, error: q.isError,
    patch, reorder, insert, remove, addClass, createSchool, addStudents, applyImport, moveStudents, applyTasks, addParticipant, setPin, ensurePin,
  };
}
export type SchoolStore = ReturnType<typeof usePioneerSchools>;
