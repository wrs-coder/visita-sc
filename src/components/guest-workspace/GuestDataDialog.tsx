// "Backup e Dados" aberto pelo menu do topo (três pontinhos) no acesso por código.
// Lê e grava direto a área local; avisa a tela de Anotações aberta para guardar antes e recarregar depois.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { appConfirm } from "@/components/ui/app-dialogs";
import { saveBlob } from "@/lib/share";
import { loadWs, saveWs, buildWsBackup, readWsBackup, type WsData } from "@/lib/guest-workspace-store";
import { relTime, LAST_BACKUP_KEY, WS_FLUSH_EVENT, WS_RELOAD_EVENT } from "./GuestWorkspace";

/** Junta um arquivo importado ao que já existe, sem repetir itens nem pastas. */
export function mergeWs(d: WsData, incoming: WsData): WsData {
  return {
    ...d,
    items: [...incoming.items.filter((i) => !d.items.some((x) => x.id === i.id)), ...d.items],
    folders: [...d.folders, ...incoming.folders.filter((f) => !d.folders.some((x) => x.id === f.id))],
  };
}

/** Pede à tela de Anotações aberta (se houver) que grave o que está pendente e espera terminar. */
async function flushOpenWorkspace() {
  const wait: Promise<void>[] = [];
  window.dispatchEvent(new CustomEvent(WS_FLUSH_EVENT, { detail: { wait } }));
  await Promise.all(wait);
}

export function GuestDataDialog({ open, onOpenChange, storageKey, outlinesHint, backupKey = LAST_BACKUP_KEY }: {
  /** Onde fica a data do último backup (a mesma chave da área de Anotações daquela conta). */
  backupKey?: string;
  open: boolean; onOpenChange: (o: boolean) => void;
  /** Mesma chave usada pela área de Anotações (código de convite). */
  storageKey: string;
  /** Corpo de anciãos: lembra que os Esboços têm exportação própria. */
  outlinesHint?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const planRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { try { setLastBackup(localStorage.getItem(backupKey)); } catch { /* */ } } }, [open]);

  const doBackup = async () => {
    setBusy(true);
    try {
      await flushOpenWorkspace();
      const blob = await buildWsBackup(await loadWs(storageKey));
      await saveBlob(blob, { filename: `visita-sc-pessoal-${new Date().toISOString().slice(0, 10)}.zip`, mimeType: "application/zip" });
      const now = new Date().toISOString();
      try { localStorage.setItem(backupKey, now); } catch { /* */ }
      setLastBackup(now);
    } catch { toast.error(t("guestWs.backupFail", { defaultValue: "Não foi possível gerar o backup." })); }
    finally { setBusy(false); }
  };
  const doRestore = async (file: File, mode: "replace" | "merge") => {
    setBusy(true);
    try {
      const incoming = await readWsBackup(file);
      const n = incoming.items.length;
      if (!await appConfirm(mode === "replace"
        ? t("guestWs.confirmRestore", { defaultValue: "Restaurar {{n}} itens? O conteúdo atual será substituído.", n })
        : t("guestWs.confirmImport", { defaultValue: "Importar {{n}} itens?", n }))) return;
      await flushOpenWorkspace();
      await saveWs(storageKey, mode === "replace" ? incoming : mergeWs(await loadWs(storageKey), incoming));
      window.dispatchEvent(new Event(WS_RELOAD_EVENT));
      toast.success(t("guestWs.restored", { defaultValue: "Pronto." }));
    } catch { toast.error(t("guestWs.restoreFail", { defaultValue: "Arquivo inválido ou corrompido." })); }
    finally { setBusy(false); }
  };
  const row = "flex w-full items-center gap-3 px-3 py-3 text-left text-sm hover:bg-accent/40 disabled:opacity-50";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("guestWs.backup", { defaultValue: "Backup e Dados" })}</DialogTitle>
          <DialogDescription>{lastBackup
            ? t("guestWs.lastBackup", { defaultValue: "Último backup: {{when}}", when: relTime(lastBackup, i18n.language) })
            : t("guestWs.noBackupYet", { defaultValue: "Nenhum backup feito neste aparelho ainda." })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Button className="w-full justify-start gap-2" disabled={busy} onClick={doBackup}><Download className="h-4 w-4" />{t("guestWs.makeBackup", { defaultValue: "Gerar backup" })}</Button>
          <div className="divide-y overflow-hidden rounded-2xl border bg-card">
            <button type="button" className={row} disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 text-muted-foreground" />{t("guestWs.restore", { defaultValue: "Restaurar backup" })}</button>
            <button type="button" className={row} disabled={busy} onClick={() => planRef.current?.click()}><FileText className="h-4 w-4 text-muted-foreground" />{t("guestWs.importPlan", { defaultValue: "Importar plano (.json/.zip)" })}</button>
          </div>
          <p className="text-xs text-muted-foreground">{t("guestWs.backupHint", { defaultValue: "Funciona sem internet. Os arquivos ficam no seu aparelho." })}</p>
          {outlinesHint && <p className="text-xs text-muted-foreground">{t("guestWs.backupOutlinesHint", { defaultValue: "Este backup guarda as Anotações. Os Esboços são exportados na própria aba Esboços." })}</p>}
          <input ref={fileRef} type="file" accept=".zip,application/zip,application/octet-stream" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void doRestore(f, "replace"); }} />
          <input ref={planRef} type="file" accept=".json,.zip,application/json,application/zip,application/octet-stream" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void doRestore(f, "merge"); }} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
