// Pilha de balões de versículo no topo da tela, por cima da nota em edição.
// Não é modal e nunca tira o foco do editor (o teclado continua aberto); cada balão
// só fecha no ✕. Fica logo abaixo da barra do sistema (ou do topo do editor, o que
// estiver mais baixo), para não cobrir o texto digitado perto do teclado.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, FilePlus2, GripVertical, Loader2, X } from "lucide-react";
import { getChapterFromLibrary } from "@/lib/bible-notes-store";
import { getLocalizedBookName } from "@/lib/bible-canon";
import { pushVerseHistory } from "@/lib/bible-history";
import { verseRefTail, versesToShow, type OpenVerse } from "@/lib/verse-stack";
import { cn } from "@/lib/utils";

const MAX_SHOWN = 10;
/** Impede que o toque mude o foco (o teclado continuaria fechando). */
const keep = (e: React.MouseEvent) => e.preventDefault();

function useVerseText(libraryId: string | null, v: OpenVerse) {
  const [state, setState] = useState<{ loading: boolean; parts: Array<{ verse: number; text: string }>; more: number }>({ loading: true, parts: [], more: 0 });
  const { match: m } = v;
  useEffect(() => {
    if (!libraryId) { setState({ loading: false, parts: [], more: 0 }); return; }
    let off = false;
    setState((s) => ({ ...s, loading: true }));
    getChapterFromLibrary(libraryId, m.bookId, m.chapter).then((recs) => {
      if (off) return;
      const by = new Map(recs.map((r) => [r.verse, r.text]));
      const last = recs.reduce((mx, r) => Math.max(mx, r.verse), 0);
      const nums = versesToShow(m, last);
      const parts = nums.slice(0, MAX_SHOWN).map((n) => ({ verse: n, text: by.get(n) ?? "" })).filter((p) => p.text);
      setState({ loading: false, parts, more: Math.max(0, nums.length - MAX_SHOWN) });
    }).catch(() => { if (!off) setState({ loading: false, parts: [], more: 0 }); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryId, v.key]);
  return state;
}

function VerseCard({ v, libraryId, onClose, onToggle, onInsert, grip }: {
  v: OpenVerse; libraryId: string | null; onClose: () => void; onToggle: () => void; onInsert?: (text: string) => void; grip?: React.ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const book = getLocalizedBookName(v.match.bookId, i18n.language) ?? v.match.bookName;
  const title = `${book} ${verseRefTail(v.match)}`;
  const { loading, parts, more } = useVerseText(libraryId, v);
  useEffect(() => { pushVerseHistory({ bookId: v.match.bookId, bookName: book, chapter: v.match.chapter, verse: v.match.verse }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [v.key]);
  const text = parts.map((p) => `${p.verse} ${p.text}`).join(" ");
  return (
    <section className="min-w-0 border-b last:border-b-0" aria-label={title} data-testid="verse-card" data-collapsed={v.collapsed ? "1" : "0"}>
      <header className="flex items-center gap-1 px-1.5 py-1">
        {grip}
        <button type="button" onMouseDown={keep} onClick={onToggle} aria-expanded={!v.collapsed}
          className="flex min-w-0 flex-1 items-center gap-1 rounded-lg px-1 py-1 text-left text-sm font-semibold text-primary">
          <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", v.collapsed && "-rotate-90")} aria-hidden />
          <span className="truncate">{title}</span>
        </button>
        {onInsert && !!text && (
          <button type="button" onMouseDown={keep} onClick={() => onInsert(`${title} — ${text}`)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label={t("verseStack.insert", { defaultValue: "Inserir o texto na nota" })} title={t("verseStack.insert", { defaultValue: "Inserir o texto na nota" })}>
            <FilePlus2 className="h-4 w-4" />
          </button>
        )}
        <button type="button" onMouseDown={keep} onClick={onClose}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          aria-label={t("verseStack.close", { defaultValue: "Fechar {{ref}}", ref: title })}>
          <X className="h-4 w-4" />
        </button>
      </header>
      {/* Encolhido fica só escondido, nunca desmontado. */}
      <div className={cn("max-h-[26dvh] overflow-y-auto px-3 pb-2 text-sm leading-relaxed", v.collapsed && "hidden")}>
        {!libraryId ? <p className="text-xs text-muted-foreground">{t("guestWs.noBibleDetect", { defaultValue: "Importe a Bíblia (EPUB) na gaveta de configurações para ver os versículos." })}</p>
          : loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label={t("common.loading", { defaultValue: "Carregando" })} />
          : parts.length === 0 ? <p className="text-xs text-muted-foreground">{t("verseStack.notFound", { defaultValue: "Não encontrei este texto na Bíblia importada." })}</p>
          : <p>{parts.map((p) => <span key={p.verse}><sup className="mr-0.5 font-semibold text-primary">{p.verse}</sup>{p.text} </span>)}{more > 0 && <span className="text-xs text-muted-foreground">(+{more})</span>}</p>}
      </div>
    </section>
  );
}

export function VerseStack({ items, libraryId, anchor, onClose, onToggle, onInsert, onHeight }: {
  items: OpenVerse[]; libraryId: string | null;
  /** Elemento do editor: a pilha nunca fica acima do topo dele (não cobre as barras da tela). */
  anchor: HTMLElement | null;
  onClose: (key: string) => void; onToggle: (key: string) => void; onInsert?: (text: string) => void;
  /** Altura ocupada no topo do editor (0 = fechada ou arrastada para outro lugar), para o texto abrir espaço. */
  onHeight?: (h: number) => void;
}) {
  const { t } = useTranslation();
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const sentinel = useRef<HTMLSpanElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [top, setTop] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  useEffect(() => { setTarget(sentinel.current?.closest<HTMLElement>('[role="dialog"]') ?? document.body); }, []);
  const has = items.length > 0;
  useEffect(() => {
    if (!has) { setOffset({ x: 0, y: 0 }); return; }
    const fix = () => {
      const vv = window.visualViewport;
      const base = (vv?.offsetTop ?? 0);
      const r = anchor?.getBoundingClientRect();
      setTop(Math.round(Math.max(base, Math.min(r ? r.top : 0, base + (vv?.height ?? window.innerHeight) * 0.3))));
    };
    fix();
    window.addEventListener("scroll", fix, true);
    window.addEventListener("resize", fix);
    window.visualViewport?.addEventListener("resize", fix);
    window.visualViewport?.addEventListener("scroll", fix);
    return () => {
      window.removeEventListener("scroll", fix, true); window.removeEventListener("resize", fix);
      window.visualViewport?.removeEventListener("resize", fix); window.visualViewport?.removeEventListener("scroll", fix);
    };
  }, [has, anchor]);

  // Avisa o editor de quanto espaço a pilha ocupa, para o texto do início da nota não ficar atrás dela.
  const moved = offset.x !== 0 || offset.y !== 0;
  useEffect(() => {
    if (!onHeight) return;
    if (!box || !has || moved) { onHeight(0); return; }
    let raf = 0;
    const report = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => onHeight(Math.round(box.getBoundingClientRect().height))); };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(box);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, has, moved]);
  useEffect(() => () => onHeight?.(0), []); // eslint-disable-line react-hooks/exhaustive-deps

  const grip = (
    <button type="button" onMouseDown={keep} aria-label={t("verseStack.drag", { defaultValue: "Arrastar os versículos" })}
      className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground active:cursor-grabbing"
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const maxY = Math.max(0, window.innerHeight - top - 80);
        setOffset({ x: Math.max(-window.innerWidth / 2, Math.min(window.innerWidth / 2, d.ox + e.clientX - d.x)), y: Math.max(0, Math.min(maxY, d.oy + e.clientY - d.y)) });
      }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <GripVertical className="h-4 w-4" />
    </button>
  );

  return (
    <>
      <span ref={sentinel} hidden aria-hidden />
      {target && has && createPortal(
        <div
          ref={(n) => { boxRef.current = n; setBox(n); }}
          role="region" aria-label={t("verseStack.title", { defaultValue: "Versículos abertos" })} data-testid="verse-stack"
          onMouseDown={keep}
          style={{ top: `calc(${top}px + max(4px, env(safe-area-inset-top, 0px)))`, translate: `${offset.x}px ${offset.y}px` }}
          className="fixed inset-x-2 z-[120] mx-auto max-h-[50dvh] max-w-xl overflow-y-auto rounded-2xl border bg-card/95 text-card-foreground shadow-xl backdrop-blur"
        >
          {items.map((v, i) => (
            <VerseCard key={v.key} v={v} libraryId={libraryId} grip={i === 0 ? grip : <span className="w-6 shrink-0" aria-hidden />}
              onClose={() => onClose(v.key)} onToggle={() => onToggle(v.key)} onInsert={onInsert} />
          ))}
        </div>,
        target,
      )}
    </>
  );
}
