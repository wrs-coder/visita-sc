// Meu Perfil → Configurações → Aparelhos conectados.
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Laptop, Loader2, RefreshCw, Smartphone, MonitorSmartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { appConfirm } from "@/components/ui/app-dialogs";
import { listDevices, revokeDevice, revokeOtherDevices, type AccountDevice } from "@/lib/account-devices.functions";
import { useAuth } from "@/hooks/use-auth";
import { getDateLocale } from "@/lib/date-locale";

export function ConnectedDevicesCard() {
  const { t, i18n } = useTranslation();
  const fnList = useServerFn(listDevices);
  const fnRevoke = useServerFn(revokeDevice);
  const fnRevokeAll = useServerFn(revokeOtherDevices);
  const [devices, setDevices] = useState<AccountDevice[] | null>(null);
  const [fromCopy, setFromCopy] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // A lista vem sempre do servidor; sem sinal, mostra a última vista neste aparelho.
  const { user } = useAuth();
  const copyKey = user ? `visita-sc:devices-last:${user.id}` : null;
  const load = useCallback(async () => {
    const lastSeen = () => {
      try { return copyKey ? (JSON.parse(localStorage.getItem(copyKey) ?? "null") as AccountDevice[] | null) : null; } catch { return null; }
    };
    setBusy((b) => b ?? "load");
    try {
      const r = await fnList();
      if (!r.ok) throw new Error(r.error);
      setDevices(r.devices);
      setFromCopy(false);
      try { if (copyKey) localStorage.setItem(copyKey, JSON.stringify(r.devices)); } catch { /* quota */ }
    } catch {
      setDevices((d) => d ?? lastSeen() ?? []);
      setFromCopy(true);
    } finally {
      setBusy((b) => (b === "load" ? null : b));
    }
  }, [fnList, copyKey]);
  useEffect(() => { void load(); }, [load]);

  const nameOf = (d: AccountDevice) => d.label || t("account.devices.unnamed");
  const when = (iso: string | null) => {
    if (!iso) return "";
    try { return t("account.devices.lastUsed", { when: formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: getDateLocale(i18n.language) }) }); } catch { return ""; }
  };

  const disconnect = async (d: AccountDevice) => {
    if (!await appConfirm({ title: t("account.devices.confirmOne"), description: t("account.devices.confirmOneDesc", { name: nameOf(d) }), confirmLabel: t("account.devices.disconnect"), destructive: true })) return;
    setBusy(d.sessionId);
    try {
      const r = await fnRevoke({ data: { sessionId: d.sessionId } });
      if (!r.ok) { toast.error(r.error); return; }
      setDevices((list) => (list ?? []).filter((x) => x.sessionId !== d.sessionId));
      toast.success(t("account.devices.done"));
    } catch {
      toast.error(t("account.devices.fail"));
    } finally {
      setBusy(null);
    }
  };

  const disconnectAll = async () => {
    if (!await appConfirm({ title: t("account.devices.confirmAll"), description: t("account.devices.confirmAllDesc"), confirmLabel: t("account.devices.disconnect"), destructive: true })) return;
    setBusy("all");
    try {
      const r = await fnRevokeAll();
      if (!r.ok) { toast.error(r.error); return; }
      setDevices((list) => (list ?? []).filter((x) => x.current));
      toast.success(t("account.devices.doneAll"));
    } catch {
      toast.error(t("account.devices.fail"));
    } finally {
      setBusy(null);
    }
  };

  const others = (devices ?? []).filter((d) => !d.current).length;
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2"><MonitorSmartphone className="h-4 w-4 shrink-0 text-primary" /> <span className="truncate">{t("account.devices.title")}</span></span>
          <Button type="button" variant="ghost" size="sm" onClick={() => void load()} disabled={busy !== null} aria-label={t("account.devices.refresh")}>
            {busy === "load" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">{t("account.devices.help")}</p>
        {fromCopy && <p className="text-xs text-muted-foreground">{t("account.devices.offline")}</p>}
        {devices && devices.length === 0 && <p className="text-sm text-muted-foreground">{t("account.devices.empty")}</p>}
        {!!devices?.length && (
          <ul className="divide-y rounded-2xl border">
            {devices.map((d) => (
              <li key={d.sessionId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
                {d.kind === "phone" ? <Smartphone className="h-5 w-5 shrink-0 text-muted-foreground" /> : <Laptop className="h-5 w-5 shrink-0 text-muted-foreground" />}
                <div className="min-w-0">
                  <div className="truncate font-medium">{nameOf(d)}</div>
                  <div className={d.current ? "text-xs font-medium text-primary" : "text-xs text-muted-foreground"}>
                    {d.current ? t("account.devices.thisDevice") : when(d.lastUsedAt)}
                  </div>
                </div>
                {!d.current && (
                  <Button type="button" variant="outline" size="sm" className="rounded-full" disabled={busy !== null || fromCopy} onClick={() => void disconnect(d)}>
                    {busy === d.sessionId ? <Loader2 className="h-4 w-4 animate-spin" /> : t("account.devices.disconnect")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {others > 1 && (
          <Button type="button" variant="outline" className="w-full rounded-full" disabled={busy !== null || fromCopy} onClick={() => void disconnectAll()}>
            {busy === "all" && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}{t("account.devices.disconnectAll")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
