// Identifica este aparelho na lista "Aparelhos conectados" (no máximo uma
// vez a cada 12 horas) e encerra a conta aqui quando outro aparelho pediu.
import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { deviceStatus, registerDevice } from "@/lib/account-devices.functions";
import { isOfflineMode } from "@/lib/connection-mode";
import { describeDevice, deviceKey, sessionIdFromToken } from "@/lib/device-identity";

const STAMP = "visita-sc:device-seen";
const EVERY_MS = 12 * 60 * 60 * 1000;
const CHECK_MS = 60 * 60 * 1000;

export function shouldTouchDevice(stamp: { sid?: string | null; at?: number } | null, sid: string | null, now: number, every = EVERY_MS): boolean {
  if (!stamp || !stamp.at) return true;
  return stamp.sid !== sid || now - stamp.at >= every;
}

function readStamp(): { sid?: string | null; at?: number } | null {
  try { return JSON.parse(localStorage.getItem(STAMP) ?? "null") as { sid?: string | null; at?: number } | null; } catch { return null; }
}

export function DeviceHeartbeat() {
  const { user, session, signOut } = useAuth();
  const { t } = useTranslation();
  const nav = useNavigate();
  const fnRegister = useServerFn(registerDevice);
  const fnStatus = useServerFn(deviceStatus);
  // Funções mais novas sem reiniciar a espera a cada renderização.
  const live = useRef({ signOut, nav, t });
  live.current = { signOut, nav, t };
  const userId = user?.id ?? null;
  const token = session?.access_token ?? null;

  useEffect(() => {
    if (!userId) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const key = deviceKey();
    if (!key) return;
    const sid = sessionIdFromToken(token);
    const stamp = readStamp();
    const now = Date.now();
    const online = !!token && !isOfflineMode();
    // Sem a conta ativa no servidor, só confere (uma vez por hora) se foi desconectado.
    if (online ? !shouldTouchDevice(stamp, sid, now) : !shouldTouchDevice(stamp, stamp?.sid ?? null, now, CHECK_MS)) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const mark = () => { try { localStorage.setItem(STAMP, JSON.stringify({ sid: online ? sid : stamp?.sid ?? null, at: Date.now() })); } catch { /* quota */ } };
      let revoked = false;
      try {
        if (online) {
          const info = describeDevice();
          const r = await fnRegister({ data: { deviceKey: key, label: info.label, platform: info.platform } });
          revoked = r.revoked;
          if (r.ok) mark();
        } else {
          revoked = (await fnStatus({ data: { deviceKey: key } })).revoked;
          mark();
        }
      } catch {
        // Conta recusada pelo servidor: confere se foi um pedido de desconexão.
        try { revoked = (await fnStatus({ data: { deviceKey: key } })).revoked; } catch { /* sem sinal: tenta na próxima abertura */ }
      }
      if (cancelled || !revoked) return;
      try { localStorage.removeItem(STAMP); } catch { /* noop */ }
      toast.warning(live.current.t("account.devices.revokedHere"), { duration: 10000 });
      if (await live.current.signOut()) live.current.nav({ to: "/" });
    }, 4000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [userId, token, fnRegister, fnStatus]);

  return null;
}
