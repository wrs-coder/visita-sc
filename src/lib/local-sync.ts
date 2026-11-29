// FASE 1 — Download incremental para o espelho local (`local-db`).
//
// Esta camada continua PASSIVA: nenhuma tela importa este módulo ainda.
// Ela apenas sabe baixar "o que mudou desde a última vez" e gravar no espelho,
// além de aplicar as exclusões feitas em outros aparelhos (tombstones).
//
// Princípios:
// - Nada aqui roda sozinho. Sem efeito colateral no escopo do módulo.
// - Falha de uma tabela nunca aborta as demais nem lança para quem chamou.
// - Nenhuma escrita no servidor: é estritamente leitura.

import { supabase } from "@/integrations/supabase/client";
import {
  ensureTable,
  getCursor,
  getRows,
  isTableComplete,
  markDeleted,
  markTableComplete,
  markMissingAsDeleted,
  setCursor,
  upsertRows,
} from "@/lib/local-db";
import { mirrorIdField } from "@/lib/mirror-tables";
import { withNetworkWindow } from "@/lib/net-policy";
import { markTableStale } from "@/lib/response-cache";

export type Row = Record<string, unknown>;

/** Busca as linhas de uma tabela alteradas depois de `since` (ISO ou null). */
export type PullFn = (args: { table: string; since: string | null }) => Promise<Row[]>;

/** Busca tombstones criados depois de `since`. */
export type TombstoneFn = (args: { since: string | null }) => Promise<
  Array<{ table_name: string; row_id: string; deleted_at: string }>
>;

export const TOMBSTONE_CURSOR_TABLE = "__tombstones__";

export type PullResult = { table: string; rows: number; ok: boolean; error?: string };

/**
 * Baixa incrementalmente uma tabela e grava no espelho local.
 * O cursor só avança quando a gravação local foi bem-sucedida.
 */
/** Texto legível de qualquer erro (o backend devolve objetos, não Error). */
export function describeSyncError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object") {
    const o = err as { message?: unknown; code?: unknown; details?: unknown };
    const parts = [o.message, o.code, o.details].filter((v) => typeof v === "string" && v);
    if (parts.length) return parts.join(" · ");
    try { return JSON.stringify(err); } catch { /* noop */ }
  }
  return String(err);
}

const RETRY_DELAYS_MS = [800, 2500];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Tenta de novo só a tabela que falhou, com espera crescente. */
async function pullWithRetry(pull: PullFn, args: { table: string; since: string | null }, delays: number[]) {
  for (let i = 0; ; i++) {
    try {
      return await pull(args);
    } catch (err) {
      if (i >= delays.length) throw err;
      await wait(delays[i]);
    }
  }
}

export async function pullTable(
  table: string,
  pull: PullFn,
  full = false,
  retryDelays: number[] = RETRY_DELAYS_MS,
): Promise<PullResult> {
  try {
    // Sem download completo anterior, o cursor pode ter vindo de pedaços das
    // telas: baixa tudo uma vez para o aparelho ter a tabela inteira.
    const since = full || !(await isTableComplete(table)) ? null : await getCursor(table);
    const rows = await pullWithRetry(pull, { table, since }, retryDelays);
    const idField = mirrorIdField(table);
    await ensureTable(table);
    if (since === null) {
      // Download completo: o que sumiu do servidor some do celular também.
      const keep = new Set<string>();
      for (const row of rows) {
        const id = row[idField];
        if (typeof id === "string" || typeof id === "number") keep.add(String(id));
      }
      await markMissingAsDeleted(table, keep);
    }
    if (rows.length) {
      await upsertRows(table, rows, { idField });
      // Cursor avança para o maior updated_at recebido (somente após gravar).
      let newest: string | null = null;
      for (const row of rows) {
        const u = row["updated_at"];
        if (typeof u === "string" && (!newest || u > newest)) newest = u;
      }
      if (newest) await setCursor(table, newest);
    }
    if (since === null) await markTableComplete(table);
    // Listas guardadas desta tabela ficam vencidas: a tela relê o espelho novo.
    if (rows.length || since === null) markTableStale(table);
    return { table, rows: rows.length, ok: true };
  } catch (err) {
    const message = describeSyncError(err);
    console.warn("[local-sync] falha ao baixar", table, message);
    return { table, rows: 0, ok: false, error: message };
  }
}

