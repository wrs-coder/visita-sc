// Roteiro da pauta: uma linha fina com os números dos tópicos (destaca onde se está) e,
// ao tocar em ☰, a lista completa numa folha que sobe de baixo. Só apresentação:
// a marca "tratado" fica no aparelho, por visita, e nunca entra na pauta salva.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ListOrdered, MessageSquare } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface RoadmapItem { id: string; n: number; title: string; minutes: number; responses: number; fresh: number; extra: number }

const doneKey = (visitId: string) => `visita-sc:agenda-done:${visitId}`;
/** Tópicos já tratados nesta reunião (só neste aparelho). */
export function useAgendaDone(visitId: string): [Record<string, boolean>, (id: string) => void] {
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(doneKey(visitId)) || "{}")); } catch (e) { console.error("[Pauta] Roteiro: leitura da marca de tratado falhou", e); }
  }, [visitId]);
  const flip = (id: string) => setDone((cur) => {
    const next = { ...cur, [id]: !cur[id] };
    try { localStorage.setItem(doneKey(visitId), JSON.stringify(next)); } catch (e) { console.error("[Pauta] Roteiro: não foi possível guardar a marca", e); }
    return next;
  });
  return [done, flip];
}

export function AgendaTopicStrip({ items, activeId, done, onFlipDone, onGo, totalMinutes, sticky }: {
  items: RoadmapItem[]; activeId: string; done: Record<string, boolean>; onFlipDone: (id: string) => void;
  onGo: (id: string) => void; totalMinutes: number; sticky?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  // Mantém o tópico atual à vista dentro da linha, sem mexer na rolagem da página.
  useEffect(() => {
    const el = rail.current?.querySelector<HTMLElement>(`[data-topic="${activeId}"]`);
    const box = rail.current;
    if (!el || !box) return;
    box.scrollTo({ left: Math.max(0, el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2), behavior: "smooth" });
  }, [activeId]);
  if (!items.length) return null;
  return (
    <>
      <nav aria-label={t("agendaNav.topics")}
        className={cn("lg:hidden z-10 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-1 rounded-full border bg-background/90 p-1 shadow-sm backdrop-blur", sticky && "sticky top-14")}>
        <button type="button" onClick={() => setOpen(true)} aria-label={t("agendaNav.open")}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0"><ListOrdered className="h-4 w-4" /></button>
        <div ref={rail} className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {items.map((it) => {
            const on = it.id === activeId;
            return (
              <button key={it.id} type="button" data-topic={it.id} onClick={() => onGo(it.id)} aria-current={on ? "true" : undefined} aria-label={`${it.n}. ${it.title}`}
                className={cn("relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors",
                  on ? "bg-primary text-primary-foreground" : done[it.id] ? "bg-muted text-muted-foreground" : "bg-muted/60 text-foreground")}>
                {done[it.id] && !on ? <Check className="h-3 w-3" /> : null}
                <span>{it.n}</span>
                {on ? <span className="max-w-36 truncate font-medium">{it.title}</span> : null}
                {it.fresh && !on ? <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-destructive" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-3xl pb-8 md:mx-auto md:max-w-xl">
          <SheetHeader><SheetTitle>{t("agendaNav.title")} · {t("agendaNav.total", { min: totalMinutes })}</SheetTitle></SheetHeader>
          <ul className="mt-3 divide-y rounded-2xl border">
            {items.map((it) => (
              <li key={it.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-1 pl-2">
                <button type="button" role="checkbox" aria-checked={!!done[it.id]} onClick={() => onFlipDone(it.id)}
                  aria-label={t(done[it.id] ? "agendaNav.unmarkDone" : "agendaNav.markDone")}
                  className={cn("flex h-9 w-9 items-center justify-center rounded-full border", done[it.id] ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent")}>
                  <Check className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => { setOpen(false); onGo(it.id); }} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-3 pr-3 text-left">
                  <span className={cn("flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold", it.id === activeId ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary")}>{it.n}</span>
                  <span className="min-w-0">
                    <span className={cn("block break-words text-sm font-medium", done[it.id] && "text-muted-foreground line-through")}>{it.title}</span>
                    {it.responses || it.extra ? (
                      <span className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                        {it.extra ? <span>{t("agendaNav.items", { count: it.extra })}</span> : null}
                        {it.responses ? <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" />{t("agendaNav.responses", { count: it.responses })}</span> : null}
                        {it.fresh ? <span className="font-semibold text-destructive">{t("agendaNav.fresh", { count: it.fresh })}</span> : null}
                      </span>
                    ) : null}
                  </span>
                  {it.minutes ? <span className="shrink-0 text-xs text-muted-foreground">{it.minutes} min</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("agendaNav.doneHint")}</p>
        </SheetContent>
      </Sheet>
    </>
  );
}
