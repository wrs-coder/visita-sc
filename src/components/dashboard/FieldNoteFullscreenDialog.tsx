import { FieldNoteInfoButton } from "@/components/notes/FieldNoteInfoButton";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Minus, Loader2, X, ChevronDown, ChevronUp } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RichOutlineContent } from "@/lib/rich-content";
import { OutlineTimer } from "@/components/notes/OutlineTimer";
import { OutlineInactivitySensor } from "@/components/notes/OutlineInactivitySensor";
import { OutlineAttachmentsBar } from "@/components/notes/OutlineAttachmentsBar";
import {
  listAllNotesIncludingTrash,
  getActiveLibrary,
  saveNote,
  FIXED_FOLDER_WEEK_CONSIDERATIONS,
  FIXED_FOLDER_WEEK_OUTLINES,
  type FieldNote,
  type BibleLibrary,
} from "@/lib/bible-notes-store";
import { appendPlainTextToNote } from "@/lib/note-content";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { useTalkSync } from "@/components/notes/TalkOutlineFields";
import { fetchFieldNoteSync } from "@/lib/field-note-sync";
import { isOfflineMode } from "@/lib/connection-mode";
import { toast } from "sonner";

interface FieldNoteFullscreenDialogProps {
  noteId: string | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (note: FieldNote) => void;
}

const FONT_SCALE_KEY = "visita-sc:dashboard:fullscreen:font-scale";
const FS_MIN = 0.75;
const FS_MAX = 2;
const FS_STEP = 0.1;

/**
 * Visualização em tela cheia da nota dentro do Dashboard.
 *
 * Espelha o comportamento do "Fullscreen" da aba "Esboços Pessoais":
 * - Conteúdo renderizado via RichOutlineContent (somente leitura) para que
 *   as citações bíblicas detectadas abram em popup (VerseLink).
 * - Controles de zoom de fonte (+/-), persistidos em localStorage.
 * - Atalho "Esc" fecha; botão dedicado abre a nota em modo esboço (edição
 *   completa) na rota /consideracoes-campo, sem perder o estado local.
 *
 * 100% local-first: nenhuma chamada à nuvem aqui. A sincronização com o
 * Supabase continua a cargo do pipeline existente (use-outlines-sync).
 */
