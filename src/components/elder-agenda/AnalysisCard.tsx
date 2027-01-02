// Cartão "Análise da congregação" (vindo do Analisador): pílulas que abrem cada página numa folha,
// como um anexo. Só leitura; recolher/expandir fica só no aparelho.
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, Pencil, ChevronDown, ChevronLeft, ChevronRight, FileUser } from "lucide-react";
import i18n from "@/i18n";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { S21Official } from "./S21Official";
import { S303Official } from "./S303Official";
import type { AnalysisBlock, AnalysisListItem, AnalysisPerson, AnalysisPotentials, AnalysisS21, AnalysisSection, AnalysisTile } from "@/lib/elder-agenda/analysis-import";

const KEY = "visita-sc:agenda-analysis-closed";
function useClosed(id: string): [boolean, () => void] {
  const [closed, setClosed] = useState(false);
  useEffect(() => { try { setClosed(!!JSON.parse(localStorage.getItem(KEY) || "{}")[id]); } catch { /* sem preferência */ } }, [id]);
  const toggle = () => setClosed((v) => {
    try { const m = JSON.parse(localStorage.getItem(KEY) || "{}"); if (v) delete m[id]; else m[id] = 1; localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* cheio */ }
    return !v;
  });
  return [closed, toggle];
}

type PersonList = AnalysisPerson[];
type BlockProps = {
  b: AnalysisBlock;
  onTile?: (t: AnalysisTile) => void;
  onPerson?: (p: AnalysisPerson, list: PersonList) => void;
  onPotentials?: (p: AnalysisPotentials) => void;
};

function personOf(x: AnalysisListItem): AnalysisPerson | null {
  return x.ref ? { name: x.name, detail: x.detail, ref: x.ref } : null;
}
function peopleOf(items: AnalysisListItem[]): PersonList {
  return items.map(personOf).filter((x): x is AnalysisPerson => !!x);
}
function TileInner({ t }: { t: AnalysisTile }) {
  return <>
    <p className="text-xl font-bold leading-tight tabular-nums">{t.value}</p>
    <p className="text-[11px] leading-snug text-muted-foreground break-words">{t.label}</p>
    {t.hint ? <p className="text-[10px] leading-snug text-muted-foreground/80 break-words">{t.hint}</p> : null}
  </>;
}
function TileButton({ t, onTile, half = false }: { t: AnalysisTile; onTile?: (t: AnalysisTile) => void; half?: boolean }) {
  const interactive = !!t.people?.length && !!onTile;
  const cls = half
    ? "relative flex w-full min-w-0 flex-1 flex-col justify-center gap-0.5 border-b border-border/60 px-2.5 py-2 text-left last:border-b-0"
    : "relative min-w-0 rounded-2xl p-2.5 pr-5 text-left";
  const content = <TileInner t={t} />;
  if (!interactive) return <div className={`${cls} ${half ? "" : "bg-muted/60"}`}>{content}</div>;
  return <button type="button" onClick={() => onTile(t)} className={`${cls} ${half ? "active:bg-primary/20" : "bg-primary/10 active:bg-primary/20"}`}>
    {content}<ChevronRight className="absolute right-1.5 top-3 h-3.5 w-3.5 text-primary" />
  </button>;
}

