// Base única da tela cheia de leitura (aba Esboços e Início).
// É só uma camada por cima da tela — não uma janela modal — para que os balões de
// versículo, desenhados fora dela, continuem rolando normalmente.
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useImmersiveWhile } from "@/lib/immersive";

export function OutlineFullscreenLayer({
  onClose,
  children,
  portal = false,
}: {
  onClose: () => void;
  children: ReactNode;
  /** Desenha direto no body (telas com rolagem própria, como o Início). */
  portal?: boolean;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Trava só o deslize lateral da página enquanto a tela cheia está aberta.
  useEffect(() => {
    const prev = document.body.style.overflowX;
    document.body.style.overflowX = "hidden";
    document.body.classList.add("overscroll-x-none", "outline-fs-open");
    return () => {
      document.body.style.overflowX = prev;
      document.body.classList.remove("overscroll-x-none", "outline-fs-open");
    };
  }, []);

  useImmersiveWhile(true);

  const layer = (
    <div data-back-closable role="dialog" aria-modal="true" aria-label={t("personalOutlines.fullscreen.enter")} className="webkit-stable-layer fixed inset-0 z-[100] bg-background flex flex-col w-screen max-w-full overflow-x-hidden overscroll-x-none bar-top bar-bottom safe-x-landscape">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClose}
        className="absolute right-2 top-2 z-10 shrink-0 h-9 w-9"
        title={t("personalOutlines.fullscreen.exit")}
        aria-label={t("personalOutlines.fullscreen.exit")}
      >
        <X className="h-5 w-5" />
      </Button>
      {children}
    </div>
  );
  return portal && typeof document !== "undefined" ? createPortal(layer, document.body) : layer;
}
