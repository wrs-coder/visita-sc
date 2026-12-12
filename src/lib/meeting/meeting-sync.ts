// Sincronização das reuniões (tabela meeting_programs, só do dono). O aparelho grava primeiro
// (meeting-store.ts); aqui ficam a fila pendente (alteradas/removidas), o envio e a junção com
// a nuvem. Vence o updatedAt mais recente; reunião vencida (terça seguinte) nunca sobe nem volta.
// Nenhuma consulta periódica: só ao abrir "Reuniões", depois de uma mudança ou quando o sininho toca.
import { isExpiredMeeting, loadPrograms, localToday, sanitizeProgram, savePrograms, sortPrograms, type MeetingProgram } from "./meeting-store";

const TABLE = "meeting_programs";
export const MEETING_SYNC_EVENT = "visita-sc:meetings-synced";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pendingKey = (u: string) => `meeting.sync.pending.${u}`;
const migratedKey = (u: string) => `meeting.sync.migrated.${u}`;

export interface MeetingPending { dirty: string[]; removed: string[] }
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function loadMeetingPending(u: string): MeetingPending {
  try { const o = JSON.parse(localStorage.getItem(pendingKey(u)) ?? "null"); return { dirty: strs(o?.dirty), removed: strs(o?.removed) }; } catch { return { dirty: [], removed: [] }; }
}
function savePending(u: string, p: MeetingPending) {
  try {
    if (!p.dirty.length && !p.removed.length) localStorage.removeItem(pendingKey(u));
    else localStorage.setItem(pendingKey(u), JSON.stringify(p));
  } catch { /* cheio */ }
}
const isMigrated = (u: string) => { try { return localStorage.getItem(migratedKey(u)) === "1"; } catch { return false; } };

const stamp = (iso: string) => { const n = Date.parse(iso); return Number.isFinite(n) ? n : 0; };

/** Compara a lista antes/depois de uma mudança na tela e devolve a fila nova (pura). */
export function nextPending(old: MeetingPending, prev: MeetingProgram[], next: MeetingProgram[]): MeetingPending {
  const dirty = new Set(old.dirty), removed = new Set(old.removed);
  const before = new Map(prev.map((p) => [p.id, JSON.stringify(p)]));
  for (const p of next) {
    removed.delete(p.id);
    if (before.get(p.id) !== JSON.stringify(p)) dirty.add(p.id);
  }
  const now = new Set(next.map((p) => p.id));
  for (const p of prev) if (!now.has(p.id)) { dirty.delete(p.id); removed.add(p.id); }
  return { dirty: [...dirty], removed: [...removed] };
}

/** Chamado pela tela a cada mudança: marca o que precisa subir. */
export function recordMeetingChange(u: string, prev: MeetingProgram[], next: MeetingProgram[]): void {
  savePending(u, nextPending(loadMeetingPending(u), prev, next));
}

export interface MergeResult { list: MeetingProgram[]; upload: MeetingProgram[]; remove: string[] }

/**
 * Junta nuvem e aparelho (pura).
 * - Reunião vencida não entra na lista nem sobe.
 * - Removida no aparelho (pendente) sai da lista e é apagada na nuvem.
 * - Alterada no aparelho (pendente) vence se for mais recente; senão vale a nuvem.
 * - Só no aparelho e sem pendência = apagada em outro aparelho: sai.
 * - Primeira vez (`migrated` falso): tudo que só existe no aparelho sobe; mesma semana já na nuvem
 *   não duplica (fica a mais recente, com o id da nuvem).
 */
