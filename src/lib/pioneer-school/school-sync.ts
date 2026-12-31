import { syncTables, supabaseTombstones, type PullFn, type Row } from "@/lib/local-sync";
import { supabase } from "@/integrations/supabase/client";
import { isOfflineMode } from "@/lib/connection-mode";
export const SCHOOL_SYNC_TABLES = ["pioneer_schools", "pioneer_school_classes", "pioneer_school_students", "pioneer_school_tasks", "pioneer_school_participants"] as const;
/** Explicitly approved background refresh; the screen still opens from its local copy. */
export async function refreshSchoolCopy(uid: string) {
  if (typeof navigator === "undefined" || navigator.onLine === false || isOfflineMode()) return false;
  const pull: PullFn = async ({ table: name, since }) => {
    const table = SCHOOL_SYNC_TABLES.find(t => t === name);
    if (!table) throw new Error("Tabela fora da Escola");
    const rows: Row[] = [];
    for (let offset = 0; ; ) {
      let request = supabase.from(table).select("*").eq("superintendent_id", uid);
      if (since) request = request.gt("updated_at", since);
      const { data, error } = await request.order("updated_at").order("id").range(offset, offset + 249).abortSignal(AbortSignal.timeout(6000));
      if (error) throw error;
      if (!data?.length) break;
      rows.push(...data); offset += data.length;
    }
    return rows;
  };
  const results = await syncTables({ tables: [...SCHOOL_SYNC_TABLES], pull, tombstones: supabaseTombstones });
  return results.some(r => r.ok);
}