export function FieldNoteFullscreenDialog({
  noteId,
  onOpenChange,
  onSaved,
}: FieldNoteFullscreenDialogProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState<FieldNote | null>(null);
  const [library, setLibrary] = useState<BibleLibrary | null>(null);
  const [loading, setLoading] = useState(false);

  const [fsSlot, setFsSlot] = useState<HTMLDivElement | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scale, setScale] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    try {
      const raw = window.localStorage.getItem(FONT_SCALE_KEY);
      const n = raw ? Number(raw) : 1;
      return Number.isFinite(n) && n >= FS_MIN && n <= FS_MAX ? n : 1;
    } catch {
      return 1;
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, String(scale));
    } catch {
      /* noop */
    }
  }, [scale]);

  // Carrega nota + biblioteca ativa quando o id muda.
  useEffect(() => {
    setToolsOpen(false);
    if (!noteId) {
      setNote(null);
      setLibrary(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [all, lib] = await Promise.all([
          listAllNotesIncludingTrash(),
          getActiveLibrary("outlines"),
        ]);
        if (cancelled) return;
        const found =
          all.find((n) => n.id === noteId && n.deleted_at == null) ?? null;
        setNote(found);
        setLibrary(lib);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [noteId]);

  const open = noteId != null;
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("outline-fs-open");
    return () => document.body.classList.remove("outline-fs-open");
  }, [open]);

  const showTimer = note != null && (note.type ?? "field_consideration") !== "talk_notes";

  // Sincronizar (mesma regra da tela de Esboços): Consideração de Campo da
  // semana ou Esboço da semana com tipo de discurso.
  const { visit } = useActiveVisit();
  const [fieldSyncing, setFieldSyncing] = useState(false);
  const persist = async (patch: Partial<FieldNote>) => {
    if (!note) return;
    const updated: FieldNote = { ...note, ...patch, updated_at: Date.now(), dirty: true };
    await saveNote(updated);
    setNote(updated);
    onSaved?.(updated);
  };
  const talkSync = useTalkSync(visit?.id, note?.talk, (talk) => void persist({ talk }));
  const noteType = note?.type ?? "field_consideration";
  const canFieldSync =
    noteType === "field_consideration" &&
    note?.folderId === FIXED_FOLDER_WEEK_CONSIDERATIONS &&
    !!note?.event_date && !!note?.period && !!visit && !isOfflineMode();
  const canTalkSync =
    noteType === "outline" && note?.folderId === FIXED_FOLDER_WEEK_OUTLINES && !!note?.talk?.kind && talkSync.can;
  const handleFieldSync = async () => {
    if (!note || !visit || !canFieldSync) return;
    setFieldSyncing(true);
    try {
      const periodLabel =
        note.period === "morning" ? t("meetingsTalks.field.morning")
        : note.period === "afternoon" ? t("meetingsTalks.field.afternoon")
        : note.period === "evening" ? t("meetingsTalks.field.evening", { defaultValue: "Noite" })
        : String(note.period);
      const res = await fetchFieldNoteSync({ visit, weekday: String(note.event_date), periodLabel });
      if (!res) {
        toast.info(t("fieldConsiderations.syncFromField.empty"));
        return;
      }
      await persist(res);
      toast.success(t("fieldConsiderations.syncFromField.success"));
    } catch (err) {
      console.error("[FieldNoteFullscreenDialog] Erro ao sincronizar:", err);
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setFieldSyncing(false);
    }
  };
  const onSync = canFieldSync ? handleFieldSync : canTalkSync ? () => talkSync.sync() : undefined;
  const syncing = canFieldSync ? fieldSyncing : talkSync.syncing;

  const insertVerse = async (text: string) => {
    if (!note) return;
    const updated: FieldNote = {
      ...note,
      content: appendPlainTextToNote(note.content, text),
      updated_at: Date.now(),
      dirty: true,
    };
    await saveNote(updated);
    setNote(updated);
    onSaved?.(updated);
  };

  const hasInfo = !!note && ((note.type ?? "field_consideration") === "field_consideration" || !!note.talk?.kind);
  const noteTitle = note?.title || t("fieldConsiderations.fields.title", { defaultValue: "Nota" });
  const toolsLabel = t(toolsOpen ? "personalOutlines.fullscreen.hideTools" : "personalOutlines.fullscreen.showTools");
  const toolsToggle = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setToolsOpen((open) => !open)}
      className="shrink-0 h-9 w-9"
      title={toolsLabel}
      aria-label={toolsLabel}
      aria-expanded={toolsOpen}
      aria-controls="dashboard-fullscreen-tools"
    >
      {toolsOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
    </Button>
  );
  const closeButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => onOpenChange(false)}
      className="shrink-0 h-9 w-9"
      title={t("personalOutlines.fullscreen.exit", { defaultValue: "Sair da tela cheia" })}
      aria-label={t("personalOutlines.fullscreen.exit", { defaultValue: "Sair da tela cheia" })}
    >
      <X className="h-5 w-5" />
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 gap-0 max-w-[100vw] sm:max-w-[100vw] w-screen h-[100dvh] sm:h-[100dvh] flex flex-col rounded-none overflow-hidden bar-top bar-bottom safe-x-landscape"
        onPointerDownOutside={(e) => {
          // Não fechar o diálogo quando o usuário interage com o
          // popover de versículos bíblicos (Radix portala para fora
          // do DialogContent, então a interação é vista como "outside").
          const target = e.target as HTMLElement | null;
          if (target?.closest("[data-radix-popper-content-wrapper]")) {
            e.preventDefault();
          }
        }}
        onInteractOutside={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest("[data-radix-popper-content-wrapper]")) {
            e.preventDefault();
          }
        }}
        onFocusOutside={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest("[data-radix-popper-content-wrapper]")) {
            e.preventDefault();
          }
        }}
      >
        {showTimer && note && (
          <>
            <OutlineTimer outlineId={note.id} variant="fullscreen" />
            <OutlineInactivitySensor outlineId={note.id} />
          </>
        )}
        <div className="border-b px-3 sm:px-4 py-2 shrink-0 min-w-0">
          {hasInfo && <DialogTitle className="sr-only">{noteTitle}</DialogTitle>}
          {!hasInfo && (
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 text-primary shrink-0" />
              <DialogTitle className="text-sm font-semibold truncate flex-1 min-w-0 m-0">
                {noteTitle}
              </DialogTitle>
              {toolsToggle}
              {closeButton}
            </div>
          )}

          {(hasInfo || toolsOpen) && (
            <div className={`flex items-center gap-1 min-w-0 ${!hasInfo ? "mt-2" : ""}`}>
              {toolsOpen ? (
                <div id="dashboard-fullscreen-tools" className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
                  <div className="flex w-max min-w-full items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 shrink-0 px-2"
                      onClick={() => setScale((s) => Math.max(FS_MIN, +(s - FS_STEP).toFixed(2)))}
                      title={t("personalOutlines.fullscreen.fontDown", { defaultValue: "Diminuir fonte" })}
                      aria-label={t("personalOutlines.fullscreen.fontDown", { defaultValue: "Diminuir fonte" })}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-10 shrink-0 text-center text-xs tabular-nums">{Math.round(scale * 100)}%</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 shrink-0 px-2"
                      onClick={() => setScale((s) => Math.min(FS_MAX, +(s + FS_STEP).toFixed(2)))}
                      title={t("personalOutlines.fullscreen.fontUp", { defaultValue: "Aumentar fonte" })}
                      aria-label={t("personalOutlines.fullscreen.fontUp", { defaultValue: "Aumentar fonte" })}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                    <div ref={setFsSlot} className="ml-auto flex shrink-0 items-center gap-1" />
                    {note && hasInfo && <FieldNoteInfoButton note={note} onSync={onSync} syncing={syncing} />}
                  </div>
                </div>
              ) : (
                <span className="min-w-0 flex-1 px-2 text-xs text-muted-foreground">
                  {t("personalOutlines.fullscreen.tools")}
                </span>
              )}
              {hasInfo && toolsToggle}
              {hasInfo && closeButton}
            </div>
          )}
        </div>


        {note?.attachments && note.attachments.length > 0 && (
          <OutlineAttachmentsBar attachments={note.attachments} readOnly strip />
        )}





        <DialogDescription className="sr-only">
          {t("dashboard.studyNotesOpenFullscreen", {
            defaultValue: "Visualização em tela cheia",
          })}
        </DialogDescription>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-6">
          {loading ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              …
            </div>
          ) : !note ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              —
            </div>
          ) : (
            <div
              className="max-w-[68ch] mx-auto leading-loose min-w-0 break-words [overflow-wrap:anywhere]"
              style={{ fontSize: `${scale}rem` }}
            >
              {note.content ? (
                <>
                  <RichOutlineContent
                    html={note.content}
                    outlineId={note.id}
                    library={library}
                    fontScale={scale}
                    onInsertVerse={insertVerse}
                    toolbarSlot={fsSlot}
                  />
                </>
              ) : (
                <span className="text-muted-foreground italic">
                  {t("fieldConsiderations.contentEmpty", {
                    defaultValue: "(Sem conteúdo)",
                  })}
                </span>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
