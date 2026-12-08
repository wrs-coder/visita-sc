// Sincronização entre os aparelhos da mesma conta (celular, notebook, iPad).
//
// O servidor avisa no tópico privado sync:<user_id> que uma tabela mudou (sem
// dados). O aparelho baixa só o que mudou (incremental, com exclusões) e avisa
// a tela aberta para reler a cópia local.
// Não existe conferência periódica: nada é baixado ao abrir o app, ao voltar ao
// primeiro plano nem ao reconectar — só quando chega um aviso de mudança real.
// Aparelho que estava fechado ou sem internet se atualiza pelo "Sincronizar".
// Nunca roda sem internet nem no modo off-line; leituras continuam "celular
// primeiro" — isto só atualiza a cópia local em segundo plano.
import { supabase } from "@/integrations/supabase/client";
import { syncTables, supabasePull, supabaseTombstones } from "@/lib/local-sync";
import { MIRROR_TABLES } from "@/lib/mirror-tables";
import { SCREEN_SYNC_EVENT } from "@/lib/screen-sync";
import { isOfflineMode } from "@/lib/connection-mode";

export const RING_DEBOUNCE_MS = 1500;

/** Une as tabelas avisadas, mantendo só as espelhadas. */
export function tablesFromRings(rings: unknown[]): string[] {
  const out = new Set<string>();
  for (const r of rings) {
    const t = (r as { table?: unknown } | null)?.table;
    if (typeof t === "string" && MIRROR_TABLES.includes(t)) out.add(t);
  }
  return [...out];
}

function canNetwork(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine !== false && !isOfflineMode();
}

export function startLiveSync(userId: string, onRefreshed: (tables: string[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let running = false;
  let pending = new Set<string>();
  let timer: number | undefined;
  let stopped = false;

  const run = async (tables: string[]) => {
    if (stopped || !tables.length || !canNetwork()) return;
    if (running) { tables.forEach((t) => pending.add(t)); return; }
    running = true;
    try {
      await syncTables({ tables, pull: supabasePull, tombstones: supabaseTombstones });
      if (!stopped) {
        window.dispatchEvent(new CustomEvent(SCREEN_SYNC_EVENT, { detail: { tables, live: true } }));
        onRefreshed(tables);
      }
    } catch (e) {
      console.warn("[live-sync]", e);
    } finally {
      running = false;
      if (pending.size) { const next = [...pending]; pending = new Set(); void run(next); }
    }
  };

  const ring = (payload: unknown) => {
    tablesFromRings([payload]).forEach((t) => pending.add(t));
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const next = [...pending]; pending = new Set(); void run(next);
    }, RING_DEBOUNCE_MS);
  };

  const channel = supabase
    .channel(`sync:${userId}`, { config: { private: true } })
    .on("broadcast", { event: "changed" }, (msg) => ring(msg.payload))
    .subscribe();

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    void supabase.removeChannel(channel);
  };
}
