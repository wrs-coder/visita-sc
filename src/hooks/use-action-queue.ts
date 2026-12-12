// Envia a fila de ações do aparelho quando há sinal: ao abrir, quando a
// internet volta, quando a nuvem volta e ao voltar para o app. Com a fila
// vazia não faz nenhuma chamada ao servidor.
import { useEffect, useState } from "react";
import { ACTION_QUEUE_EVENT, actionCounts, actionQueueSize, flushActions, listRefusedActions, type ActionArea, type QueuedAction } from "@/lib/action-queue";
import { CLOUD_STATUS_EVENT, isCloudDown } from "@/lib/cloud-status";
import { STORAGE_FULL_EVENT } from "@/lib/storage-warning";
import { toast } from "sonner";

export function useActionQueueFlush(): void {
  useEffect(() => {
    const run = () => { if (actionQueueSize() > 0) void flushActions().catch(() => undefined); };
    // Sinal de volta: envia já, sem esperar o intervalo da última tentativa.
    const runNow = () => { if (actionQueueSize() > 0 && !isCloudDown()) void flushActions(true).catch(() => undefined); };
    const onVisible = () => { if (document.visibilityState === "visible") run(); };
    const onFull = () => toast.warning("Pouco espaço neste aparelho", { description: "Algumas cópias não puderam ser guardadas. Libere espaço para continuar usando sem a nuvem." });
    run();
    window.addEventListener("online", runNow);
    window.addEventListener(CLOUD_STATUS_EVENT, runNow);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(STORAGE_FULL_EVENT, onFull);
    return () => {
      window.removeEventListener("online", runNow);
      window.removeEventListener(CLOUD_STATUS_EVENT, runNow);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(STORAGE_FULL_EVENT, onFull);
    };
  }, []);
}

const EMPTY: Record<ActionArea, number> = { program: 0, agenda: 0, messages: 0, schedule: 0, settings: 0 };

/** Contagem por área e lista de mudanças não aceitas, sempre em dia. */
export function useActionQueueState(): { counts: Record<ActionArea, number>; total: number; refused: QueuedAction[] } {
  const [state, setState] = useState({ counts: EMPTY, total: 0, refused: [] as QueuedAction[] });
  useEffect(() => {
    const sync = () => setState({ counts: actionCounts(), total: actionQueueSize(), refused: listRefusedActions() });
    sync();
    window.addEventListener(ACTION_QUEUE_EVENT, sync);
    return () => window.removeEventListener(ACTION_QUEUE_EVENT, sync);
  }, []);
  return state;
}
