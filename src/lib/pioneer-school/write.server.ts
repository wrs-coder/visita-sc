// O servidor verifica o superintendente e os donos dos pais antes de escrever. A repetição da fila nunca duplica nem sobrescreve respostas.
import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import type { SchoolKind } from "./write-schema";
import type { SchoolRow, ClassRow, StudentRow, TaskRow, ParticipantRow } from "./model";
type SavedRow = SchoolRow | ClassRow | StudentRow | TaskRow | ParticipantRow;
const TABLE = { schools: "pioneer_schools", classes: "pioneer_school_classes", students: "pioneer_school_students", tasks: "pioneer_school_tasks", participants: "pioneer_school_participants" } as const;
function check<T>(r: { data: T; error: { message: string } | null }): T { if (r.error) { console.error("[Escola] gravação:", r.error.message); throw new Error(r.error.message); } return r.data; }
const denied = () => ({ ok: false, error: "Sem acesso a esta escola." });
async function hasSchool(uid: string, id: string) { return !!check(await db.from("pioneer_schools").select("id").eq("id", id).eq("superintendent_id", uid).maybeSingle()); }
async function hasRow(uid: string, kind: SchoolKind, id: string) { return !!check(await db.from(TABLE[kind]).select("id").eq("id", id).eq("superintendent_id", uid).maybeSingle()); }

export async function writeRows(uid: string, kind: SchoolKind, input: Array<Record<string, unknown>>) {
  const tombstones = check(await db.from("sync_tombstones").select("row_id").eq("table_name", TABLE[kind]).in("row_id", input.map((r) => String(r["id"]))));
  if (tombstones?.length) return { ok: false, error: "Este registro já foi apagado. Crie uma nova escola ou turma." };
  const rows = input.map((r) => ({ ...r, superintendent_id: uid }));
  const schoolIds = [...new Set(rows.map((r) => String((r as Record<string, unknown>)["school_id"] ?? "")))].filter(Boolean);
  for (const id of schoolIds) if (!(await hasSchool(uid, id))) return denied();
  for (const row of rows) {
    const r = row as Record<string, unknown>;
    if (kind === "schools" && r["circuit_id"]) {
      const circuit = check(await db.from("circuits").select("id").eq("id", String(r["circuit_id"])).eq("superintendent_id", uid).maybeSingle());
      if (!circuit) return denied();
    }
    if (!(await validParents(uid, r))) return denied();
  }
  const ids = rows.map((r) => String((r as Record<string, unknown>)["id"]));
  const present = check(await db.from(TABLE[kind]).select("id,superintendent_id").in("id", ids)) ?? [];
  if (present.some((r) => r.superintendent_id !== uid)) return denied();
  // Já inserida por um envio anterior: não muda nada (alguém pode ter respondido).
  const existing = new Set(present.map((r) => r.id));
  const newRows = rows.filter((r) => !existing.has(String((r as Record<string, unknown>)["id"])));
  if (newRows.length) check(await db.from(TABLE[kind]).insert(newRows as never));
  const saved = check(await db.from(TABLE[kind]).select("*").in("id", ids).eq("superintendent_id", uid));
  return { ok: true, rows: saved as SavedRow[] };
}
export async function patchRow(uid: string, kind: SchoolKind, id: string, patch: Record<string, unknown>) {
  if (!(await hasRow(uid, kind, id))) return denied();
  const current = check(await db.from(TABLE[kind]).select("*").eq("id", id).eq("superintendent_id", uid).single());
  if (!(await validParents(uid, { ...current, ...patch }))) return denied();
  const saved = check(await db.from(TABLE[kind]).update(patch as never).eq("id", id).eq("superintendent_id", uid).select("*").single());
  return { ok: true, rows: [saved as SavedRow] };
}
export async function deleteRow(uid: string, kind: SchoolKind, id: string) {
  // Nunca alcança linhas de outra conta; uma linha já apagada é sucesso idempotente.
  check(await db.from(TABLE[kind]).delete().eq("id", id).eq("superintendent_id", uid));
  return { ok: true };
}

async function validParents(uid: string, r: Record<string, unknown>) {
  if (r["circuit_id"]) {
    const circuit = check(await db.from("circuits").select("id").eq("id", String(r["circuit_id"])).eq("superintendent_id", uid).maybeSingle());
    if (!circuit) return false;
  }
  for (const [field, table] of [["class_id", "pioneer_school_classes"], ["task_id", "pioneer_school_tasks"], ["student_id", "pioneer_school_students"]] as const) {
    if (!r[field]) continue;
    const parent = check(await db.from(table).select("*").eq("id", String(r[field])).eq("superintendent_id", uid).maybeSingle());
    if (!parent || parent.school_id !== r["school_id"]) return false;
    if (field === "task_id" && "class_id" in parent && parent.class_id !== r["class_id"]) return false;
  }
  return true;
}

export async function reorderParticipants(uid: string, taskId: string, ids: string[]) {
 const saved = check(await db.rpc("reorder_school_participants", {_owner:uid,_task:taskId,_ids:ids}));
 return {ok:true,rows:saved as ParticipantRow[]};
}
