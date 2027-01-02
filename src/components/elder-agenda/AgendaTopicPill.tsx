/**
 * Relógio único da Pauta: faixa "Reunião" (tempo total, início, fim previsto, atraso) e o tempo
 * do tópico atual. Só o superintendente comanda; os anciãos conectados acompanham.
 * Preferências (posição, cores, tamanho, som) ficam no aparelho. Não usa o cronômetro dos esboços.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Minus, Pause, Play, Plus, RotateCcw, Settings2, Square, Timer, X } from "lucide-react";
import { useAgendaTopicClock, type TopicPlan } from "@/lib/elder-agenda/topic-clock";
import { SCALE_MAX, SCALE_MIN, SCALE_STEP, useClockPrefs } from "@/lib/elder-agenda/topic-clock-prefs";
import { TIMER_THEMES, getTimerThemePreset } from "@/lib/timer-theme";
import type { NumberedBlock } from "@/lib/elder-agenda/agenda";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { appConfirm } from "@/components/ui/app-dialogs";

const PREF_KEY = "agendaTopicRow.on";
const LIST_KEY = "agendaTopicRow.listOpen";
const EVT = "agenda-topic-row-pref";
export const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const hms = (s: number) => { const x = Math.max(0, Math.floor(s)); return `${String(Math.floor(x / 3600)).padStart(2, "0")}:${String(Math.floor((x % 3600) / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", hour12: false });
/** Aviso "esqueceu de iniciar": aparece depois deste tempo com a tela cheia aberta e o relógio parado. */
const REMIND_MS = 60_000;

export const toPlans = (list: NumberedBlock[]): TopicPlan[] => list.map((x) => ({ id: x.block.id, minutes: x.block.minutes }));

export function useTopicRowPref(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => { try { setOn(localStorage.getItem(PREF_KEY) === "1"); } catch { /* */ } };
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const set = (v: boolean) => { try { localStorage.setItem(PREF_KEY, v ? "1" : "0"); } catch { /* */ } setOn(v); window.dispatchEvent(new Event(EVT)); };
  return [on, set];
}

/** Botão redondo que mostra/esconde o relógio da reunião no modo leitura. */
export function AgendaTopicToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [on, set] = useTopicRowPref();
  return (
    <button type="button" onClick={() => set(!on)} aria-pressed={on} aria-label={t("agendaClock.toggle")} title={t("agendaClock.toggle")}
      className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", className)}>
      <Timer className="h-4 w-4" />
    </button>
  );
}

/** Quando o alerta âmbar começa: faltando 2 min nos tópicos de 4 min ou mais; na metade do tempo nos mais curtos. */
export const warnAtSec = (planSec: number): number => (planSec >= 240 ? 120 : planSec / 2);
/** Últimos segundos do tópico: a parte dos tópicos abre sozinha na tela cheia. */
export const AUTO_OPEN_SEC = 30;
/** Depois de aberta à mão, a parte dos tópicos recolhe sozinha passado este tempo. */
export const AUTO_CLOSE_MS = 10_000;

/** Cor do tempo: verde, âmbar perto do fim (warnAtSec), vermelho só ao passar. */
export function timeLevel(planSec: number, usedSec: number, running: boolean): string {
  if (!planSec) return "";
  if (usedSec > planSec) return "text-timer-over";
  if (planSec - usedSec <= warnAtSec(planSec)) return "text-timer-warn";
  return running ? "text-timer-ok" : "";
}