export function mergeMeetings(cloud: MeetingProgram[], local: MeetingProgram[], pending: MeetingPending, today: string, migrated: boolean): MergeResult {
  const dirty = new Set(pending.dirty), removed = new Set(pending.removed);
  const alive = (p: MeetingProgram) => !isExpiredMeeting(p, today);
  const byId = new Map(local.map((p) => [p.id, p]));
  const list: MeetingProgram[] = [], upload: MeetingProgram[] = [];
  const used = new Set<string>();
  const cloudAlive = cloud.filter((c) => alive(c));
  for (const c of cloudAlive) {
    if (removed.has(c.id)) continue;
    const l = byId.get(c.id);
    if (l) used.add(l.id);
    if (l && dirty.has(l.id) && stamp(l.updatedAt) > stamp(c.updatedAt) && alive(l)) { list.push(l); upload.push(l); } else list.push(c);
  }
  const cloudMondays = new Map<string, MeetingProgram[]>();
  for (const c of list) cloudMondays.set(c.monday, [...(cloudMondays.get(c.monday) ?? []), c]);
  const localPerMonday = new Map<string, number>();
  for (const l of local) localPerMonday.set(l.monday, (localPerMonday.get(l.monday) ?? 0) + 1);
  for (const l of local) {
    if (used.has(l.id) || removed.has(l.id) || !alive(l) || !UUID.test(l.id)) { if (!UUID.test(l.id) && alive(l) && !used.has(l.id)) list.push(l); continue; }
    if (cloud.some((c) => c.id === l.id)) { if (dirty.has(l.id)) { list.push(l); upload.push(l); } continue; } // na nuvem está vencida; no aparelho a data mudou
    if (!migrated) {
      const twins = cloudMondays.get(l.monday) ?? [];
      if (twins.length === 1 && localPerMonday.get(l.monday) === 1) {
        const c = twins[0]!;
        if (stamp(l.updatedAt) > stamp(c.updatedAt)) { const m = { ...l, id: c.id }; list[list.indexOf(c)] = m; upload.push(m); }
        continue;
      }
      list.push(l); upload.push(l);
    } else if (dirty.has(l.id)) { list.push(l); upload.push(l); }
  }
  return { list: sortPrograms(list), upload, remove: [...removed].filter((id) => UUID.test(id)) };
}

type Row = { id: string; monday: string; meeting_date: string; start_time: string; title: string; parts: unknown; client_updated_at: string };
export const rowToProgram = (r: Row): MeetingProgram | null =>
  sanitizeProgram({ id: r.id, monday: r.monday, date: r.meeting_date, start: r.start_time, title: r.title, parts: r.parts, updatedAt: new Date(stamp(r.client_updated_at)).toISOString() });
const toRow = (u: string, p: MeetingProgram) => ({
  id: p.id, superintendent_id: u, monday: p.monday, meeting_date: p.date, start_time: p.start, title: p.title,
  parts: p.parts as unknown as never, client_updated_at: new Date(stamp(p.updatedAt) || Date.now()).toISOString(),
});

export type MeetingSyncState = "synced" | "pending";
let running: Promise<MeetingSyncState> | null = null;
let lastUploadAt = 0;

function canNetwork(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine !== false;
}

