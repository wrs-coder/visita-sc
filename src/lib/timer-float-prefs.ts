/** Posição das boias flutuantes (cronômetro, anexos) — preferência do aparelho, uma chave por boia. */
export interface FloatPos { side: "left" | "right"; y: number }
const KEY = "outlineTimer.floatPos";
export const FLOAT_MARGIN = 8;

/** Prende à borda mais próxima e limita o Y à área visível. */
export function snapFloat(x: number, y: number, w: number, h: number, vw: number, vh: number, top = 0): FloatPos {
  const side = x + w / 2 < vw / 2 ? "left" : "right";
  const minY = top + FLOAT_MARGIN;
  const maxY = Math.max(minY, vh - h - FLOAT_MARGIN);
  return { side, y: Math.round(Math.min(maxY, Math.max(minY, y))) };
}

export function loadFloatPos(key: string = KEY): FloatPos | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v && (v.side === "left" || v.side === "right") && typeof v.y === "number") return v;
  } catch { /* noop */ }
  return null;
}
export function saveFloatPos(p: FloatPos, key: string = KEY) {
  try { localStorage.setItem(key, JSON.stringify(p)); } catch { /* noop */ }
}

/** Boia solta: fica onde foi largada, só limitada à área visível. */
export interface FreePos { x: number; y: number }
export function clampFree(x: number, y: number, w: number, h: number, vw: number, vh: number, top = 0): FreePos {
  const maxX = Math.max(FLOAT_MARGIN, vw - w - FLOAT_MARGIN);
  const minY = top + FLOAT_MARGIN;
  const maxY = Math.max(minY, vh - h - FLOAT_MARGIN);
  return { x: Math.round(Math.min(maxX, Math.max(FLOAT_MARGIN, x))), y: Math.round(Math.min(maxY, Math.max(minY, y))) };
}
/** Posição antiga (presa à borda) convertida para solta, para quem já tinha movido a boia. */
export function freeFromSide(p: FloatPos, w: number, vw: number): FreePos {
  return { x: p.side === "left" ? FLOAT_MARGIN : Math.max(FLOAT_MARGIN, vw - w - FLOAT_MARGIN), y: p.y };
}
const freeKey = (key: string) => `${key}.free`;
export function loadFreePos(key: string): FreePos | null {
  try {
    const v = JSON.parse(localStorage.getItem(freeKey(key)) ?? "null");
    if (v && typeof v.x === "number" && typeof v.y === "number" && Number.isFinite(v.x) && Number.isFinite(v.y)) return { x: v.x, y: v.y };
  } catch { /* noop */ }
  return null;
}
export function saveFreePos(p: FreePos, key: string) {
  try { localStorage.setItem(freeKey(key), JSON.stringify(p)); } catch { /* noop */ }
}
