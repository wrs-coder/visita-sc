import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { setActiveCongregationOverride } from "@/hooks/use-active-congregation";
import { listMyCircuits } from "@/lib/circuits.functions";
import { readFnWithMirrorSafe } from "@/lib/local-first";
import { withNetworkWindow } from "@/lib/net-policy";
import {
  CIRCUITS_EVENT, activeCircuitId, bindCircuitUser, getCircuitState, isMultiCircuit,
  setActiveCircuit, setCircuitState, sortCircuits, type Circuit,
} from "@/lib/circuits";

/**
 * Circuitos do superintendente e o circuito ativo neste aparelho.
 * `load` busca a lista (uma vez, no layout do app); as outras telas só leem.
 */
export function useCircuits(opts: { load?: boolean } = {}) {
  const { user, role, profile } = useAuth();
  const isSuper = role === "superintendent";
  const uid = isSuper ? user?.id ?? null : null;
  // Antes das telas lerem os dados: liga a cópia do aparelho a quem entrou.
  bindCircuitUser(uid);
  const [, bump] = useState(0);
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    window.addEventListener(CIRCUITS_EVENT, on);
    return () => window.removeEventListener(CIRCUITS_EVENT, on);
  }, []);

  const fnList = useServerFn(listMyCircuits);
  const queryClient = useQueryClient();
  /** `fresh` pede a lista ao servidor mesmo havendo cópia no aparelho. */
  const reload = useCallback(async (fresh = false) => {
    if (!uid) return;
    const read = () => readFnWithMirrorSafe("circuits:list", () => fnList());
    const { data } = fresh ? await withNetworkWindow(read) : await read();
    if (data?.ok) setCircuitState({ circuits: data.circuits, congCircuit: data.congCircuit });
  }, [uid, fnList]);
  const load = !!opts.load;
  useEffect(() => { if (load) void reload(); }, [load, reload]);

  const circuits: Circuit[] = uid ? sortCircuits(getCircuitState().circuits) : [];
  const activeId = uid ? activeCircuitId() : null;
  const active = circuits.find((c) => c.id === activeId) ?? null;
  const choose = useCallback((id: string) => {
    if (id === activeCircuitId()) return;
    setActiveCircuit(id);
    // A congregação escolhida pertencia ao circuito anterior.
    setActiveCongregationOverride(null);
    void queryClient.invalidateQueries();
  }, [queryClient]);

  return {
    circuits,
    activeId,
    active,
    multi: isMultiCircuit(circuits),
    /** Nome a mostrar nas telas: circuito ativo ou, sem lista, o do perfil. */
    name: active?.name.trim() || (circuits.length ? null : profile?.circuit?.trim() || null),
    choose,
    reload,
  };
}
