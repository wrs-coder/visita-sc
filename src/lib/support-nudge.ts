// Destaque periódico do coração "Apoie o desenvolvedor".
//
// A cada 30 dias, durante 2 dias, o coração fica maior, troca de cor e mostra
// uma mãozinha. Tocar no coração encerra o destaque até o próximo ciclo. Tudo
// fica só neste aparelho (localStorage); nada vai ao servidor.

const KEY = "visita-sc:support-nudge";
export const SUPPORT_NUDGE_EVENT = "visita-sc:support-nudge";
const DAY_MS = 24 * 60 * 60 * 1000;
export const NUDGE_CYCLE_MS = 30 * DAY_MS;
export const NUDGE_WINDOW_MS = 2 * DAY_MS;

export type NudgeState = { anchor: number; dismissedCycle: number | null };

/** Ciclo de 30 dias em que `now` cai, contado a partir da primeira abertura. */
export function nudgeCycle(state: NudgeState, now: number): number {
  return Math.max(0, Math.floor((now - state.anchor) / NUDGE_CYCLE_MS));
}

/** O toque encerra também a piscada suave até o próximo ciclo. */
export function isSupportPulseActive(state: NudgeState, now: number): boolean {
  return state.dismissedCycle !== nudgeCycle(state, now);
}

/** Destaque ligado: primeiros 2 dias de cada ciclo, até a pessoa tocar. */
export function isNudgeActive(state: NudgeState, now: number): boolean {
  if (now < state.anchor) return false;
  const cycle = nudgeCycle(state, now);
  const into = now - state.anchor - cycle * NUDGE_CYCLE_MS;
  return into < NUDGE_WINDOW_MS && state.dismissedCycle !== cycle;
}

export function dismissNudge(state: NudgeState, now: number): NudgeState {
  return { ...state, dismissedCycle: nudgeCycle(state, now) };
}

function read(now: number): NudgeState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<NudgeState>;
      if (typeof s.anchor === "number") return { anchor: s.anchor, dismissedCycle: typeof s.dismissedCycle === "number" ? s.dismissedCycle : null };
    }
  } catch { /* começa um ciclo novo */ }
  const fresh: NudgeState = { anchor: now, dismissedCycle: null };
  try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch { /* sem espaço: vale só nesta abertura */ }
  return fresh;
}

/** Lido só no navegador (dentro de useEffect). */
export function supportNudgeActive(now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  return isNudgeActive(read(now), now);
}

/** A pessoa tocou no coração: o destaque para até o próximo ciclo. */
export function dismissSupportNudge(now = Date.now()): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY, JSON.stringify(dismissNudge(read(now), now))); } catch { /* sem espaço */ }
  window.dispatchEvent(new CustomEvent(SUPPORT_NUDGE_EVENT));
}

export function supportPulseActive(now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  return isSupportPulseActive(read(now), now);
}
