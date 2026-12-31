// Congregações → "Lista de anciãos": quem está na lista entra aprovado na hora
// (a menos que o superintendente exija aprovar todos). Só o superintendente vê.
import { useState } from "react";
import { FileUp, ListChecks, Loader2, Plus, Puzzle, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { CodeAccessAllowed, CodeAccessDevice } from "@/lib/guest-access.functions";
import { JwHubExtensionGuideDialog } from "./JwHubExtensionGuideDialog";
import { usernameFromEmail } from "@/lib/elder-list";
import { isNativeApp } from "@/lib/whatsapp-open";

const SHOWN = 3;

export function ElderAllowList({ allowed, devices, needsApproval, fromCopy, busy, onToggle, onImport, onAdd, onRemove }: {
  allowed: CodeAccessAllowed[];
  devices: CodeAccessDevice[];
  needsApproval: boolean;
  fromCopy: boolean;
  busy: string | null;
  onToggle: (v: boolean) => void;
  onImport: () => void;
  onAdd: (e: { fullName: string; jwUsername: string }) => Promise<boolean>;
  onRemove: (e: CodeAccessAllowed) => void;
}) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [user, setUser] = useState("");
  const entered = new Set(devices.filter((d) => d.approvedAt).map((d) => d.jwUsername.trim().toLowerCase()));
  const off = busy !== null || fromCopy;
  const cleanUser = (usernameFromEmail(user) ?? user).trim();
  const canAdd = name.trim().length >= 2 && /^\S{3,80}$/.test(cleanUser);
  const list = all ? allowed : allowed.slice(0, SHOWN);
  return (
    <section className="space-y-2 rounded-lg border bg-muted/30 p-3" aria-label={t("guestAccess.list.title")}>
      <div className="flex min-w-0 items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
        <ListChecks className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate">{t("guestAccess.list.title")} ({allowed.length})</span>
      </div>
      <p className="text-xs text-muted-foreground">{needsApproval ? t("guestAccess.list.helpStrict") : t("guestAccess.list.help")}</p>
      <label className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
        <span className="min-w-0">{t("guestAccess.list.strict")}</span>
        <Switch checked={needsApproval} disabled={off} onCheckedChange={onToggle} aria-label={t("guestAccess.list.strict")} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-10 rounded-full" disabled={busy !== null} onClick={onImport}>
          {busy === "import" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="mr-1 h-4 w-4" />}{t("guestAccess.list.import")}
        </Button>
        <Button type="button" variant="outline" className="h-10 rounded-full" disabled={off} onClick={() => setAdding((v) => !v)}>
          <Plus className="mr-1 h-4 w-4" />{t("guestAccess.list.addByHand")}
        </Button>
      </div>
      {/* No aplicativo Android o guia não traz o ZIP: orienta a baixar pelo site, no computador. */}
      <Button type="button" variant="outline" className="h-11 w-full rounded-full text-xs sm:text-sm" onClick={() => setGuideOpen(true)}>
        <Puzzle className="mr-1 h-4 w-4" />{t(isNativeApp() ? "guestAccess.list.extensionGuide.buttonApp" : "guestAccess.list.extensionGuide.button")}
      </Button>
      {adding && (
        <form className="space-y-2 rounded-lg border bg-card p-2" onSubmit={async (e) => {
          e.preventDefault();
          if (!canAdd) return;
          if (await onAdd({ fullName: name.trim(), jwUsername: cleanUser })) { setName(""); setUser(""); setAdding(false); }
        }}>
          <label className="block text-xs text-muted-foreground">{t("guestAccess.list.fullName")}
            <Input className="mt-1 h-10" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="off" />
          </label>
          <label className="block text-xs text-muted-foreground">{t("guestAccess.identify.jwUsername")}
            <Input className="mt-1 h-10" value={user} onChange={(e) => setUser(e.target.value)} maxLength={100} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </label>
          <Button type="submit" className="h-10 w-full rounded-full" disabled={off || !canAdd}>
            {busy === "add" && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{t("guestAccess.list.add")}
          </Button>
        </form>
      )}
      {allowed.length > 0 && (
        <ul className="divide-y rounded-lg border bg-card">
          {list.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{e.fullName}</div>
                <div className="truncate text-xs text-muted-foreground"><span className="font-mono">{e.jwUsername}</span> · {entered.has(e.jwUsername.toLowerCase()) ? t("guestAccess.list.entered") : t("guestAccess.list.notEntered")}</div>
              </div>
              <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" disabled={off} onClick={() => onRemove(e)} aria-label={t("guestAccess.list.remove", { name: e.fullName })}>
                {busy === `l:${e.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {allowed.length > SHOWN && (
        <Button type="button" variant="ghost" className="h-9 w-full rounded-full text-xs" onClick={() => setAll((v) => !v)}>
          {all ? t("guestAccess.list.seeLess") : t("guestAccess.list.seeAll", { count: allowed.length })}
        </Button>
      )}
      {guideOpen && <JwHubExtensionGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
