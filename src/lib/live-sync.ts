// Sincronização entre os aparelhos da mesma conta (celular, notebook, iPad).
//
// 1. Toque ao vivo: o servidor avisa no tópico privado sync:<user_id> que uma
//    tabela mudou (sem dados). O aparelho baixa só o que mudou (incremental,
//    com exclusões) e avisa a tela aberta para reler a cópia local.
// 2. Conferência ao acordar: ao abrir o app, voltar ao primeiro plano ou a
//    internet voltar, baixa o que os outros aparelhos fizeram.
// Nunca roda sem internet nem no modo off-line; leituras continuam "celular
// primeiro" — isto só atualiza a cópia local em segundo plano.
import { supabase } from "@/integrations/supabase/client";
import { syncTables, supabasePull, supabaseTombstones } from "@/lib/local-sync";
import { MIRROR_TABLES } from "@/lib/mirror-tables";
import { SCREEN_SYNC_EVENT } from "@/lib/screen-sync";
import { isOfflineMode } from "@/lib/connection-mode";

export const WAKE_GAP_MS = 60 * 1000;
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
  let lastWake = 0;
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

  const wake = () => {
    if (Date.now() - lastWake < WAKE_GAP_MS) return;
    lastWake = Date.now();
    void run([...MIRROR_TABLES]);
  };
  const ring = (payload: unknown) => {
    tablesFromRings([payload]).forEach((t) => pending.add(t));
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const next = [...pending]; pending = new Set(); void run(next);
    }, RING_DEBOUNCE_MS);
  };

  let subscribedOnce = false;
  const channel = supabase
    .channel(`sync:${userId}`, { config: { private: true } })
    .on("broadcast", { event: "changed" }, (msg) => ring(msg.payload))
    .subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      // Reconexão: avisos perdidos não são reenviados, então confere tudo.
      if (subscribedOnce) { lastWake = 0; wake(); }
      subscribedOnce = true;
    });

  const onVisible = () => { if (document.visibilityState === "visible") wake(); };
  const onOnline = () => wake();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onOnline);
  // Abertura do app: deixa a tela abrir primeiro pela cópia local.
  const first = window.setTimeout(wake, 2500);

  return () => {
    stopped = true;
    window.clearTimeout(timer);
    window.clearTimeout(first);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
    void supabase.removeChannel(channel);
  };
}
