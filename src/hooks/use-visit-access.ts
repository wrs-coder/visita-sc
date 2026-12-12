// O que aparece nesta visita: recursos ligados e campos pedidos aos anciãos.
// Superintendente: lê a própria escolha guardada no aparelho (vale na hora,
// mesmo sem a nuvem). Anciãos: leem o que o servidor calculou para a visita.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useVisitTemplateExtras } from "@/hooks/use-visit-template-extras";
import { readFnWithMirrorSafe } from "@/lib/local-first";
import { listActions, runOrQueue, type ActionResult } from "@/lib/action-queue";

const QUEUED: ActionResult = { ok: true };
import { getVisitFeatureSettings } from "@/lib/visit-features.functions";
import {
  effectiveDisabled, featureOn, fieldRequested, hiddenFromElders, normalizeDisabled,
  type FeatureKey, type RequestPart, type RequestedMap,
} from "@/lib/visit-features";
import {
  emptyFeatureStore, readFeatureStore, subscribeFeatureStore, writeAccountFeatures, writeVisitOverrides,
} from "@/lib/visit-features-store";

const hasPending = (action: string) => listActions().some((a) => a.action === action);

/** Escolha da conta do superintendente (cópia do aparelho, conferida com a nuvem em segundo plano). */
export function useAccountFeatures() {
  const { user, role } = useAuth();
  const userId = role === "superintendent" ? (user?.id ?? null) : null;
  const store = useSyncExternalStore(subscribeFeatureStore, () => readFeatureStore(userId), emptyFeatureStore);
  const fn = useServerFn(getVisitFeatureSettings);
  useQuery({
    queryKey: ["visit-feature-settings", userId ?? "none"],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data: res } = await readFnWithMirrorSafe(`visit-feature-settings:${userId}`, () => fn());
      // Uma mudança ainda na fila do aparelho vence a resposta antiga da nuvem.
      if (res?.ok && userId && !hasPending("features.set")) {
        const next = normalizeDisabled(res.disabled);
        if (JSON.stringify(next) !== JSON.stringify(readFeatureStore(userId).disabled)) writeAccountFeatures(userId, next);
      }
      return res?.ok ?? false;
    },
  });

  const save = useCallback(async (disabled: FeatureKey[]) => {
    if (!userId) return { ok: false, queued: false };
    if (!writeAccountFeatures(userId, disabled)) return { ok: false, queued: false };
    const r = await runOrQueue("features.set", { disabled }, { area: "settings", coalesceKey: "features.set", queuedResult: QUEUED });
    return { ok: r.ok, queued: !!r.queued, error: r.error ?? null };
  }, [userId]);

  return { userId, disabled: store.disabled, overridesByVisit: store.overrides, save };
}

export function useVisitAccess(visitId: string | null | undefined) {
  const { role } = useAuth();
  const isSuper = role === "superintendent";
  const extras = useVisitTemplateExtras(visitId);
  const account = useAccountFeatures();
  const qc = useQueryClient();
  const serverOverrides = extras.access?.overrides;
  const localOverrides = visitId ? account.overridesByVisit[visitId] : undefined;
  const overrides = useMemo(() => (isSuper ? (localOverrides ?? serverOverrides ?? {}) : (serverOverrides ?? {})), [isSuper, localOverrides, serverOverrides]);
  const disabled = useMemo<FeatureKey[]>(
    () => (isSuper ? effectiveDisabled(account.disabled, overrides) : (extras.access?.disabled ?? [])),
    [isSuper, account.disabled, overrides, extras.access?.disabled],
  );
  const requested: RequestedMap = extras.access?.requested ?? EMPTY_REQUESTED;

  const on = useCallback((k: FeatureKey) => featureOn(disabled, k), [disabled]);
  /** O campo aparece para quem está usando? (superintendente vê sempre) */
  const asks = useCallback((part: RequestPart, field: string) => fieldRequested(requested, part, field, isSuper), [requested, isSuper]);
  /** Só para o superintendente: este campo está oculto para os anciãos? */
  const hidden = useCallback((part: RequestPart, field: string) => isSuper && hiddenFromElders(requested, part, field), [requested, isSuper]);

  const saveOverrides = useCallback(async (next: Partial<Record<FeatureKey, boolean>>) => {
    if (!visitId || !account.userId) return { ok: false, queued: false };
    if (!writeVisitOverrides(account.userId, visitId, next)) return { ok: false, queued: false };
    const r = await runOrQueue("features.visit", { visitId, overrides: next }, { area: "settings", coalesceKey: `features.visit:${visitId}`, queuedResult: QUEUED });
    if (r.ok && !r.queued) qc.invalidateQueries({ queryKey: ["visit-template-extras", visitId] });
    return { ok: r.ok, queued: !!r.queued, error: r.error ?? null };
  }, [visitId, account.userId, qc]);

  return { isSuper, disabled, accountDisabled: account.disabled, overrides, requested, on, asks, hidden, saveOverrides };
}

const EMPTY_REQUESTED: RequestedMap = {};
