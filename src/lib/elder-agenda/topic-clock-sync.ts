// Relógio da Pauta ao vivo: o aparelho do superintendente envia um retrato pequeno (tópico atual e
// tempos decorridos) por um canal só de mensagens — nada é gravado no banco e nenhum texto da pauta
// passa por aqui. Os anciãos só recebem; cada aparelho segue contando sozinho se o sinal cair.
import { isOfflineMode } from "@/lib/connection-mode";
import { type FollowState, type TopicClock, type TopicPlan, emptyClock, usedOf } from "./topic-clock";

export interface ClockSnap {
  v: 1; /** Tópico atual. */ cur: string | null; run: boolean;
  /** Segundos usados por tópico, já com o trecho em andamento. */ used: Record<string, number>;
  /** Milissegundos desde o primeiro play (null = reunião não iniciada). */ meet: number | null;
  off: string[]; /** Minutos planejados por tópico. */ plan: Record<string, number>;
  /** "p" pausada, "e" encerrada (ausente = contando). */ st?: "p" | "e";
  /** Há quantos ms pausou/encerrou. */ ago?: number; /** Soma das pausas (ms). */ pm?: number;
}
const MAX_TOPICS = 60, MAX_ID = 80, MAX_SEC = 24 * 3600;
export const clockChannel = (visitId: string) => `agenda-clock:${visitId}`;
export const SNAP_BEAT_MS = 4000;

/** Retrato com tempos decorridos (não horários), para não depender do relógio de cada aparelho. */
export function buildSnap(c: TopicClock, list: TopicPlan[], now: number): ClockSnap {
  const ids = list.map((x) => x.id);
  const used: Record<string, number> = {}; const plan: Record<string, number> = {};
  list.slice(0, MAX_TOPICS).forEach((x, i) => {
    const u = usedOf(c, ids, i, now); if (u > 0) used[x.id] = Math.round(u * 10) / 10;
    plan[x.id] = x.minutes;
  });
  const stop = c.endedAt ?? c.pausedAt;
  return {
    v: 1, cur: ids[Math.min(c.index, ids.length - 1)] ?? null, run: c.running, used,
    meet: c.meetingStartedAt != null ? Math.max(0, (stop ?? now) - c.meetingStartedAt) : null,
    off: c.off.filter((id) => ids.includes(id)).slice(0, MAX_TOPICS), plan,
    ...(stop != null && c.meetingStartedAt != null ? { st: c.endedAt != null ? "e" as const : "p" as const, ago: Math.min(MAX_SEC * 1000, Math.max(0, now - stop)) } : {}),
    ...(c.pausedMs > 0 ? { pm: Math.min(MAX_SEC * 1000, c.pausedMs) } : {}),
  };
}

/** Confere o que chegou: qualquer coisa fora do formato é descartada. */
export function parseClockSnap(x: unknown): ClockSnap | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (o["v"] !== 1 || typeof o["run"] !== "boolean") return null;
  const id = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= MAX_ID;
  const map = (v: unknown, max: number): Record<string, number> | null => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const entries = Object.entries(v as Record<string, unknown>);
    if (entries.length > MAX_TOPICS) return null;
    const out: Record<string, number> = {};
    for (const [k, n] of entries) {
      if (!id(k) || typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > max) return null;
      out[k] = n;
    }
    return out;
  };
  const used = map(o["used"], MAX_SEC); const plan = map(o["plan"], 600);
  if (!used || !plan) return null;
  const cur = o["cur"] === null ? null : id(o["cur"]) ? o["cur"] : undefined;
  if (cur === undefined) return null;
  const meet = o["meet"] === null ? null : typeof o["meet"] === "number" && Number.isFinite(o["meet"]) && o["meet"] >= 0 && o["meet"] <= MAX_SEC * 1000 ? o["meet"] : undefined;
  if (meet === undefined) return null;
  if (!Array.isArray(o["off"]) || o["off"].length > MAX_TOPICS || !o["off"].every(id)) return null;
  const ms = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_SEC * 1000 ? v : null);
  const st = o["st"] === "p" || o["st"] === "e" ? o["st"] : undefined;
  if (o["st"] !== undefined && !st) return null;
  const ago = o["ago"] === undefined ? 0 : ms(o["ago"]); const pm = o["pm"] === undefined ? 0 : ms(o["pm"]);
  if (ago == null || pm == null) return null;
  return { v: 1, cur, run: o["run"] && !st, used, meet, off: o["off"], plan, ...(st && meet != null ? { st, ago } : {}), ...(pm > 0 ? { pm } : {}) };
}

/** Transforma o retrato recebido num relógio que conta pelo horário deste aparelho. */
export function followFromSnap(s: ClockSnap, now: number): FollowState {
  const stop = s.st ? now - (s.ago ?? 0) : null; const run = s.run && s.cur != null && !s.st;
  const clock: TopicClock = { ...emptyClock(), running: run, startedAt: run ? now : null, usedSec: { ...s.used }, meetingStartedAt: s.meet != null ? (stop ?? now) - s.meet : null, off: [...s.off],
    pausedAt: s.st === "p" ? stop : null, endedAt: s.st === "e" ? stop : null, pausedMs: s.pm ?? 0 };
  return { clock, currentId: s.cur, plans: { ...s.plan }, at: now };
}

export function canUseNetwork(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine !== false && !isOfflineMode();
}

export interface ClockLink { push(): void; close(): void }
/** Superintendente: envia a cada mudança, a cada poucos segundos e quando um ancião chega. */
export async function openClockSender(visitId: string, getSnap: () => ClockSnap): Promise<ClockLink> {
  const { supabase } = await import("@/integrations/supabase/client");
  const ch = supabase.channel(clockChannel(visitId), { config: { broadcast: { self: false } } });
  let ready = false, closed = false;
  const push = () => { if (ready && !closed && canUseNetwork()) void ch.send({ type: "broadcast", event: "snap", payload: getSnap() }); };
  ch.on("broadcast", { event: "hello" }, () => push());
  ch.subscribe((st) => { if (st === "SUBSCRIBED") { ready = true; push(); } });
  const beat = setInterval(push, SNAP_BEAT_MS);
  return { push, close: () => { closed = true; clearInterval(beat); void supabase.removeChannel(ch); } };
}
/** Ancião: só recebe; ao entrar, pede o retrato atual. */
export async function openClockReceiver(visitId: string, onSnap: (s: ClockSnap) => void): Promise<ClockLink> {
  const { supabase } = await import("@/integrations/supabase/client");
  const ch = supabase.channel(clockChannel(visitId), { config: { broadcast: { self: false } } });
  let closed = false;
  ch.on("broadcast", { event: "snap" }, ({ payload }) => { const s = parseClockSnap(payload); if (s && !closed) onSnap(s); });
  ch.subscribe((st) => { if (st === "SUBSCRIBED") void ch.send({ type: "broadcast", event: "hello", payload: {} }); });
  return { push: () => undefined, close: () => { closed = true; void supabase.removeChannel(ch); } };
}
