// Dados da Escola de Pioneiros: lê do aparelho primeiro, grava na hora na tela e envia (ou põe na fila) em seguida.
import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { circuitForInsert, keepActiveRows } from "@/lib/circuits";
import { describeError } from "@/lib/error-messages";
import { appConfirm } from "@/components/ui/app-dialogs";
import { offlineInsert, offlineUpdate } from "@/lib/offline-supabase";
import { localDelete } from "@/lib/local-write";
import { generatePin, hashPin } from "@/lib/big-events/invite";
import {
  bookDate, classFromPrevious, movePatch, newCode, schoolEnd,
  type ClassRow, type ParticipantRow, type SchoolData, type SchoolRow, type StudentRow, type TaskRow,
} from "@/lib/pioneer-school/model";
import type { DraftStudent, StudentMatch } from "@/lib/pioneer-school/student-import";
import type { TaskChange, TaskModel } from "@/lib/pioneer-school/session-import";

const TABLES = { schools: "pioneer_schools", classes: "pioneer_school_classes", students: "pioneer_school_students", tasks: "pioneer_school_tasks", participants: "pioneer_school_participants" } as const;
type Kind = keyof typeof TABLES;
type RowOf = { schools: SchoolRow; classes: ClassRow; students: StudentRow; tasks: TaskRow; participants: ParticipantRow };
const EMPTY: SchoolData = { schools: [], classes: [], students: [], tasks: [], participants: [] };

const pinKey = (id: string) => `pioneerSchool.pin.${id}`;
export const readSchoolPin = (id: string) => { try { return localStorage.getItem(pinKey(id)); } catch (err) { console.error("[Escola] PIN guardado:", err); return null; } };
const writePin = (id: string, pin: string) => { try { localStorage.setItem(pinKey(id), pin); } catch (err) { console.error("[Escola] gravação do PIN:", err); } };

async function loadAll(): Promise<SchoolData> {
  const [s, c, st, t, p] = await Promise.all([
    supabase.from("pioneer_schools").select("*").order("created_at"),
    supabase.from("pioneer_school_classes").select("*").order("sort_order"),
    supabase.from("pioneer_school_students").select("*").order("full_name").limit(1000),
    supabase.from("pioneer_school_tasks").select("*").order("number").limit(1000),
    supabase.from("pioneer_school_participants").select("*").order("sort_order").limit(1000),
  ]);
  const err = s.error ?? c.error ?? st.error ?? t.error ?? p.error;
  if (err) throw err;
  return { schools: s.data ?? [], classes: c.data ?? [], students: st.data ?? [], tasks: t.data ?? [], participants: p.data ?? [] };
}

