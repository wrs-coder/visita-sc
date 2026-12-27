import { describeError } from "@/lib/error-messages";
import { appConfirm } from "@/components/ui/app-dialogs";
import { createFileRoute } from "@tanstack/react-router";
import { BibleRefChips } from "@/components/bible/BibleRefText";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { readWithMirror } from "@/lib/local-first";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { EdgePanel } from "@/components/notes/EdgePanel";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useActiveCongregation } from "@/hooks/use-active-congregation";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import {
  Lock, Plus, Trash2, Loader2, Check, HeartHandshake, FileText,
  ClipboardList, Mic, ThumbsUp, Mail, FileDown, Share2, Search, X, Building2,
  MoreHorizontal, ChevronLeft,
} from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { getDateLocale } from "@/lib/date-locale";
import type { JsPdfCompat } from "@/lib/pdf/pdf-engine";
import { offlineInsert, offlineUpdate, offlineDelete } from "@/lib/local-write";
import { saveBlob } from "@/lib/share";
import { docFileName, fileDay } from "@/lib/file-names";
import { cn } from "@/lib/utils";
import { readPastoralOutline, pastoralOutlineText } from "@/lib/pastoral-outline";
const PastoralNoteDetail = lazy(() => import("@/components/notes/PastoralNoteDetail").then((m) => ({ default: m.PastoralNoteDetail })));

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const Route = createFileRoute("/_app/notas")({
  validateSearch: (search: Record<string, unknown>): {
    tab?: NoteType; noteId?: string; congId?: string;
    newNote?: NoteType; nome?: string; tipo?: string; corpo?: string;
  } => {
    const allowed: NoteType[] = ["free", "pastoral", "s303", "oradores", "recomendados", "peticoes"];
    const tab = typeof search.tab === "string" && (allowed as string[]).includes(search.tab) ? (search.tab as NoteType) : undefined;
    const noteId = typeof search.noteId === "string" ? search.noteId : undefined;
    const congId = typeof search.congId === "string" ? search.congId : undefined;
    const newNote = typeof search.newNote === "string" && (allowed as string[]).includes(search.newNote) ? (search.newNote as NoteType) : undefined;
    const s = (k: string) => (typeof search[k] === "string" ? (search[k] as string) : undefined);
    return { tab, noteId, congId, newNote, nome: s("nome"), tipo: s("tipo"), corpo: s("corpo") };
  },
  component: Page,
});

type NoteType = "free" | "pastoral" | "s303" | "oradores" | "recomendados" | "peticoes";

interface Note {
  id: string;
  visit_id: string | null;
  congregation_id: string;
  superintendent_id: string;
  title: string | null; content: string;
  note_type: NoteType;
  companion: string | null; involved_names: string | null; additional_info: string | null;
  note_date: string | null;
  payload: Record<string, string> | null;
  updated_at: string;
}

/** accent = token de cor por área (src/styles.css), usado no quadradinho do ícone. */
const CATEGORY_DEFS: { value: NoteType; icon: React.ComponentType<{ className?: string }>; accent: string }[] = [
  { value: "free", icon: FileText, accent: "notes" },
  { value: "pastoral", icon: HeartHandshake, accent: "couple" },
  { value: "s303", icon: ClipboardList, accent: "checklist" },
  { value: "oradores", icon: Mic, accent: "meetings" },
  { value: "recomendados", icon: ThumbsUp, accent: "meals" },
  { value: "peticoes", icon: Mail, accent: "elder" },
];

