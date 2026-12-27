// Acesso do Corpo de Anciãos desconectado pelo superintendente: avisa o ancião e deixa
// exportar em Word (zip) as anotações e os esboços guardados neste aparelho.
import { describeError } from "@/lib/error-messages";
import { createFileRoute, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clearBlockedNotice, readBlockedNotice, type BlockedNotice } from "@/lib/guest-access";

export const Route = createFileRoute("/visitante/desconectado")({
  head: () => ({ meta: [{ title: "Acesso desconectado — Visita SC" }, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-6 text-center text-sm text-destructive">{error instanceof Error ? error.message : "Não foi possível abrir esta tela."}</p>
  ),
  notFoundComponent: () => <p className="p-6 text-center text-sm text-muted-foreground">Página não encontrada.</p>,
});

function Page() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [notice, setNotice] = useState<BlockedNotice | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const n = readBlockedNotice();
    if (!n) { void nav({ to: "/" }); return; }
    setNotice(n);
  }, [nav]);

  const exportAll = async () => {
    if (!notice) return;
    setBusy(true);
    try {
      const { collectGuestDocxEntries } = await import("@/lib/guest-export-all");
      const entries = await collectGuestDocxEntries(notice.code);
      if (!entries.length) { toast.info(t("guestAccess.blocked.empty")); return; }
      const { folderToDocxZip } = await import("@/lib/docx-export");
      const { saveBlob } = await import("@/lib/share");
      await saveBlob(await folderToDocxZip(entries), { filename: "visita-sc-anotacoes-e-esbocos.zip", mimeType: "application/zip" });
      toast.success(t("guestAccess.blocked.exported", { count: entries.length }));
    } catch (e) {
      toast.error(describeError(e, t("guestAccess.blocked.exportFail")));
    } finally {
      setBusy(false);
    }
  };

  const leave = () => { clearBlockedNotice(); void nav({ to: "/" }); };

  if (!notice) return null;
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted"><Lock className="h-6 w-6 text-muted-foreground" /></div>
          <h1 className="text-lg font-semibold">{t("guestAccess.blocked.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {notice.congregationName ? t("guestAccess.blocked.textCong", { name: notice.congregationName }) : t("guestAccess.blocked.text")}
          </p>
          <p className="text-sm">{t("guestAccess.blocked.keep")}</p>
          <Button type="button" className="h-11 w-full rounded-full" disabled={busy} onClick={() => void exportAll()}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}{t("guestAccess.blocked.export")}
          </Button>
          <p className="text-xs text-muted-foreground">{t("guestAccess.blocked.howBack")}</p>
          <Button type="button" variant="ghost" className="h-10 w-full rounded-full" onClick={leave}>{t("guestAccess.blocked.leave")}</Button>
        </CardContent>
      </Card>
    </main>
  );
}
