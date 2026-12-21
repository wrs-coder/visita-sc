// Aviso discreto "Modelo alterado — Atualizar" de uma visita cujo modelo foi alterado
// e ainda não foi aplicado. A lista vem de uma única consulta, guardada por um minuto.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { listPendingVisitUpdates } from "@/lib/visit-update/visit-update.functions";
import { reviewVisitUpdate } from "./VisitUpdateHost";

let cache: { at: number; user: string; ids: string[] } | null = null;
const listeners = new Set<() => void>();
const TTL = 60_000;
export function forgetPendingVisitUpdates() { cache = null; listeners.forEach((fn) => fn()); }

export function usePendingVisitUpdates(): Set<string> {
  const { user, role } = useAuth();
  const fn = useServerFn(listPendingVisitUpdates);
  const [ids, setIds] = useState<string[]>(() => (cache && cache.user === user?.id ? cache.ids : []));
  useEffect(() => {
    if (!user || role !== "superintendent") return;
    let alive = true;
    const load = () => {
      if (cache && cache.user === user.id && Date.now() - cache.at < TTL) { setIds(cache.ids); return; }
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      fn().then((r) => { cache = { at: Date.now(), user: user.id, ids: r.visitIds }; if (alive) setIds(r.visitIds); }).catch(() => undefined);
    };
    load();
    listeners.add(load);
    return () => { alive = false; listeners.delete(load); };
  }, [fn, user, role]);
  return new Set(ids);
}

export function VisitUpdateChip({ visitId, pending, className = "" }: { visitId: string | null | undefined; pending: Set<string>; className?: string }) {
  const { t } = useTranslation();
  if (!visitId || !pending.has(visitId)) return null;
  return (
    <button
      type="button"
      onClick={() => { void reviewVisitUpdate({ visitId }).then((o) => { if (o === "applied" || o === "nochange") forgetPendingVisitUpdates(); }); }}
      className={`inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-warning/50 bg-warning/10 px-3 py-1 text-xs font-medium text-foreground active:bg-warning/20 ${className}`}
    >
      <RefreshCw className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 truncate">{t("visitUpdate.chip", { defaultValue: "Modelo alterado — Atualizar" })}</span>
    </button>
  );
}