/** Quadradinho colorido do ícone da categoria (estilo One UI). */
function CategoryIcon({ def, size = "md" }: { def: (typeof CATEGORY_DEFS)[number]; size?: "sm" | "md" }) {
  const Icon = def.icon;
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-xl", size === "sm" ? "h-8 w-8" : "h-9 w-9")}
      style={{ color: `var(--accent-${def.accent})`, backgroundColor: `var(--accent-${def.accent}-bg)` }}
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

const NOTAS_CONG_KEY = "notas_privadas_congregation_id";
const NOTAS_CONG_PICKED_KEY = "notas_privadas_congregation_picked";

function Page() {
  const { t, i18n } = useTranslation();
  const dateLocale = getDateLocale(i18n.language);
  const { user, role } = useAuth();
  const activeCong = useActiveCongregation();
  const [congs, setCongs] = useState<Array<{ id: string; name: string }>>([]);
  const [congId, setCongId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(NOTAS_CONG_KEY);
  });
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const handledNewNoteRef = useRef(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [tab, setTab] = useState<NoteType>(search.tab ?? "free");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(search.noteId ?? null);
  const [panelOpen, setPanelOpen] = useState(false);

  const catLabel = (v: NoteType) => t(`notes.categories.${v}.label`);
  const catAdd = (v: NoteType) => t(`notes.categories.${v}.add`);
  const catEmpty = (v: NoteType) => t(`notes.categories.${v}.empty`);

  // Aplica deep-link da Dashboard: troca tab e direciona congregação se informada.
  useEffect(() => {
    if (search.tab && search.tab !== tab) setTab(search.tab);
    if (search.congId && search.congId !== congId) setCongId(search.congId);
    if (search.noteId) setHighlightId(search.noteId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.tab, search.noteId, search.congId]);

  // Faz scroll suave e destaca a nota alvo quando disponível na lista filtrada.
  useEffect(() => {
    if (!highlightId) return;
    const el = document.getElementById(`note-${highlightId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const t1 = window.setTimeout(() => setHighlightId(null), 2400);
      return () => window.clearTimeout(t1);
    }
  }, [highlightId, notes, tab]);

  useEffect(() => {
    if (role !== "superintendent" || !user) return;
    void readWithMirror<{ id: string; name: string } & Record<string, unknown>>({
      table: "congregations",
      remote: () => supabase
        .from("congregations")
        .select("id,name")
        .eq("superintendent_id", user.id)
        .order("name") as never,
      sort: (a, b) => String(a.name).localeCompare(String(b.name)),
    })
      .then(({ rows }) => {
        const list = rows;
        setCongs(list);
        setCongId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      });
  }, [role, user]);

  // Abre na congregação ativa do app, até o usuário escolher outra na pílula do topo.
  useEffect(() => {
    if (search.congId) return;
    if (localStorage.getItem(NOTAS_CONG_PICKED_KEY)) return;
    if (activeCong?.id && congs.some((c) => c.id === activeCong.id)) setCongId(activeCong.id);
  }, [activeCong?.id, congs, search.congId]);

  useEffect(() => {
    if (congId) localStorage.setItem(NOTAS_CONG_KEY, congId);
  }, [congId]);

  const congregation = useMemo(
    () => congs.find((c) => c.id === congId) ?? null,
    [congs, congId],
  );

  useEffect(() => {
    if (!congId) { setNotes([]); return; }
    const load = async () => {
      const res = await readWithMirror<Record<string, unknown>>({
        table: "private_notes",
        remote: () => supabase
          .from("private_notes")
          .select("*")
          .eq("congregation_id", congId)
          .is("deleted_at", null)
          .order("created_at", { ascending: false }) as never,
        filter: (r) => r.congregation_id === congId && !r.deleted_at,
        sort: (a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
      });
      setNotes(res.rows as unknown as Note[]);
      setSelected(new Set());
    };
    load();
  }, [congId]);

  // Deep-link: ?newNote=recomendados&nome=...&tipo=...&corpo=... cria nota pré-preenchida.
  useEffect(() => {
    if (handledNewNoteRef.current) return;
    if (!search.newNote || role !== "superintendent" || !user || !congId) return;
    if (search.congId && search.congId !== congId) return; // espera congId sincronizar
    handledNewNoteRef.current = true;
    const note_type = search.newNote;
    setTab(note_type);
    const id = makeUuid();
    const now = new Date().toISOString();
    const payload: Record<string, string> = {};
    if (search.nome) payload.nome = search.nome;
    if (search.tipo) payload.tipo = search.tipo;
    if (search.corpo) payload.corpo = search.corpo;
    const defaultTitle = search.nome || t(`notes.categories.${note_type}.default`, { defaultValue: catLabel(note_type) });
    const optimistic: Note = {
      id, visit_id: null, congregation_id: congId, superintendent_id: user.id,
      title: defaultTitle, content: "", note_type,
      companion: null, involved_names: null, additional_info: null,
      note_date: null, payload, updated_at: now,
    };
    setNotes((n) => [optimistic, ...n]);
    setHighlightId(id);
    offlineInsert("private_notes", {
      id, congregation_id: congId, superintendent_id: user.id, note_type,
      title: defaultTitle, content: "", payload,
    } as Record<string, unknown>).then(({ error, queued }) => {
      if (error) {
        setNotes((n) => n.filter((x) => x.id !== id));
        toast.error(describeError(error));
      } else {
        toast.success(queued ? t("notes.createdOffline") : t("common.saved"));
      }
    });
    navigate({
      search: {
        tab: note_type, noteId: id, congId: undefined,
        newNote: undefined, nome: undefined, tipo: undefined, corpo: undefined,
      } as never,
      replace: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.newNote, congId, role, user]);



  const add = async (note_type: NoteType) => {
    if (!user || !congId) return;
    const defaultTitle = t(`notes.categories.${note_type}.default`, { defaultValue: catLabel(note_type) });
    const base: Partial<Note> = note_type === "free"
      ? { title: defaultTitle, content: "" }
      : note_type === "pastoral"
        ? { title: defaultTitle, content: "", note_date: format(new Date(), "yyyy-MM-dd") }
        : { title: defaultTitle, content: "", payload: {} };
    const id = makeUuid();
    const now = new Date().toISOString();
    const optimistic: Note = {
      id,
      visit_id: null,
      congregation_id: congId,
      superintendent_id: user.id,
      title: (base.title as string) ?? null,
      content: (base.content as string) ?? "",
      note_type,
      companion: null,
      involved_names: null,
      additional_info: null,
      note_date: (base.note_date as string) ?? null,
      payload: (base.payload as Record<string, string>) ?? null,
      updated_at: now,
    };
    if (note_type === "pastoral") pendingPastoralOpenId = id;
    setNotes((n) => [optimistic, ...n]);
    // Mostra a categoria da nota recém-criada, com a nota em destaque.
    setTab(note_type);
    setHighlightId(id);
    const { error, queued } = await offlineInsert("private_notes", {
      id, congregation_id: congId, superintendent_id: user.id, note_type, ...base,
    } as Record<string, unknown>);
    if (error) {
      setNotes((n) => n.filter((x) => x.id !== id));
      toast.error(describeError(error));
    } else if (queued) {
      toast.success(t("notes.createdOffline"));
    }
  };

  const update = async (id: string, patch: Partial<Note>) => {
    setSavingId(id);
    setNotes((n) => n.map((x) => x.id === id ? { ...x, ...patch } : x));
    const { error, queued } = await offlineUpdate("private_notes", patch as Record<string, unknown>, { id });
    setSavingId(null);
    if (error) toast.error(describeError(error));
    else if (queued) toast.success(t("common.savedOffline"));
  };

  const remove = async (id: string) => {
    if (!await appConfirm(t("notes.deleteConfirm"))) return;
    // Soft-delete → vai para a Lixeira (retenção de 30 dias).
    const { error } = await offlineUpdate(
      "private_notes",
      { deleted_at: new Date().toISOString() },
      { id },
    );
    if (error) toast.error(describeError(error)); else {
      setNotes((n) => n.filter((x) => x.id !== id));
      setSelected((s) => { const next = new Set(s); next.delete(id); return next; });
      toast.success(t("trash.movedToTrash", { defaultValue: "Movido para a Lixeira." }));
    }
  };

  const toggleAllInTab = () => {
    const ids = filtered.map((n) => n.id);
    setSelected((s) => {
      const next = new Set(s);
      const allOn = ids.every((id) => next.has(id));
      if (allOn) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };
  const toggleSelect = (id: string) => setSelected((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const from = dateFrom ? new Date(dateFrom + "T00:00:00").getTime() : null;
    const to = dateTo ? new Date(dateTo + "T23:59:59").getTime() : null;
    return notes.filter((n) => {
      if ((n.note_type ?? "free") !== tab) return false;
      if (q) {
        const hay = [n.title, n.content, n.companion, n.involved_names, n.additional_info, ...Object.values(n.payload ?? {})]
          .filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (from || to) {
        const ref = n.note_date ? new Date(n.note_date + "T12:00:00").getTime() : new Date(n.updated_at).getTime();
        if (from && ref < from) return false;
        if (to && ref > to) return false;
      }
      return true;
    });
  }, [notes, tab, query, dateFrom, dateTo]);
  const selectedNotes = useMemo(() => notes.filter((n) => selected.has(n.id)), [notes, selected]);
  const countsByType = useMemo(() => {
    const c: Record<string, { total: number; selected: number }> = {};
    for (const n of notes) {
      const k = n.note_type ?? "free";
      const e = (c[k] ??= { total: 0, selected: 0 });
      e.total++;
      if (selected.has(n.id)) e.selected++;
    }
    return c;
  }, [notes, selected]);

  if (role !== "superintendent") return (
    <Card>
      <CardContent className="p-6 space-y-2">
        <div className="flex items-center gap-2 text-destructive">
          <Lock className="h-5 w-5" />
          <h2 className="font-semibold">Acesso restrito</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("notes.restricted")} Esta seção é privada e visível apenas para o superintendente.
        </p>
      </CardContent>
    </Card>
  );
  if (congs.length === 0) return <Card><CardContent className="p-6 text-sm text-muted-foreground">{t("notes.noCongregations")}</CardContent></Card>;

  const exportPdf = async () => {
    if (selectedNotes.length === 0) { toast.error(t("notes.selectAtLeastOne")); return; }
    const { createJsPdfCompat } = await import("@/lib/pdf/pdf-engine");
    const doc: JsPdfCompat = await createJsPdfCompat({ unit: "pt" });
    const pageW = doc.pageW;
    const pageH = doc.pageH;
    const margin = 48;
    const headerH = 56;
    const footerH = 28;
    const contentTop = margin + headerH;
    const contentBottom = pageH - margin - footerH;
    const generatedAt = format(new Date(), "dd/MM/yyyy HH:mm", { locale: dateLocale });
    let y = contentTop;
    let pageNum = 1;
    let totalPages = 1;

    const drawHeader = () => {
      doc.setFont(true);
      doc.setFontSize(13);
      doc.setTextColor(20);
      doc.text(t("notes.pdf.header"), margin, margin + 4);
      doc.setFont(false);
      doc.setFontSize(9);
      doc.setTextColor(90);
      doc.text(`${congregation?.name ?? ""}`, margin, margin + 20);
      doc.text(generatedAt, pageW - margin, margin + 20, { align: "right" });
      doc.setDrawColor(210);
      doc.setLineWidth(0.6);
      doc.line(margin, margin + headerH - 12, pageW - margin, margin + headerH - 12);
      doc.setTextColor(0);
    };
    const drawFooter = () => {
      doc.setFont(false);
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.setDrawColor(220);
      doc.line(margin, pageH - margin - footerH + 8, pageW - margin, pageH - margin - footerH + 8);
      doc.text(t("notes.pdf.footerConfidential"), margin, pageH - margin - 6);
      doc.text(t("notes.pdf.page", { page: pageNum, total: totalPages }), pageW - margin, pageH - margin - 6, { align: "right" });
      doc.setTextColor(0);
    };
    const newPage = () => {
      drawFooter();
      doc.addPage();
      pageNum++;
      y = contentTop;
      drawHeader();
    };
    const ensure = (needed: number) => { if (y + needed > contentBottom) newPage(); };
    const writeLine = (text: string, size = 10, bold = false, color = 0) => {
      doc.setFont(bold);
      doc.setFontSize(size);
      doc.setTextColor(color);
      const lh = size * 1.35;
      const lines = doc.splitTextToSize(text || " ", pageW - margin * 2);
      for (const ln of lines) {
        ensure(lh);
        doc.text(ln, margin, y);
        y += lh;
      }
      doc.setTextColor(0);
    };

    drawHeader();
    selectedNotes.forEach((n, i) => {
      if (i > 0) {
        y += 8;
        ensure(24);
        doc.setDrawColor(230);
        doc.setLineWidth(0.4);
        doc.line(margin, y, pageW - margin, y);
        y += 14;
      }
      const cat = catLabel(n.note_type) || t("notes.pdf.categoryFallback");
      ensure(40);
      writeLine(cat.toUpperCase(), 8, true, 110);
      y += 2;
      writeLine(n.title ?? t("notes.untitled"), 13, true);
      y += 4;
      renderNoteToPdf(n, writeLine, t, dateLocale);
    });

    totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      pageNum = p;
      doc.setFillColor(255, 255, 255);
      doc.rect(margin, pageH - margin - footerH, pageW - margin * 2, footerH, "F");
      drawFooter();
    }

    const filename = docFileName([t("files.privateNotes"), fileDay()], "pdf");
    try {
      const blob = await doc.output("blob");
      await saveBlob(blob, {
        filename,
        mimeType: "application/pdf",
        pickerTypes: [{ description: "PDF", accept: { "application/pdf": [".pdf"] } }],
      });
      toast.success(t("notes.export.pdf"));
    } catch (e) {
      toast.error(describeError(e));
    }
  };

  const shareWhatsapp = () => {
    if (selectedNotes.length === 0) { toast.error(t("notes.selectAtLeastOne")); return; }
    const L: string[] = [];
    L.push(t("notes.whatsapp.header"));
    L.push(`${congregation?.name ?? ""}`);
    selectedNotes.forEach((n) => {
      const cat = catLabel(n.note_type) || t("notes.pdf.categoryFallback");
      L.push("", `*[${cat}] ${n.title ?? ""}*`);
      L.push(...noteToTextLines(n, t, dateLocale));
    });
    const url = `https://wa.me/?text=${encodeURIComponent(L.join("\n"))}`;
    window.open(url, "_blank");
  };

  const currentDef = CATEGORY_DEFS.find((c) => c.value === tab) ?? CATEGORY_DEFS[0];
  const allInTabSelected = filtered.length > 0 && filtered.every((n) => selected.has(n.id));
  const iconBtn = "h-10 w-10 shrink-0 rounded-full";

  return (
    <div className="space-y-4">
      {/* Topo limpo (iOS / One UI): título grande + ícones de busca e ações. */}
      <div className="flex items-center gap-1">
        <h1 className="sr-only">{t("notes.title")}</h1>
        <div className="min-w-0 flex-1">
          {congs.length > 1 ? (
            <Select value={congId ?? ""} onValueChange={(v) => { localStorage.setItem(NOTAS_CONG_PICKED_KEY, "1"); setCongId(v); }}>
              <SelectTrigger className="h-9 w-auto max-w-full rounded-full border-0 bg-muted px-3 text-sm font-medium" aria-label={t("notes.congregation", { defaultValue: "Congregação" })}>
                <SelectValue placeholder={t("notes.congregation", { defaultValue: "Congregação" })} />
              </SelectTrigger>
              <SelectContent>
                {congs.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : null}
        </div>
        <Button
          variant={searchOpen ? "secondary" : "ghost"} size="icon" className={iconBtn}
          aria-label={t("notes.filters.search")} title={t("notes.filters.search")} aria-expanded={searchOpen}
          onClick={() => setSearchOpen((o) => !o)}
        >
          <Search className="h-5 w-5" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className={iconBtn} aria-label={t("notes.moreActions")} title={t("notes.moreActions")}>
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("notes.export.title")}</DropdownMenuLabel>
            <DropdownMenuItem onClick={exportPdf}><FileDown className="h-4 w-4 mr-2" />{t("notes.export.pdf")}</DropdownMenuItem>
            <DropdownMenuItem onClick={shareWhatsapp}><Share2 className="h-4 w-4 mr-2" />{t("notes.export.whatsapp")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={filtered.length === 0} onClick={toggleAllInTab}>
              <Check className="h-4 w-4 mr-2" />
              {allInTabSelected ? t("notes.export.unselectFromTab") : t("notes.export.selectFromTab")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-10 rounded-full shrink-0 ml-1"><Plus className="h-4 w-4 mr-1" />{t("notes.newButton")}</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("notes.newMenuTitle")}</DropdownMenuLabel>
            {CATEGORY_DEFS.map((c) => (
              <DropdownMenuItem key={c.value} className="gap-3 py-2" onClick={() => add(c.value)}>
                <CategoryIcon def={c} size="sm" />
                <span className="min-w-0 flex-1 truncate">{catAdd(c.value)}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>


      {selected.size > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-sm">
          <span className="font-medium text-primary">{t("notes.export.selectedCount", { count: selected.size })}</span>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" className="h-8" onClick={exportPdf}><FileDown className="h-3.5 w-3.5 mr-1" />{t("notes.export.pdf")}</Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setSelected(new Set())}><X className="h-3.5 w-3.5 mr-1" />{t("notes.export.clear")}</Button>
          </div>
        </div>
      )}

      {searchOpen && (
        <Card>
          <CardContent className="p-3 grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-2 items-end">
            <div>
              <Label className="text-xs">{t("notes.filters.search")}</Label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("notes.filters.searchPlaceholder")} className="pl-7" />
              </div>
            </div>
            <div>
              <Label className="text-xs">{t("notes.filters.from")}</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">{t("notes.filters.to")}</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setQuery(""); setDateFrom(""); setDateTo(""); setSearchOpen(false); }}>
              <X className="h-3.5 w-3.5 mr-1" />{t("notes.filters.close")}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Categoria atual: tocar abre o Painel Edge (o mesmo da alça na borda direita). */}
      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={panelOpen}
        className="flex w-full items-center gap-3 rounded-2xl bg-muted/50 px-3 py-2 text-left transition-colors active:scale-[0.99] hover:bg-muted"
      >
        <CategoryIcon def={currentDef} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{catLabel(currentDef.value)}</span>
          <span className="block text-xs text-muted-foreground">
            {t("notes.panel.count", { count: countsByType[currentDef.value]?.total ?? 0 })}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary">
          <ChevronLeft className="h-4 w-4" />{t("notes.panel.title")}
        </span>
      </button>

      <EdgePanel open={panelOpen} onOpenChange={setPanelOpen} title={t("notes.panel.title")} handleLabel={t("notes.panel.handle")} showHandle={false}>
        <ul className="space-y-1">
          {CATEGORY_DEFS.map((c) => {
            const info = countsByType[c.value];
            const active = c.value === tab;
            return (
              <li key={c.value}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  autoFocus={active}
                  onClick={() => { setTab(c.value); setPanelOpen(false); }}
                  className={cn(
                    "flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors active:scale-[0.99]",
                    active ? "bg-primary/10 text-primary" : "hover:bg-muted",
                  )}
                >
                  <CategoryIcon def={c} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{catLabel(c.value)}</span>
                    {info?.selected ? (
                      <span className="block text-[11px] text-primary">{t("notes.panel.selected", { count: info.selected })}</span>
                    ) : null}
                  </span>
                  <span className="min-w-6 rounded-full bg-muted px-2 py-0.5 text-center text-xs tabular-nums text-muted-foreground">{info?.total ?? 0}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      </EdgePanel>

      <div className="space-y-3 list-optimized">
        {filtered.length === 0 && (
          <Card><CardContent className="p-6 text-sm text-muted-foreground text-center">{catEmpty(tab)}</CardContent></Card>
        )}
        {filtered.map((n) => (
          <div
            key={n.id}
            id={`note-${n.id}`}
            className={highlightId === n.id ? "rounded-lg ring-2 ring-primary/60 transition-shadow" : undefined}
          >
            <NoteCard
              note={n} savingId={savingId} update={update} remove={remove}
              checked={selected.has(n.id)} onToggleSelect={() => toggleSelect(n.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

type TFn = (key: string, opts?: Record<string, unknown>) => string;
type DateLocale = ReturnType<typeof getDateLocale>;

function renderNoteToPdf(n: Note, writeLine: (t: string, s?: number, b?: boolean) => void, t: TFn, dateLocale: DateLocale) {
  const p = n.payload ?? {};
  const field = (label: string, value?: string | null) => {
    if (!value) return;
    writeLine(label, 10, true);
    writeLine(value, 10);
  };
  switch (n.note_type) {
    case "free":
      field(t("notes.free.content"), n.content);
      break;
    case "pastoral":
      if (n.note_date) writeLine(`${t("notes.pastoral.dateLine")}: ${format(parseISO(n.note_date), "dd/MM/yyyy", { locale: dateLocale })}`, 10);
      field(`${t("notes.pastoral.companion")}:`, n.companion);
      field(`${t("notes.pastoral.involved")}:`, n.involved_names);
      field(`${t("notes.pastoral.additional")}:`, n.additional_info);
      field(`${t("notes.pastoral.outline", { defaultValue: "Esboço do pastoreio" })}:`, pastoralOutlineText(n.payload as Record<string, unknown> | null) || null);
      break;
    case "s303":
      field(`${t("notes.structured.s303.positivos")}:`, p.positivos);
      field(`${t("notes.structured.s303.encorajar")}:`, p.encorajar);
      field(`${t("notes.structured.s303.preocupantes")}:`, p.preocupantes);
      break;
    case "oradores":
      field(`${t("notes.structured.oradores.nome")}:`, p.nome);
      field(`${t("notes.structured.oradores.classificacao")}:`, p.classificacao);
      field(`${t("notes.structured.oradores.habilidades")}:`, p.habilidades);
      field(`${t("notes.structured.oradores.observacoes")}:`, p.observacoes);
      break;
    case "recomendados":
      field(`${t("notes.structured.recomendados.nome")}:`, p.nome);
      field(`${t("notes.structured.recomendados.tipo")}:`, p.tipo);
      field(`${t("notes.structured.recomendados.corpo")}:`, p.corpo);
      field(`${t("notes.structured.recomendados.super")}:`, p.super);
      break;
    case "peticoes":
      field(`${t("notes.structured.peticoes.nome")}:`, p.nome);
      field(`${t("notes.structured.peticoes.tipo")}:`, p.tipo);
      field(`${t("notes.structured.peticoes.corpo")}:`, p.corpo);
      field(`${t("notes.structured.peticoes.super")}:`, p.super);
      break;
  }
}

function noteToTextLines(n: Note, t: TFn, dateLocale: DateLocale): string[] {
  const L: string[] = [];
  const p = n.payload ?? {};
  const add = (label: string, value?: string | null) => { if (value) L.push(`• ${label}: ${value}`); };
  switch (n.note_type) {
    case "free":
      if (n.content) L.push(n.content);
      break;
    case "pastoral":
      if (n.note_date) L.push(`• ${t("notes.pastoral.dateLine")}: ${format(parseISO(n.note_date), "dd/MM/yyyy", { locale: dateLocale })}`);
      add(t("notes.pastoral.companion"), n.companion);
      add(t("notes.pastoral.involved"), n.involved_names);
      add(t("notes.pastoral.additional"), n.additional_info);
      add(t("notes.pastoral.outline", { defaultValue: "Esboço do pastoreio" }), pastoralOutlineText(n.payload as Record<string, unknown> | null) || null);
      break;
    case "s303":
      add(t("notes.structured.s303.positivos"), p.positivos);
      add(t("notes.structured.s303.encorajar"), p.encorajar);
      add(t("notes.structured.s303.preocupantes"), p.preocupantes);
      break;
    case "oradores":
      add(t("notes.structured.oradores.nome"), p.nome);
      add(t("notes.structured.oradores.classificacao"), p.classificacao);
      add(t("notes.structured.oradores.habilidadesShort"), p.habilidades);
      add(t("notes.structured.oradores.observacoesShort"), p.observacoes);
      break;
    case "recomendados":
      add(t("notes.structured.recomendados.nome"), p.nome);
      add(t("notes.structured.recomendados.tipo"), p.tipo);
      add(t("notes.structured.recomendados.corpoShort"), p.corpo);
      add(t("notes.structured.recomendados.superShort"), p.super);
      break;
    case "peticoes":
      add(t("notes.structured.peticoes.nome"), p.nome);
      add(t("notes.structured.peticoes.tipo"), p.tipo);
      add(t("notes.structured.peticoes.corpoShort"), p.corpo);
      add(t("notes.structured.peticoes.superShort"), p.super);
      break;
  }
  return L;
}

function NoteCard(props: {
  note: Note; savingId: string | null;
  update: (id: string, p: Partial<Note>) => void;
  remove: (id: string) => void;
  checked: boolean; onToggleSelect: () => void;
}) {
  const { note } = props;
  switch (note.note_type) {
    case "free": return <FreeNoteCard {...props} />;
    case "pastoral": return <PastoralNoteCard {...props} />;
    default: return <StructuredNoteCard {...props} />;
  }
}

function CardHeader({ checked, onToggleSelect, onRemove, right }: { checked: boolean; onToggleSelect: () => void; onRemove: () => void; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Checkbox checked={checked} onCheckedChange={onToggleSelect} />
        <span className="text-xs text-muted-foreground">{right}</span>
      </div>
      <Button size="icon" variant="ghost" onClick={onRemove}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
    </div>
  );
}

function FreeNoteCard({ note, savingId, update, remove, checked, onToggleSelect }: { note: Note; savingId: string | null; update: (id: string, p: Partial<Note>) => void; remove: (id: string) => void; checked: boolean; onToggleSelect: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(note.title ?? "");
  const [content, setContent] = useState(note.content);
  useEffect(() => { setTitle(note.title ?? ""); setContent(note.content); }, [note.id, note.title, note.content]);
  const dirty = title !== (note.title ?? "") || content !== note.content;
  const everSaved = !!note.title || !!note.content;
  const handleSave = () => { if (dirty) update(note.id, { title, content }); };
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 space-y-2">
        <CardHeader checked={checked} onToggleSelect={onToggleSelect} onRemove={() => remove(note.id)} />
        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="font-semibold border-0 px-0 focus-visible:ring-0 shadow-none" placeholder={t("notes.titlePlaceholder")} />
        <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder={t("notes.free.contentPlaceholder")} />
        <BibleRefChips text={content} />
        <div className="flex justify-end">
          <Button size="sm" disabled={!dirty || savingId === note.id} onClick={handleSave}>
            {savingId === note.id ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
            {everSaved ? t("notes.saveChanges") : t("notes.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** Nota pastoral recém-criada abre direto na tela cheia (estilo Samsung Notes). */
let pendingPastoralOpenId: string | null = null;

function PastoralNoteCard({ note, savingId, update, remove, checked, onToggleSelect }: { note: Note; savingId: string | null; update: (id: string, p: Partial<Note>) => void; remove: (id: string) => void; checked: boolean; onToggleSelect: () => void }) {
  const { t, i18n } = useTranslation();
  const dateLocale = getDateLocale(i18n.language);
  const [open, setOpen] = useState(() => {
    if (pendingPastoralOpenId === note.id) { pendingPastoralOpenId = null; return true; }
    return false;
  });
  const outline = readPastoralOutline(note.payload as Record<string, unknown> | null);
  const media = outline.attachments.filter((a) => a.kind === "photo" || a.kind === "video").length;
  const preview = pastoralOutlineText(note.payload as Record<string, unknown> | null) || note.additional_info || "";
  return (
    <>
      <Card className="shadow-card active:scale-[0.99] transition-transform">
        <CardContent className="p-0">
          <div className="flex items-start gap-2 p-3">
            <Checkbox checked={checked} onCheckedChange={onToggleSelect} className="mt-1" aria-label={note.title ?? ""} />
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(true)}>
              <p className="truncate font-semibold">{note.title || note.involved_names || t("notes.categories.pastoral.default", { defaultValue: "Pastoreio" })}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[note.note_date ? format(parseISO(note.note_date), "d MMM yyyy", { locale: dateLocale }) : t("notes.pastoral.noDate"), note.companion].filter(Boolean).join(" · ")}
              </p>
              {preview && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{preview}</p>}
              {(outline.html || media > 0) && (
                <p className="mt-1 text-xs text-primary">
                  {[outline.html ? `📝 ${t("notes.pastoral.outline", { defaultValue: "Esboço do pastoreio" })}` : "", media ? `🖼 ${media}` : ""].filter(Boolean).join(" · ")}
                </p>
              )}
            </button>
          </div>
        </CardContent>
      </Card>
      {open && (
        <Suspense fallback={null}>
          <PastoralNoteDetail
            note={note}
            saving={savingId === note.id}
            onSave={(patch) => update(note.id, patch as unknown as Partial<Note>)}
            onRemove={() => { setOpen(false); remove(note.id); }}
            onClose={() => setOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}

interface StructuredFieldDef {
  key: string;
  labelKey: string;
  type: "text" | "textarea" | "select";
  optionKeys?: { value: string; labelKey: string }[];
}

const STRUCTURED_DEFS: Record<string, StructuredFieldDef[]> = {
  s303: [
    { key: "positivos", labelKey: "notes.structured.s303.positivos", type: "textarea" },
    { key: "encorajar", labelKey: "notes.structured.s303.encorajar", type: "textarea" },
    { key: "preocupantes", labelKey: "notes.structured.s303.preocupantes", type: "textarea" },
  ],
  oradores: [
    { key: "nome", labelKey: "notes.structured.oradores.nome", type: "text" },
    {
      key: "classificacao", labelKey: "notes.structured.oradores.classificacao", type: "select",
      optionKeys: [
        { value: "A", labelKey: "A" }, { value: "B", labelKey: "B" },
        { value: "C", labelKey: "C" }, { value: "D", labelKey: "D" },
      ],
    },
    { key: "habilidades", labelKey: "notes.structured.oradores.habilidades", type: "textarea" },
    { key: "observacoes", labelKey: "notes.structured.oradores.observacoes", type: "textarea" },
  ],
  recomendados: [
    { key: "nome", labelKey: "notes.structured.recomendados.nome", type: "text" },
    {
      key: "tipo", labelKey: "notes.structured.recomendados.tipo", type: "select",
      optionKeys: [
        { value: "Ancião", labelKey: "notes.structured.recomendados.options.ancião" },
        { value: "Servo ministerial", labelKey: "notes.structured.recomendados.options.servo" },
        { value: "CCA", labelKey: "notes.structured.recomendados.options.cca" },
        { value: "Cancelamento", labelKey: "notes.structured.recomendados.options.cancelamento" },
      ],
    },
    { key: "corpo", labelKey: "notes.structured.recomendados.corpo", type: "textarea" },
    { key: "super", labelKey: "notes.structured.recomendados.super", type: "textarea" },
  ],
  peticoes: [
    { key: "nome", labelKey: "notes.structured.peticoes.nome", type: "text" },
    {
      key: "tipo", labelKey: "notes.structured.peticoes.tipo", type: "select",
      optionKeys: [
        { value: "A-8", labelKey: "notes.structured.peticoes.options.a8" },
        { value: "G-8", labelKey: "notes.structured.peticoes.options.g8" },
        { value: "Outras", labelKey: "notes.structured.peticoes.options.outras" },
      ],
    },
    { key: "corpo", labelKey: "notes.structured.peticoes.corpo", type: "textarea" },
    { key: "super", labelKey: "notes.structured.peticoes.super", type: "textarea" },
  ],
};

function StructuredNoteCard({ note, savingId, update, remove, checked, onToggleSelect }: { note: Note; savingId: string | null; update: (id: string, p: Partial<Note>) => void; remove: (id: string) => void; checked: boolean; onToggleSelect: () => void }) {
  const { t } = useTranslation();
  const defs = STRUCTURED_DEFS[note.note_type] ?? [];
  const initial = note.payload ?? {};
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [title, setTitle] = useState(note.title ?? "");
  useEffect(() => { setValues(note.payload ?? {}); setTitle(note.title ?? ""); }, [note.id, note.payload, note.title]);
  const dirty = title !== (note.title ?? "") || JSON.stringify(values) !== JSON.stringify(note.payload ?? {});
  const everSaved = Object.values(note.payload ?? {}).some(Boolean);
  const handleSave = () => { if (dirty) update(note.id, { title, payload: values }); };
  const setField = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 space-y-3">
        <CardHeader checked={checked} onToggleSelect={onToggleSelect} onRemove={() => remove(note.id)} />
        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="font-semibold border-0 px-0 focus-visible:ring-0 shadow-none" placeholder={t("notes.titlePlaceholder")} />
        <div className="grid grid-cols-1 gap-2">
          {defs.map((f) => (
            <div key={f.key}>
              <Label className="text-xs">{t(f.labelKey)}</Label>
              {f.type === "text" && (
                <Input value={values[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} />
              )}
              {f.type === "textarea" && (
                <Textarea rows={4} value={values[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} />
              )}
              {f.type === "select" && (
                <Select value={values[f.key] ?? ""} onValueChange={(v) => setField(f.key, v)}>
                  <SelectTrigger><SelectValue placeholder={t("notes.selectPlaceholder")} /></SelectTrigger>
                  <SelectContent>
                    {f.optionKeys?.map((o) => <SelectItem key={o.value} value={o.value}>{t(o.labelKey, { defaultValue: o.value })}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button size="sm" disabled={!dirty || savingId === note.id} onClick={handleSave}>
            {savingId === note.id ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
            {everSaved ? t("notes.saveChanges") : t("notes.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
