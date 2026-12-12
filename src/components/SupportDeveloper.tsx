import { Copy, ExternalLink, MessageCircle } from "lucide-react";
import { SupportHeart } from "@/components/SupportHeart";
import { dismissSupportNudge } from "@/lib/support-nudge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";

const PIX_EMAIL = "wrscircuito@gmail.com";
const WISE_USER = "wandersonp264";
const WISE_URL = "https://wise.com/pay/me/wandersonp264";
const WHATSAPP_URL = "https://wa.me/5571983420366";

/** Conteúdo reutilizável da seção "Apoie o Desenvolvedor". */
export function SupportDeveloperContent() {
  const { t } = useTranslation();

  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(PIX_EMAIL);
      toast.success(t("support.pixCopied"));
    } catch {
      toast.error(t("support.pixCopyFail") + PIX_EMAIL);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">{t("support.body1")}</p>
        <p>{t("support.body2")}</p>
        <p>{t("support.body3")}</p>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-primary/15 bg-primary/5 p-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{t("support.pixLabel")}</span> {PIX_EMAIL}
          </p>
          <Button onClick={copyPix} className="w-full" size="sm">
            <Copy className="h-4 w-4 mr-2" /> {t("support.copyPix")}
          </Button>
        </div>

        <div className="rounded-lg border border-primary/15 bg-primary/5 p-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{t("support.wiseLabel")}</span>{" "}
            {WISE_USER}
          </p>
          <Button asChild variant="outline" className="w-full" size="sm">
            <a href={WISE_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" /> {t("support.openWise")}
            </a>
          </Button>
        </div>

        <div className="rounded-lg border border-primary/15 bg-primary/5 p-3 space-y-2">
          <p className="text-xs text-muted-foreground">{t("support.otherWayHint")}</p>
          <Button asChild variant="outline" className="w-full" size="sm">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4 mr-2" /> {t("support.whatsapp")}
            </a>
          </Button>
        </div>
      </div>

      <p className="text-[11px] italic text-muted-foreground text-center">{t("support.note")}</p>
    </div>
  );
}

/** Diálogo "Apoie o Desenvolvedor" — trigger opcional + controle externo opcional. */
export function SupportDeveloperDialog({
  trigger,
  open,
  onOpenChange,
}: {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  useEffect(() => { if (open) dismissSupportNudge(); }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        // Tocar no coração encerra o destaque até o próximo ciclo de 30 dias.
        if (v) dismissSupportNudge();
        onOpenChange?.(v);
      }}
    >
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SupportHeart className="h-5 w-5" />
            {t("support.title")}
          </DialogTitle>
        </DialogHeader>
        <SupportDeveloperContent />
        <DialogClose asChild>
          <Button variant="outline" className="w-full">
            {t("support.close")}
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

/** Botão do menu lateral, na mesma linha de "Escuro" e "Preto". */
export function SupportSidebarTile({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("support.title")}
      title={t("support.title")}
      className="flex flex-col items-center justify-center gap-1 h-14 rounded-xl border text-xs font-semibold transition min-w-0 bg-sidebar-accent/20 border-sidebar-border text-sidebar-foreground/80 hover:bg-sidebar-accent/50 active:scale-[0.97]"
    >
      <SupportHeart />
      <span className="truncate max-w-full px-1">{t("support.short")}</span>
    </button>
  );
}

/** Linha discreta "♥ Apoie o desenvolvedor" que abre o card com tudo. */
export function SupportInlineButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <SupportDeveloperDialog
      trigger={
        <button
          type="button"
          aria-label={t("support.title")}
          className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium text-foreground active:bg-muted ${className ?? ""}`}
        >
          <SupportHeart className="h-3.5 w-3.5" />
          <span>{t("support.short")}</span>
        </button>
      }
    />
  );
}