/** Aplica no espelho local as exclusões feitas em outros aparelhos. */
export async function pullTombstones(fetchTombstones: TombstoneFn): Promise<PullResult> {
  try {
    const since = await getCursor(TOMBSTONE_CURSOR_TABLE);
    const items = await fetchTombstones({ since });
    if (!items.length) return { table: TOMBSTONE_CURSOR_TABLE, rows: 0, ok: true };

    const byTable = new Map<string, { ids: string[]; at: string }>();
    let newest = since;
    for (const it of items) {
      if (!it?.table_name || !it?.row_id) continue;
      const entry = byTable.get(it.table_name) ?? { ids: [], at: it.deleted_at };
      entry.ids.push(it.row_id);
      if (it.deleted_at > entry.at) entry.at = it.deleted_at;
      byTable.set(it.table_name, entry);
      if (!newest || it.deleted_at > newest) newest = it.deleted_at;
    }
    for (const [table, entry] of byTable) {
      await markDeleted(table, entry.ids, entry.at);
    }
    await setCursor(TOMBSTONE_CURSOR_TABLE, newest ?? null);
    return { table: TOMBSTONE_CURSOR_TABLE, rows: items.length, ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[local-sync] falha ao aplicar exclusões", message);
    return { table: TOMBSTONE_CURSOR_TABLE, rows: 0, ok: false, error: message };
  }
}

export type SyncProgress = { done: number; total: number; table: string };

export type SyncOptions = {
  tables: string[];
  pull: PullFn;
  tombstones?: TombstoneFn;
  onProgress?: (p: SyncProgress) => void;
  signal?: AbortSignal;
  /** Quando true, ignora o cursor e baixa a tabela inteira (download inicial). */
  full?: boolean;
};

/** Sincroniza (somente leitura) a lista de tabelas para o espelho local. */
export async function syncTables(opts: SyncOptions): Promise<PullResult[]> {
  // Janela de rede: sem ela, a leitura "celular primeiro" responderia com o
  // próprio espelho e nada novo de outros aparelhos chegaria.
  return withNetworkWindow(() => syncTablesInner(opts));
}

async function syncTablesInner(opts: SyncOptions): Promise<PullResult[]> {
  const results: PullResult[] = [];
  const total = opts.tables.length + (opts.tombstones ? 1 : 0);
  let done = 0;
  for (const table of opts.tables) {
    if (opts.signal?.aborted) break;
    results.push(await pullTable(table, opts.pull, opts.full === true));
    done++;
    opts.onProgress?.({ done, total, table });
  }
  if (opts.tombstones && !opts.signal?.aborted) {
    results.push(await pullTombstones(opts.tombstones));
    done++;
    opts.onProgress?.({ done, total, table: TOMBSTONE_CURSOR_TABLE });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Implementação padrão usando o cliente do backend (somente SELECT).
// ---------------------------------------------------------------------------

const PAGE_SIZE = 1000;

/** Baixa a tabela inteira (ou o que mudou), página por página, sem limite. */
export const supabasePull: PullFn = async ({ table, since }) => {
  const all: Row[] = [];
  const idField = mirrorIdField(table);
  for (let from = 0; ; from += PAGE_SIZE) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabase.from(table as never).select("*");
    if (since) q = q.gt("updated_at", since);
    const { data, error } = await q
      .order("updated_at", { ascending: true })
      .order(idField, { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as Row[];
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return all;
};

export const supabaseTombstones: TombstoneFn = async ({ since }) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = supabase.from("sync_tombstones" as never).select("table_name,row_id,deleted_at");
  if (since) q = q.gt("deleted_at", since);
  const { data, error } = await q
    .order("deleted_at", { ascending: true })
    .limit(PAGE_SIZE);
  if (error) throw error;
  return (data ?? []) as Array<{ table_name: string; row_id: string; deleted_at: string }>;
};

/** Leitura local pronta para as telas da Fase 2 (ainda não usada). */
export async function readLocal<T extends Row>(
  table: string,
  filter?: (row: T) => boolean,
): Promise<T[]> {
  return getRows<T>(table, filter);
}
