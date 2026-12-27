// Relógio flutuante da Pauta no modo leitura: cartão pequeno e arrastável que acompanha a rolagem.
// A posição fica no aparelho; "⌃" abre o relógio completo numa folha.
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, ChevronUp, GripVertical, Pause, Play } from "lucide-react";
import { useAgendaTopicClock } from "@/lib/elder-agenda/topic-clock";
import { useClockPrefs } from "@/lib/elder-agenda/topic-clock-prefs";
import { getTimerThemePreset } from "@/lib/timer-theme";
import type { NumberedBlock } from "@/lib/elder-agenda/agenda";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AgendaTopicRow, mmss, timeLevel, toPlans, useTopicRowPref } from "./AgendaTopicPill";

export function AgendaTopicFloat({ visitId, list, onGoTopic, canSend }: { visitId: string; list: NumberedBlock[]; onGoTopic?: (id: string) => void; canSend?: boolean }) {
  const { t } = useTranslation();
  const [on] = useTopicRowPref();
  const [prefs, setPrefs] = useClockPrefs();
  const plans = useMemo(() => toPlans(list), [list]);
  const c = useAgendaTopicClock(visitId, plans);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  if ((!on && !c.following) || !list.length) return null;
  const x = pos?.x ?? prefs.fx, y = pos?.y ?? prefs.fy;
  const it = list[c.index]; const nextIt = list[c.index + 1];
  const used = c.used(c.index); const plan = (c.plans[c.index]?.minutes ?? 0) * 60;
  const down = prefs.mode === "down" && plan > 0;
  const themed = prefs.theme !== "auto"; const preset = getTimerThemePreset(prefs.theme);
  const control = !c.following;
  const clamp = (nx: number, ny: number) => {
    const w = box.current?.offsetWidth ?? 220, h = box.current?.offsetHeight ?? 80;
    return { x: Math.max(4, Math.min(window.innerWidth - w - 4, nx)), y: Math.max(4, Math.min(window.innerHeight - h - 4, ny)) };
  };
  const onDown = (e: React.PointerEvent) => { drag.current = { px: e.clientX, py: e.clientY, x, y }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => { const d = drag.current; if (d) setPos(clamp(d.x - (e.clientX - d.px), d.y - (e.clientY - d.py))); };
  const onUp = () => { if (drag.current && pos) setPrefs({ fx: pos.x, fy: pos.y }); drag.current = null; };
  return (
    <>
      <div ref={box} data-testid="agenda-clock-float" style={{ right: x, bottom: y }}
        className={cn("fixed z-30 w-56 max-w-[calc(100vw-1rem)] rounded-2xl border p-2 shadow-lg", themed ? cn(preset.chipBg, preset.chipText) : "bg-card")}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1">
          <button type="button" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-label={t("agendaClock.drag")}
            className="flex h-7 w-6 cursor-grab touch-none items-center justify-center opacity-60"><GripVertical className="h-4 w-4" /></button>
          <button type="button" className="min-w-0 truncate text-left text-xs font-semibold" onClick={() => it && onGoTopic?.(it.block.id)}>{it ? `${it.n}. ${it.block.title}` : ""}</button>
          <span className="shrink-0 text-[11px] tabular-nums opacity-70">{c.ended ? t("agendaClock.endedShort") : c.paused ? t("agendaClock.pausedShort") : mmss(c.totals.elapsedSec)}</span>
        </div>
        <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-1">
          {control ? (
            <button type="button" onClick={c.toggle} disabled={c.ended} aria-label={t(c.running ? "agendaClock.pause" : c.paused ? "agendaClock.resume" : "agendaClock.play")} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
              {c.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
          ) : <span className={cn("ml-1 h-2 w-2 rounded-full", c.live ? "bg-timer-ok" : "bg-timer-warn")} aria-hidden="true" />}
          <button type="button" onClick={() => setPrefs({ mode: prefs.mode === "down" ? "up" : "down" })} disabled={!plan} aria-label={t("agendaClock.switchMode")}
            className={cn("min-w-0 truncate text-center font-bold tabular-nums disabled:opacity-100", themed ? "" : timeLevel(plan, used, c.running))} style={{ fontSize: `${1.05 * prefs.scale}rem` }}>
            {down ? (used > plan ? `+${mmss(used - plan)}` : t("agendaClock.left", { time: mmss(plan - used) })) : mmss(used)}
          </button>
          {control ? <button type="button" onClick={() => { c.next(); if (nextIt) onGoTopic?.(nextIt.block.id); }} disabled={!nextIt} aria-label={t("agendaClock.nextTopic")} className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button> : <span />}
          <button type="button" onClick={() => setOpen(true)} aria-label={t("agendaClock.expand")} title={t("agendaClock.expand")} className="flex h-8 w-8 items-center justify-center rounded-full"><ChevronUp className="h-4 w-4" /></button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl pb-8 md:mx-auto md:max-w-xl">
          <SheetHeader><SheetTitle>{t("agendaClock.toggle")}</SheetTitle></SheetHeader>
          <AgendaTopicRow visitId={visitId} list={list} force className="mt-3" {...(onGoTopic ? { onGoTopic: (id: string) => { setOpen(false); onGoTopic(id); } } : {})} {...(canSend ? { canSend } : {})} />
        </SheetContent>
      </Sheet>
    </>
  );
}
