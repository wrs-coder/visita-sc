// Cópia no aparelho da escolha de recursos do superintendente (conta) e das
// exceções por visita. A tela lê daqui, na hora; a nuvem recebe depois.
import { normalizeDisabled, normalizeOverrides, type FeatureKey } from "./visit-features";

export const VISIT_FEATURES_EVENT = "visita-sc:visit-features";
export type FeatureStore = { disabled: FeatureKey[]; overrides: Record<string, Partial<Record<FeatureKey, boolean>>> };
const EMPTY: FeatureStore = { disabled: [], overrides: {} };
const keyFor = (userId: string) => `visita-sc:visit-features:${userId}`;

let lastRaw: string | null = null;
let lastKey = "";
let lastValue: FeatureStore = EMPTY;

export function emptyFeatureStore(): FeatureStore { return EMPTY; }

export function readFeatureStore(userId: string | null | undefined): FeatureStore {
  if (!userId || typeof localStorage === "undefined") return EMPTY;
  let raw: string | null = null;
  try { raw = localStorage.getItem(keyFor(userId)); } catch (err) { console.error("[visit-features] Erro ao ler a cópia:", err); }
  if (raw === lastRaw && lastKey === userId) return lastValue;
  lastRaw = raw; lastKey = userId;
  if (!raw) return (lastValue = EMPTY);
  try {
    const p = JSON.parse(raw) as { disabled?: unknown; overrides?: Record<string, unknown> };
    const overrides: FeatureStore["overrides"] = {};
    for (const [id, v] of Object.entries(p.overrides ?? {})) overrides[id] = normalizeOverrides(v);
    lastValue = { disabled: normalizeDisabled(p.disabled), overrides };
  } catch (err) {
    console.error("[visit-features] Cópia inválida:", err);
    lastValue = EMPTY;
  }
  return lastValue;
}

function write(userId: string, next: FeatureStore): boolean {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(next));
    window.dispatchEvent(new Event(VISIT_FEATURES_EVENT));
    return true;
  } catch (err) {
    console.error("[visit-features] Sem espaço para guardar a escolha:", err);
    return false;
  }
}

export function writeAccountFeatures(userId: string, disabled: FeatureKey[]): boolean {
  return write(userId, { ...readFeatureStore(userId), disabled: normalizeDisabled(disabled) });
}

export function writeVisitOverrides(userId: string, visitId: string, overrides: Partial<Record<FeatureKey, boolean>>): boolean {
  const cur = readFeatureStore(userId);
  return write(userId, { ...cur, overrides: { ...cur.overrides, [visitId]: normalizeOverrides(overrides) } });
}

export function subscribeFeatureStore(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(VISIT_FEATURES_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(VISIT_FEATURES_EVENT, cb); window.removeEventListener("storage", cb); };
}
