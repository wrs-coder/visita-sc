// Meu Perfil → Configurações → Zona de exclusão (só superintendente).
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ChevronRight, Download, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { useCircuits } from "@/hooks/use-circuits";
import { setActiveCongregationOverride } from "@/hooks/use-active-congregation";
import { deleteCircuit, deleteMyAccount, deletionPreview } from "@/lib/circuits.functions";
import { clearCloudDerivedLocalData } from "@/lib/local-owner";

type Target = { kind: "circuit"; id: string; name: string } | { kind: "account" };

/** Texto que a pessoa precisa digitar para confirmar. */
export function confirmWord(target: Target): string {
  return target.kind === "circuit" ? target.name.trim() || "EXCLUIR" : "EXCLUIR";
}

export function DangerZoneCard({ onBackup, backupBusy }: { onBackup: () => void; backupBusy: boolean }) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const { circuits, activeId, reload } = useCircuits();
  const queryClient = useQueryClient();
  const fnPreview = useServerFn(deletionPreview);
  const fnDeleteCircuit = useServerFn(deleteCircuit);
  const fnDeleteAccount = useServerFn(deleteMyAccount);
  const [circuitId, setCircuitId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [counts, setCounts] = useState<{ congregations: number; elders: number } | null>(null);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const chosen = circuits.find((c) => c.id === (circuitId ?? activeId)) ?? circuits[0] ?? null;
  const nameOf = (n: string) => n.trim() || t("account.circuits.unnamed");

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setCounts(null); setPassword(""); setTyped("");
    fnPreview({ data: target.kind === "circuit" ? { circuitId: target.id } : {} })
      .then((r) => { if (!cancelled && r.ok) setCounts({ congregations: r.congregations, elders: r.elders }); })
      .catch(() => { /* sem sinal: o botão de excluir avisa */ });
    return () => { cancelled = true; };
  }, [target, fnPreview]);

  const word = target ? confirmWord(target) : "";
  const ready = !!target && password.length > 0 && typed.trim().toLowerCase() === word.toLowerCase();

  const run = async () => {
    if (!target || !ready) return;
    setBusy(true);
    try {
      if (target.kind === "circuit") {
        const r = await fnDeleteCircuit({ data: { circuitId: target.id, password, confirm: typed.trim() } });
        if (!r.ok) { toast.error(r.error); return; }
        setActiveCongregationOverride(null);
        await reload(true);
        void queryClient.invalidateQueries();
        toast.success(t("account.danger.circuitDeleted"));
        setTarget(null); setCircuitId(null);
      } else {
        const r = await fnDeleteAccount({ data: { password, confirm: "EXCLUIR" } });
        if (!r.ok) { toast.error(r.error); return; }
        toast.success(t("account.danger.accountDeleted"));
        try { await signOut(); } catch { /* a conta já não existe */ }
        try { await clearCloudDerivedLocalData(); } catch { /* segue */ }
        window.location.assign("/");
      }
    } catch {
      toast.error(t("account.danger.needsInternet"));
    } finally {
      setBusy(false);
    }
  };

  const row = "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-left";
  return (
    <Card className="shadow-card border-destructive/30">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-4 w-4" /> {t("account.danger.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {circuits.length > 1 && (
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("account.danger.whichCircuit")}>
            {circuits.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={chosen?.id === c.id} onClick={() => setCircuitId(c.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${chosen?.id === c.id ? "border-primary bg-primary text-primary-foreground" : "bg-muted/40"}`}>
                {nameOf(c.name)}
              </button>
            ))}
          </div>
        )}
        <div className="divide-y rounded-2xl border">
          {chosen && (
            <button type="button" className={row} onClick={() => setTarget({ kind: "circuit", id: chosen.id, name: chosen.name })}>
              <span className="min-w-0">
                <span className="block truncate font-medium">{t("account.danger.deleteCircuit", { name: nameOf(chosen.name) })}</span>
                <span className="block text-xs text-muted-foreground">{t("account.danger.deleteCircuitHelp")}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
          <button type="button" className={row} onClick={() => setTarget({ kind: "account" })}>
            <span className="min-w-0">
              <span className="block truncate font-medium text-destructive">{t("account.danger.deleteAccount")}</span>
              <span className="block text-xs text-muted-foreground">{t("account.danger.deleteAccountHelp")}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">{t("account.danger.needsInternet")}</p>
      </CardContent>

      <Dialog open={!!target} onOpenChange={(o) => { if (!o && !busy) setTarget(null); }}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {target?.kind === "circuit" ? t("account.danger.deleteCircuit", { name: nameOf(target.name) }) : t("account.danger.deleteAccount")}
            </DialogTitle>
            <DialogDescription className="space-y-2 text-left">
              <span className="block">
                {counts
                  ? t("account.danger.willDelete", { congregations: counts.congregations, elders: counts.elders })
                  : t("account.danger.counting")}
              </span>
              <span className="block">{target?.kind === "circuit" ? t("account.danger.circuitKeeps") : t("account.danger.accountAll")}</span>
              <span className="block font-semibold text-destructive">{t("account.danger.noUndo")}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Button type="button" variant="outline" className="w-full rounded-full" onClick={onBackup} disabled={backupBusy || busy}>
              {backupBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}{t("account.danger.backupFirst")}
            </Button>
            <div className="space-y-1.5">
              <Label htmlFor="danger-pwd">{t("account.danger.password")}</Label>
              <Input id="danger-pwd" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="danger-word">{t("account.danger.typeName", { text: word })}</Label>
              <Input id="danger-word" autoComplete="off" autoCapitalize="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
            </div>
            <Button type="button" variant="destructive" className="w-full rounded-full" disabled={!ready || busy} onClick={() => void run()}>
              {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {busy ? t("account.danger.deleting") : target?.kind === "circuit" ? t("account.danger.confirmCircuit") : t("account.danger.deleteAccount")}
            </Button>
            <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => setTarget(null)}>{t("common.cancel")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