/** Configurações do relógio da Pauta (só neste aparelho). */
export function AgendaClockSettings({ open, onOpenChange, canSend }: { open: boolean; onOpenChange: (v: boolean) => void; canSend: boolean }) {
  const { t } = useTranslation();
  const [p, set] = useClockPrefs();
  const row = (label: string, key: "sound" | "remind" | "autoNext" | "awake" | "send") => (
    <label className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
      <span className="min-w-0">{label}</span>
      <Switch checked={p[key]} onCheckedChange={(v) => set({ [key]: v })} aria-label={label} />
    </label>
  );
  const seg = "flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl pb-8 md:mx-auto md:max-w-xl">
        <SheetHeader><SheetTitle>{t("agendaClock.settings")}</SheetTitle></SheetHeader>
        <div className="mt-3 divide-y rounded-2xl border">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
            <span>{t("agendaClock.position")}</span>
            <div role="radiogroup" aria-label={t("agendaClock.position")} className="flex gap-1 rounded-full bg-muted p-1">
              {(["fixed", "float"] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={p.pos === v} onClick={() => set({ pos: v })}
                  className={cn(seg, p.pos === v ? "bg-background shadow-xs" : "text-muted-foreground")}>{t(v === "fixed" ? "agendaClock.fixed" : "agendaClock.floating")}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2 px-4 py-3 text-sm">
            <span>{t("agendaClock.colors")}</span>
            <div role="radiogroup" aria-label={t("agendaClock.colors")} className="flex flex-wrap gap-2">
              {TIMER_THEMES.map((th) => (
                <button key={th.id} type="button" role="radio" aria-checked={p.theme === th.id} aria-label={t(th.labelKey)} title={t(th.labelKey)} onClick={() => set({ theme: th.id })}
                  className={cn("flex h-10 w-12 items-center justify-center rounded-xl border text-xs font-bold tabular-nums", th.swatchBg, th.swatchText, p.theme === th.id && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>1:20</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
            <span>{t("agendaClock.size")}</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => set({ scale: p.scale - SCALE_STEP })} disabled={p.scale <= SCALE_MIN + 0.001} aria-label={t("agendaClock.smaller")} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-40"><Minus className="h-4 w-4" /></button>
              <span className="w-12 text-center tabular-nums">{Math.round(p.scale * 100)}%</span>
              <button type="button" onClick={() => set({ scale: p.scale + SCALE_STEP })} disabled={p.scale >= SCALE_MAX - 0.001} aria-label={t("agendaClock.larger")} className="flex h-9 w-9 items-center justify-center rounded-full bg-muted disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          {row(t("agendaClock.sound"), "sound")}
          {row(t("agendaClock.remind"), "remind")}
          {row(t("agendaClock.autoNext"), "autoNext")}
          {row(t("agendaClock.awake"), "awake")}
          {canSend ? row(t("agendaClock.send"), "send") : null}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("agendaClock.deviceOnly")}</p>
      </SheetContent>
    </Sheet>
  );
}

const iconBtn = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-background/60 disabled:opacity-30";

export function AgendaTopicRow({ visitId, list, onGoTopic, className, force, fullscreen, canSend, allowReminder = true }: {
  visitId: string; list: NumberedBlock[]; onGoTopic?: (id: string) => void; className?: string;
  /** Mostra mesmo com o botão do relógio desligado (tela cheia e folha do flutuante). */ force?: boolean;
  /** Tela cheia: liga o aviso "esqueceu de iniciar". */ fullscreen?: boolean;
  /** Superintendente: mostra a chave "Enviar aos anciãos". */ canSend?: boolean;
  /** Elder access never receives the start reminder, even before a live snapshot. */ allowReminder?: boolean;
}) {
  const { t } = useTranslation();
  const [on] = useTopicRowPref();
  const [prefs, setPrefs] = useClockPrefs();
  const plans = useMemo(() => toPlans(list), [list]);
  const c = useAgendaTopicClock(visitId, plans);
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  useEffect(() => { try { setOpen(localStorage.getItem(LIST_KEY) === "1"); } catch { /* */ } }, []);
  const setListOpen = (v: boolean) => { setOpen(v); try { localStorage.setItem(LIST_KEY, v ? "1" : "0"); } catch { /* */ } };

  // Aviso de início: só na tela cheia, com o relógio parado e zerado, para quem comanda.
  const openedAt = useRef(0);
  const [remind, setRemind] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const idle = !c.following && !c.running && !c.totals.started && !c.paused && !c.ended;
  useEffect(() => {
    if (!allowReminder || !fullscreen || !prefs.remind || !idle || dismissed) { setRemind(false); return; }
    if (!openedAt.current) openedAt.current = Date.now();
    const left = Math.max(0, REMIND_MS - (Date.now() - openedAt.current));
    const tm = window.setTimeout(() => setRemind(true), left);
    return () => window.clearTimeout(tm);
  }, [allowReminder, fullscreen, prefs.remind, idle, dismissed]);

  // Tela cheia: só a parte dos tópicos recolhe (apresentação, nada é guardado); o tempo geral fica sempre à vista.
  const [collapsed, setCollapsed] = useState(false);
  const [openedByHand, setOpenedByHand] = useState(0);
  const closedByHand = useRef(false);
  const curPlan = (c.plans[c.index]?.minutes ?? 0) * 60;
  const curUsed = c.used(c.index);
  /** Últimos 30 s ou tempo estourado: fica aberta. */
  const closing = curPlan > 0 && curUsed > 0 && curPlan - curUsed <= AUTO_OPEN_SEC;
  const wasRunning = useRef(false);
  const lastIndex = useRef(c.index);
  useEffect(() => {
    if (!fullscreen) return;
    const started = c.running && !wasRunning.current;
    const moved = lastIndex.current !== c.index;
    wasRunning.current = c.running; lastIndex.current = c.index;
    if (moved) closedByHand.current = false;
    if (closing) return;
    if (started || (moved && c.running && !open && !settings)) { setCollapsed(true); setOpenedByHand(0); }
  }, [fullscreen, c.running, c.index, closing, open, settings]);
  useEffect(() => { if (fullscreen && closing && !closedByHand.current) setCollapsed(false); }, [fullscreen, closing]);
  const holdOpen = closing || !c.running || c.paused || c.ended || settings || open || remind;
  useEffect(() => {
    if (!fullscreen || collapsed || !openedByHand || holdOpen) return;
    const tm = window.setTimeout(() => setCollapsed(true), AUTO_CLOSE_MS);
    return () => window.clearTimeout(tm);
  }, [fullscreen, collapsed, openedByHand, holdOpen]);
  const collapse = () => { closedByHand.current = true; setCollapsed(true); };
  const expand = () => { setCollapsed(false); setOpenedByHand(Date.now()); };

  if ((!on && !force && !c.following) || !list.length) return null;
  const it = list[c.index];
  const nextIt = list[c.index + 1];
  const used = c.used(c.index);
  const plan = (c.plans[c.index]?.minutes ?? 0) * 60;
  const control = !c.following;
  const preset = getTimerThemePreset(prefs.theme);
  const themed = prefs.theme !== "auto";
  const sub = themed ? "opacity-70" : "text-muted-foreground";
  const down = prefs.mode === "down" && plan > 0;
  const timeText = down ? (used > plan ? `+${mmss(used - plan)}` : t("agendaClock.left", { time: mmss(plan - used) })) : mmss(used);
  const tt = c.totals;
  const pct = tt.plannedSec > 0 ? Math.min(100, (tt.elapsedSec / tt.plannedSec) * 100) : 0;
  const delay = Math.round(tt.delaySec);
  const delayText = !tt.started ? "" : delay >= 30 ? t("agendaClock.late", { time: mmss(delay) }) : delay <= -30 ? t("agendaClock.early", { time: mmss(-delay) }) : t("agendaClock.onTime");
  const go = (i: number) => { c.select(i); const b = list[i]; if (b) onGoTopic?.(b.block.id); };
  const pauseAll = async () => { if (await appConfirm({ description: t("agendaClock.pauseConfirm") })) c.pauseMeeting(); };
  const endAll = async () => { if (await appConfirm({ description: t("agendaClock.endConfirm"), destructive: true })) c.endMeeting(); };
  const mins = (sec: number) => t("agendaClock.minutes", { count: Math.max(1, Math.round(sec / 60)) });
  const resetMeeting = async () => { if (await appConfirm({ description: t("agendaClock.resetConfirm"), destructive: true })) c.resetAll(); };
  const level = timeLevel(plan, used, c.running);
  const shortTime = down ? (used > plan ? `+${mmss(used - plan)}` : mmss(plan - used)) : mmss(used);
  const folded = !!fullscreen && collapsed;
  // Com cor personalizada o alerta vira contorno, para não desfazer o tema escolhido.
  const alertRing = !themed ? "" : level === "text-timer-over" ? "ring-2 ring-timer-over" : level === "text-timer-warn" ? "ring-2 ring-timer-warn" : "";
  const waited = openedAt.current ? Math.round((Date.now() - openedAt.current) / 1000) : 60;

  return (
    <div className={cn("rounded-2xl border px-2 py-2", themed ? cn(preset.chipBg, preset.chipText) : "border-transparent bg-muted/60", alertRing, className)} data-testid="agenda-clock">
      {remind ? (
        <div role="alert" className="mb-2 rounded-xl border border-primary/40 bg-card p-3 text-foreground">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <p className="text-sm font-semibold">{t("agendaClock.forgotTitle")}</p>
            <button type="button" onClick={() => setDismissed(true)} aria-label={t("agendaClock.dismiss")} className="-m-1 p-1 text-muted-foreground"><X className="h-4 w-4" /></button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setDismissed(true); c.toggle(); }} className="rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">{t("agendaClock.startNow")}</button>
            <button type="button" onClick={() => { setDismissed(true); c.startWithOffset(waited); }} className="rounded-full border px-3 py-1.5 text-sm font-medium">{t("agendaClock.discount", { time: mmss(waited) })}</button>
          </div>
        </div>
      ) : null}

      <div className="px-1">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="min-w-0 truncate text-sm">
            <span className={cn("mr-2 text-[11px] font-semibold uppercase tracking-wide", sub)}>{t("agendaClock.meeting")}</span>
            <span className={cn("font-semibold tabular-nums", !themed && tt.started && delay >= 30 ? "text-timer-over" : "")} data-testid="agenda-clock-total">{hms(tt.elapsedSec)}</span>
            {tt.plannedSec ? <span className={cn("tabular-nums", sub)}> / {Math.round(tt.plannedSec / 60)} min</span> : null}
          </p>
          <div className="flex shrink-0 items-center">
            {control && tt.started && !c.ended && !c.paused ? <button type="button" onClick={() => void pauseAll()} aria-label={t("agendaClock.pauseMeeting")} title={t("agendaClock.pauseMeeting")} className={cn(iconBtn, "h-8 w-8")}><Pause className="h-4 w-4" /></button> : null}
            {control && tt.started && !c.ended ? <button type="button" onClick={() => void endAll()} aria-label={t("agendaClock.endMeeting")} title={t("agendaClock.endMeeting")} className={cn(iconBtn, "h-8 w-8")}><Square className="h-3.5 w-3.5 fill-current" /></button> : null}
            <button type="button" onClick={() => setSettings(true)} aria-label={t("agendaClock.settings")} title={t("agendaClock.settings")} className={cn(iconBtn, "h-8 w-8", sub)}><Settings2 className="h-4 w-4" /></button>
          </div>
        </div>
        {c.ended ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" role="status" data-testid="agenda-clock-ended">
            <p className={cn("min-w-0 text-[11px]", sub)}>
              <span className="font-semibold">{t("agendaClock.ended")}</span>
              {tt.startedAt != null && tt.endedAt != null ? ` · ${hhmm(tt.startedAt)} – ${hhmm(tt.endedAt)}` : ""}
              {tt.pausedSec >= 30 ? ` · ${t("agendaClock.pauseTotal", { time: mins(tt.pausedSec) })}` : ""}
            </p>
            {control ? <button type="button" onClick={() => void resetMeeting()} className="shrink-0 rounded-full border border-current/30 px-3 py-1 text-xs font-medium">{t("agendaClock.reset")}</button> : null}
          </div>
        ) : c.paused ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" role="status" data-testid="agenda-clock-paused">
            <p className={cn("min-w-0 truncate text-[11px] font-semibold", sub)}>{t("agendaClock.pausedAt", { time: tt.pausedAt != null ? hhmm(tt.pausedAt) : "" })}</p>
            {control ? <button type="button" onClick={c.resumeMeeting} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"><Play className="h-3.5 w-3.5" />{t("agendaClock.resume")}</button> : null}
          </div>
        ) : (
          <p className={cn("truncate text-[11px]", sub)}>
            {tt.started ? (
              <>
                {tt.startedAt != null ? t("agendaClock.start", { time: hhmm(tt.startedAt) }) : null}
                {tt.endAt != null && tt.plannedSec ? (
                  <>
                    {tt.startedAt != null ? " · " : ""}{t("agendaClock.endLabel")}{" "}
                    {tt.firstEndAt != null ? <><s className="opacity-70" data-testid="agenda-clock-first-end">{hhmm(tt.firstEndAt)}</s>{" "}</> : null}
                    <span className={tt.firstEndAt != null ? "font-semibold" : ""} data-testid="agenda-clock-end">{hhmm(tt.endAt)}</span>
                  </>
                ) : null}
                {tt.pausedSec >= 30 ? ` · ${t("agendaClock.pauseTotal", { time: mins(tt.pausedSec) })}` : ""}
              </>
            ) : t("agendaClock.notStarted")}
          </p>
        )}
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-foreground/15" role="progressbar" aria-label={t("agendaClock.meeting")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <div className={cn("h-full rounded-full transition-[width] duration-500", delay >= 30 ? "bg-timer-over" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
          {delayText ? <span className={cn("shrink-0 text-[11px] font-semibold tabular-nums", themed ? "" : delay >= 30 ? "text-timer-over" : delay <= -30 ? "text-timer-ok" : "text-muted-foreground")} data-testid="agenda-clock-delay">{delayText}</span> : null}
        </div>
      </div>

      {folded ? (
        <div className={cn("mt-2 grid items-center gap-1 border-t border-foreground/10 pt-2", control ? "grid-cols-[auto_minmax(0,1fr)_auto_auto]" : "grid-cols-[auto_minmax(0,1fr)_auto]")} data-testid="agenda-clock-compact">
          {control ? (
            <button type="button" onClick={c.toggle} disabled={c.ended} aria-label={t(c.running ? "agendaClock.pause" : c.paused ? "agendaClock.resume" : "agendaClock.play")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
              {c.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          ) : <span className={cn("mx-1 h-2 w-2 shrink-0 rounded-full", c.live ? "bg-timer-ok" : "bg-timer-warn")} aria-hidden="true" />}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
            <button type="button" className="min-w-0 truncate text-left text-sm font-semibold" onClick={() => it && onGoTopic?.(it.block.id)}>{it ? `${it.n}. ${it.block.title}` : ""}</button>
            <button type="button" onClick={() => setPrefs({ mode: prefs.mode === "down" ? "up" : "down" })} disabled={!plan} aria-label={t("agendaClock.switchMode")}
              className={cn("shrink-0 rounded-lg px-1.5 py-1 font-bold tabular-nums disabled:opacity-100", themed ? "" : level)} style={{ fontSize: `${1.05 * prefs.scale}rem`, lineHeight: 1.2 }} data-testid="agenda-clock-compact-time">
              {shortTime}
            </button>
          </div>
          {control ? <button type="button" onClick={() => go(c.index + 1)} disabled={!nextIt} aria-label={t("agendaClock.nextTopic")} className={iconBtn}><ChevronRight className="h-4 w-4" /></button> : null}
          <button type="button" onClick={expand} aria-expanded={false} aria-label={t("agendaClock.expandTopic")} title={t("agendaClock.expandTopic")} className={iconBtn}><ChevronDown className="h-4 w-4" /></button>
        </div>
      ) : null}
      <div hidden={folded}>
      <div className="mt-2 border-t border-foreground/10 pt-2">
        <div className={cn("grid items-center gap-1", fullscreen ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-1")}>
          <button type="button" className="block w-full min-w-0 px-1 text-left" onClick={() => it && onGoTopic?.(it.block.id)}>
            <span className="block truncate text-sm font-semibold" data-testid="agenda-clock-topic">{it ? `${it.n}. ${it.block.title}` : ""}</span>
          </button>
          {fullscreen ? <button type="button" onClick={collapse} aria-expanded aria-label={t("agendaClock.collapseTopic")} title={t("agendaClock.collapseTopic")} className={cn(iconBtn, "h-8 w-8")}><ChevronUp className="h-4 w-4" /></button> : null}
        </div>
        <div className={cn("mt-1 grid items-center gap-1", control ? "grid-cols-[auto_auto_minmax(0,1fr)_auto_auto]" : "grid-cols-1")}>
          {control ? <button type="button" onClick={() => go(c.index - 1)} disabled={c.index === 0} aria-label={t("agendaClock.prevTopic")} className={iconBtn}><ChevronLeft className="h-4 w-4" /></button> : null}
          {control ? (
            <button type="button" onClick={c.toggle} disabled={c.ended} aria-label={t(c.running ? "agendaClock.pause" : c.paused ? "agendaClock.resume" : "agendaClock.play")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
              {c.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          ) : null}
          <button type="button" onClick={() => setPrefs({ mode: prefs.mode === "down" ? "up" : "down" })} disabled={!plan} aria-label={t("agendaClock.switchMode")} title={t("agendaClock.switchMode")}
            className={cn("min-w-0 rounded-xl px-2 py-1 text-center font-bold tabular-nums disabled:opacity-100", themed ? "" : level)}
            style={{ fontSize: `${1.25 * prefs.scale}rem`, lineHeight: 1.2 }} data-testid="agenda-clock-time">
            {timeText}
          </button>
          {control ? <button type="button" onClick={c.resetCurrent} disabled={used <= 0} aria-label={t("agendaClock.resetTopic")} className={iconBtn}><RotateCcw className="h-4 w-4" /></button> : null}
          {control ? <button type="button" onClick={() => go(c.index + 1)} disabled={!nextIt} aria-label={t("agendaClock.nextTopic")} className={iconBtn}><ChevronRight className="h-4 w-4" /></button> : null}
        </div>
        {nextIt ? <p className={cn("truncate px-1 text-[11px]", sub)}>{t("agendaClock.next", { title: nextIt.block.title })}</p> : null}
        {c.following ? (
          <p role="status" className={cn("mt-1 flex items-center gap-1.5 px-1 text-[11px] font-medium", sub)}>
            <span className={cn("h-2 w-2 shrink-0 rounded-full", c.live ? "bg-timer-ok" : "bg-timer-warn")} aria-hidden="true" />
            {t(c.live ? "agendaClock.live" : "agendaClock.noSignal")}
          </p>
        ) : null}
      </div>

      <button type="button" onClick={() => setListOpen(!open)} aria-expanded={open}
        className={cn("mt-1 flex w-full items-center gap-1 rounded-lg px-1 py-1 text-xs font-medium", sub)}>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open ? "" : "-rotate-90")} />
        {t("agendaClock.list", { count: list.length })}
      </button>
      {open ? (
        <ul className="mt-0.5 divide-y divide-foreground/10">
          {list.map((x, i) => {
            const u = c.used(i); const p = (c.plans[i]?.minutes ?? 0) * 60; const cur = i === c.index; const counted = c.counted(x.block.id);
            return (
              <li key={x.block.id} className={cn("grid items-center gap-1", control ? "grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-1")}>
                {control ? (
                  <button type="button" role="checkbox" aria-checked={counted} onClick={() => c.setCounted(x.block.id, !counted)} aria-label={`${t("agendaClock.countIn")}: ${x.block.title}`}
                    className={cn("flex h-7 w-7 items-center justify-center rounded-md border text-xs font-bold", counted ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-transparent")}>✓</button>
                ) : null}
                <button type="button" onClick={() => go(i)} disabled={!control} className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs disabled:opacity-100", cur && "bg-background/60 font-semibold", !counted && "opacity-60")}>
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cur ? "bg-primary" : "bg-transparent")} />
                  <span className="min-w-0 truncate">{x.n}. {x.block.title}</span>
                  <span className={cn("shrink-0 tabular-nums", !themed && p && u > p ? "text-timer-over" : sub)}>
                    {u > 0 ? mmss(u) : "--"}{p ? ` / ${mmss(p)}` : ""}
                  </span>
                </button>
              </li>
            );
          })}
          {control && tt.started ? (
            <li><button type="button" onClick={() => void resetMeeting()} className="w-full px-2 py-2 text-left text-xs font-medium text-destructive">{t("agendaClock.resetMeeting")}</button></li>
          ) : null}
        </ul>
      ) : null}
      </div>
      <AgendaClockSettings open={settings} onOpenChange={setSettings} canSend={!!canSend} />
    </div>
  );
}

