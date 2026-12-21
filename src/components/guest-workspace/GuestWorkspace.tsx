import { appConfirm, appPrompt } from "@/components/ui/app-dialogs";
import { htmlToDocx, folderToDocxZip, safeFileName } from "@/lib/docx-export";
// Seções Anotações e Estudo Pessoal da esposa, com Modo Foco e gaveta.
import { useImmersiveWhile } from "@/lib/immersive";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Download, FileText, FolderOpen, Plus, Settings2, Trash2, Upload, BookOpen, Search, X, Save, PenLine, StickyNote, Link2, MoreHorizontal, ChevronDown, ChevronUp, Maximize2, Minus, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStableViewportHeight } from "@/hooks/use-stable-viewport-height";
import { BibleManagerDialog } from "@/components/bible/BibleManagerDialog";
import { saveBlob } from "@/lib/share";
import { createJsPdfCompat, slugify } from "@/lib/pdf/pdf-engine";
import { cn } from "@/lib/utils";
import {
  loadWs, saveWs, emptyWs, buildWsBackup, readWsBackup, itemToText, WS_COLORS, wsSessionKey, toNoteHtml, htmlToPlain, verseNoteHtml,
  type WsData, type WsItem, type WsKind,
} from "@/lib/guest-workspace-store";
import { readGuestSession } from "@/lib/guest-session";
import { BibleReadingTab } from "./BibleReadingTab";
import { StarToggle } from "./StarToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OfflineStatusInfo } from "@/components/OfflineStatusBar";
import { RichOutlineContent } from "@/lib/rich-content";
import { getActiveLibrary, type BibleLibrary } from "@/lib/bible-notes-store";
import { noteBlockHtml, internalLinkHtml, filterWsItems, outlineToFile, outlineFromFile } from "@/lib/guest-workspace-store";
import { sanitizeNoteHtml } from "@/lib/rich-content";
import { importDocx } from "@/lib/docx-import";
import type { NoteTitleState } from "@/components/notes/NoteTitleEditor";

const THEME_SUGGESTIONS = ["Qualidades Cristãs", "História Bíblica", "Adoração Matinal"];
function Mark({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="rounded bg-accent px-0.5 text-accent-foreground">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}
function snippet(plain: string, q: string) {
  if (!q) return plain.slice(0, 120);
  const i = plain.toLowerCase().indexOf(q);
  return i < 40 ? plain.slice(0, 120) : "…" + plain.slice(i - 30, i + 90);
}
const NoteTitleField = lazy(() => import("@/components/notes/NoteTitleEditor").then((m) => ({ default: m.NoteTitleField })));
const RichNoteEditor = lazy(() => import("@/components/notes/RichNoteEditor").then((m) => ({ default: m.RichNoteEditor })));

export type GuestSection = "week" | "notes" | "study" | "outlines";
const SECTION_KEY = "guest.workspace.section";
const STUDY_KEY = "guest.workspace.studyTab";

export function useGuestSection() {
  const [section, setSection] = useState<GuestSection>("week");
  useEffect(() => {
    try { const s = localStorage.getItem(SECTION_KEY); if (s === "notes" || s === "study" || s === "outlines") setSection(s); } catch { /* */ }
  }, []);
  const change = (s: GuestSection) => { setSection(s); try { localStorage.setItem(SECTION_KEY, s); } catch { /* */ } };
  return [section, change] as const;
}

/** `elders`: acesso do corpo de anciãos (Semana · Anotações · Esboços). Sem ele: esposa (Semana · Anotações · Estudo Pessoal). */
export function GuestSectionNav({ value, onChange, elders }: { value: GuestSection; onChange: (s: GuestSection) => void; elders?: boolean }) {
  const { t } = useTranslation();
  const items: Array<[GuestSection, string]> = [
    ["week", t("guestWs.week", { defaultValue: "Semana da Visita" })],
    ["notes", t("guestWs.notes", { defaultValue: "Anotações" })],
    elders ? ["outlines", t("guestWs.outlines", { defaultValue: "Esboços" })] : ["study", t("guestWs.study", { defaultValue: "Estudo Pessoal" })],
  ];
  return (
    <div role="tablist" aria-label={t("guestWs.sections", { defaultValue: "Seções" })} className="grid grid-cols-3 gap-1 rounded-xl border bg-card p-1 shadow-sm">
      {items.map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}
          className={cn("min-h-9 rounded-lg px-1 text-xs font-semibold transition-colors md:text-sm",
            value === id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent/60")}>
          {label}
        </button>
      ))}
    </div>
  );
}

const colorDot: Record<string, string> = { primary: "bg-primary", accent: "bg-accent", secondary: "bg-secondary", muted: "bg-muted-foreground" };

