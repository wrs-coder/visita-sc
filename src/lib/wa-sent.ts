// Marca "enviado" das confirmações por WhatsApp: só neste aparelho, apenas um
// lembrete de que a conversa foi aberta. Nada vai para o servidor.
import { useSyncExternalStore } from "react";

const KEY = "waConfirm.sent";
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const EVENT = "wa-sent-change";
const EMPTY: Record<string, number> = {};

let cache: Record<string, number> | null = null;

/** Lê o mapa id → quando foi marcado, descartando marcas antigas. */
export function parseSent(raw: string | null, now: number): Record<string, number> {
  if (!raw) return {};
  try {
    const o: unknown = JSON.parse(raw);
    if (!o || typeof o !== "object") return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      if (typeof v === "number" && now - v < MAX_AGE_MS) out[k] = v;
    }
    return out;
  } catch (err) {
    console.error("[WhatsApp] marcas de enviado ilegíveis:", err);
    return {};
  }
}

function read(): Record<string, number> {
  if (cache) return cache;
  try { cache = parseSent(localStorage.getItem(KEY), Date.now()); } catch (err) { console.error("[WhatsApp] leitura das marcas:", err); cache = {}; }
  return cache;
}

export function setWaSent(id: string, sent: boolean): void {
  const next = { ...read() };
  if (sent) next[id] = Date.now(); else delete next[id];
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (err) { console.error("[WhatsApp] gravação das marcas:", err); }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** Mapa das designações já marcadas como enviadas neste aparelho. */
export function useWaSent(): Record<string, number> {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
