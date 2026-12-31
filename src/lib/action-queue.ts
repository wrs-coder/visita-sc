// Fila de ações do aparelho para gravações feitas por funções do servidor
// (programa dos anciãos, pauta, recados do casal, resumo da semana).
//
// A fila de `offline-queue.ts` guarda gravações diretas em tabelas. Estas
// ações passam por funções do servidor (que conferem permissão), então são
// guardadas como "chamar a função X com estes dados" e reenviadas na ordem.
//
// Regras:
// - Com a nuvem no ar, nada muda: a ação vai direto e a resposta volta.
// - Sem internet, com rede fraca ou com o servidor parado, a ação entra na
//   fila e a tela segue (resultado otimista).
// - Recusa real do servidor (sem permissão, prazo encerrado) nunca é repetida
//   para sempre: vai para a lista de "não aceitas", com o motivo e os dados.
// - Só o botão "Sair" apaga a fila.

import { noteStorageFull } from "@/lib/storage-warning";
import { readStoredSession } from "@/lib/auth-attach-safe";
import { readSessionBackup } from "@/lib/session-backup";

const KEY = "visita-sc:action-queue";
const REFUSED_KEY = "visita-sc:action-queue-refused";
export const ACTION_QUEUE_EVENT = "visita-sc:action-queue";
const BACKOFF_MS = [5_000, 15_000, 60_000, 5 * 60_000, 15 * 60_000];
export const MAX_ACTION_ATTEMPTS = 5;

export type ActionArea = "program" | "agenda" | "messages" | "schedule" | "settings";

export type QueuedAction = {
  id: string;
  action: string;
  data: unknown;
  area: ActionArea;
  /** Itens com a mesma chave viram um só (vale o mais recente). */
  coalesceKey?: string;
  /** Agrupa as ações de uma mesma visita/conversa para a tela reaplicar. */
  scope?: string;
  createdAt: number;
  attempts: number;
  nextAttemptAt: number;
  lastError?: string;
};

export type ActionResult = { ok: boolean; error?: string | null };
export type ActionRunner = (data: never) => Promise<ActionResult>;

type Deps = {
  online: () => boolean;
  offlineMode: () => boolean;
  /** true quando a nuvem está fora (servidor parado/pausado). */
  probeDown: () => Promise<boolean>;
  /** Cala o aviso "Precisa da nuvem" enquanto a ação pode ir para a fila. */
  mute: () => void;
  loadRunners: () => Promise<void>;
  now: () => number;
  owner: () => string | null;
};

const defaultDeps: Deps = {
  online: () => typeof navigator === "undefined" || navigator.onLine !== false,
  offlineMode: () => false,
  probeDown: async () => false,
  mute: () => undefined,
  loadRunners: async () => undefined,
  now: () => Date.now(),
  owner: () => {
    if (typeof window === "undefined") return null;
    // A página de acesso por código nunca envia pendências de uma conta que
    // também tenha sido usada neste navegador.
    const guestPage = window.location.pathname.startsWith("/visitante");
    if (guestPage) {
      const code = localStorage.getItem("guest_invite_code");
      return code ? `code:${code.trim().toUpperCase()}` : null;
    }
    const uid = readStoredSession()?.user?.id ?? readSessionBackup()?.user.id;
    return uid ? `user:${uid}` : null;
  },
};
let deps: Deps = defaultDeps;
let wired = false;

/** Liga a fila ao app real (modo offline, sondagem da nuvem, funções). */
async function wire(): Promise<void> {
  if (wired || typeof window === "undefined") return;
  const [mode, cloud] = await Promise.all([import("@/lib/connection-mode"), import("@/lib/cloud-status")]);
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  deps = {
    ...defaultDeps,
    offlineMode: mode.isOfflineMode,
    mute: () => cloud.muteNeedsCloud(),
    probeDown: async () => {
      if (!base || !key) return cloud.isCloudDown();
      try { return await cloud.probeCloud((u, i) => mode.rawFetch(u, i), base, key); } catch { return true; }
    },
    loadRunners: async () => { const module = await import("@/lib/action-runners"); module.registerSchoolActions(registerAction); },
  };
  // Só marca pronta depois das importações: gravações paralelas não podem usar os runners vazios.
  wired = true;
}

