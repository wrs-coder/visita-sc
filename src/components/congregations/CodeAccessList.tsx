// Congregações → "Acessos por código": quem entrou com o código da congregação
// (nome, usuário do JW Hub, aparelhos e último uso). Só o superintendente vê e desconecta.
import { formatDistanceToNow, parseISO } from "date-fns";
import { Laptop, Loader2, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { CodeAccessDevice } from "@/lib/guest-access.functions";
import { getDateLocale } from "@/lib/date-locale";

export interface CodeAccessMember { key: string; name: string; jwUsername: string; devices: CodeAccessDevice[] }

/** Junta os aparelhos do mesmo usuário do JW Hub, na ordem em que vieram. */
export function groupCodeAccess(devices: CodeAccessDevice[]): CodeAccessMember[] {
  const map = new Map<string, CodeAccessMember>();
  for (const d of devices) {
    const key = d.jwUsername.trim().toLowerCase();
    const m = map.get(key);
    if (m) m.devices.push(d);
    else map.set(key, { key, name: `${d.firstName} ${d.lastName}`.trim(), jwUsername: d.jwUsername, devices: [d] });
  }
  return [...map.values()];
}

export function CodeAccessList({ devices, fromCopy, busy, onRefresh, onDisconnect, onDisconnectAll }: {
  devices: CodeAccessDevice[];
  fromCopy: boolean;
  busy: string | null;
  onRefresh: () => void;
  onDisconnect: (d: CodeAccessDevice) => void;
  onDisconnectAll: () => void;
}) {
  const { t, i18n } = useTranslation();
  const members = groupCodeAccess(devices);
  const when = (iso: string) => {
    try { return t("guestAccess.sc.lastUsed", { when: formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: getDateLocale(i18n.language) }) }); } catch { return ""; }
  };
  return (
    <section className="space-y-2" aria-label={t("guestAccess.sc.title")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">{t("guestAccess.sc.title")} ({members.length})</span>
        </div>
        <Button type="button" variant="ghost" size="icon" className="h-9 w-9" disabled={busy !== null} onClick={onRefresh} aria-label={t("guestAccess.sc.refresh")}>
          {busy === "load" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("guestAccess.sc.help")}</p>
      {fromCopy && <p className="text-xs text-muted-foreground">{t("guestAccess.sc.offline")}</p>}
      {members.length === 0 ? <p className="text-xs text-muted-foreground">{t("guestAccess.sc.empty")}</p> : (
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.key} className="rounded-lg border bg-card p-2">
              <div className="min-w-0 px-1">
                <div className="truncate font-medium">{m.name}</div>
                <div className="truncate text-xs text-muted-foreground">JW Hub: <span className="font-mono">{m.jwUsername}</span> · {t("guestAccess.sc.count", { count: m.devices.length })}</div>
              </div>
              <ul className="mt-1 divide-y">
                {m.devices.map((d) => (
                  <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-1 py-2">
                    {d.kind === "phone" ? <Smartphone className="h-4 w-4 shrink-0 text-muted-foreground" /> : <Laptop className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0">
                      <div className="truncate text-sm">{d.label || t("guestAccess.sc.unnamed")}</div>
                      <div className="truncate text-xs text-muted-foreground">{when(d.lastSeenAt)}</div>
                    </div>
                    <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" disabled={busy !== null || fromCopy} onClick={() => onDisconnect(d)}>
                      {busy === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.disconnect")}
                    </Button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {devices.length > 1 && (
        <Button type="button" variant="outline" className="h-10 w-full rounded-full" disabled={busy !== null || fromCopy} onClick={onDisconnectAll}>
          {busy === "all" && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{t("guestAccess.sc.disconnectAll")}
        </Button>
      )}
      {members.length > 0 && <p className="text-xs text-muted-foreground">{t("guestAccess.sc.changeCodeHint")}</p>}
    </section>
  );
}