export function usePioneerSchools() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const uid = user?.id ?? null;
  const key = useMemo(() => ["pioneer-schools", uid] as const, [uid]);
  const q = useQuery({ queryKey: key, enabled: !!uid, queryFn: loadAll });
  // As respostas chegam pelo link, fora deste aparelho: ao abrir, confere na nuvem com limite de tempo.
  useQuery({
    queryKey: ["pioneer-schools-sync", uid], enabled: !!uid, staleTime: 0, refetchOnMount: "always", retry: false,
    queryFn: async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return 0;
      const { syncTables, supabasePull, supabaseTombstones } = await import("@/lib/local-sync");
      const r = await Promise.race([syncTables({ tables: Object.values(TABLES), pull: supabasePull, tombstones: supabaseTombstones }), new Promise<null>((res) => setTimeout(() => res(null), 8000))]);
      if (r?.every((x) => x.ok)) await qc.invalidateQueries({ queryKey: key });
      return Date.now();
    },
  });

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
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: TABLES.students }, on("students"))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: TABLES.participants }, on("participants"))
      .subscribe();
    const synced = () => void qc.invalidateQueries({ queryKey: key });
    window.addEventListener("visita-sc:screen-synced", synced);
    return () => { void supabase.removeChannel(ch); window.removeEventListener("visita-sc:screen-synced", synced); };
  }, [uid, edit, qc, key]);

  const patch = useCallback(async <K extends Kind>(kind: K, id: string, p: Partial<RowOf[K]>): Promise<boolean> => {
    edit((d) => ({ ...d, [kind]: (d[kind] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) }));
    const { error, queued } = await offlineUpdate(TABLES[kind], p as Record<string, unknown>, { id });
    if (error) { failed(error); return false; }
    // Com a nuvem, a cópia do aparelho já recebe a linha gravada; sem ela, a edição fica marcada como pendente.
    if (queued) await import("@/lib/local-db").then(async (m) => {
      const cur = (await m.getRow<Record<string, unknown>>(TABLES[kind], id)) ?? { id };
      await m.upsertRows(TABLES[kind], [{ ...cur, ...p, id, updated_at: new Date().toISOString() }], { dirty: true });
    }).catch((err) => console.error("[Escola] cópia local:", err));
    return true;
  }, [edit, failed]);

  const insert = useCallback(async <K extends Kind>(kind: K, rows: RowOf[K][]): Promise<boolean> => {
    if (!rows.length) return true;
    edit((d) => ({ ...d, [kind]: [...(d[kind] as unknown[]), ...rows] }));
    for (let i = 0; i < rows.length; i += 50) {
      const chunk = rows.slice(i, i + 50) as unknown as Record<string, unknown>[];
      const { error, queued } = await offlineInsert(TABLES[kind], chunk);
      if (error) { failed(error); return false; }
      if (queued) await import("@/lib/local-db").then((m) => m.upsertRows(TABLES[kind], chunk as never, { dirty: true })).catch((err) => console.error("[Escola] cópia local:", err));
    }
    return true;
  }, [edit, failed]);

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
    const { error } = await localDelete(TABLES[kind], { id });
    if (error) { failed(error); return false; }
    try {
      const { markDeleted } = await import("@/lib/local-db");
      for (const k of Object.keys(TABLES) as Kind[]) if (drop[k].size) await markDeleted(TABLES[k], [...drop[k]]);
    } catch (err) { console.error("[Escola] cópia local:", err); }
    return true;
  }, [qc, key, edit, failed]);

  const stamp = () => { const now = new Date().toISOString(); return { created_at: now, updated_at: now }; };

  const addClass = useCallback(async (school: SchoolRow, opts?: { start?: string | null; location?: string | null }): Promise<string | null> => {
    if (!uid) return null;
    const d = qc.getQueryData<SchoolData>(key) ?? EMPTY;
    const list = d.classes.filter((c) => c.school_id === school.id).sort((a, b) => a.sort_order - b.sort_order);
    const prev = list[list.length - 1] ?? null;
    const start = opts?.start || null, from = classFromPrevious(prev);
    const cls: ClassRow = {
      id: crypto.randomUUID(), school_id: school.id, superintendent_id: uid, name: `Turma ${(prev?.sort_order ?? 0) + 1}`, sort_order: (prev?.sort_order ?? 0) + 1,
      start_date: start, end_date: start ? schoolEnd(start) : null, ...from, location: opts?.location ?? from.location,
      book_date: start ? bookDate(start) : null, code: newCode(), ...stamp(),
    };
    if (!(await insert("classes", [cls]))) return null;
    // As 18 designações: textos da turma anterior (com as suas edições) ou os modelos prontos.
    const old = prev ? d.tasks.filter((x) => x.class_id === prev.id) : [];
    const models: TaskModel[] = old.length ? old.map(({ number, weekday, unit, title, duration, scene, instructions, notes }) => ({ number, weekday, unit, title, duration, scene, instructions, notes }))
      : (await import("@/lib/pioneer-school/session-models.json")).default;
    await insert("tasks", models.map((m) => ({ ...m, id: crypto.randomUUID(), school_id: school.id, class_id: cls.id, superintendent_id: uid, ...stamp() })));
    return cls.id;
  }, [uid, qc, key, insert]);

  const createSchool = useCallback(async (f: { name: string; start: string; location: string; link_mode: string }): Promise<string | null> => {
    if (!uid) return null;
    const school: SchoolRow = {
      id: crypto.randomUUID(), superintendent_id: uid, circuit_id: null, ...circuitForInsert(), name: f.name.trim().slice(0, 200), link_mode: f.link_mode,
      elderly_age: 65, letter_template_id: null, ...stamp(),
    };
    if (!(await insert("schools", [school]))) return null;
    await addClass(school, { start: f.start || null, location: f.location.trim() || null });
    return school.id;
  }, [uid, insert, addClass]);

  const addStudents = useCallback(async (schoolId: string, items: { draft: DraftStudent; classId: string | null }[]): Promise<boolean> => {
    if (!uid) return false;
    return insert("students", items.map(({ draft, classId }) => ({
      ...draft, id: crypto.randomUUID(), school_id: schoolId, class_id: classId, superintendent_id: uid, family_id: null, notes: null, code: newCode(), pin_hash: null,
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
    patch, insert, remove, addClass, createSchool, addStudents, applyImport, moveStudents, applyTasks, addParticipant, setPin, ensurePin,
  };
}
export type SchoolStore = ReturnType<typeof usePioneerSchools>;
