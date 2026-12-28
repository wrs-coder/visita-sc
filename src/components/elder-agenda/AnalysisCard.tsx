// Cartão "Análise da congregação" (vindo do Analisador): pílulas que abrem cada página numa folha,
// como um anexo. Só leitura; recolher/expandir fica só no aparelho.
import { useEffect, useState } from "react";
import { BarChart3, Pencil, ChevronDown, ChevronLeft, ChevronRight, FileUser } from "lucide-react";
import i18n from "@/i18n";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { S21Official } from "./S21Official";
import type { AnalysisBlock, AnalysisPerson, AnalysisS21, AnalysisSection, AnalysisTile } from "@/lib/elder-agenda/analysis-import";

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

function Block({ b, onTile, onPerson }: { b: AnalysisBlock; onTile?: (t: AnalysisTile) => void; onPerson?: (p: AnalysisPerson) => void }) {
  if (b.t === "tiles") return (
    <div className="grid grid-cols-3 gap-2">
      {b.items.map((t, i) => {
        const inner = (<>
          <p className="text-xl font-bold leading-tight tabular-nums">{t.value}</p>
          <p className="text-[11px] leading-snug text-muted-foreground break-words">{t.label}</p>
        </>);
        return t.people?.length && onTile
          ? <button key={i} type="button" onClick={() => onTile(t)} className="relative min-w-0 rounded-2xl bg-primary/10 p-2.5 pr-5 text-left active:bg-primary/20">{inner}<ChevronRight className="absolute right-1.5 top-3 h-3.5 w-3.5 text-primary" /></button>
          : <div key={i} className="rounded-2xl bg-muted/60 p-2.5 min-w-0">{inner}</div>;
      })}
    </div>
  );
  if (b.t === "list") return (
    <section className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">{b.title} <span className="text-muted-foreground">({b.items.length})</span></h4>
      <div className="divide-y rounded-2xl border">
        {b.items.map((x, i) => {
          const ref = x.ref;
          return ref && onPerson ? (
            <button key={i} type="button" onClick={() => onPerson({ name: x.name, detail: x.detail, ref })} aria-label={`Abrir cartão S-21 de ${x.name}`}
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
    </section>
  );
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
  const [person, setPerson] = useState<AnalysisPerson | null>(null);
  useEffect(() => { setTile(null); setPerson(null); }, [open]);
  const s21 = person ? section.s21?.[person.ref] : undefined;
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
            <button type="button" aria-label="Anterior" disabled={!open} onClick={() => setOpen((v) => (v ? v - 1 : v))} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
            <SheetTitle className="flex-1 min-w-0 truncate text-center text-base">{page?.label}</SheetTitle>
            <span className="text-xs text-muted-foreground tabular-nums">{(open ?? 0) + 1}/{section.pages.length}</span>
            <button type="button" aria-label="Próxima" disabled={open == null || open >= section.pages.length - 1} onClick={() => setOpen((v) => (v == null ? v : v + 1))} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
          </SheetHeader>
          <p className="mt-1 text-center text-[11px] text-muted-foreground">{section.title}{section.congregation ? ` · ${section.congregation}` : ""}</p>
          {tile || person ? (
            <div className="mt-3 space-y-3">
              <button type="button" onClick={() => (person ? setPerson(null) : setTile(null))} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-muted px-3 text-xs font-semibold"><ChevronLeft className="h-3.5 w-3.5" />Voltar</button>
              {person ? (s21 ? <S21Official s={s21} /> : <p className="text-sm text-muted-foreground">Cartão S-21 de {person.name} não veio no arquivo.</p>) : (
                <section className="space-y-1">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">{tile?.label} <span className="text-muted-foreground">({tile?.people?.length})</span></h4>
                  <div className="divide-y rounded-2xl border">
                    {tile?.people?.map((x, i) => (
                      <button key={i} type="button" onClick={() => setPerson(x)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-left active:bg-muted">
                        <span className="min-w-0"><span className="block text-sm font-medium break-words">{x.name}</span>{x.detail ? <span className="block text-xs text-muted-foreground break-words">{x.detail}</span> : null}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : <div className="mt-3 space-y-4">{page?.blocks.map((b, i) => <Block key={i} b={b} {...(section.s21 ? { onTile: setTile, onPerson: setPerson } : {})} />)}</div>}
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