const runners = new Map<string, ActionRunner>();
export function registerAction<T>(name: string, runner: (data: T) => Promise<ActionResult>): void {
  runners.set(name, runner as unknown as ActionRunner);
}

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => { try { l(); } catch { /* noop */ } });
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(ACTION_QUEUE_EVENT));
}
export function subscribeActions(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

function readList(key: string): QueuedAction[] {
  if (typeof localStorage === "undefined") return [];
  try { const owner = deps.owner(); if (!owner) return []; const raw = localStorage.getItem(`${key}:${owner}`); return raw ? (JSON.parse(raw) as QueuedAction[]) : []; } catch { return []; }
}
function writeList(key: string, list: QueuedAction[]): boolean {
  if (typeof localStorage === "undefined") return false;
  const owner = deps.owner();
  if (!owner) return false;
  try { localStorage.setItem(`${key}:${owner}`, JSON.stringify(list)); emit(); return true; } catch { noteStorageFull(); emit(); return false; }
}

export function listActions(scope?: string): QueuedAction[] {
  const all = readList(KEY);
  return scope ? all.filter((a) => a.scope === scope) : all;
}
export function actionQueueSize(): number { return readList(KEY).length; }
export function actionCounts(): Record<ActionArea, number> {
  const out: Record<ActionArea, number> = { program: 0, agenda: 0, messages: 0, schedule: 0, settings: 0 };
  for (const a of readList(KEY)) out[a.area] = (out[a.area] ?? 0) + 1;
  return out;
}
export function listRefusedActions(): QueuedAction[] { return readList(REFUSED_KEY); }
export function discardRefusedAction(id: string): void {
  writeList(REFUSED_KEY, readList(REFUSED_KEY).filter((a) => a.id !== id));
}
/** Só o botão "Sair" chama. */
export function clearActionQueue(): void {
  if (typeof localStorage === "undefined") return;
  const owner = deps.owner();
  if (!owner) return;
  try { localStorage.removeItem(`${KEY}:${owner}`); localStorage.removeItem(`${REFUSED_KEY}:${owner}`); } catch { /* noop */ }
  emit();
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type EnqueueOpts = { area: ActionArea; coalesceKey?: string; scope?: string };

/** Guarda a ação. Mesma `coalesceKey` substitui a anterior, mantendo a posição. */
export function enqueueAction(action: string, data: unknown, opts: EnqueueOpts): boolean {
  const list = readList(KEY);
  const item: QueuedAction = {
    id: uid(), action, data, area: opts.area, createdAt: deps.now(), attempts: 0, nextAttemptAt: 0,
    ...(opts.coalesceKey ? { coalesceKey: opts.coalesceKey } : {}),
    ...(opts.scope ? { scope: opts.scope } : {}),
  };
  const at = opts.coalesceKey ? list.findIndex((x) => x.coalesceKey === opts.coalesceKey) : -1;
  if (at >= 0) {
    const prev = list[at]!;
    // Correções em campos diferentes do mesmo card devem ser unidas, nunca
    // trocar o card inteiro e perder o campo que já tinha sido preenchido.
    if (action === "program.update") {
      const a = (prev.data ?? {}) as { patch?: Record<string, unknown> };
      const b = (data ?? {}) as { patch?: Record<string, unknown> };
      item.data = { ...b, patch: { ...a.patch, ...b.patch } };
    }
    list[at] = { ...item, id: prev.id, createdAt: prev.createdAt };
  } else list.push(item);
  return writeList(KEY, list);
}

function isNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  const msg = err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message).toLowerCase() : "";
  return /failed to fetch|network|timeout|tempo esgotado|load failed|aborted/.test(msg);
}

function errorText(err: unknown): string {
  return err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message) : String(err);
}

/**
 * Executa a ação agora; se a nuvem não estiver alcançável, guarda na fila e
 * devolve `queuedResult` (o que a tela mostra enquanto espera).
 */
