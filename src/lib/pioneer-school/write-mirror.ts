// Após enviar uma ação da escola, atualiza a cópia sem apagar cache de leitura offline.
import type { SchoolKind } from "./write-schema";
const TABLES = { schools: "pioneer_schools", classes: "pioneer_school_classes", students: "pioneer_school_students", tasks: "pioneer_school_tasks", participants: "pioneer_school_participants" } as const;
export async function mirrorSchoolResult(kind: SchoolKind, rows: Record<string, unknown>[], deleted?: string) {
  try {
    const db = await import("@/lib/local-db");
    if (deleted) await db.markDeleted(TABLES[kind], [deleted]);
    else if (rows.length) { await db.upsertRows(TABLES[kind], rows, { advanceCursor: false }); await db.clearDirty(TABLES[kind], rows.map((r) => String(r["id"]))); }
    (await import("@/lib/response-cache")).markTableStale(TABLES[kind]);
  } catch (err) { console.error("[Escola] cópia após envio:", err); }
}