async function doSync(u: string): Promise<MeetingSyncState> {
  const fail = (): MeetingSyncState => (hasMeetingPending(u) || !isMigrated(u) ? "pending" : "synced");
  if (!canNetwork()) return fail();
  try {
    const [{ supabase }, { withNetworkWindow }, { markTableStale }, { isOfflineMode }] = await Promise.all([
      import("@/integrations/supabase/client"), import("@/lib/net-policy"), import("@/lib/response-cache"), import("@/lib/connection-mode"),
    ]);
    if (isOfflineMode()) return fail();
    const before = loadPrograms(u);
    const pending = loadMeetingPending(u);
    const r = await withNetworkWindow(async () => supabase.from(TABLE).select("id,monday,meeting_date,start_time,title,parts,client_updated_at").eq("superintendent_id", u));
    markTableStale(TABLE);
    if (r.error) return fail();
    const cloud = (r.data ?? []).map((x) => rowToProgram(x as Row)).filter((p): p is MeetingProgram => !!p);
    const m = mergeMeetings(cloud, before, pending, localToday(), isMigrated(u));
    if (m.upload.length) {
      const up = await withNetworkWindow(async () => supabase.from(TABLE).upsert(m.upload.map((p) => toRow(u, p))));
      if (up.error) return fail();
      lastUploadAt = Date.now();
    }
    if (m.remove.length) {
      const del = await withNetworkWindow(async () => supabase.from(TABLE).delete().in("id", m.remove));
      if (del.error) return fail();
      lastUploadAt = Date.now();
    }
    markTableStale(TABLE);
    // O usuário pode ter mexido durante o envio: o que mudou no aparelho nesse meio tempo fica como está.
    const snap = new Map(before.map((p) => [p.id, JSON.stringify(p)]));
    const nowLocal = loadPrograms(u);
    const nowPending = loadMeetingPending(u);
    const touched = nowLocal.filter((p) => snap.get(p.id) !== JSON.stringify(p));
    const touchedIds = new Set(touched.map((p) => p.id));
    const goneNow = new Set(before.filter((p) => !nowLocal.some((n) => n.id === p.id)).map((p) => p.id));
    const final = sortPrograms([...m.list.filter((p) => !touchedIds.has(p.id) && !goneNow.has(p.id)), ...touched]);
    savePrograms(u, final);
    savePending(u, {
      dirty: nowPending.dirty.filter((id) => touchedIds.has(id)),
      removed: nowPending.removed.filter((id) => !m.remove.includes(id) && UUID.test(id)),
    });
    try { localStorage.setItem(migratedKey(u), "1"); } catch { /* */ }
    if (JSON.stringify(final) !== JSON.stringify(nowLocal)) window.dispatchEvent(new CustomEvent(MEETING_SYNC_EVENT, { detail: { userId: u } }));
    return hasMeetingPending(u) ? "pending" : "synced";
  } catch { return fail(); }
}

export const hasMeetingPending = (u: string) => { const p = loadMeetingPending(u); return p.dirty.length > 0 || p.removed.length > 0; };

/** Envia pendências e recebe a lista da nuvem. Nunca lança; sem rede devolve "pending" ou "synced" conforme a fila. */
export function syncMeetings(u: string): Promise<MeetingSyncState> {
  if (typeof window === "undefined") return Promise.resolve("synced");
  if (!running) running = doSync(u).finally(() => { running = null; });
  return running;
}

let timer: number | undefined;
/** Depois de uma mudança na tela: envia em seguida, sem prender a digitação. */
export function scheduleMeetingSync(u: string, onDone?: (s: MeetingSyncState) => void, delay = 1500): void {
  if (typeof window === "undefined") return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { void syncMeetings(u).then((s) => onDone?.(s)); }, delay);
}

/** Liga o envio de pendências (ao abrir e quando a internet volta) e a escuta do sininho. Nada periódico. */
export function startMeetingAutoSync(u: string): () => void {
  if (typeof window === "undefined") return () => {};
  const flush = () => { if (hasMeetingPending(u)) void syncMeetings(u); };
  const onRing = (e: Event) => {
    const d = (e as CustomEvent<{ tables?: string[]; live?: boolean }>).detail;
    if (!d?.tables?.includes(TABLE)) return;
    if (d.live && Date.now() - lastUploadAt < 6000) return; // eco do próprio envio
    void syncMeetings(u);
  };
  flush();
  window.addEventListener("online", flush);
  window.addEventListener("visita-sc:screen-synced", onRing);
  return () => { window.removeEventListener("online", flush); window.removeEventListener("visita-sc:screen-synced", onRing); window.clearTimeout(timer); };
}

/** Reuniões ainda não confirmadas na nuvem (para o selo "Guardada neste aparelho"). */
export function pendingMeetingIds(u: string, list: MeetingProgram[]): Set<string> {
  if (!isMigrated(u)) return new Set(list.map((p) => p.id));
  return new Set(loadMeetingPending(u).dirty);
}
