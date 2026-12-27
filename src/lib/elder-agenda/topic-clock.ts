/**
 * Relógio único da Pauta: tempo por tópico + tempo total da reunião.
 * O total começa no primeiro play e segue o horário real; só os tópicos não desmarcados entram na soma.
 * Tudo fica no aparelho (localStorage por visita). Os anciãos podem acompanhar o relógio do
 * superintendente por um retrato ao vivo (topic-clock-sync.ts), guardado só em memória.
 */
import { useCallback, useEffect, useMemo, useState } from "react";

export type TopicClock = {
  index: number; running: boolean; startedAt: number | null; usedSec: Record<string, number>;
  /** Hora do primeiro play (ms). */ meetingStartedAt: number | null;
  /** Tópicos fora do tempo total. */ off: string[];
  /** Reunião pausada desde (ms); null = não pausada. */ pausedAt: number | null;
  /** Reunião encerrada em (ms); null = em aberto. */ endedAt: number | null;
  /** Soma das pausas já retomadas (ms). */ pausedMs: number;
};
export const emptyClock = (): TopicClock => ({ index: 0, running: false, startedAt: null, usedSec: {}, meetingStartedAt: null, off: [], pausedAt: null, endedAt: null, pausedMs: 0 });
/** Lê um relógio guardado (inclusive de versões antigas, sem os campos da reunião). */
export function normalizeClock(raw: unknown): TopicClock {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const usedSec: Record<string, number> = {};
  if (o["usedSec"] && typeof o["usedSec"] === "object") {
    for (const [k, v] of Object.entries(o["usedSec"] as Record<string, unknown>)) { const x = n(v); if (x != null && x >= 0) usedSec[k] = x; }
  }
  const running = o["running"] === true && n(o["startedAt"]) != null;
  return {
    index: Math.max(0, Math.floor(n(o["index"]) ?? 0)), running, startedAt: running ? n(o["startedAt"]) : null, usedSec,
    meetingStartedAt: n(o["meetingStartedAt"]),
    off: Array.isArray(o["off"]) ? o["off"].filter((x): x is string => typeof x === "string").slice(0, 80) : [],
    pausedAt: n(o["meetingStartedAt"]) != null && n(o["endedAt"]) == null ? n(o["pausedAt"]) : null,
    endedAt: n(o["meetingStartedAt"]) != null ? n(o["endedAt"]) : null,
    pausedMs: Math.max(0, n(o["pausedMs"]) ?? 0),
  };
}

/** Fecha o trecho em andamento no tópico atual (sem mudar running). */
function settle(c: TopicClock, ids: string[], now: number): TopicClock {
  if (!c.running || c.startedAt == null) return c;
  const id = ids[c.index];
  const add = Math.max(0, (now - c.startedAt) / 1000);
  return { ...c, startedAt: now, usedSec: id ? { ...c.usedSec, [id]: (c.usedSec[id] ?? 0) + add } : c.usedSec };
}
export function usedOf(c: TopicClock, ids: string[], i: number, now: number): number {
  const id = ids[i]; if (!id) return 0;
  const base = c.usedSec[id] ?? 0;
  return c.running && c.index === i && c.startedAt != null ? base + Math.max(0, (now - c.startedAt) / 1000) : base;
}
export function select(c: TopicClock, ids: string[], i: number, now: number): TopicClock {
  if (!ids.length) return c;
  const idx = Math.min(Math.max(0, i), ids.length - 1);
  return { ...settle(c, ids, now), index: idx };
}
export const next = (c: TopicClock, ids: string[], now: number) => select(c, ids, c.index + 1, now);
export const prev = (c: TopicClock, ids: string[], now: number) => select(c, ids, c.index - 1, now);
export function toggle(c: TopicClock, ids: string[], now: number): TopicClock {
  if (c.endedAt != null) return c;
  if (c.pausedAt != null) return resumeMeeting(c, ids, now);
  if (c.running) return { ...settle(c, ids, now), running: false, startedAt: null };
  return { ...c, running: true, startedAt: now, meetingStartedAt: c.meetingStartedAt ?? now };
}
/** Começa descontando o tempo que já passou (aviso "esqueceu de iniciar"). */
export function startWithOffset(c: TopicClock, ids: string[], now: number, offsetSec: number): TopicClock {
  if (c.running || c.pausedAt != null || c.endedAt != null) return c;
  const id = ids[c.index]; const off = Math.max(0, Math.min(offsetSec, 4 * 3600));
  return { ...c, running: true, startedAt: now, meetingStartedAt: c.meetingStartedAt ?? now - off * 1000,
    usedSec: id ? { ...c.usedSec, [id]: (c.usedSec[id] ?? 0) + off } : c.usedSec };
}
/** Pausa a reunião inteira: congela o total e o tópico atual. */
export function pauseMeeting(c: TopicClock, ids: string[], now: number): TopicClock {
  if (c.meetingStartedAt == null || c.pausedAt != null || c.endedAt != null) return c;
  return { ...settle(c, ids, now), running: false, startedAt: null, pausedAt: now };
}
/** Tira a pausa sem contar o intervalo: a hora de início anda para a frente pelo tempo pausado. */
function closePause(c: TopicClock, now: number): TopicClock {
  if (c.pausedAt == null) return c;
  const d = Math.max(0, now - c.pausedAt);
  return { ...c, pausedAt: null, pausedMs: c.pausedMs + d, meetingStartedAt: c.meetingStartedAt != null ? c.meetingStartedAt + d : null };
}
/** Retoma de onde parou; o fim previsto passa a ser a hora atual mais o que falta. */
export function resumeMeeting(c: TopicClock, _ids: string[], now: number): TopicClock {
  if (c.pausedAt == null || c.endedAt != null) return c;
  return { ...closePause(c, now), running: true, startedAt: now };
}
/** Encerra a reunião: nada mais conta até zerar. */
export function endMeeting(c: TopicClock, ids: string[], now: number): TopicClock {
  if (c.meetingStartedAt == null || c.endedAt != null) return c;
  return { ...closePause(settle(c, ids, now), now), running: false, startedAt: null, endedAt: now };
}
/** Marca se um tópico entra no tempo total. */
export function setCounted(c: TopicClock, id: string, counted: boolean): TopicClock {
  const off = c.off.filter((x) => x !== id);
  return { ...c, off: counted ? off : [...off, id] };
}
/** Passa ao próximo quando o tópico tratado é o atual. */
export function advanceIfCurrent(c: TopicClock, ids: string[], now: number, id: string): TopicClock {
  return ids[c.index] === id && c.index < ids.length - 1 ? next(c, ids, now) : c;
}

