import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth, type Congregation } from "./use-auth";
import { supabase } from "@/integrations/supabase/client";
import { readOneWithMirror } from "@/lib/local-first";
import { activeCircuitId, congCircuitId, getCircuitState, isMultiCircuit } from "@/lib/circuits";

const KEY = "active_congregation_id";
const EVT = "active-congregation-changed";

export function getActiveCongregationOverride(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(KEY);
}

export function setActiveCongregationOverride(id: string | null) {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(KEY) === id) return;
  if (id) localStorage.setItem(KEY, id);
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent(EVT));
}

/** Com mais de um circuito, só vale a congregação do circuito ativo neste aparelho. */
function inActive(row: Record<string, unknown>): boolean {
  const st = getCircuitState();
  const active = activeCircuitId();
  if (!isMultiCircuit(st.circuits) || !active) return true;
  return congCircuitId({ id: String(row["id"]), circuit_id: (row["circuit_id"] as string | null | undefined) ?? null }, st) === active;
}

/**
 * Resolves the effective congregation for the current user.
 * - Superintendents may override via dropdown (stored in localStorage).
 * - Other users always get the congregation from auth context.
 */
export function useActiveCongregation(): Congregation | null {
  const { role, congregation, user } = useAuth();
  const [overrideId, setOverrideId] = useState<string | null>(() =>
    getActiveCongregationOverride(),
  );

  useEffect(() => {
    const handler = () => setOverrideId(getActiveCongregationOverride());
    window.addEventListener(EVT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const shouldFetchOverride =
    role === "superintendent" && !!overrideId && congregation?.id !== overrideId;

  const { data: override } = useQuery({
    queryKey: ["congregations", "byId", overrideId],
    enabled: shouldFetchOverride,
    queryFn: async () => {
      // Local-first: sem servidor, usa o espelho de congregações do aparelho.
      const { row: data } = await readOneWithMirror<Record<string, unknown>>({
        table: "congregations",
        id: overrideId,
        remote: async () =>
          await supabase
            .from("congregations")
            .select("id,name,superintendent_id")
            .eq("id", overrideId!)
            .maybeSingle(),
      });
      return data
        ? ({ ...(data as unknown as Omit<Congregation, "invite_code">), invite_code: "" } as Congregation)
        : null;
    },
  });

  const { data: firstSuperCongregation } = useQuery({
    queryKey: ["congregations", "firstSuperintendentFallback", user?.id, activeCircuitId()],
    enabled: role === "superintendent" && !!user?.id && !overrideId,
    queryFn: async () => {
      const { row: data } = await readOneWithMirror<Record<string, unknown>>({
        table: "congregations",
        remote: async () => {
          let q = supabase
            .from("congregations")
            .select("id,name,superintendent_id,is_active")
            .eq("superintendent_id", user!.id);
          const active = activeCircuitId();
          if (isMultiCircuit(getCircuitState().circuits) && active) q = q.eq("circuit_id", active);
          return await q.order("name").limit(1).maybeSingle();
        },
        filter: (r) => r.superintendent_id === user!.id && inActive(r),
        sort: (a, b) => String(a.name ?? "").localeCompare(String(b.name ?? "")),
      });
      if (data && !inActive(data)) return null;
      return data
        ? ({ ...(data as unknown as Omit<Congregation, "invite_code">), invite_code: "" } as Congregation)
        : null;
    },
  });

  if (role === "superintendent") {
    if (overrideId) return override ?? null;
    return firstSuperCongregation ?? null;
  }
  return congregation;
}