export function relTime(iso: string, lang: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  if (!Number.isFinite(diff)) return "";
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const a = Math.abs(diff);
  if (a < 60) return rtf.format(0, "minute");
  if (a < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (a < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  if (a < 86400 * 365) return rtf.format(Math.round(diff / (86400 * 30)), "month");
  return rtf.format(Math.round(diff / (86400 * 365)), "year");
}

export const LAST_BACKUP_KEY = "guestWs.lastBackup";
/** Avisos vindos do menu do topo (Backup e Dados): gravar o pendente antes e recarregar depois de restaurar. */
export const WS_FLUSH_EVENT = "guestws:flush";
export const WS_RELOAD_EVENT = "guestws:reload";

export function GuestWorkspace({ section, storageKey, fixedStudyTab, hideDataTools }: {
  /** Backup e Importar Bíblia ficam no menu do topo (acesso por código); a gaveta mostra só pastas e aparência. */
  hideDataTools?: boolean;
  section: "notes" | "study" | "outlines";
  /** Chave própria (ex.: superintendente por usuário). Sem ela: código de convite da esposa. */
  storageKey?: string;
  /** Fixa a pílula de estudo e esconde as abas internas (controle externo). */
  fixedStudyTab?: "bible" | "research";
}) {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<WsData>(emptyWs);
  const [ready, setReady] = useState(false);
  const [studyTabState, setStudyTab] = useState<"bible" | "research">("bible");
  const studyTab = fixedStudyTab ?? studyTabState;
  const [openId, setOpenId] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const skRef = useRef("anon");
  const importRef = useRef<HTMLInputElement>(null);
  const pending = useRef<WsData | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const flush = () => {
    window.clearTimeout(timer.current);
    const d = pending.current; pending.current = null;
    return d ? saveWs(skRef.current, d) : Promise.resolve();
  };

  useEffect(() => {
    skRef.current = storageKey ?? wsSessionKey(readGuestSession()?.code);
    let alive = true;
    void loadWs(skRef.current).then((d) => { if (alive) { setData(d); setReady(true); } });
    try { if (localStorage.getItem(STUDY_KEY) === "research") setStudyTab("research"); } catch { /* */ }
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onPageHide = () => { void flush(); };
    const onFlush = (e: Event) => { (e as CustomEvent<{ wait?: Promise<void>[] }>).detail?.wait?.push(flush()); };
    const onReload = () => {
      window.clearTimeout(timer.current); pending.current = null;
      void loadWs(skRef.current).then((d) => { if (alive) setData(d); });
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener(WS_FLUSH_EVENT, onFlush);
    window.addEventListener(WS_RELOAD_EVENT, onReload);
    return () => {
      alive = false; void flush();
      document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener(WS_FLUSH_EVENT, onFlush); window.removeEventListener(WS_RELOAD_EVENT, onReload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const update = (fn: (d: WsData) => WsData) => setData((d) => {
    const n = fn(d);
    pending.current = n;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 400);
    return n;
  });

  if (!ready) return <p className="py-10 text-center text-sm text-muted-foreground">{t("guestWs.loading", { defaultValue: "Carregando…" })}</p>;

  const kind: WsKind = section === "notes" ? "note" : section === "outlines" ? "outline" : studyTab;
  /** Esboço vindo de outro aparelho (.json do app) ou do Word (.docx): entra como item novo, só neste aparelho. */
  const importOutlines = async (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      try {
        if (file.size > 25 * 1024 * 1024) throw new Error("big");
        const got = /\.docx$/i.test(file.name) ? await importDocx(file) : outlineFromFile(await file.text());
        if (!got) throw new Error("format");
        const item: WsItem = { id: crypto.randomUUID(), kind: "outline", title: (got.title || file.name.replace(/\.[^.]+$/, "")).slice(0, 300), body: sanitizeNoteHtml(got.html), folderId: folder, color: null, updatedAt: new Date().toISOString() };
        update((d) => ({ ...d, items: [item, ...d.items] }));
        toast.success(t("guestWs.outlineImported", { defaultValue: "Esboço importado: {{name}}", name: item.title }));
      } catch (err) {
        console.error("[Esboços] Importação:", err);
        toast.error(t("guestWs.outlineImportFail", { defaultValue: "Não foi possível importar {{name}}.", name: file.name }));
      }
    }
  };
  const q = query.trim().toLowerCase();
  const list = filterWsItems(data.items, { kind, folder, color, query: q });
  const open = data.items.find((i) => i.id === openId) ?? null;

  const create = () => {
    const item: WsItem = { id: crypto.randomUUID(), kind, title: "", body: "", folderId: folder, color, updatedAt: new Date().toISOString() };
    update((d) => ({ ...d, items: [item, ...d.items] }));
    setFreshId(item.id);
    setOpenId(item.id);
  };
  const createFromVerse = (ref: string, text: string) => {
    const item: WsItem = { id: crypto.randomUUID(), kind: "bible", title: ref, body: verseNoteHtml(ref, text), folderId: null, color: null, updatedAt: new Date().toISOString() };
    update((d) => ({ ...d, items: [item, ...d.items] }));
    setOpenId(item.id);
  };
  const kindFolders = data.folders.filter((f) => f.kind === kind);
  const addFolder = async (preset?: string) => {
    const name = (preset ?? await appPrompt(t("guestWs.newFolder", { defaultValue: "Nova pasta" })))?.trim();
    if (name) update((d) => ({ ...d, folders: [...d.folders, { id: crypto.randomUUID(), name: name.slice(0, 120), kind }] }));
  };
  const renameFolder = async (id: string) => {
    const cur = data.folders.find((f) => f.id === id);
    const name = (await appPrompt(t("guestWs.renameFolder", { defaultValue: "Renomear pasta" }), cur?.name))?.trim();
    if (name) update((d) => ({ ...d, folders: d.folders.map((f) => f.id === id ? { ...f, name: name.slice(0, 120) } : f) }));
  };
  const exportFolderDocx = async (id: string) => {
    const f = data.folders.find((x) => x.id === id);
    const items = data.items.filter((i) => i.kind === kind && i.folderId === id);
    if (!f || !items.length) { toast.info(t("guestWs.emptyFolder", { defaultValue: "Esta pasta está vazia." })); return; }
    try {
      const blob = await folderToDocxZip(items.map((i) => ({ path: [f.name], title: i.title || "Anotação", html: toNoteHtml(i.body) })));
      await saveBlob(blob, { filename: `${safeFileName(f.name, "pasta")}.zip`, mimeType: "application/zip" });
    } catch (e) { toast.error(String(e instanceof Error ? e.message : e)); }
  };
  const deleteFolder = async (id: string) => {
    if (!await appConfirm(t("guestWs.confirmDeleteFolder", { defaultValue: "Apagar a pasta? As anotações continuam, sem pasta." }))) return;
    update((d) => ({ ...d, folders: d.folders.filter((f) => f.id !== id), items: d.items.map((i) => i.folderId === id ? { ...i, folderId: null } : i) }));
    setFolder(null);
  };

  if (open) {
    return <FocusEditor key={open.id} item={open} data={data} startEdit={freshId === open.id || !open.body.trim()}
      onSave={() => { flush(); toast.success(t("guestWs.saved", { defaultValue: "Salvo" })); }}
      onOpenItem={(id) => { if (data.items.some((i) => i.id === id)) setOpenId(id); else toast.error(t("guestWs.linkMissing", { defaultValue: "Item não encontrado." })); }}
      onChange={(p) => update((d) => ({ ...d, items: d.items.map((i) => i.id === open.id ? { ...i, ...p, updatedAt: new Date().toISOString() } : i) }))}
      onDelete={() => { update((d) => ({ ...d, items: d.items.filter((i) => i.id !== open.id) })); setOpenId(null); }}
      onClose={() => { setOpenId(null); setFreshId(null); }} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {section === "study" && fixedStudyTab ? <div className="flex-1" /> : section === "study" ? (
          <Tabs value={studyTab} onValueChange={(v) => { setStudyTab(v as "bible" | "research"); setFolder(null); try { localStorage.setItem(STUDY_KEY, v); } catch { /* */ } }} className="flex-1">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="bible">{t("guestWs.bible", { defaultValue: "Leitura da Bíblia" })}</TabsTrigger>
              <TabsTrigger value="research">{t("guestWs.research", { defaultValue: "Pesquisas Pessoais" })}</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : section === "outlines" ? (
          <h2 className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-muted-foreground">
            <span className="truncate">{t("guestWs.outlines", { defaultValue: "Esboços" })}</span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"><Smartphone className="h-3 w-3" aria-hidden />{t("guestWs.onDevice", { defaultValue: "No aparelho" })}</span>
          </h2>
        ) : <h2 className="flex-1 text-sm font-semibold text-muted-foreground">{t("guestWs.notes", { defaultValue: "Anotações" })}</h2>}
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" aria-label={t("guestWs.drawer", { defaultValue: "Pastas e configurações" })} onClick={() => setSheet(true)}>
          <Settings2 className="h-4 w-4" />
        </Button>
      </div>

      {(() => { const block = (<div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          <button type="button" onClick={() => setFolder(null)} className={cn("shrink-0 rounded-full border px-3 py-1 text-xs", !folder ? "bg-primary text-primary-foreground" : "hover:bg-accent/60")}>{t("guestWs.all", { defaultValue: "Todas" })}</button>
          {kindFolders.map((f) => (
            <button key={f.id} type="button" onClick={() => setFolder(f.id)} className={cn("shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs", folder === f.id ? "bg-primary text-primary-foreground" : "hover:bg-accent/60")}>{f.name} <span className="opacity-70">{data.items.filter((i) => i.kind === kind && i.folderId === f.id).length}</span></button>
          ))}
          {kind === "research" && kindFolders.length === 0 && THEME_SUGGESTIONS.map((n) => (
            <button key={n} type="button" onClick={() => addFolder(n)} className="shrink-0 whitespace-nowrap rounded-full border border-dashed px-3 py-1 text-xs text-muted-foreground hover:bg-accent/60">+ {n}</button>
          ))}
          <button type="button" onClick={() => addFolder()} aria-label={t("guestWs.newFolder", { defaultValue: "Nova pasta" })} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground hover:bg-accent/60"><Plus className="h-3.5 w-3.5" /></button>
        </div>
        {folder && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0 rounded-full" aria-label={t("guestWs.folderMenu", { defaultValue: "Opções da pasta" })}><MoreHorizontal className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => renameFolder(folder)}>{t("guestWs.rename", { defaultValue: "Renomear" })}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportFolderDocx(folder)}><Download className="mr-2 h-4 w-4" />Word</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => deleteFolder(folder)}><Trash2 className="mr-2 h-4 w-4" />{t("guestWs.delete", { defaultValue: "Apagar" })}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="sticky top-0 z-10 -mx-1 flex items-center gap-2 bg-background px-1 py-1">
        {searchOpen || query ? (
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("guestWs.searchKw", { defaultValue: "Buscar no título ou no texto…" })} className="h-9 pl-8 pr-8" aria-label={t("guestWs.search", { defaultValue: "Pesquisar" })} />
            <button type="button" onClick={() => { setQuery(""); setSearchOpen(false); }} aria-label={t("guestWs.clear", { defaultValue: "Limpar" })} className="absolute right-2 top-2 rounded p-0.5 text-muted-foreground hover:bg-accent"><X className="h-4 w-4" /></button>
          </div>
        ) : (
          <Button onClick={create} variant="outline" className="h-9 flex-1 justify-start gap-2 border-dashed">
            <Plus className="h-4 w-4" />{t("guestWs.new", { defaultValue: "Nova" })}
          </Button>
        )}
        {kind === "outline" && !(searchOpen || query) && (
          <>
            <input ref={importRef} type="file" accept=".json,.docx,application/json,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden
              onChange={(e) => { const f = e.target.files; void importOutlines(f).finally(() => { e.target.value = ""; }); }} />
            <Button variant="outline" className="h-9 shrink-0 gap-1.5 px-3" onClick={() => importRef.current?.click()}>
              <Upload className="h-4 w-4" />{t("guestWs.importOutline", { defaultValue: "Importar" })}
            </Button>
          </>
        )}
        {!(searchOpen || query) && <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" aria-label={t("guestWs.search", { defaultValue: "Pesquisar" })} onClick={() => setSearchOpen(true)}><Search className="h-4 w-4" /></Button>}
      </div>
      {kind === "outline" && <p className="rounded-xl border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{t("guestWs.outlinesHint", { defaultValue: "Os esboços ficam guardados só neste aparelho. Exporte para abrir em outro aparelho e antes de desinstalar o aplicativo ou limpar os dados." })}</p>}
      {q && <p className="text-xs text-muted-foreground">{t("guestWs.found", { defaultValue: "{{count}} encontrada(s)", count: list.length })}</p>}

      {list.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{t("guestWs.empty", { defaultValue: "Nada por aqui ainda. Toque em “Nova” para começar." })}</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {list.map((i) => (
            <li key={i.id} className="flex items-start">
              <button type="button" onClick={() => setOpenId(i.id)} className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left hover:bg-accent/40">
                {i.color && <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", colorDot[i.color])} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium"><Mark text={i.title || t("guestWs.untitled", { defaultValue: "Sem título" })} q={q} /></span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {i.folderId && <span className="mr-1 rounded bg-muted px-1">{data.folders.find((f) => f.id === i.folderId)?.name}</span>}
                    <Mark text={snippet(htmlToPlain(i.body), q) || "—"} q={q} />
                  </span>
                  <span className="block text-[11px] text-muted-foreground/80">{relTime(i.updatedAt, i18n.language)}</span>
                </span>
              </button>
              {i.kind === "bible" && <StarToggle on={!!i.star} className="mr-1 mt-1.5" onToggle={() => update((d) => ({ ...d, items: d.items.map((x) => (x.id === i.id ? { ...x, star: !x.star } : x)) }))} />}
            </li>
          ))}
        </ul>
      )}
      </div>);
      return section === "study" && studyTab === "bible"
        ? <BibleReadingTab data={data} update={update} notes={block} onNote={createFromVerse} /> : block; })()}

      <WorkspaceSheet hideDataTools={!!hideDataTools} backupKey={storageKey ? `${LAST_BACKUP_KEY}.${storageKey}` : LAST_BACKUP_KEY} kind={kind} open={sheet} onOpenChange={setSheet} data={data} update={update}
        folder={folder} setFolder={setFolder} color={color} setColor={setColor} />
    </div>
  );
}

function FocusEditor({ item, data, onChange, onDelete, onClose, onSave, onOpenItem, startEdit }: {
  item: WsItem; data: WsData; onChange: (p: Partial<WsItem>) => void; onDelete: () => void; onClose: () => void;
  onSave: () => void; onOpenItem: (id: string) => void; startEdit: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<"read" | "edit">(startEdit ? "edit" : "read");
  const [library, setLibrary] = useState<BibleLibrary | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [fs, setFs] = useState(false);
  const vh = useStableViewportHeight();
  const [titleState, setTitleState] = useState<NoteTitleState>({ editor: null, focused: false });
  useEffect(() => { void getActiveLibrary("outlines").then(setLibrary).catch(() => null); }, []);
  const append = (html: string) => { onChange({ body: toNoteHtml(item.body) + html }); };
  const addNote = async () => { const n = (await appPrompt(t("guestWs.notePrompt", { defaultValue: "Nota explicativa" })))?.trim(); if (n) append(noteBlockHtml(n)); };
  const others = data.items.filter((i) => i.id !== item.id && (i.kind === "research" || i.kind === "note"));
  const size = { sm: "text-sm", md: "text-base", lg: "text-lg" }[data.settings.fontSize];
  const exportAs = async (fmt: "txt" | "md" | "pdf" | "docx") => {
    const name = slugify(item.title || "anotacao") || "anotacao";
    let blob: Blob;
    if (fmt === "docx") {
      blob = await htmlToDocx(item.title, toNoteHtml(item.body));
    } else if (fmt === "pdf") {
      const pdf = await createJsPdfCompat({ unit: "mm" });
      let y = 20;
      pdf.setFont(true); pdf.setFontSize(16);
      for (const l of pdf.splitTextToSize(item.title || "Sem título", pdf.pageW - 30)) { pdf.text(l, 15, y); y += 8; }
      pdf.setFont(false); pdf.setFontSize(11); y += 4;
      for (const l of pdf.splitTextToSize(htmlToPlain(item.body), pdf.pageW - 30)) {
        if (y > pdf.pageH - 15) { pdf.addPage(); y = 20; }
        pdf.text(l, 15, y); y += 5.5;
      }
      blob = await pdf.output("blob");
    } else {
      blob = new Blob([itemToText(item, fmt === "md")], { type: fmt === "md" ? "text/markdown" : "text/plain" });
    }
    await saveBlob(blob, { filename: `${name}.${fmt}`, mimeType: blob.type });
  };
  const folders = data.folders.filter((f) => f.kind === item.kind);
  const folderName = folders.find((f) => f.id === item.folderId)?.name ?? t("guestWs.noFolder", { defaultValue: "Sem pasta" });
  const editorH = vh ? `${Math.max(320, vh - 150)}px` : "70vh";
  useImmersiveWhile(true);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background bar-bottom safe-x-landscape">
      {fs && <FullscreenRead title={item.title} html={toNoteHtml(item.body)} library={library} wide={data.settings.width === "wide"} onOpenItem={(id) => { setFs(false); onOpenItem(id); }} onClose={() => setFs(false)} />}
      <div className="bar-top flex items-center gap-1 px-2 pb-2 pt-2">
        <Button variant="ghost" size="icon" onClick={onClose} className="h-9 w-9 shrink-0 rounded-full text-muted-foreground" aria-label={t("guestWs.back", { defaultValue: "Voltar" })}><ArrowLeft className="h-4 w-4" /></Button>
        {/* Um ícone só troca entre ler e escrever (o nome aparece no toque longo e no leitor de tela). */}
        {mode === "edit" ? (
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={() => setMode("read")}
            aria-label={t("guestWs.readMode", { defaultValue: "Ler" })} title={t("guestWs.readMode", { defaultValue: "Ler" })}><BookOpen className="h-5 w-5" /></Button>
        ) : (
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={() => setMode("edit")}
            aria-label={t("guestWs.editMode", { defaultValue: "Editar" })} title={t("guestWs.editMode", { defaultValue: "Editar" })}><PenLine className="h-5 w-5" /></Button>
        )}
        <div className="flex-1" />
        {item.kind === "bible" && <StarToggle on={!!item.star} onToggle={() => onChange({ star: !item.star })} className="h-9 w-9" />}
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={() => setFs(true)}
          aria-label={t("guestWs.fullscreen", { defaultValue: "Tela cheia" })} title={t("guestWs.fullscreen", { defaultValue: "Tela cheia" })}><Maximize2 className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={onSave} aria-label={t("guestWs.save", { defaultValue: "Salvar" })}><Save className="h-4 w-4" /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" aria-label={t("guestWs.more", { defaultValue: "Mais opções" })}><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("guestWs.export", { defaultValue: "Exportar" })}</DropdownMenuLabel>
            {item.kind === "outline" && <DropdownMenuItem onClick={() => void saveBlob(new Blob([outlineToFile(item)], { type: "application/json" }), { filename: `${slugify(item.title || "esboco") || "esboco"}.json`, mimeType: "application/json" })}><Smartphone className="mr-2 h-4 w-4" />{t("guestWs.exportDevice", { defaultValue: "Para outro aparelho (com a formatação)" })}</DropdownMenuItem>}
            <DropdownMenuItem onClick={() => exportAs("txt")}><Download className="mr-2 h-4 w-4" />Texto (.txt)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAs("md")}><Download className="mr-2 h-4 w-4" />Markdown (.md)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAs("pdf")}><Download className="mr-2 h-4 w-4" />PDF</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAs("docx")}><Download className="mr-2 h-4 w-4" />Word (.docx)</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={addNote}><StickyNote className="mr-2 h-4 w-4" />{t("guestWs.addNoteBox", { defaultValue: "Inserir quadro de observação" })}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLinkOpen(true)}><Link2 className="mr-2 h-4 w-4" />{t("guestWs.addLinkTo", { defaultValue: "Ligar a outra anotação" })}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={async () => { if (await appConfirm(t("guestWs.confirmDelete", { defaultValue: "Apagar este item?" }))) onDelete(); }}>
              <Trash2 className="mr-2 h-4 w-4" />{t("guestWs.delete", { defaultValue: "Apagar" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("guestWs.addLinkTo", { defaultValue: "Ligar a outra anotação" })}</DialogTitle>
            <DialogDescription>{t("guestWs.addLinkHint", { defaultValue: "Cria um atalho no fim do texto para abrir a anotação escolhida." })}</DialogDescription>
          </DialogHeader>
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {others.length === 0 ? <p className="text-sm text-muted-foreground">{t("guestWs.noOthers", { defaultValue: "Nenhuma outra pesquisa ou anotação" })}</p>
              : others.map((o) => (
                <button key={o.id} type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent/60"
                  onClick={() => { append(internalLinkHtml(o.id, o.title || t("guestWs.untitled", { defaultValue: "Sem título" }))); setLinkOpen(false); }}>
                  {o.title || t("guestWs.untitled", { defaultValue: "Sem título" })}
                </button>))}
          </div>
        </DialogContent>
      </Dialog>
      <div className={cn("mx-auto flex w-full flex-1 flex-col overflow-y-auto px-4 pb-6", data.settings.width === "wide" ? "max-w-4xl" : "max-w-2xl")}>
        <Suspense fallback={<p className="py-2 text-lg font-semibold leading-snug break-words">{item.title}</p>}>
          <NoteTitleField noteId={item.id} title={item.title} titleHtml={item.titleHtml} autoFocus={!item.title}
            placeholder={t("guestWs.titlePh", { defaultValue: "Título" })} onChange={onChange} onState={setTitleState}
            collapseLabel={t("guestWs.titleCollapse", { defaultValue: "Recolher o título" })}
            expandLabel={t("guestWs.titleExpand", { defaultValue: "Expandir o título" })} />
        </Suspense>
        <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={t("guestWs.moveFolder", { defaultValue: "Pasta" })} className="flex min-w-0 max-w-[9rem] items-center gap-1 rounded-full border px-2.5 py-1 text-xs">
              <FolderOpen className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{folderName}</span><ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
            <DropdownMenuItem onClick={() => onChange({ folderId: null })}>{t("guestWs.noFolder", { defaultValue: "Sem pasta" })}</DropdownMenuItem>
            {folders.map((f) => <DropdownMenuItem key={f.id} onClick={() => onChange({ folderId: f.id })}>{f.name}</DropdownMenuItem>)}
          </DropdownMenuContent>
          </DropdownMenu>
          <span className="truncate">{relTime(item.updatedAt, i18n.language)}</span>
        </div>
        {mode === "read" ? (
          <div className={cn("flex-1 py-2", size)} onClickCapture={(e) => {
            const a = (e.target as HTMLElement).closest("a");
            const h = a?.getAttribute("href") ?? "";
            if (h.startsWith("#ws:")) { e.preventDefault(); e.stopPropagation(); onOpenItem(h.slice(4)); }
          }}>
            <RichOutlineContent html={toNoteHtml(item.body)} library={library}
              emptyFallback={<p className="text-sm text-muted-foreground">{t("guestWs.emptyRead", { defaultValue: "Sem texto ainda. Toque em Editar para escrever." })}</p>} />
          </div>
        ) : <div className={cn("flex-1", size)}>
          <Suspense fallback={<p className="text-sm text-muted-foreground">{t("guestWs.loading", { defaultValue: "Carregando…" })}</p>}>
            <RichNoteEditor value={toNoteHtml(item.body)} onChange={(html) => onChange({ body: html })} noteId={item.id}
              placeholder={t("guestWs.bodyPh", { defaultValue: "Comece a escrever…" })} minHeight={editorH} maxHeight="none"
              collapsibleToolbarKey="guestWs.toolbarOpen" className="border-0" bibleLibrary={library}
              companionEditor={titleState.editor} companionFocused={titleState.focused} />
          </Suspense>
        </div>}
      </div>
    </div>
  );
}

const FS_SCALE_KEY = "guestWs.fsScale";
const FS_MIN = 0.8, FS_MAX = 2, FS_STEP = 0.1;

/** Leitura em tela cheia (só o texto, com A− / A+). Não muda a anotação; o tamanho fica neste aparelho. */
function FullscreenRead({ title, html, library, wide, onClose, onOpenItem }: {
  title: string; html: string; library: BibleLibrary | null; wide: boolean; onClose: () => void; onOpenItem: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [scale, setScale] = useState(1);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsLabel = t(toolsOpen ? "personalOutlines.fullscreen.hideTools" : "personalOutlines.fullscreen.showTools");
  useEffect(() => {
    try { const n = Number(localStorage.getItem(FS_SCALE_KEY)); if (Number.isFinite(n) && n >= FS_MIN && n <= FS_MAX) setScale(n); } catch (err) { console.error("[Anotações] Tamanho da letra:", err); }
  }, []);
  const step = (dir: 1 | -1) => setScale((cur) => {
    const n = Math.min(FS_MAX, Math.max(FS_MIN, +(cur + dir * FS_STEP).toFixed(2)));
    try { localStorage.setItem(FS_SCALE_KEY, String(n)); } catch (err) { console.error("[Anotações] Tamanho da letra:", err); }
    return n;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div data-back-closable role="dialog" aria-label={t("guestWs.fullscreen", { defaultValue: "Tela cheia" })}
      className="fixed inset-0 z-[100] flex flex-col bg-background bar-top bar-bottom safe-x-landscape">
      <div className="border-b px-2 py-1.5">
        <div className="flex items-center gap-1">
          <h2 className="min-w-0 flex-1 truncate px-2 text-sm font-semibold">{title || t("guestWs.untitled", { defaultValue: "Sem título" })}</h2>
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={() => setToolsOpen((open) => !open)}
            aria-label={toolsLabel} title={toolsLabel} aria-expanded={toolsOpen} aria-controls="guest-fullscreen-tools">
            {toolsOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}</Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" onClick={onClose}
            aria-label={t("guestWs.fullscreenExit", { defaultValue: "Sair da tela cheia" })} title={t("guestWs.fullscreenExit", { defaultValue: "Sair da tela cheia" })}><X className="h-5 w-5" /></Button>
        </div>
        {toolsOpen && (
          <div id="guest-fullscreen-tools" className="mt-1 flex items-center justify-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" disabled={scale <= FS_MIN} onClick={() => step(-1)}
              aria-label={t("guestWs.fontDown", { defaultValue: "Diminuir a letra" })} title={t("guestWs.fontDown", { defaultValue: "Diminuir a letra" })}><Minus className="h-4 w-4" /></Button>
            <span className="w-10 text-center text-xs tabular-nums text-muted-foreground">{Math.round(scale * 100)}%</span>
            <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" disabled={scale >= FS_MAX} onClick={() => step(1)}
              aria-label={t("guestWs.fontUp", { defaultValue: "Aumentar a letra" })} title={t("guestWs.fontUp", { defaultValue: "Aumentar a letra" })}><Plus className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
        <div className={cn("mx-auto min-w-0 break-words leading-relaxed [overflow-wrap:anywhere]", wide ? "max-w-4xl" : "max-w-2xl")} style={{ fontSize: `${scale}rem` }}
          onClickCapture={(e) => {
            const a = (e.target as HTMLElement).closest("a");
            const h = a?.getAttribute("href") ?? "";
            if (h.startsWith("#ws:")) { e.preventDefault(); e.stopPropagation(); onOpenItem(h.slice(4)); }
          }}>
          <RichOutlineContent html={html} library={library} fontScale={scale}
            emptyFallback={<p className="text-sm text-muted-foreground">{t("guestWs.emptyRead", { defaultValue: "Sem texto ainda. Toque em Editar para escrever." })}</p>} />
        </div>
      </div>
    </div>
  );
}

function WorkspaceSheet({ hideDataTools, backupKey, kind, open, onOpenChange, data, update, folder, setFolder, color, setColor }: {
  hideDataTools: boolean; backupKey: string;
  kind: WsKind; open: boolean; onOpenChange: (o: boolean) => void; data: WsData; update: (fn: (d: WsData) => WsData) => void;
  folder: string | null; setFolder: (f: string | null) => void; color: string | null; setColor: (c: string | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  useEffect(() => { try { setLastBackup(localStorage.getItem(backupKey)); } catch { /* */ } }, [open]);
  const [newFolder, setNewFolder] = useState("");
  const [bibleOpen, setBibleOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const planRef = useRef<HTMLInputElement>(null);
  const setSetting = <K extends keyof WsData["settings"]>(k: K, v: WsData["settings"][K]) =>
    update((d) => ({ ...d, settings: { ...d.settings, [k]: v } }));
  const group = "divide-y overflow-hidden rounded-2xl border bg-card";
  const row = "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-accent/40";
  const chip = (active: boolean) => cn("rounded-full border px-3 py-1 text-xs", active ? "bg-primary text-primary-foreground" : "hover:bg-accent/60");

  const doBackup = async () => {
    try {
      const blob = await buildWsBackup(data);
      await saveBlob(blob, { filename: `visita-sc-pessoal-${new Date().toISOString().slice(0, 10)}.zip`, mimeType: "application/zip" });
      const now = new Date().toISOString();
      try { localStorage.setItem(backupKey, now); } catch { /* */ }
      setLastBackup(now);
    } catch { toast.error(t("guestWs.backupFail", { defaultValue: "Não foi possível gerar o backup." })); }
  };
  const doRestore = async (file: File, mode: "replace" | "merge") => {
    try {
      const incoming = await readWsBackup(file);
      const n = incoming.items.length;
      if (!await appConfirm(mode === "replace"
        ? t("guestWs.confirmRestore", { defaultValue: "Restaurar {{n}} itens? O conteúdo atual será substituído.", n })
        : t("guestWs.confirmImport", { defaultValue: "Importar {{n}} itens?", n }))) return;
      update((d) => mode === "replace" ? incoming : {
        ...d,
        items: [...incoming.items.filter((i) => !d.items.some((x) => x.id === i.id)), ...d.items],
        folders: [...d.folders, ...incoming.folders.filter((f) => !d.folders.some((x) => x.id === f.id))],
      });
      toast.success(t("guestWs.restored", { defaultValue: "Pronto." }));
    } catch { toast.error(t("guestWs.restoreFail", { defaultValue: "Arquivo inválido ou corrompido." })); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[88vw] max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("guestWs.drawer", { defaultValue: "Pastas e configurações" })}</SheetTitle>
          <SheetDescription className="sr-only">{t("guestWs.drawer", { defaultValue: "Pastas e configurações" })}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-4 pb-6">
          <OfflineStatusInfo />
          {!hideDataTools && <section className="space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-3">
            <h3 className="text-xs font-semibold uppercase text-primary">{t("guestWs.backup", { defaultValue: "Backup e Dados" })}</h3>
            <p className="text-xs text-muted-foreground">{lastBackup
              ? t("guestWs.lastBackup", { defaultValue: "Último backup: {{when}}", when: relTime(lastBackup, i18n.language) })
              : t("guestWs.noBackupYet", { defaultValue: "Nenhum backup feito neste aparelho ainda." })}</p>
            <Button size="sm" className="w-full justify-start gap-2" onClick={doBackup}><Download className="h-4 w-4" />{t("guestWs.makeBackup", { defaultValue: "Gerar backup" })}</Button>
            <div className={group}>
              <button type="button" className={row} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 text-muted-foreground" />{t("guestWs.restore", { defaultValue: "Restaurar backup" })}</button>
              <button type="button" className={row} onClick={() => planRef.current?.click()}><FileText className="h-4 w-4 text-muted-foreground" />{t("guestWs.importPlan", { defaultValue: "Importar plano (.json/.zip)" })}</button>
            </div>
            <p className="text-[11px] text-muted-foreground">{t("guestWs.backupHint", { defaultValue: "Funciona sem internet. Os arquivos ficam no seu aparelho." })}</p>
            <input ref={fileRef} type="file" accept=".zip,application/zip,application/octet-stream" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) doRestore(f, "replace"); }} />
            <input ref={planRef} type="file" accept=".json,.zip,application/json,application/zip,application/octet-stream" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) doRestore(f, "merge"); }} />
          </section>}

          <section className="space-y-1.5">
            <h3 className="px-1 text-xs font-semibold uppercase text-muted-foreground">{t("guestWs.appearance", { defaultValue: "Aparência" })}</h3>
            <div className="space-y-3 rounded-2xl border bg-card p-3">
              <ThemeToggle />
              <div className="flex gap-1.5">
                {(["sm", "md", "lg"] as const).map((s) => <button key={s} className={chip(data.settings.fontSize === s)} onClick={() => setSetting("fontSize", s)}>{{ sm: "A-", md: "A", lg: "A+" }[s]}</button>)}
              </div>
              <div className="flex gap-1.5">
                <button className={chip(data.settings.width === "narrow")} onClick={() => setSetting("width", "narrow")}>{t("guestWs.narrow", { defaultValue: "Texto estreito" })}</button>
                <button className={chip(data.settings.width === "wide")} onClick={() => setSetting("width", "wide")}>{t("guestWs.wide", { defaultValue: "Texto largo" })}</button>
              </div>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase text-muted-foreground"><FolderOpen className="h-3.5 w-3.5" />{t("guestWs.folders", { defaultValue: "Pastas" })} · {kind === "note" ? t("guestWs.notes", { defaultValue: "Anotações" }) : kind === "bible" ? t("guestWs.bible", { defaultValue: "Leitura da Bíblia" }) : kind === "outline" ? t("guestWs.outlines", { defaultValue: "Esboços" }) : t("guestWs.research", { defaultValue: "Pesquisas Pessoais" })}</h3>
            <div className="space-y-3 rounded-2xl border bg-card p-3">
              <div className="flex flex-wrap gap-1.5">
                <button className={chip(!folder)} onClick={() => setFolder(null)}>{t("guestWs.all", { defaultValue: "Todas" })}</button>
                {data.folders.filter((f) => f.kind === kind).map((f) => <button key={f.id} className={chip(folder === f.id)} onClick={() => setFolder(f.id)}>{f.name}</button>)}
              </div>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const name = newFolder.trim(); if (!name) return;
                update((d) => ({ ...d, folders: [...d.folders, { id: crypto.randomUUID(), name, kind }] })); setNewFolder(""); }}>
                <Input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder={t("guestWs.newFolder", { defaultValue: "Nova pasta" })} className="h-8" />
                <Button type="submit" size="sm" variant="outline"><Plus className="h-4 w-4" /></Button>
              </form>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{t("guestWs.colors", { defaultValue: "Cores" })}</span>
                <button className={chip(!color)} onClick={() => setColor(null)}>{t("guestWs.all", { defaultValue: "Todas" })}</button>
                {WS_COLORS.map((c) => (
                  <button key={c} aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)}
                    className={cn("h-7 w-7 rounded-full border-2", colorDot[c], color === c ? "border-foreground" : "border-transparent")} />
                ))}
              </div>
            </div>
          </section>

          {!hideDataTools && <section className="space-y-1.5">
            <h3 className="px-1 text-xs font-semibold uppercase text-muted-foreground">{t("guestWs.bibleGroup", { defaultValue: "Bíblia" })}</h3>
            <div className={group}>
              <button type="button" className={row} onClick={() => setBibleOpen(true)}><BookOpen className="h-4 w-4 text-muted-foreground" />{t("guestWs.importBible", { defaultValue: "Importar Bíblia (EPUB)" })}</button>
            </div>
          </section>}
        </div>
        <BibleManagerDialog open={bibleOpen} onOpenChange={setBibleOpen} />
      </SheetContent>
    </Sheet>
  );
}
