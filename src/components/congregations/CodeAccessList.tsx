// Congregações → "Acessos por código": quem entrou com o código da congregação
// (nome, usuário do JW Hub, aparelhos e último uso). Só o superintendente vê e desconecta.
import { formatDistanceToNow, parseISO } from "date-fns";
import { useState } from "react";
import { Ban, Hourglass, Laptop, Link2, Loader2, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CodeAccessAllowed, CodeAccessBlock, CodeAccessDevice } from "@/lib/guest-access.functions";
import { matchRequest } from "@/lib/elder-list";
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

export function CodeAccessList({ devices: allDevices, blocks, fromCopy, busy, onRefresh, onDisconnectMember, onRemoveDevice, onDisconnectAll, onUnblock, onDecide, allowed = [], onLink }: {
  /** Lista prévia desta congregação: serve para sugerir a quem o pedido pertence. */
  allowed?: CodeAccessAllowed[];
  /** "Vincular": o pedido passa a ser da pessoa da lista, valendo o usuário escolhido. */
  onLink?: (d: CodeAccessDevice, entry: CodeAccessAllowed, keep: "list" | "typed") => void;
  /** Todos os aparelhos da congregação; os que ainda não foram aprovados aparecem em "Aguardando aprovação". */
  devices: CodeAccessDevice[];
  /** Aprova (true) ou recusa (false) pedidos que aguardam. */
  onDecide: (targets: CodeAccessDevice[], approve: boolean) => void;
  blocks: CodeAccessBlock[];
  fromCopy: boolean;
  busy: string | null;
  onRefresh: () => void;
  /** Desconecta o ancião: sai de todos os aparelhos e o usuário fica bloqueado. */
  onDisconnectMember: (m: CodeAccessMember) => void;
  /** Tira só um aparelho de quem tem mais de um (o ancião continua liberado). */
  onRemoveDevice: (d: CodeAccessDevice) => void;
  onDisconnectAll: () => void;
  onUnblock: (jwUsername: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [release, setRelease] = useState("");
  const [link, setLink] = useState<{ d: CodeAccessDevice; entry: CodeAccessAllowed; keep: "list" | "typed" } | null>(null);
  const waiting = allDevices.filter((d) => !d.approvedAt);
  const devices = allDevices.filter((d) => d.approvedAt);
  const members = groupCodeAccess(devices);
  const when = (iso: string) => {
    try { return t("guestAccess.sc.lastUsed", { when: formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: getDateLocale(i18n.language) }) }); } catch { return ""; }
  };
  const askedWhen = (iso: string) => {
    try { return formatDistanceToNow(parseISO(iso), { addSuffix: true, locale: getDateLocale(i18n.language) }); } catch { return ""; }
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
      {waiting.length > 0 && (
        <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-2">
          <div className="flex items-center gap-1.5 px-1 text-xs font-medium uppercase tracking-wider text-primary"><Hourglass className="h-3.5 w-3.5 shrink-0" />{t("guestAccess.sc.waitingTitle", { defaultValue: "Aguardando aprovação" })} ({waiting.length})</div>
          <ul className="space-y-2">
            {waiting.map((d) => (
              <li key={d.id} className="rounded-lg border bg-card p-2">
                <div className="min-w-0 px-1">
                  <div className="truncate font-medium">{`${d.firstName} ${d.lastName}`.trim()}</div>
                  <div className="truncate text-xs text-muted-foreground">JW Hub: <span className="font-mono">{d.jwUsername}</span> · {askedWhen(d.createdAt)}</div>
                  {devices.some(x=>x.jwUsername.toLowerCase()===d.jwUsername.toLowerCase()) && <div className="text-xs text-primary">{t("schoolChanges.otherDevice")} · {devices.filter(x=>x.jwUsername.toLowerCase()===d.jwUsername.toLowerCase()).map(x=>x.label).join(", ")}</div>}
                  {d.label && <div className="truncate text-xs text-muted-foreground">{d.label}</div>}
                  {(() => {
                    const m = matchRequest(d, allowed);
                    if (!m) return null;
                    if (m.kind === "listed") return <div className="mt-1 text-xs font-medium text-primary">{t("guestAccess.list.inList")}</div>;
                    return (
                      <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md bg-muted px-2 py-1.5 text-xs">
                        <span className="min-w-0">{t("guestAccess.list.looksLike", { name: m.entry.fullName, user: m.entry.jwUsername })}</span>
                        {onLink && (
                          <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 rounded-full" disabled={busy !== null || fromCopy} onClick={() => setLink({ d, entry: m.entry, keep: "list" })}>
                            <Link2 className="mr-1 h-3.5 w-3.5" />{t("guestAccess.list.link")}
                          </Button>
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" className="h-10 rounded-full" disabled={busy !== null || fromCopy} onClick={() => onDecide([d], false)}>
                    {busy === `r:${d.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.refuse", { defaultValue: "Recusar" })}
                  </Button>
                  <Button type="button" className="h-10 rounded-full" disabled={busy !== null || fromCopy} onClick={() => onDecide([d], true)}>
                    {busy === `a:${d.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.approve", { defaultValue: "Aprovar" })}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {waiting.length > 1 && (
            <Button type="button" variant="outline" className="h-10 w-full rounded-full" disabled={busy !== null || fromCopy} onClick={() => onDecide(waiting, true)}>
              {busy === "a:all" && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{t("guestAccess.sc.approveAll", { defaultValue: "Aprovar todos" })}
            </Button>
          )}
        </div>
      )}
      {members.length === 0 ? <p className="text-xs text-muted-foreground">{t("guestAccess.sc.empty")}</p> : (
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.key} className="rounded-lg border bg-card p-2">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-1">
                <div className="min-w-0">
                  <div className="truncate font-medium">{m.name}</div>
                  <div className="truncate text-xs text-muted-foreground">JW Hub: <span className="font-mono">{m.jwUsername}</span> · {t("guestAccess.sc.count", { count: m.devices.length })}{m.devices.some((d) => d.byList) ? ` · ${t("guestAccess.list.byList")}` : ""}</div>
                </div>
                <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 rounded-full" disabled={busy !== null || fromCopy} onClick={() => onDisconnectMember(m)}>
                  {busy === `m:${m.key}` ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.disconnect")}
                </Button>
              </div>
              <ul className="mt-1 divide-y">
                {m.devices.map((d) => (
                  <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-1 py-2">
                    {d.kind === "phone" ? <Smartphone className="h-4 w-4 shrink-0 text-muted-foreground" /> : <Laptop className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0">
                      <div className="truncate text-sm">{d.label || t("guestAccess.sc.unnamed")}</div>
                      <div className="truncate text-xs text-muted-foreground">{when(d.lastSeenAt)}</div>
                    </div>
                    {m.devices.length > 1 ? (
                      <Button type="button" variant="ghost" size="sm" className="h-9 rounded-full text-muted-foreground" disabled={busy !== null || fromCopy} onClick={() => onRemoveDevice(d)}>
                        {busy === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.removeDevice")}
                      </Button>
                    ) : <span />}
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
      {blocks.length > 0 && (
        <div className="space-y-1 pt-1">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground"><Ban className="h-3.5 w-3.5 shrink-0" />{t("guestAccess.sc.blockedTitle")} ({blocks.length})</div>
          <ul className="divide-y rounded-lg border bg-card">
            {blocks.map((b) => (
              <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{`${b.firstName} ${b.lastName}`.trim() || b.jwUsername}</div>
                  <div className="truncate text-xs text-muted-foreground">JW Hub: <span className="font-mono">{b.jwUsername}</span></div>
                </div>
                <Button type="button" variant="outline" size="sm" className="h-9 rounded-full" disabled={busy !== null || fromCopy} onClick={() => onUnblock(b.jwUsername)}>
                  {busy === `u:${b.jwUsername.toLowerCase()}` ? <Loader2 className="h-4 w-4 animate-spin" /> : t("guestAccess.sc.unblock")}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {blocks.length > 0 && (
        <form className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={(e) => { e.preventDefault(); const u = release.trim(); if (u) { onUnblock(u); setRelease(""); } }}>
          <label className="min-w-0 text-xs text-muted-foreground">{t("guestAccess.sc.unblockByUser")}
            <Input className="mt-1 h-10" value={release} onChange={(e) => setRelease(e.target.value)} maxLength={80} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t("guestAccess.identify.jwUsername")} />
          </label>
          <Button type="submit" variant="outline" className="h-10 rounded-full" disabled={busy !== null || fromCopy || !release.trim()}>{t("guestAccess.sc.unblock")}</Button>
        </form>
      )}
      {link && (
        <Dialog open onOpenChange={(v) => { if (!v) setLink(null); }}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>{t("guestAccess.list.linkTitle", { name: link.entry.fullName })}</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.linkDesc", { name: `${link.d.firstName} ${link.d.lastName}`.trim() })}</p>
            <div className="space-y-2" role="radiogroup" aria-label={t("guestAccess.list.linkWhich")}>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{t("guestAccess.list.linkWhich")}</div>
              {(["list", "typed"] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={link.keep === k} onClick={() => setLink({ ...link, keep: k })}
                  className={`grid min-h-11 w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${link.keep === k ? "border-primary bg-primary/5" : ""}`}>
                  <span className={`h-4 w-4 rounded-full border-2 ${link.keep === k ? "border-primary bg-primary" : "border-muted-foreground"}`} />
                  <span className="min-w-0"><span className="font-mono">{k === "list" ? link.entry.jwUsername : link.d.jwUsername}</span> <span className="text-muted-foreground">({k === "list" ? t("guestAccess.list.fromList") : t("guestAccess.list.typed")})</span></span>
                </button>
              ))}
            </div>
            <DialogFooter className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11 rounded-full" onClick={() => setLink(null)}>{t("common.cancel")}</Button>
              <Button type="button" className="h-11 rounded-full" onClick={() => { onLink?.(link.d, link.entry, link.keep); setLink(null); }}>{t("guestAccess.list.link")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
