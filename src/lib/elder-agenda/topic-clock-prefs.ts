// Preferências do relógio da Pauta: só neste aparelho, nunca entram na pauta salva.
import { useEffect, useState } from "react";
import { TIMER_THEMES, type TimerThemeId } from "@/lib/timer-theme";

export interface ClockPrefs {
  /** Onde o relógio fica no modo leitura. */ pos: "fixed" | "float";
  theme: TimerThemeId; /** Tamanho do tempo (0.85 a 1.5). */ scale: number;
  /** Som e vibração ao fim do tempo de cada tópico. */ sound: boolean;
  /** Aviso "esqueceu de iniciar" na tela cheia. */ remind: boolean;
  /** Marcar o tópico atual como tratado passa ao próximo. */ autoNext: boolean;
  /** Tela acesa enquanto conta. */ awake: boolean;
  /** Superintendente: enviar o relógio aos anciãos conectados. */ send: boolean;
  /** Regressiva ("faltam") ou cronômetro (tempo usado). */ mode: "down" | "up";
  /** Posição do cartão flutuante (px a partir da direita/baixo). */ fx: number; fy: number;
}
export const DEFAULT_CLOCK_PREFS: ClockPrefs = { pos: "fixed", theme: "auto", scale: 1, sound: false, remind: true, autoNext: true, awake: true, send: true, mode: "down", fx: 12, fy: 88 };
export const SCALE_MIN = 0.85, SCALE_MAX = 1.5, SCALE_STEP = 0.15;
const KEY = "agendaClock.prefs";
const EVT = "agenda-clock-prefs";

export function normalizePrefs(raw: unknown): ClockPrefs {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_CLOCK_PREFS;
  const b = (k: keyof ClockPrefs) => (typeof o[k] === "boolean" ? (o[k] as boolean) : (d[k] as boolean));
  const n = (k: "scale" | "fx" | "fy", min: number, max: number) => {
    const v = o[k]; return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d[k];
  };
  const theme = TIMER_THEMES.some((t) => t.id === o["theme"]) ? (o["theme"] as TimerThemeId) : d.theme;
  return {
    pos: o["pos"] === "float" ? "float" : "fixed", theme, scale: n("scale", SCALE_MIN, SCALE_MAX),
    sound: b("sound"), remind: b("remind"), autoNext: b("autoNext"), awake: b("awake"), send: b("send"),
    mode: o["mode"] === "up" ? "up" : "down", fx: n("fx", 0, 4000), fy: n("fy", 0, 4000),
  };
}
export function readClockPrefs(): ClockPrefs {
  try { const r = localStorage.getItem(KEY); if (r) return normalizePrefs(JSON.parse(r)); } catch { /* sem preferência */ }
  return DEFAULT_CLOCK_PREFS;
}
export function writeClockPrefs(patch: Partial<ClockPrefs>): ClockPrefs {
  const next = normalizePrefs({ ...readClockPrefs(), ...patch });
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { console.error("[Pauta] relógio: preferência não guardada", e); }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVT));
  return next;
}
export function useClockPrefs(): [ClockPrefs, (patch: Partial<ClockPrefs>) => void] {
  const [p, setP] = useState<ClockPrefs>(DEFAULT_CLOCK_PREFS);
  useEffect(() => {
    const r = () => setP(readClockPrefs()); r();
    window.addEventListener(EVT, r);
    return () => window.removeEventListener(EVT, r);
  }, []);
  return [p, (patch) => setP(writeClockPrefs(patch))];
}

/** Bip curto (sem arquivos de som) e vibração ao fim do tempo do tópico. */
export function playTopicEnd(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      const ctx = new AC();
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 880; g.gain.value = 0.2;
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.3); o.stop(ctx.currentTime + i * 0.3 + 0.18);
      }
      window.setTimeout(() => { void ctx.close(); }, 1300);
    }
  } catch (e) { console.warn("[Pauta] relógio: som indisponível", e); }
  try { if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]); } catch { /* sem vibração */ }
}