export async function runOrQueue<T extends ActionResult>(
  action: string,
  data: unknown,
  opts: EnqueueOpts & { queuedResult: T },
): Promise<T & { queued?: boolean }> {
  await wire();
  const queue = (): T & { queued?: boolean } => {
    if (!enqueueAction(action, data, opts)) {
      return { ...opts.queuedResult, ok: false, error: "Sem espaço neste aparelho para guardar a mudança." };
    }
    return { ...opts.queuedResult, queued: true };
  };
  // Sem sinal, ou já há ações esperando (a ordem precisa ser mantida).
  if (!deps.online() || deps.offlineMode()) return queue();
  if (actionQueueSize() > 0) {
    const q = queue();
    void flushActions();
    return q;
  }
  await deps.loadRunners();
  const runner = runners.get(action);
  if (!runner) throw new Error(`Ação desconhecida: ${action}`);
  deps.mute();
  try {
    const r = (await runner(data as never)) as T;
    if (r.ok) return r;
    // Resposta "não" com a nuvem fora não é recusa: o servidor não conseguiu conferir.
    if (await deps.probeDown()) return queue();
    return r;
  } catch (err) {
    if (isNetworkError(err) || (await deps.probeDown())) return queue();
    throw err;
  }
}

let flushing: Promise<{ sent: number; remaining: number; refused: number }> | null = null;

/** Envia a fila na ordem. Para no primeiro item que não alcança a nuvem. */
export function flushActions(force = false): Promise<{ sent: number; remaining: number; refused: number }> {
  if (flushing) return flushing;
  flushing = (async () => {
    await wire();
    let sent = 0;
    let refused = 0;
    const sendingOwner = deps.owner();
    try {
      if (!sendingOwner || !deps.online() || deps.offlineMode() || actionQueueSize() === 0) return { sent, remaining: actionQueueSize(), refused };
      await deps.loadRunners();
      for (;;) {
        if (deps.owner() !== sendingOwner) break;
        const list = readList(KEY);
        const item = list[0];
        if (!item) break;
        if (!force && item.nextAttemptAt > deps.now()) break;
        const runner = runners.get(item.action);
        // Se o usuário salvou de novo durante o envio, mantém a versão nova.
        const drop = () => {
          if (deps.owner() !== sendingOwner) return false;
          return writeList(KEY, readList(KEY).filter((x) => x.id !== item.id || JSON.stringify(x.data) !== JSON.stringify(item.data)));
        };
        const refuse = (error: string) => {
          if (deps.owner() !== sendingOwner) return false;
          if (!writeList(REFUSED_KEY, [...readList(REFUSED_KEY), { ...item, lastError: error }])) return false;
          if (!drop()) return false;
          refused++;
          return true;
        };
        const retryLater = (error: string) => {
          if (deps.owner() !== sendingOwner) return;
          const attempts = item.attempts + 1;
          const wait = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)] ?? 15 * 60_000;
          writeList(KEY, readList(KEY).map((x) => (x.id === item.id ? { ...x, attempts, nextAttemptAt: deps.now() + wait, lastError: error } : x)));
        };
        if (!runner) { if (!refuse("Ação desconhecida nesta versão do aplicativo.")) break; continue; }
        deps.mute();
        try {
          const r = await runner(item.data as never);
          if (r.ok) { if (!drop()) break; sent++; continue; }
          if (await deps.probeDown()) { retryLater(r.error ?? "Nuvem indisponível."); break; }
          if (!refuse(r.error ?? "O servidor não aceitou esta mudança.")) break;
        } catch (err) {
          const text = errorText(err);
          if (isNetworkError(err) || (await deps.probeDown())) { retryLater(text); break; }
          // Erro sem resposta clara (ex.: sessão ainda renovando): tenta de novo
          // algumas vezes antes de desistir.
          if (item.attempts + 1 >= MAX_ACTION_ATTEMPTS) { if (!refuse(text)) break; continue; }
          retryLater(text);
          break;
        }
      }
      return { sent, remaining: actionQueueSize(), refused };
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

/** Apenas para testes. */
export function __setActionDepsForTests(next: Partial<Deps> | null) {
  wired = next !== null;
  deps = next ? { ...defaultDeps, owner: () => "test", ...next } : defaultDeps;
  runners.clear();
  flushing = null;
}
