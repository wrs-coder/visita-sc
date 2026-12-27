// Convite para importar a Bíblia ao abrir Esboços sem Bíblia no aparelho. Reutiliza o
// gerenciador de importação que já existe; nenhuma Bíblia vem embutida.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Download, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BibleManagerDialog } from "@/components/bible/BibleManagerDialog";
import { listLibraries } from "@/lib/bible-notes-store";
import { openExternalUrl } from "@/lib/outline-attachments";
import {
  BIBLE_DOWNLOAD_URL, dismissBibleInvite, localDay, readBibleInvite, shouldShowBibleInvite, snoozeBibleInvite,
} from "@/lib/bible-invite";

export function BibleImportInvite({ variant }: {
  /** Onde importar depois: conta (Meu Perfil) ou acesso por código (menu do topo). */
  variant: "account" | "code";
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [later, setLater] = useState(false);
  const [manager, setManager] = useState(false);

  useEffect(() => {
    let alive = true;
    void listLibraries()
      .then((libs) => { if (alive && shouldShowBibleInvite(libs.length > 0, readBibleInvite(), localDay())) setOpen(true); })
      .catch((err) => { console.warn("[Convite da Bíblia] leitura das Bíblias do aparelho:", err); });
    return () => { alive = false; };
  }, []);

  // ✕, toque fora ou Voltar: lembra só no dia seguinte.
  const closeForToday = () => { if (!later) snoozeBibleInvite(); setOpen(false); setLater(false); };

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => { if (!o) closeForToday(); }}>
        <DialogContent className="max-w-sm [&>button]:hidden">
          {later ? (
            <div className="space-y-3">
              <DialogTitle>{t("bibleInvite.laterTitle")}</DialogTitle>
              <DialogDescription>{t(variant === "code" ? "bibleInvite.laterCode" : "bibleInvite.laterAccount")}</DialogDescription>
              <Button className="w-full rounded-full" onClick={() => { setOpen(false); setLater(false); }}>{t("bibleInvite.ok")}</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <DialogTitle className="flex flex-1 items-center gap-2"><BookOpen className="h-5 w-5 text-primary" />{t("bibleInvite.title")}</DialogTitle>
                <button type="button" onClick={closeForToday} aria-label={t("bibleInvite.closeTomorrow")}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground active:scale-95">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <DialogDescription>{t("bibleInvite.intro")}</DialogDescription>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                <li>{t("bibleInvite.s1")}</li>
                <li>{t("bibleInvite.s2")}</li>
                <li>{t("bibleInvite.s3")}</li>
              </ol>
              <div className="space-y-2 pt-1">
                <Button className="w-full rounded-full" onClick={() => { setOpen(false); setManager(true); }}>
                  <BookOpen className="mr-1.5 h-4 w-4" />{t("bibleInvite.importNow")}
                </Button>
                <Button variant="outline" className="w-full rounded-full" onClick={() => { setOpen(false); void openExternalUrl(BIBLE_DOWNLOAD_URL); }}>
                  <Download className="mr-1.5 h-4 w-4" />{t("bibleInvite.willDownload")}
                </Button>
                <Button variant="ghost" className="w-full rounded-full" onClick={() => { dismissBibleInvite(); setLater(true); }}>
                  {t("bibleInvite.without")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <BibleManagerDialog open={manager} onOpenChange={setManager} />
    </>
  );
}
