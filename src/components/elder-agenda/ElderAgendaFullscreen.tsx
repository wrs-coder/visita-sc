// Pauta em tela cheia: leitura limpa (só o que foi preenchido), relógio único da reunião por tópicos,
// navegação por tópico e links/anexos acessíveis. Nada é editado aqui.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, ChevronRight, GalleryHorizontal, Rows3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BibleRefText } from "@/components/bible/BibleRefText";
import { AgendaTopicRow } from "./AgendaTopicPill";
import { useFocusChromeWhile } from "@/lib/focus-chrome";
import {
  CARD_TYPE_LABEL, agendaView, itemCards, topCards, htmlToPlain, itemUrls, shownParts, numberedBlocks, clockBlocks, prayerRecShown, recInfoView,
  type AgendaCard, type AgendaPayload,
} from "@/lib/elder-agenda/agenda";
import { AgendaAttachments } from "./AgendaAttachments";
import { AnalysisCard, S21Thumbs } from "./AnalysisCard";
import { ResponsesCarousel } from "./ElderInfoResponses";
import { AgendaLinkRow, formatMeetingWhen, type AgendaData } from "./ElderAgendaView";

export function ElderAgendaFullscreen({ data, payload, isSc, onClose, closed = {}, onToggle }: {
  data: AgendaData; payload: AgendaPayload; isSc: boolean; onClose: () => void;
  /** Mesmo mapa recolhido/aberto da Leitura (só no aparelho), para os dois modos ficarem iguais. */
  closed?: Record<string, boolean>; onToggle?: (id: string) => void;
}) {
  useFocusChromeWhile(true);
  const { t } = useTranslation();
  const list = numberedBlocks(payload.blocks, data.auto);
  const v = agendaView(payload, data.auto);
  const [idx, setIdx] = useState(0);
  const refs = useRef<Array<HTMLElement | null>>([]);
  const [localClosed, setLocalClosed] = useState<Record<string, boolean>>({});
  const isClosed = (id: string) => (onToggle ? !!closed[id] : !!localClosed[id]);
  const flip = (id: string) => (onToggle ? onToggle(id) : setLocalClosed((c) => ({ ...c, [id]: !c[id] })));
  // "Um tópico por vez": escolha guardada no aparelho; a lista completa continua disponível.
  const ONE_KEY = "visita-sc:agenda-full-one";
  const [one, setOne] = useState(false);
  useEffect(() => { try { setOne(localStorage.getItem(ONE_KEY) === "1"); } catch (e) { console.error("[Pauta] tela cheia: preferência não lida", e); } }, []);
  const flipOne = () => setOne((v) => { try { localStorage.setItem(ONE_KEY, v ? "0" : "1"); } catch (e) { console.error("[Pauta] tela cheia: preferência não guardada", e); } return !v; });
  const scroller = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const go = (i: number) => {
    const j = Math.max(0, Math.min(list.length - 1, i)); setIdx(j);
    const target = list[j];
    if (target && isClosed(target.block.id)) flip(target.block.id);
    if (one) scroller.current?.scrollTo({ top: 0 });
    else refs.current[j]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  /** Deslizar para os lados troca de tópico (só no modo "um por vez"). */
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current; touch.current = null;
    const end = e.changedTouches[0];
    if (!one || !start || !end) return;
    const dx = end.clientX - start.x, dy = end.clientY - start.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(idx + (dx < 0 ? 1 : -1));
  };
  const visibleCard = (c: AgendaCard) => isSc || (c.type !== "private" && !c.hidden);
  const text = (html: string) => { const t = htmlToPlain(html); return t ? <BibleRefText text={t} className="text-base leading-relaxed whitespace-pre-wrap" /> : null; };

  /** Cartões que pertencem a um assunto local (informações dos anciãos / resposta do SC). */
  const childCards = (c: AgendaCard, itemId: string): AgendaCard[] => { const blk = payload.blocks.find((b) => b.cards.some((x) => x.id === c.id)); return blk ? itemCards(blk, itemId) : []; };
  const cardBody = (c: AgendaCard, n: number) => {
    const parts: React.ReactNode[] = [];
    if (c.showSubject && c.subject) parts.push(<p key="s" className="text-base font-semibold break-words">{c.subject}</p>);
    if (c.type === "recs") data.auto.recommendations.forEach((r, i) => {
      const ri = recInfoView(c, r);
      parts.push(
        <div key={r.id} className={`space-y-1 ${i > 0 ? "border-t border-border pt-4 mt-1" : ""}`}>
          <p className="font-semibold break-words">{n}.{i + 1} — {r.title}</p>
          {ri.family ? <p className="text-sm text-muted-foreground break-words">Família: {ri.family}</p> : null}
          {ri.fieldGroup ? <p className="text-sm text-muted-foreground break-words">Grupo: {ri.fieldGroup}</p> : null}
          {text(ri.info)}
          <S21Thumbs list={c.recInfo[r.id]?.s21 ?? []} />
          {isSc && payload.scRecs[r.id]?.decision ? <p className="text-xs font-semibold text-primary">Decisão: {payload.scRecs[r.id].decision === "assign" ? "Designar" : "Não designar"}</p> : null}
        </div>,
      );
    });
    if (c.type === "local") data.auto.local.forEach((l, i) => parts.push(
      <div key={l.id} className={`space-y-1 text-sm ${i > 0 ? "border-t border-border pt-4 mt-1" : ""}`}>
        <p className="text-base font-semibold break-words">{n}.{i + 1} — {l.subject || "Assunto"}</p>
        {l.suggestedBy ? <p className="text-muted-foreground">Quem indicou: {l.suggestedBy}</p> : null}
        {l.sources ? <p className="whitespace-pre-wrap">{l.sources}</p> : null}
        {text(c.notes[l.id] ?? "")}
        {childCards(c, l.id).filter(visibleCard).map((ch) => {
          const body = cardBody(ch, n);
          return body.length ? (
            <div key={ch.id} className="space-y-2 rounded-xl border-l-2 border-primary/40 bg-background/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{CARD_TYPE_LABEL[ch.type]}</p>
              {body}
            </div>
          ) : null;
        })}
      </div>,
    ));
    if (c.type === "links") c.items.filter((it) => shownParts(it).length).forEach((it) => parts.push(<AgendaLinkRow key={it.id} item={it} />));
    if (c.type === "analysis" && c.analysis) parts.push(<AnalysisCard key="an" id={c.id} section={c.analysis} />);
    if (c.type === "eldersInfo" && c.responses.length) parts.push(<ResponsesCarousel key="r" card={c} />);
    if (c.type !== "recs") {
      const t = text(c.html);
      if (t && c.type === "links" && c.subject.trim()) parts.push(<p key="hl" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground break-words">{c.subject}</p>);
      if (t) parts.push(<div key="h">{t}</div>);
    }
    if (c.attachments.length) parts.push(<AgendaAttachments key="a" card={c} editable={false} includeLocal={isSc} api={data.attachmentApi} offline={!!data.offline || !!data.fromDevice} onChange={() => undefined} />);
    return parts;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Pauta em tela cheia">
      <header className="flex items-start gap-1 border-b px-2 py-1 pt-safe">
        <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Fechar tela cheia"><X className="h-5 w-5" /></Button>
        <p className="flex-1 min-w-0 self-center truncate text-center text-sm font-semibold">{payload.headerTitle || "Pauta"}</p>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={flipOne} aria-pressed={one} aria-label={t(one ? "agendaNav.allTopics" : "agendaNav.oneTopic")} title={t(one ? "agendaNav.allTopics" : "agendaNav.oneTopic")}>
          {one ? <Rows3 className="h-5 w-5" /> : <GalleryHorizontal className="h-5 w-5" />}
        </Button>
      </header>
      {one && list.length ? (
        <div className="px-3 pt-2">
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={list.length} aria-valuenow={idx + 1}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((idx + 1) / list.length) * 100}%` }} />
            </div>
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{t("agendaNav.topicOf", { n: idx + 1, total: list.length })}</span>
          </div>
        </div>
      ) : null}
      <AgendaTopicRow visitId={data.visitId} list={clockBlocks(list)} className="mx-3 mt-2" force fullscreen allowReminder={isSc && !data.preview} onGoTopic={(id) => { const j = list.findIndex((x) => x.block.id === id); if (j >= 0) go(j); }} {...(isSc && !data.preview ? { canSend: true } : {})} />
      <div ref={scroller} className="flex-1 overflow-y-auto px-4 py-4 space-y-6"
        onTouchStart={(e) => { const p0 = e.touches[0]; touch.current = p0 ? { x: p0.clientX, y: p0.clientY } : null; }} onTouchEnd={onTouchEnd}>
        <div className={one && idx > 0 ? "hidden" : "space-y-3"}>
          <div className="text-center space-y-1">
            {payload.headerVerses ? <BibleRefText text={payload.headerVerses} className="text-sm font-medium text-primary" /> : null}
            <p className="text-sm text-muted-foreground">{[data.congregation, formatMeetingWhen(v.meetingAt), data.auto.location].filter(Boolean).join(" · ")}</p>
          </div>
          <dl className="mx-auto max-w-md divide-y rounded-2xl border bg-card text-sm">
            {([
              [t("agendaPresentation.prayerOpen"), v.prayerOpen, true],
              [t("agendaPresentation.prayerRec"), payload.prayerRec, prayerRecShown(payload, data.auto)],
              [t("agendaPresentation.prayerClose"), v.prayerClose, true],
              [t("agendaPresentation.minutesTaker"), payload.minutesTaker, !!payload.showMinutes],
            ] as const).filter((r) => r[2]).map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words text-right font-semibold">{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
        {list.map(({ block: b, n }, i) => {
          const cards = topCards(b, data.auto).filter(visibleCard);
          return (
            <section key={b.id} ref={(el) => { refs.current[i] = el; }} className={`scroll-mt-4 space-y-3 rounded-2xl p-4 ${one && i !== idx ? "hidden " : ""}${i === idx ? "bg-primary/5 ring-1 ring-primary/30" : "bg-muted/30"}`} onClick={() => setIdx(i)}>
              <button type="button" onClick={(e) => { e.stopPropagation(); setIdx(i); flip(b.id); }} aria-expanded={!isClosed(b.id)} className="flex w-full items-center gap-3 text-left">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">{n}</span>
                <h3 className="flex-1 min-w-0 text-lg font-semibold break-words">{b.title}</h3>
                {b.minutes ? <span className="text-sm text-muted-foreground shrink-0">{b.minutes} min</span> : null}
                <ChevronDown className={`h-5 w-5 text-muted-foreground shrink-0 transition-transform ${isClosed(b.id) ? "" : "rotate-180"}`} />
              </button>
              <div className={isClosed(b.id) ? "hidden" : "space-y-3"}>
              {cards.map((c) => {
                const body = cardBody(c, n);
                if (!body.length) return null;
                const cid = `card:${c.id}`;
                const shut = isClosed(cid);
                return (
                  <div key={c.id} className="space-y-3 border-t border-border/60 pt-3 first-of-type:border-t-0 first-of-type:pt-0">
                    <button type="button" onClick={(e) => { e.stopPropagation(); flip(cid); }} aria-expanded={!shut} className="flex w-full items-center gap-2 text-left">
                      <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${shut ? "-rotate-90" : ""}`} />
                      <span className="flex-1 min-w-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground break-words">{c.type === "analysis" && c.analysis ? c.analysis.title : CARD_TYPE_LABEL[c.type]}</span>
                    </button>
                    <div className={shut ? "hidden" : "space-y-3"}>{body}</div>
                  </div>
                );
              })}
              </div>
            </section>
          );
        })}
        <div className="h-20" />
      </div>
      <footer className="flex gap-2 border-t p-2 pb-safe">
        <Button variant="outline" className="flex-1" disabled={idx === 0} onClick={() => go(idx - 1)}><ChevronLeft className="h-4 w-4" />Anterior</Button>
        <Button className="flex-1" disabled={idx >= list.length - 1} onClick={() => go(idx + 1)}>Próximo<ChevronRight className="h-4 w-4" /></Button>
      </footer>
    </div>
  );
}
