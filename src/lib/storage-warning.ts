// Aviso de pouco espaço: quando o aparelho recusa gravar uma cópia ou a fila,
// a tela avisa em vez de falhar em silêncio. No máximo um aviso a cada 5 min.
export const STORAGE_FULL_EVENT = "visita-sc:storage-full";
const GAP_MS = 5 * 60_000;
let last = 0;

export function noteStorageFull(now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  if (now - last < GAP_MS) return false;
  last = now;
  window.dispatchEvent(new CustomEvent(STORAGE_FULL_EVENT));
  return true;
}

/** Apenas para testes. */
export function __resetStorageWarningForTests() { last = 0; }
