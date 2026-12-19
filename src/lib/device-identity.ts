// Identidade deste aparelho para a lista "Aparelhos conectados": uma chave
// aleatória guardada só aqui e o nome legível do aparelho.
import { deviceLabelFromUA, type DeviceLabel } from "@/lib/device-label";

const KEY = "visita-sc:device-key";

export function deviceKey(): string {
  try {
    const cur = localStorage.getItem(KEY);
    if (cur && /^[a-f0-9]{48}$/.test(cur)) return cur;
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const next = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(KEY, next);
    return next;
  } catch {
    return "";
  }
}

export function describeDevice(): DeviceLabel {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  const native = !!cap?.isNativePlatform?.();
  return deviceLabelFromUA(typeof navigator === "undefined" ? "" : navigator.userAgent, native);
}

/** Lê o identificador da entrada (session_id) de dentro do token, sem validar. */
export function sessionIdFromToken(token: string | null | undefined): string | null {
  try {
    const part = token?.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const sid = (JSON.parse(json) as { session_id?: unknown }).session_id;
    return typeof sid === "string" ? sid : null;
  } catch {
    return null;
  }
}
