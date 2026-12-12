// Estado "nuvem indisponível": o servidor responde com erro (parado,
// pausado, em manutenção) ou não responde, mesmo com internet no aparelho.
// Vale como "sem internet": as telas usam o aparelho e as gravações esperam
// na fila. Sem React aqui, para poder ser usado pelas camadas de rede.

export const CLOUD_STATUS_EVENT = "visita-sc:cloud-status";
export const NEEDS_CLOUD_EVENT = "visita-sc:needs-cloud";

let down = false;
let failures = 0;
const listeners = new Set<(down: boolean) => void>();

function emit() {
  listeners.forEach((cb) => {
    try { cb(down); } catch { /* noop */ }
  });
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CLOUD_STATUS_EVENT, { detail: down }));
}

export function isCloudDown(): boolean {
  return down;
}

export function subscribeCloudStatus(cb: (down: boolean) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** O servidor respondeu bem: a nuvem está no ar. */
export function noteCloudOk(): void {
  failures = 0;
  if (!down) return;
  down = false;
  emit();
}

/** O servidor respondeu "indisponível": marca na hora. */
export function noteCloudDown(): void {
  failures = 2;
  if (down) return;
  down = true;
  emit();
}

/** Falha sem resposta (com internet no aparelho): marca na segunda seguida. */
export function noteCloudFailure(): void {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  failures++;
  if (failures >= 2) noteCloudDown();
}

/** Códigos de recusa real do banco (permissão, dado inválido, regra). */
function isRealRefusalCode(code: unknown): boolean {
  if (typeof code !== "string" || !code) return false;
  // PGRST000–003: o servidor não conseguiu falar com o banco.
  if (/^PGRST00[0-3]$/.test(code)) return false;
  if (/^PGRST\d+$/.test(code)) return true;
  // 08 conexão, 53 recursos, 57P desligando/iniciando: indisponível.
  if (/^(08|53|57P)/.test(code)) return false;
  return /^[0-9A-Z]{5}$/.test(code);
}

/**
 * Resposta de "servidor indisponível" (não de recusa real)?
 * `code` é o código de erro do corpo, quando houver.
 */
export function isUnavailableStatus(status: number | null | undefined, code?: unknown): boolean {
  if (typeof status !== "number") return false;
  if (status === 0) return true;
  return status >= 500 && !isRealRefusalCode(code);
}

/** Lê a resposta (sem consumi-la) e diz se o servidor está indisponível. */
export async function isUnavailableResponse(res: Response): Promise<boolean> {
  if (res.ok || res.status < 400) return false;
  let text = "";
  try { text = await res.clone().text(); } catch { /* sem corpo */ }
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = null; }
  const isJson = !!parsed && typeof parsed === "object";
  const code = isJson ? (parsed as { code?: unknown }).code : undefined;
  if (res.status >= 500) return isUnavailableStatus(res.status, code);
  // 4xx que não veio do banco (página de erro do provedor): indisponível.
  if (res.status === 401 || res.status === 403) return false;
  return !isJson;
}

/** Erro de gravação que deve ir para a fila em vez de aparecer como recusa. */
export function isUnavailableWriteError(error: unknown, status?: number | null): boolean {
  if (!error) return false;
  const code = (error as { code?: unknown }).code;
  return isUnavailableStatus(status, code);
}

/** Avisa a tela que a ação pedida só funciona com a nuvem no ar. */
let needsCloudMutedUntil = 0;
/**
 * Ações que entram na fila do aparelho (action-queue.ts) não precisam do
 * aviso "Precisa da nuvem": a mudança fica guardada e sobe depois.
 */
export function muteNeedsCloud(ms = 20_000, now = Date.now()): void {
  needsCloudMutedUntil = now + ms;
}

export function announceNeedsCloud(): void {
  if (Date.now() < needsCloudMutedUntil) return;
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(NEEDS_CLOUD_EVENT));
}

let probing: Promise<boolean> | null = null;

/**
 * Pergunta rápida "a nuvem está no ar?". Devolve true quando está fora.
 * `fetcher` deve ser o transporte direto (sem a camada celular-primeiro).
 */
export function probeCloud(fetcher: (url: string, init: RequestInit) => Promise<Response>, baseUrl: string, apiKey: string): Promise<boolean> {
  if (probing) return probing;
  probing = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetcher(`${baseUrl}/auth/v1/health`, { headers: { apikey: apiKey }, signal: controller.signal });
      if (res.ok) { noteCloudOk(); return false; }
      if (await isUnavailableResponse(res)) { noteCloudDown(); return true; }
      noteCloudOk();
      return false;
    } catch {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
      noteCloudDown();
      return true;
    } finally {
      clearTimeout(timer);
      probing = null;
    }
  })();
  return probing;
}

/** Apenas para testes. */
export function __resetCloudStatusForTests() {
  down = false;
  failures = 0;
  listeners.clear();
  probing = null;
}
