/**
 * Balão de anexos (abre folha com miniaturas). Com `floating` vira uma boia
 * livre (arrasta e prende na borda) e não ocupa espaço do texto; sem ela,
 * fica numa linha fixa de 2.5rem (usada na Tela cheia).
 *
 * - Card 48×48, cantos arredondados, X discreto (readOnly esconde).
 * - Fotos/vídeos locais são resolvidos sob demanda (Filesystem nativo ou
 *   IndexedDB no navegador); quando o arquivo não existe mais, mostramos um
 *   aviso claro em vez do ícone de imagem quebrada.
 */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Image as ImageIcon, X, PlayCircle, FileText, ExternalLink, HardDrive, ImageOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AttachmentLightbox } from "./AttachmentLightbox";
import { FloatingDock } from "./FloatingDock";
import { AttachmentVideoLightbox } from "./AttachmentVideoLightbox";
import { useAttachmentSrc } from "@/hooks/use-attachment-src";
import {
  deleteFileAttachment,
  isLocalFileAttachment,
  openExternalUrl,
  openLocalVideoNative,
  type NoteAttachment,
} from "@/lib/outline-attachments";

interface Props {
  attachments: NoteAttachment[];
  readOnly?: boolean;
  onRemove?: (id: string) => void;
  className?: string;
  /** Boia livre (arrasta pela tela, igual à boia de textos bíblicos); sem ela, fica numa linha fixa. */
  floating?: boolean;
  /** Chave da posição salva da boia neste aparelho. */
  floatKey?: string;
  /** Faixa de miniaturas que abrem com um toque (Tela cheia), sem balão nem folha. */
  strip?: boolean;
}

const BAR_HEIGHT = "h-10"; // 2.5rem — bate com o desconto do editor.
/** Faixa da Tela cheia aberta ou recolhida: escolha guardada só neste aparelho. */
export const STRIP_OPEN_KEY = "outlineAttachments.stripOpen";

function isLocalVideo(a: NoteAttachment): boolean {
  return a.kind === "video" && isLocalFileAttachment(a);
}

function AttachmentThumb({
  attachment,
  onOpen,
}: {
  attachment: NoteAttachment;
  onOpen: (missing: boolean) => void;
}) {
  const { t } = useTranslation();
  const isPhoto = attachment.kind === "photo";
  const localVideo = isLocalVideo(attachment);
  const isExternal = (attachment.kind === "video" && !localVideo) || attachment.kind === "publication";
  const needsFile = isPhoto || localVideo;
  const { src, status, markMissing } = useAttachmentSrc(attachment, needsFile);
  const missing = needsFile && status === "missing";

  const defaultLabel = isPhoto
    ? t("personalOutlines.attachments.photo", { defaultValue: "Foto" })
    : localVideo
      ? t("personalOutlines.attachments.videoFile", { defaultValue: "Vídeo" })
      : t("personalOutlines.attachments.link", { defaultValue: "Link" });

  return (
    <button
      type="button"
      onClick={() => onOpen(missing)}
      title={
        missing
          ? t("personalOutlines.attachments.unavailable", {
              defaultValue: "Anexo indisponível neste aparelho",
            })
          : attachment.title || defaultLabel
      }
      className={cn(
        "relative h-12 w-12 rounded-lg border bg-muted overflow-hidden",
        "flex items-center justify-center",
        "hover:ring-2 hover:ring-primary/60 transition",
        "focus:outline-none focus:ring-2 focus:ring-primary",
        missing && "border-destructive/50",
      )}
    >
      {needsFile && status === "loading" && (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      )}
      {missing && <ImageOff className="h-5 w-5 text-destructive/70" />}
      {isPhoto && status === "ready" && src && (
        <img
          src={src}
          alt={attachment.title}
          className="h-full w-full object-cover"
          draggable={false}
          onError={markMissing}
        />
      )}
      {localVideo && status === "ready" && <PlayCircle className="h-6 w-6 text-primary" />}
      {attachment.kind === "video" && !localVideo && <PlayCircle className="h-6 w-6 text-primary" />}
      {attachment.kind === "publication" && <FileText className="h-6 w-6 text-primary" />}

      {(localVideo || isExternal) && (
        <span
          className={cn(
            "absolute bottom-0 right-0 h-3.5 w-3.5 rounded-tl-md bg-background/85 border-l border-t",
            "flex items-center justify-center text-muted-foreground",
          )}
          aria-hidden="true"
        >
          {localVideo ? <HardDrive className="h-2.5 w-2.5" /> : <ExternalLink className="h-2.5 w-2.5" />}
        </span>
      )}
    </button>
  );
}

