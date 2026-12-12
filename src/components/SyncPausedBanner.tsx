// Faixa fina "Sincronização parada": aparece só quando o servidor recusou de
// verdade a conta guardada (ex.: senha trocada). Nada é apagado e a tela
// continua aberta; a pessoa confirma a senha aqui mesmo para voltar a
// sincronizar. Também é quem tenta, em silêncio, sair do Modo Offline
// provisório da entrada por PIN quando há sinal.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, RefreshCwOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CLOUD_STATUS_EVENT } from "@/lib/cloud-status";
import { isOfflineMode, setMode } from "@/lib/connection-mode";
import { clearOfflineSession, readOfflineSession } from "@/lib/offline-session";
import { flushQueue } from "@/lib/offline-queue";
import { RESUME_OK_EVENT, RESUME_REFUSED_EVENT, resumeOnline } from "@/lib/resume-online";
import { readSessionBackup } from "@/lib/session-backup";

export function SyncPausedBanner({ hidden = false }: { hidden?: boolean }) {
  const { t } = useTranslation();
  const [refused, setRefused] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tryResume = () => { void resumeOnline(); };
    const onVisible = () => { if (document.visibilityState === "visible") tryResume(); };
    const onRefused = () => setRefused(true);
    const onOk = () => { setRefused(false); setOpen(false); };
    // Só age com o Modo Offline ligado; fora dele não faz nenhuma chamada.
    tryResume();
    window.addEventListener("online", tryResume);
    window.addEventListener(CLOUD_STATUS_EVENT, tryResume);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(RESUME_REFUSED_EVENT, onRefused);
    window.addEventListener(RESUME_OK_EVENT, onOk);
    return () => {
      window.removeEventListener("online", tryResume);
      window.removeEventListener(CLOUD_STATUS_EVENT, tryResume);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(RESUME_REFUSED_EVENT, onRefused);
      window.removeEventListener(RESUME_OK_EVENT, onOk);
    };
  }, []);

  if (!refused || hidden) return null;

  const email = readOfflineSession()?.email ?? (readSessionBackup()?.user.email ?? null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    const wasOffline = isOfflineMode();
    // O Modo Offline bloqueia a conversa com a nuvem: abre só para esta entrada.
    if (wasOffline) setMode("online");
    try {
      const result = await Promise.race([
        supabase.auth.signInWithPassword({ email, password }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 12000)),
      ]);
      if (result && !result.error && result.data.session) {
        clearOfflineSession();
        setRefused(false);
        setOpen(false);
        setPassword("");
        toast.success(t("syncPaused.resumed"));
        void flushQueue().catch(() => undefined);
        return;
      }
      if (wasOffline) setMode("offline");
      toast.error(result?.error ? t("syncPaused.wrongPassword") : t("syncPaused.noAnswer"));
    } catch {
      if (wasOffline) setMode("offline");
      toast.error(t("syncPaused.noAnswer"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div role="status" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b bg-muted px-3 py-1.5 text-foreground safe-x">
        <RefreshCwOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{t("syncPaused.title")}</span>
          <span className="block truncate text-xs text-muted-foreground">{t("syncPaused.subtitle")}</span>
        </span>
        <Button size="sm" variant="outline" className="shrink-0" onClick={() => setOpen(true)}>
          {t("syncPaused.action")}
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("syncPaused.dialogTitle")}</DialogTitle>
            <DialogDescription>{t("syncPaused.dialogDesc")}</DialogDescription>
          </DialogHeader>
          {email ? (
            <form onSubmit={submit} className="space-y-3">
              <p className="truncate text-sm text-muted-foreground">{email}</p>
              <div className="space-y-1.5">
                <Label htmlFor="sync-paused-password">{t("syncPaused.password")}</Label>
                <Input id="sync-paused-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={busy || !password}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t("syncPaused.confirm")}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">{t("syncPaused.noEmail")}</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
