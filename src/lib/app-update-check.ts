// Verificação de nova versão do aplicativo instalado (APK/AAB).
//
// O app não consulta a Play Store diretamente (exigiria conta de serviço do
// Google). Em vez disso compara a própria versão com a publicada no endpoint
// /api/public/version do domínio ativo. Roda apenas no app instalado, com
// rede, no máximo uma vez a cada 6 horas.

import { isNativeApp, resolveApiUrl } from "@/lib/api-origin";
import type { ReleaseSection, ReleaseAudience } from "./release-notes";

// Versão desta casca — manter igual a package.json / build.gradle / LoginForm.
export const APP_VERSION = "7.5.1";
/** Código da versão Android (versionCode do build.gradle), mostrado no menu. */
export const APP_VERSION_CODE = "68";

const LAST_CHECK_KEY = "visita-sc:last-update-check";
const DISMISS_KEY = "visita-sc:update-dismissed";
const CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 min — "Agora não" cobre o resto do dia
const FETCH_TIMEOUT_MS = 8000;

export type ReleaseNoteSection = ReleaseSection;

/** Aceita só seções bem formadas, com limites de tamanho. */
export function normalizeReleaseNotes(raw: unknown): ReleaseNoteSection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 20)
    .filter(
      (s): s is ReleaseNoteSection =>
        !!s &&
        typeof (s as ReleaseNoteSection).title === "string" &&
        Array.isArray((s as ReleaseNoteSection).items),
    )
    .map((s) => ({
      ...(Array.isArray(s.audience) ? { audience: s.audience.filter((a): a is ReleaseAudience => ["super", "elder", "wife", "all"].includes(a)) } : {}),
      title: s.title.slice(0, 80),
      items: s.items
        .filter((i): i is string => typeof i === "string")
        .slice(0, 12)
        .map((i) => i.slice(0, 200)),
    }))
    .filter((s) => s.items.length > 0 && (!s.audience || s.audience.length > 0));
}

export type UpdateCheckResult = {
  latest: string;
  minSupported: string;
  current: string;
  notes: ReleaseNoteSection[];
  /** true quando existe versão mais nova disponível. */
  updateAvailable: boolean;
  /** true quando a versão instalada ficou abaixo do mínimo suportado. */
  belowMinimum: boolean;
};

/** Compara versões semânticas: >0 se a>b, <0 se a<b, 0 se iguais. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function safeGet(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage?.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** "Agora não" vale até o fim do dia — o aviso mole reaparece no dia seguinte. */
export function dismissUpdateForToday(version: string): void {
  safeSet(DISMISS_KEY, `${new Date().toDateString()}:${version}`);
}

export function isUpdateDismissedToday(version: string): boolean {
  return safeGet(DISMISS_KEY) === `${new Date().toDateString()}:${version}`;
}

/** Versão real instalada (Android), com o número fixo como reserva. */
export async function getInstalledVersion(): Promise<string> {
  try {
    const { App } = await import("@capacitor/app");
    const info = await App.getInfo();
    if (info?.version && /^\d+(\.\d+)*$/.test(info.version)) return info.version;
  } catch {
    /* fallback */
  }
  return APP_VERSION;
}

export type VersionPayload = { latest?: string; minSupported?: string; notes?: unknown; tutorial?: unknown };
let versionRequest: Promise<VersionPayload | null> | null = null;
let lastPayload: { at: number; value: VersionPayload } | null = null;
/** Share the existing public response; no extra request when both notices open together. */
export async function fetchVersionPayload(): Promise<VersionPayload | null> {
  if (typeof window === "undefined") return null;
  if (typeof navigator !== "undefined" && !navigator.onLine) return null;
  if (lastPayload && Date.now() - lastPayload.at < CHECK_INTERVAL_MS) return lastPayload.value;
  if (versionRequest) return versionRequest;
  versionRequest = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const url = resolveApiUrl("/api/public/version");
      let response: Response;
      if (isNativeApp()) {
        const { nativeHttpRequest } = await import("@/lib/native-http");
        response = (await nativeHttpRequest(url, { method: "GET", cache: "no-store", signal: controller.signal })).response;
      } else response = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!response.ok) return null;
      const payload = await response.json() as VersionPayload;
      lastPayload = { at: Date.now(), value: payload };
      return payload;
    } catch (err) { console.warn("[Avisos] Não foi possível consultar a publicação:", err); return null; }
    finally { clearTimeout(timer); }
  })();
  try { return await versionRequest; } finally { versionRequest = null; }
}

/**
 * Consulta o endpoint de versão. Retorna null quando não é app instalado,
 * está offline, a última checagem foi recente ou a rede falhou — nunca lança.
 */
export async function checkForAppUpdate(opts?: { force?: boolean }): Promise<UpdateCheckResult | null> {
  if (!isNativeApp()) return null;
  if (typeof navigator !== "undefined" && !navigator.onLine) return null;

  if (!opts?.force) {
    const last = Number(safeGet(LAST_CHECK_KEY) ?? 0);
    if (Date.now() - last < CHECK_INTERVAL_MS) return null;
  }

  try {
    const payload = await fetchVersionPayload();
    const latest = typeof payload?.latest === "string" ? payload.latest : null;
    const minSupported =
      typeof payload?.minSupported === "string" ? payload.minSupported : "0.0.0";
    if (!latest) return null;

    safeSet(LAST_CHECK_KEY, String(Date.now()));
    const current = await getInstalledVersion();

    return {
      latest,
      minSupported,
      current,
      notes: normalizeReleaseNotes(payload?.notes),
      updateAvailable: compareVersions(latest, current) > 0,
      belowMinimum: compareVersions(current, minSupported) < 0,
    };
  } catch {
    return null;
  }
}

/** Abre a página do app na Play Store (market:// com fallback https). */
export function openPlayStore(): void {
  const id = "com.waorodrigues.visitasc";
  const market = `market://details?id=${id}`;
  const web = `https://play.google.com/store/apps/details?id=${id}`;
  try {
    window.location.href = market;
    // Se o market:// não abrir (sem Play Store), cai no link web.
    setTimeout(() => {
      try {
        window.open(web, "_blank", "noopener");
      } catch {
        /* noop */
      }
    }, 1200);
  } catch {
    window.open(web, "_blank", "noopener");
  }
}