export function OutlineAttachmentsBar({ attachments, readOnly = false, onRemove, className, floating = false, floatKey = "outlineAttachments.floatPos", strip = false }: Props) {
  const { t } = useTranslation();
  const stripRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<NoteAttachment | null>(null);
  const [videoLightbox, setVideoLightbox] = useState<NoteAttachment | null>(null);
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Começa aberta (igual ao servidor) e só depois lê a escolha do aparelho.
  const [stripOpen, setStripOpen] = useState(true);
  useEffect(() => {
    if (!strip) return;
    try { if (localStorage.getItem(STRIP_OPEN_KEY) === "0") setStripOpen(false); } catch (err) { console.error("[Anexos] Preferência da faixa:", err); }
  }, [strip]);
  const toggleStrip = () => setStripOpen((o) => {
    try { localStorage.setItem(STRIP_OPEN_KEY, o ? "0" : "1"); } catch (err) { console.error("[Anexos] Preferência da faixa:", err); }
    return !o;
  });

  if (!attachments || attachments.length === 0) return null;

  async function handleClick(a: NoteAttachment, missing: boolean) {
    if (missing) {
      setMissingNotice(a.id);
      return;
    }
    if (a.kind === "photo") setLightbox(a);
    else if (isLocalVideo(a)) {
      const opened = await openLocalVideoNative(a);
      if (!opened) setVideoLightbox(a);
    }
    else if (a.url) await openExternalUrl(a.url);
  }

  async function handleRemove(a: NoteAttachment) {
    if (!onRemove) return;
    if (isLocalFileAttachment(a)) await deleteFileAttachment(a);
    onRemove(a.id);
  }

  const photos = attachments.filter((a) => a.kind === "photo").length;
  const videos = attachments.filter((a) => a.kind === "video").length;
  const others = attachments.length - photos - videos;
  const label = t("personalOutlines.attachments.barLabel", { defaultValue: "Anexos do esboço" });
  const bubbleClass = "inline-flex items-center gap-1.5 rounded-full border font-medium text-primary active:scale-95 transition";
  const counts = (
    <>
      {photos > 0 && <span className="inline-flex items-center gap-1"><ImageIcon className="h-4 w-4" />{photos}</span>}
      {videos > 0 && <span className="inline-flex items-center gap-1"><PlayCircle className="h-4 w-4" />{videos}</span>}
      {others > 0 && <span className="inline-flex items-center gap-1"><FileText className="h-4 w-4" />{others}</span>}
    </>
  );

  if (strip) {
    return (
      <>
        <div className={cn("border-b", className)}>
        <button type="button" onClick={toggleStrip} aria-expanded={stripOpen} aria-controls="outline-media-strip"
          className="flex min-h-11 w-full items-center gap-2 px-4 text-left text-sm font-medium text-foreground/80 active:bg-muted/60">
          <span className="min-w-0 flex-1 truncate">{t("personalOutlines.attachments.stripTitle", { count: attachments.length })}</span>
          <span className="sr-only">{stripOpen ? t("personalOutlines.attachments.stripCollapse") : t("personalOutlines.attachments.stripExpand")}</span>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", stripOpen && "rotate-180")} aria-hidden />
        </button>
        {/* Recolhida fica só escondida: as miniaturas já carregadas não são descartadas. */}
        <div id="outline-media-strip" ref={stripRef} className={cn("flex items-start gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]", !stripOpen && "hidden")} role="list" aria-label={`${label} (${attachments.length})`}>
          {attachments.map((a) => (
            <div key={a.id} role="listitem" className="flex w-16 shrink-0 flex-col items-center">
              <AttachmentThumb attachment={a} onOpen={(missing) => void handleClick(a, missing)} />
              <span className={cn("mt-1 w-full truncate text-center text-[11px] leading-tight", missingNotice === a.id ? "text-destructive" : "text-foreground/80")} title={a.title}>
                {missingNotice === a.id
                  ? t("personalOutlines.attachments.unavailableShort", { defaultValue: "Indisponível" })
                  : a.title || t("personalOutlines.attachments.link", { defaultValue: "Link" })}
              </span>
            </div>
          ))}
        </div>
        </div>
        {lightbox && <AttachmentLightbox portalContainer={stripRef.current} open attachment={lightbox} onClose={() => setLightbox(null)} />}
        {videoLightbox && <AttachmentVideoLightbox portalContainer={stripRef.current} open attachment={videoLightbox} onClose={() => setVideoLightbox(null)} />}
      </>
    );
  }

  return (
    <>
      {/* Balão compacto (igual ao contador de textos bíblicos): abre a folha com os anexos. */}
      {floating ? (
        <FloatingDock
          storageKey={floatKey}
          defaultPos={{ side: "left", y: 9999 }}
          mode="whole"
          onTap={() => setSheetOpen(true)}
          hidden={sheetOpen}
          className="outline-fs-hide"
        >
          <button
            type="button"
            aria-label={`${label} (${attachments.length})`}
            title={label}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSheetOpen(true); } }}
            className={cn(bubbleClass, "h-11 px-4 text-sm shadow-lg bg-card")}
          >
            {counts}
          </button>
        </FloatingDock>
      ) : (
      <div className={cn("w-full flex items-center justify-end gap-2 px-2", BAR_HEIGHT, className)}>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={`${label} (${attachments.length})`}
          title={label}
          className={cn(bubbleClass, "h-7 px-3 text-xs bg-primary/10 shadow-sm")}
        >
          {counts}
        </button>
      </div>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[70dvh] overflow-y-auto rounded-t-2xl">
          <SheetHeader className="text-left">
            <SheetTitle>{label} ({attachments.length})</SheetTitle>
          </SheetHeader>
          <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6" role="list" aria-label={label}>
        {attachments.map((a) => {
          const noticed = missingNotice === a.id;
          return (
            <div key={a.id} role="listitem" className="relative flex flex-col items-center">
              <AttachmentThumb attachment={a} onOpen={(missing) => { if (!missing && a.kind !== "publication") setSheetOpen(false); void handleClick(a, missing); }} />

              {!readOnly && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleRemove(a);
                  }}
                  aria-label={t("common.remove", { defaultValue: "Remover" })}
                  className={cn(
                    "absolute -top-2 right-0 h-8 w-8 flex items-start justify-end p-1",
                    "text-muted-foreground hover:text-destructive",
                  )}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border bg-background shadow-sm">
                    <X className="h-2.5 w-2.5" />
                  </span>
                </button>
              )}

              <span
                className={cn(
                  "mt-1 w-full text-[11px] leading-tight text-center truncate",
                  noticed ? "text-destructive" : "text-foreground/80",
                )}
                title={a.title}
              >
                {noticed
                  ? t("personalOutlines.attachments.unavailableShort", { defaultValue: "Indisponível" })
                  : a.title || t("personalOutlines.attachments.link", { defaultValue: "Link" })}
              </span>
            </div>
          );
        })}
          </div>
        </SheetContent>
      </Sheet>

      {lightbox && (
        <AttachmentLightbox open attachment={lightbox} onClose={() => setLightbox(null)} />
      )}
      {videoLightbox && (
        <AttachmentVideoLightbox open attachment={videoLightbox} onClose={() => setVideoLightbox(null)} />
      )}
    </>
  );
}

export { BAR_HEIGHT as ATTACHMENTS_BAR_HEIGHT_CLASS };
