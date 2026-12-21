// Pedidos de acesso por código aguardando a aprovação do superintendente: contagem
// compartilhada (uma consulta pequena ao abrir o Início ou Congregações, sem
// temporizador) e o cartão do Início. Nunca aparece sobre esboços ou anotações.
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

let cache: { user: string; at: number; byCongregation: Record<string, number> } | null = null;
const listeners = new Set<() => void>();
const TTL = 60_000;

/** A tela de Congregações já carregou a lista: aproveita a contagem dela, sem nova consulta. */
export function setPendingCodeAccess(userId: string, congregationIds: string[]): void {
  const byCongregation: Record<string, number> = {};
  for (const id of congregationIds) byCongregation[id] = (byCongregation[id] ?? 0) + 1;
  cache = { user: userId, at: Date.now(), byCongregation };
  listeners.forEach((fn) => fn());
}

export function usePendingCodeAccess(opts: { fetch: boolean } = { fetch: false }): { total: number; byCongregation: Record<string, number> } {
  const { user, role } = useAuth();
  const [, bump] = useState(0);
  useEffect(() => {
    const fn = () => bump((n) => n + 1);
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);
  useEffect(() => {
    if (!opts.fetch || !user || role !== "superintendent") return;
    if (cache && cache.user === user.id && Date.now() - cache.at < TTL) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    let alive = true;
    void supabase.from("congregation_access_devices").select("congregation_id").is("approved_at", null).is("revoked_at", null).limit(500)
      .then(({ data, error }) => { if (alive && !error && data) setPendingCodeAccess(user.id, data.map((r) => r.congregation_id)); });
    return () => { alive = false; };
  }, [opts.fetch, user, role]);
  const mine = cache && user && cache.user === user.id ? cache.byCongregation : {};
  return { total: Object.values(mine).reduce((a, b) => a + b, 0), byCongregation: mine };
}

/** Cartão do Início: só aparece quando há pedido aguardando. */
export function CodeAccessPendingCard() {
  const { t } = useTranslation();
  const { total } = usePendingCodeAccess({ fetch: true });
  if (total === 0) return null;
  return (
    <Link to="/congregacoes" className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm shadow-card active:bg-muted">
      <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
      <span className="min-w-0">{t("guestAccess.sc.pendingCard", { count: total, defaultValue: total === 1 ? "1 ancião aguarda a sua aprovação" : `${total} anciãos aguardam a sua aprovação` })}</span>
      <span className="inline-flex items-center text-xs font-medium text-primary">{t("guestAccess.sc.pendingSee", { defaultValue: "Ver" })}<ChevronRight className="h-4 w-4" /></span>
    </Link>
  );
}
