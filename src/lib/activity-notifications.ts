import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { withNetworkWindow } from "@/lib/net-policy";
import { isOfflineMode } from "@/lib/connection-mode";
export const ACTIVITY_PREFS_EVENT = "visita-sc:activity-prefs";
export const activityKinds = ["confirmation", "access"] as const;
export type ActivityKind = typeof activityKinds[number];
export const activityPrefsSchema = z.object({
  confirmation: z.boolean().default(false), access: z.boolean().default(false),
  videos: z.boolean().default(true), tutorialSeen: z.string().default(""),
  confirmationSince: z.string().default(""), accessSince: z.string().default(""),
  confirmationCursor: z.number().nonnegative().default(0), accessCursor: z.number().nonnegative().default(0),
});
export type ActivityPrefs = z.infer<typeof activityPrefsSchema>;
export type ActivityRow = { id: number; kind: string; person_name: string; context_name: string; created_at: string; source_table: string };
export const defaultActivityPrefs = (): ActivityPrefs => activityPrefsSchema.parse({});
const key = (uid: string) => `visita-sc:activity-prefs:${uid}`;
export function readActivityPrefs(uid: string): ActivityPrefs {
  try { return activityPrefsSchema.parse(JSON.parse(localStorage.getItem(key(uid)) ?? "{}")); }
  catch (err) { console.warn("[Avisos] Preferências:", err); return defaultActivityPrefs(); }
}
export function saveActivityPrefs(uid: string, prefs: ActivityPrefs) {
  localStorage.setItem(key(uid), JSON.stringify(activityPrefsSchema.parse(prefs)));
  window.dispatchEvent(new Event(ACTIVITY_PREFS_EVENT));
}
/** Re-enabling starts now, rather than flooding the device with disabled-period alerts. */
export function toggleActivity(p: ActivityPrefs, kind: ActivityKind, on: boolean, now: string): ActivityPrefs {
  return { ...p, [kind]: on, ...(on ? { [`${kind}Since`]: now } : {}) };
}
export function unreadActivity(rows: ActivityRow[], prefs: ActivityPrefs, kind: ActivityKind): ActivityRow[] {
  if (!prefs[kind]) return [];
  return rows.filter(r => r.kind === kind && r.id > prefs[`${kind}Cursor`] && Date.parse(r.created_at) >= Date.parse(prefs[`${kind}Since`]));
}
export function advanceActivity(p: ActivityPrefs, rows: ActivityRow[], kind: ActivityKind): ActivityPrefs {
  return { ...p, [`${kind}Cursor`]: rows.reduce((cursor, row) => Math.max(cursor, row.id), p[`${kind}Cursor`]) };
}
/** Bounded pages, owner-scoped RLS and a network deadline. No polling or background push. */
export async function fetchActivity(uid: string, prefs: ActivityPrefs): Promise<ActivityRow[]> {
  if (navigator.onLine === false || isOfflineMode()) return [];
  const enabled = activityKinds.filter(k => prefs[k]);
  if (!enabled.length) return [];
  return withNetworkWindow(async () => {
    const rows: ActivityRow[] = [];
    for (const kind of enabled) {
      let cursor = prefs[`${kind}Cursor`];
      for (;;) {
        const { data, error } = await supabase.from("owner_activity_notifications")
          .select("id,kind,person_name,context_name,created_at,source_table")
          .eq("superintendent_id", uid).eq("kind", kind).gt("id", cursor)
          .gte("created_at", prefs[`${kind}Since`] || new Date().toISOString())
          .order("id").limit(100).abortSignal(AbortSignal.timeout(6000));
        if (error) throw error;
        if (!data?.length) break;
        rows.push(...data); cursor = Math.max(...data.map(r => r.id));
      }
    }
    return rows;
  });
}