function Block({ b, onTile, onPerson, onPotentials }: BlockProps) {
  if (b.t === "tiles") {
    const pairs = new Map<string, string>();
    b.duo?.forEach((pair) => { if (pair[0] && pair[1]) pairs.set(pair[0], pair[1]); });
    const used = new Set<number>();
    const nodes: ReactNode[] = [];
    b.items.forEach((t, i) => {
      if (used.has(i)) return;
      const partnerKey = t.key ? pairs.get(t.key) : undefined;
      const j = partnerKey ? b.items.findIndex((x, idx) => idx > i && x.key === partnerKey) : -1;
      if (j >= 0) {
        used.add(i); used.add(j);
        const second = b.items[j]!;
        nodes.push(<div key={`duo-${i}`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-primary/10">
          <TileButton t={t} onTile={onTile} half /><TileButton t={second} onTile={onTile} half />
        </div>);
      } else {
        used.add(i);
        nodes.push(<TileButton key={t.key ?? i} t={t} onTile={onTile} />);
      }
    });
    return <div className={`grid gap-2 ${b.duo?.length ? "grid-cols-2 md:grid-cols-4" : "grid-cols-3"}`}>{nodes}</div>;
  }
  if (b.t === "potentials") {
    const counts = b.data.pages.map((pg, i) => `${pg.label} ${b.data.counts[i] ?? "0"}`).join(" · ");
    return <button type="button" onClick={() => onPotentials?.(b.data)} className="relative w-full rounded-2xl bg-primary/10 p-3 pr-7 text-left active:bg-primary/20">
      <p className="text-xl font-bold leading-tight tabular-nums">{b.data.total}</p>
      <p className="text-[11px] font-medium text-muted-foreground">{b.title}</p>
      <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground/80">{counts}</p>
      <ChevronRight className="absolute right-2 top-3 h-4 w-4 text-primary" />
    </button>;
  }
  if (b.t === "list") {
    const people = peopleOf(b.items);
    return <section className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">{b.title} <span className="text-muted-foreground">({b.items.length})</span></h4>
      <div className="divide-y rounded-2xl border">
        {b.items.map((x, i) => {
          const p = personOf(x);
          return p && onPerson ? (
            <button key={i} type="button" onClick={() => onPerson(p, people)} aria-label={`Abrir cartão S-21 de ${x.name}`}
              className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-left active:bg-muted">
              <span className="min-w-0"><span className="block text-sm font-medium break-words">{x.name}</span>{x.detail ? <span className="block text-xs text-muted-foreground break-words">{x.detail}</span> : null}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          ) : (
            <div key={i} className="px-3 py-2 min-w-0">
              <p className="text-sm font-medium break-words">{x.name}</p>
              {x.detail ? <p className="text-xs text-muted-foreground break-words">{x.detail}</p> : null}
            </div>
          );
        })}
      </div>
    </section>;
  }
  if (b.t === "table") return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full text-xs tabular-nums">
        <thead className="bg-primary text-primary-foreground"><tr>{b.head.map((h, i) => <th key={i} className="px-2 py-1.5 text-left font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>
          {b.rows.map((r, i) => r.length === 1
            ? <tr key={i}><th colSpan={b.head.length || 1} className="bg-muted px-2 py-1.5 text-left font-semibold text-primary">{r[0]}</th></tr>
            : <tr key={i} className="even:bg-muted/40">{r.map((c, j) => <td key={j} className={`px-2 py-1.5 ${j ? "whitespace-nowrap" : "font-medium min-w-28"}`}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
  if (b.s303) return <S303Official d={b.s303} />;
  return (
    <section className="space-y-1">
      {b.title ? <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">{b.title}</h4> : null}
      <p className="text-sm whitespace-pre-wrap break-words">{b.text}</p>
    </section>
  );
}

export function AnalysisCard({ id, section, onEditTitle }: { id: string; section: AnalysisSection; onEditTitle?: () => void }) {
  const [closed, toggle] = useClosed(id);
  const [open, setOpen] = useState<number | null>(null);
  const page = open == null ? null : section.pages[open];
  const [tile, setTile] = useState<AnalysisTile | null>(null);
  const [tileRelated, setTileRelated] = useState(false);
  const [potentials, setPotentials] = useState<AnalysisPotentials | null>(null);
  const [potPage, setPotPage] = useState(0);
  const [personCtx, setPersonCtx] = useState<{ list: PersonList; index: number } | null>(null);
  const person = personCtx ? personCtx.list[personCtx.index] : undefined;
  useEffect(() => { setTile(null); setTileRelated(false); setPotentials(null); setPersonCtx(null); }, [open]);
  useEffect(() => { setTileRelated(false); }, [tile]);
  const s21 = person ? section.s21?.[person.ref] : undefined;
  const openPerson = (p: AnalysisPerson, list: PersonList) => {
    const index = list.findIndex((x) => x.ref === p.ref && x.name === p.name);
    setPersonCtx({ list: list.length ? list : [p], index: index >= 0 ? index : 0 });
  };
  const openTile = (t: AnalysisTile) => { setPotentials(null); setPersonCtx(null); setTile(t); };
  const openPotentials = (p: AnalysisPotentials) => { setTile(null); setPersonCtx(null); setPotPage(0); setPotentials(p); };
  const goPerson = (delta: number) => setPersonCtx((c) => c ? { ...c, index: Math.max(0, Math.min(c.list.length - 1, c.index + delta)) } : c);
  const back = () => {
    if (personCtx) { setPersonCtx(null); return; }
    if (tile) { setTile(null); return; }
    if (potentials) setPotentials(null);
  };
  const tilePeople = tile ? (tileRelated ? tile.related?.people : tile.people) : undefined;
  const personPosition = personCtx ? `${personCtx.index + 1} de ${personCtx.list.length}` : "";
  const personNav = person && personCtx && personCtx.list.length > 1 ? <div className="flex items-center gap-1 rounded-full bg-muted px-1 py-0.5">
    <button type="button" aria-label="S-21 anterior" disabled={personCtx.index <= 0} onClick={() => goPerson(-1)} className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
    <span className="min-w-14 text-center text-xs font-semibold tabular-nums">{personPosition}</span>
    <button type="button" aria-label="Próximo S-21" disabled={personCtx.index >= personCtx.list.length - 1} onClick={() => goPerson(1)} className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
  </div> : null;
  return (
    <div className="rounded-2xl border bg-card" data-guide="analysis">
      <div className="flex items-center pr-2">
      <button type="button" onClick={toggle} aria-expanded={!closed} className="grid flex-1 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-left">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10"><BarChart3 className="h-4 w-4 text-primary" /></span>
        <span className="min-w-0">
          <span className="block break-words text-sm font-semibold">{section.title}</span>
          <span className="block truncate text-[11px] text-muted-foreground">Analisador{section.period ? ` · ${section.period}` : ""} · {section.pages.length} {section.pages.length === 1 ? "parte" : "partes"}</span>
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${closed ? "-rotate-90" : ""}`} />
      </button>
      {onEditTitle ? <button type="button" onClick={onEditTitle} aria-label={i18n.t("agendaAnalysis.editFor", { title: section.title })}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary active:bg-primary/10"><Pencil className="h-4 w-4" /></button> : null}
      </div>
      {closed ? null : (
        <div className="flex gap-2 overflow-x-auto px-3 pb-3" role="list">
          {section.pages.map((pg, i) => (
            <button key={i} type="button" role="listitem" onClick={() => setOpen(i)}
              className="shrink-0 rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-foreground active:bg-primary active:text-primary-foreground">
              {pg.label}
            </button>
          ))}
        </div>
      )}
      <Sheet open={open != null} onOpenChange={(v) => { if (!v) setOpen(null); }}>
        <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4 pb-8">
          <SheetHeader className="flex-row items-center gap-2 space-y-0 pr-8">
            {personNav ? <>
              <SheetTitle className="sr-only">{person?.name}</SheetTitle>
              <div className="flex flex-1 justify-center">{personNav}</div>
            </> : <>
              <button type="button" aria-label="Anterior" disabled={!open} onClick={() => setOpen((v) => (v ? v - 1 : v))} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
              <SheetTitle className="flex-1 min-w-0 truncate text-center text-base">{page?.label}</SheetTitle>
              <span className="text-xs text-muted-foreground tabular-nums">{(open ?? 0) + 1}/{section.pages.length}</span>
              <button type="button" aria-label="Próxima" disabled={open == null || open >= section.pages.length - 1} onClick={() => setOpen((v) => (v == null ? v : v + 1))} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
            </>}
          </SheetHeader>
          <p className="mt-1 text-center text-[11px] text-muted-foreground">{section.title}{section.congregation ? ` · ${section.congregation}` : ""}</p>
          {tile || person || potentials ? (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={back} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-muted px-3 text-xs font-semibold"><ChevronLeft className="h-3.5 w-3.5" />Voltar</button>
              </div>
              {person ? (s21 ? <S21Official s={s21} /> : <p className="text-sm text-muted-foreground">Cartão S-21 de {person.name} não veio no arquivo.</p>) : potentials ? (
                <section className="space-y-3">
                  <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Potenciais designações">
                    {potentials.pages.map((pg, i) => <button key={i} type="button" role="tab" aria-selected={potPage === i} onClick={() => setPotPage(i)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${potPage === i ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{pg.label} {potentials.counts[i] ?? "0"}</button>)}
                  </div>
                  <div className="space-y-4">{potentials.pages[potPage]?.blocks.map((b, i) => <Block key={i} b={b} {...(section.s21 ? { onPerson: openPerson } : {})} />)}</div>
                </section>
              ) : (
                <section className="space-y-1">
                  {tile?.related ? <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={tile.label}>
                    <button type="button" role="tab" aria-selected={!tileRelated} onClick={() => setTileRelated(false)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${!tileRelated ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{tile.label} ({tile.people?.length ?? 0})</button>
                    <button type="button" role="tab" aria-selected={tileRelated} onClick={() => setTileRelated(true)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${tileRelated ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{tile.related.label} ({tile.related.people.length})</button>
                  </div> : null}
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">{tileRelated ? tile?.related?.label : tile?.label} <span className="text-muted-foreground">({tilePeople?.length ?? 0})</span></h4>
                  <div className="divide-y rounded-2xl border">
                    {tilePeople?.map((x, i) => (
                      <button key={i} type="button" onClick={() => openPerson(x, tilePeople)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-left active:bg-muted">
                        <span className="min-w-0"><span className="block text-sm font-medium break-words">{x.name}</span>{x.detail ? <span className="block text-xs text-muted-foreground break-words">{x.detail}</span> : null}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : <div className="mt-3 space-y-4">{page?.blocks.map((b, i) => <Block key={i} b={b} {...(section.s21 ? { onTile: openTile, onPerson: openPerson, onPotentials: openPotentials } : {})} />)}</div>}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Miniaturas dos cartões S-21 de um recomendado e familiares; tocar abre o cartão. */
export function S21Thumbs({ list }: { list: AnalysisS21[] }) {
  const [open, setOpen] = useState<AnalysisS21 | null>(null);
  if (!list.length) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">Cartões S-21 (Analisador)</p>
      <div className="flex flex-wrap gap-2">
        {list.map((s, i) => (
          <button key={i} type="button" onClick={() => setOpen(s)} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-xl border bg-muted/50 px-2.5 py-1.5 text-xs font-medium active:bg-muted">
            <FileUser className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="truncate">S-21 {s.name}</span>
          </button>
        ))}
      </div>
      <Sheet open={!!open} onOpenChange={(v) => { if (!v) setOpen(null); }}>
        <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4 pb-8">
          <SheetHeader><SheetTitle className="text-center text-base">{open?.name}</SheetTitle></SheetHeader>
          {open ? <div className="mt-2"><S21Official s={open} /></div> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
