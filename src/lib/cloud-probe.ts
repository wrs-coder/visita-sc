// Pergunta rápida "a nuvem está fora?" para decidir se uma resposta negativa
// é recusa de verdade ou só o servidor parado. Nunca lança.
import { isCloudDown, probeCloud } from "@/lib/cloud-status";

export async function cloudIsDownNow(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  if (!base || !key) return isCloudDown();
  try {
    const { rawFetch } = await import("@/lib/connection-mode");
    return await probeCloud((u, i) => rawFetch(u, i), base, key);
  } catch {
    return true;
  }
}