export interface TopicPlan { id: string; minutes: number }
export interface MeetingTotals {
  /** Soma planejada dos tópicos marcados (s). */ plannedSec: number;
  /** Tempo real desde o primeiro play (s). */ elapsedSec: number;
  startedAt: number | null; /** Fim previsto (ms). */ endAt: number | null;
  /** > 0 atrasado, < 0 adiantado (s). */ delaySec: number; started: boolean;
  /** Pausada desde (ms) / encerrada em (ms). */ pausedAt: number | null; endedAt: number | null;
  /** Soma das pausas (s), com a pausa em andamento. */ pausedSec: number;
  /** Fim previsto no primeiro play (ms); só vem quando uma pausa mudou o fim previsto em 1 min ou mais. */ firstEndAt: number | null;
}
/** Passado esse tempo sem zerar, a hora de início é tratada como antiga e o total usa só o tempo marcado. */
export const MEETING_STALE_MS = 12 * 3600_000;
export function meetingTotals(c: TopicClock, list: TopicPlan[], now: number): MeetingTotals {
  const ids = list.map((x) => x.id);
  const counted = (id: string) => !c.off.includes(id);
  const plannedSec = list.reduce((s, x) => s + (counted(x.id) ? Math.max(0, x.minutes) * 60 : 0), 0);
  const usedAll = ids.reduce((s, _id, i) => s + usedOf(c, ids, i, now), 0);
  const fresh = c.meetingStartedAt != null && now - c.meetingStartedAt < MEETING_STALE_MS && now >= c.meetingStartedAt - 60_000;
  // Pausada ou encerrada: o total para naquele instante.
  const ref = c.endedAt ?? c.pausedAt ?? now;
  const started = c.meetingStartedAt != null || usedAll > 0;
  const elapsedSec = fresh && c.meetingStartedAt != null ? Math.max(0, (ref - c.meetingStartedAt) / 1000) : usedAll;
  // Onde a reunião deveria estar: tópicos marcados já passados + o atual (até o limite dele).
  let position = 0;
  list.forEach((x, i) => {
    if (!counted(x.id)) return;
    const plan = Math.max(0, x.minutes) * 60;
    if (i < c.index) position += plan;
    else if (i === c.index) position += Math.min(usedOf(c, ids, i, now), plan);
  });
  const delaySec = started ? elapsedSec - position : 0;
  const endAt = !started ? null : c.endedAt ?? now + Math.max(0, plannedSec - position) * 1000;
  const pausedMs = c.pausedMs + (c.pausedAt != null && c.endedAt == null ? Math.max(0, now - c.pausedAt) : 0);
  // Hora em que a reunião começou de fato (sem o deslocamento das pausas).
  const realStart = fresh && c.meetingStartedAt != null ? c.meetingStartedAt - c.pausedMs : null;
  const plannedEnd = realStart != null && plannedSec > 0 ? realStart + plannedSec * 1000 : null;
  const firstEndAt = c.pausedMs > 0 && plannedEnd != null && endAt != null && Math.abs(endAt - plannedEnd) >= 60_000 ? plannedEnd : null;
  return { plannedSec, elapsedSec, startedAt: realStart, endAt, delaySec, started, pausedAt: c.endedAt == null ? c.pausedAt : null, endedAt: c.endedAt, pausedSec: pausedMs / 1000, firstEndAt };
}
export function resetCurrent(c: TopicClock, ids: string[], now: number): TopicClock {
  const id = ids[c.index]; const s = settle(c, ids, now);
  const usedSec = { ...s.usedSec }; if (id) delete usedSec[id];
  return { ...s, usedSec, startedAt: s.running ? now : null };
}
export const resetAll = (c: TopicClock): TopicClock => ({ ...emptyClock(), index: c.index, off: c.off });

