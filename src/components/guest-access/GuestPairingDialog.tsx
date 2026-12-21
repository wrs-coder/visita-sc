// "Entrar em outro aparelho": o aparelho já liberado mostra um código de 6
// dígitos (5 minutos, uso único) e o QR Code que abre a entrada no outro aparelho.
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Qr } from "@/components/circuit/TimerMirrorSheet";
import { createGuestPairing } from "@/lib/guest-access.functions";
import { guestDeviceKey, pairingUrl } from "@/lib/guest-access";
import { mirrorOrigin } from "@/lib/big-events/timer-mirror-link";

export function GuestPairingDialog({ open, onOpenChange, inviteCode }: { open: boolean; onOpenChange: (v: boolean) => void; inviteCode: string }) {
  const { t } = useTranslation();
  const fn = useServerFn(createGuestPairing);
  const [state, setState] = useState<{ code: string; until: number } | { error: string } | null>(null);
  const [left, setLeft] = useState(0);

  const generate = useCallback(async () => {
    setState(null);
    const key = guestDeviceKey(inviteCode);
    if (!key) { setState({ error: t("guestAccess.pairing.fail") }); return; }
    try {
      const r = await fn({ data: { inviteCode, deviceKey: key } });
      setState(r.ok ? { code: r.code, until: Date.parse(r.expiresAt) } : { error: r.error });
    } catch {
      setState({ error: t("guestAccess.pairing.fail") });
    }
  }, [fn, inviteCode, t]);

  useEffect(() => { if (open) void generate(); else setState(null); }, [open, generate]);
  const until = state && "until" in state ? state.until : 0;
  useEffect(() => {
    if (!until) return;
    const tick = () => setLeft(Math.max(0, Math.round((until - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until]);

  const live = state && "code" in state && left > 0 ? state : null;
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("guestAccess.pairing.title")}</DialogTitle>
          <DialogDescription>{t("guestAccess.pairing.help")}</DialogDescription>
        </DialogHeader>
        {!state && <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t("guestAccess.pairing.loading")}</div>}
        {state && "error" in state && <p className="py-4 text-center text-sm text-destructive">{state.error}</p>}
        {state && "code" in state && (
          <div className="space-y-3 text-center">
            <div className={`font-mono text-4xl font-bold tracking-[0.3em] ${live ? "" : "text-muted-foreground line-through"}`} aria-label={t("guestAccess.identify.pairCode")}>{state.code}</div>
            <p className={`text-sm ${live ? "text-muted-foreground" : "text-destructive"}`}>{live ? t("guestAccess.pairing.expires", { time }) : t("guestAccess.pairing.expired")}</p>
            {live && <Qr value={pairingUrl(mirrorOrigin(), inviteCode, state.code)} />}
            <p className="text-xs text-muted-foreground">{t("guestAccess.pairing.limit")}</p>
          </div>
        )}
        {state && <Button type="button" variant="outline" className="h-11 w-full rounded-full" onClick={() => void generate()}><RefreshCw className="mr-2 h-4 w-4" />{t("guestAccess.pairing.newCode")}</Button>}
      </DialogContent>
    </Dialog>
  );
}