const key = (v: string) => `agendaTopicClock.${v}`;
export const CLOCK_EVENT = "agenda-topic-clock";
export function readClock(v: string): TopicClock {
  try { const r = localStorage.getItem(key(v)); if (r) return normalizeClock(JSON.parse(r)); } catch { /* */ }
  return emptyClock();
}
type ClockFn = (c: TopicClock, ids: string[], now: number) => TopicClock;
/** Aplica uma mudança no relógio guardado e avisa as telas abertas. */
export function applyClock(visitId: string, ids: string[], fn: ClockFn): TopicClock {
  const n = fn(readClock(visitId), ids, Date.now());
  try { localStorage.setItem(key(visitId), JSON.stringify(n)); } catch { /* */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CLOCK_EVENT));
  return n;
}

/** Relógio recebido do superintendente (só em memória): os anciãos acompanham sem comandar. */
export interface FollowState { clock: TopicClock; currentId: string | null; plans: Record<string, number>; at: number }
const follows = new Map<string, FollowState>();
/** Sem retrato novo por este tempo, o aparelho volta ao relógio próprio. */
export const FOLLOW_KEEP_MS = 10 * 60_000;
/** Retrato mais antigo que isto aparece como "sem sinal". */
export const FOLLOW_LIVE_MS = 12_000;
export function setFollow(visitId: string, f: FollowState | null): void {
  if (f) follows.set(visitId, f); else follows.delete(visitId);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CLOCK_EVENT));
}
export function getFollow(visitId: string, now: number): FollowState | null {
  const f = follows.get(visitId);
  return f && now - f.at <= FOLLOW_KEEP_MS ? f : null;
}

export function useAgendaTopicClock(visitId: string, list: TopicPlan[]) {
  const [own, setOwn] = useState<TopicClock>(emptyClock);
  const [, bump] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const r = () => { setOwn(readClock(visitId)); setNow(Date.now()); bump((x) => x + 1); }; r();
    window.addEventListener(CLOCK_EVENT, r); window.addEventListener("storage", r);
    return () => { window.removeEventListener(CLOCK_EVENT, r); window.removeEventListener("storage", r); };
  }, [visitId]);
  const follow = getFollow(visitId, now);
  const ids = useMemo(() => list.map((x) => x.id), [list]);
  // Acompanhando: o tópico atual vem pelo id, porque a ordem pode diferir da versão enviada.
  const c: TopicClock = follow
    ? { ...follow.clock, index: Math.max(0, follow.currentId ? ids.indexOf(follow.currentId) : 0) }
    : own;
  const plans: TopicPlan[] = useMemo(
    () => (follow ? list.map((x) => ({ id: x.id, minutes: follow.plans[x.id] ?? x.minutes })) : list),
    [follow, list],
  );
  const ticking = c.running || !!follow || c.meetingStartedAt != null;
  useEffect(() => { if (!ticking) return; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [ticking]);
  const apply = useCallback((fn: ClockFn) => { if (getFollow(visitId, Date.now())) return; setOwn(applyClock(visitId, ids, fn)); setNow(Date.now()); }, [visitId, ids]);
  const index = Math.min(c.index, Math.max(0, ids.length - 1));
  return {
    clock: c, index, running: c.running, now, plans,
    following: !!follow, live: !!follow && now - follow.at <= FOLLOW_LIVE_MS,
    totals: meetingTotals({ ...c, index }, plans, now),
    counted: (id: string) => !c.off.includes(id),
    used: (i: number) => usedOf(c, ids, i, now),
    toggle: () => apply(toggle), next: () => apply(next), prev: () => apply(prev),
    select: (i: number) => apply((x, d, t) => select(x, d, i, t)),
    resetCurrent: () => apply(resetCurrent), resetAll: () => apply((x) => resetAll(x)),
    setCounted: (id: string, on: boolean) => apply((x) => setCounted(x, id, on)),
    startWithOffset: (sec: number) => apply((x, d, t) => startWithOffset(x, d, t, sec)),
    pauseMeeting: () => apply(pauseMeeting), resumeMeeting: () => apply(resumeMeeting), endMeeting: () => apply(endMeeting),
    paused: c.pausedAt != null && c.endedAt == null, ended: c.endedAt != null,
  };
}
