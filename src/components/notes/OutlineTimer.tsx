/**
 * OutlineTimer (Onda 7.12 / Missão 06 + 06.1).
 *
 * Apresenta o cronômetro de esboço em duas variantes:
 *  - "toolbar":     compacto, embutido na barra de ferramentas do editor.
 *  - "fullscreen":  banner flutuante fixo no topo da tela cheia.
 *
 * Estado é vinculado ao outlineId via useOutlineTimer (persistido em
 * localStorage + sincronizado entre superfícies via BroadcastChannel).
 * Tema visual configurável (semafórico ou alto contraste) via useTimerTheme.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pause,
  Play,
  RotateCcw,
  Timer as TimerIcon,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { appConfirm } from "@/components/ui/app-dialogs";
import { activateTimerEnd } from "./timer-end-action";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  alertMilestoneFor,
  formatMMSS,
  useOutlineTimer,
  type AlertLevel,
} from "@/hooks/use-outline-timer";
import { useTimerSize } from "@/lib/timer-size";
import { TIMER_THEMES, useTimerTheme } from "@/lib/timer-theme";
import { isSensorDismissed, resetSensorDismiss } from "@/components/notes/OutlineInactivitySensor";
import {
  nextTimerControlsLevel,
  timerControlsLevelFromStorage,
  type TimerControlsLevel,
} from "@/lib/timer-controls";

const SOUND_KEY = "visita-sc:timer-sound";

/** Bip curto via WebAudio (sem arquivos). Falhas são ignoradas com aviso. */
function playBeep(strong: boolean): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const beeps = strong ? 3 : 2;
    for (let i = 0; i < beeps; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = strong ? 880 : 660;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.3;
      osc.start(t0);
      osc.stop(t0 + 0.18);
    }
    window.setTimeout(() => { void ctx.close(); }, beeps * 300 + 300);
  } catch (err) {
    console.warn("[outline-timer] som indisponível", err);
  }
}

interface OutlineTimerProps {
  outlineId: string;
  variant: "toolbar" | "fullscreen";
  className?: string;
  /** Opções extras no fim do painel de configurações (ex.: Tempo por tópico da pauta). */
  extraSettings?: ReactNode;
  /** Faixa do esboço exibida no primeiro nível da gaveta da tela cheia. */
  outlineControls?: ReactNode;
}

const PRESETS_MIN = [5, 10, 15, 30, 45];
const ALERT_KEY_PREFIX = "visita-sc:outline-timer-alert:";

function readShownMilestone(outlineId: string): number {
  try {
    const raw = window.localStorage.getItem(ALERT_KEY_PREFIX + outlineId);
    const n = raw === null ? -1 : Number(raw);
    return Number.isFinite(n) ? n : -1;
  } catch {
    return -1;
  }
}

function writeShownMilestone(outlineId: string, milestone: number): void {
  try {
    window.localStorage.setItem(ALERT_KEY_PREFIX + outlineId, String(milestone));
  } catch {
    /* quota / modo privado — ignora */
  }
}

function alertColorClass(level: AlertLevel): string {
  if (level === "red") return "text-timer-over";
  if (level === "amber") return "text-timer-warn";
  return "text-timer-ok";
}

const CONTROLS_KEY = "visita-sc:timer-controls-collapsed";
const CONTROLS_LEVEL_KEY = "visita-sc:timer-controls-level";

export function OutlineTimer({ outlineId, variant, className, extraSettings, outlineControls }: OutlineTimerProps) {
  const { t } = useTranslation();
  const timer = useOutlineTimer(outlineId);
  const { themeId, preset, setThemeId } = useTimerTheme();
  const size = useTimerSize();
  const isFullscreen = variant === "fullscreen";
  const hasOutlineControls = isFullscreen && outlineControls != null;
  const outlineControlsId = useId();
  const timerControlsId = useId();
  const [targetOpen, setTargetOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [customMin, setCustomMin] = useState<string>(
    String(Math.round(timer.targetSec / 60)),
  );
  const lastTapRef = useRef<number>(0);
  const [controlLevel, setControlLevel] = useState<TimerControlsLevel>(isFullscreen ? 0 : 2);
  const [soundOn, setSoundOn] = useState(false);
  const [sensorOff, setSensorOff] = useState(false);
  useEffect(() => {
    try {
      setControlLevel(timerControlsLevelFromStorage(
        window.localStorage.getItem(CONTROLS_LEVEL_KEY),
        window.localStorage.getItem(CONTROLS_KEY),
        hasOutlineControls,
        isFullscreen ? 0 : 2,
      ));
      setSoundOn(window.localStorage.getItem(SOUND_KEY) === "1");
    } catch { /* noop */ }
  }, [hasOutlineControls, isFullscreen]);
  useEffect(() => {
    if (targetOpen) setSensorOff(isSensorDismissed(outlineId));
  }, [targetOpen, outlineId]);
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try { window.localStorage.setItem(SOUND_KEY, next ? "1" : "0"); } catch { /* noop */ }
    if (next) playBeep(false);
  };
  const toggleControls = () => {
    setControlLevel((prev) => {
      const next = nextTimerControlsLevel(prev, hasOutlineControls);
      try { window.localStorage.setItem(CONTROLS_LEVEL_KEY, String(next)); } catch { /* noop */ }
      return next;
    });
  };

  const overtimeSec = Math.max(0, timer.elapsedSec - timer.targetSec);
  const display =
    timer.mode === "countdown"
      ? overtimeSec > 0
        ? `+${formatMMSS(overtimeSec)}`
        : formatMMSS(timer.remainingSec)
      : formatMMSS(timer.elapsedSec);
  const isAuto = themeId === "auto";

  // Marco de aviso aberto no momento (null = nenhum).
  const [warnMilestone, setWarnMilestone] = useState<number | null>(null);

  // Relógio de parede usado apenas quando pausado: enquanto o cronômetro
  // corre, `remainingSec` muda a cada segundo e já força re-render. Quando
  // pausado, precisamos atualizar a hora de término estimada para refletir
  // o relógio real (se o usuário reiniciasse naquele instante).
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (timer.isRunning) return;
    // Pausado: a hora de término (HH:MM) só precisa de atualização ocasional.
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const endLabel = useMemo(() => {
    const base = timer.isRunning ? Date.now() : now;
    let remainingMs: number;
    if (timer.mode === "countdown") {
      remainingMs = timer.remainingSec * 1000;
    } else {
      const remainingSec = Math.max(0, timer.targetSec - timer.elapsedSec);
      remainingMs = remainingSec * 1000;
    }
    const end = new Date(base + remainingMs);
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(end);
  }, [timer.mode, timer.isRunning, timer.remainingSec, timer.elapsedSec, timer.targetSec, now]);

  // Avisos por marco (falta 1 min, terminou, passou 1..5 min). Vale para os
  // dois modos e todas as superfícies (modo esboço e tela cheia). O marco
  // já exibido fica em localStorage por esboço: a primeira instância a ver
  // o marco o "reivindica" e as demais (ou um reload) não repetem.
  const milestone = alertMilestoneFor(timer.elapsedSec, timer.targetSec);
  useEffect(() => {
    if (!outlineId) return;
    const stored = readShownMilestone(outlineId);
    if (milestone <= stored) {
      if (milestone < stored) writeShownMilestone(outlineId, milestone);
      return;
    }
    writeShownMilestone(outlineId, milestone);
    // Só avisa com o cronômetro correndo (ou no instante em que para
    // sozinho no limite de 5 minutos excedidos).
    if (!timer.isRunning && milestone < 6) return;
    setWarnMilestone(milestone);
    try {
      if (window.localStorage.getItem(SOUND_KEY) === "1") playBeep(milestone >= 1);
    } catch { /* noop */ }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(
          milestone === 0 ? [300, 120, 300, 120, 600] : [600, 200, 600, 200, 900],
        );
      } catch {
        /* noop */
      }
    }
  }, [outlineId, milestone, timer.isRunning]);

  const warnTitle =
    warnMilestone === 0
      ? t("personalOutlines.timer.oneMinuteWarningTitle", { defaultValue: "Falta 1 minuto!" })
      : warnMilestone === 1
        ? t("personalOutlines.timer.timeUpTitle", { defaultValue: "O tempo terminou!" })
        : t("personalOutlines.timer.overtimeTitle", {
            count: (warnMilestone ?? 2) - 1,
            defaultValue: "Você passou {{count}} minuto(s)",
          });
  const warnDesc =
    warnMilestone === 0
      ? t("personalOutlines.timer.oneMinuteWarningDesc", {
          defaultValue: "Resta apenas 1 minuto para o tempo terminar.",
        })
      : warnMilestone === 1
        ? t("personalOutlines.timer.timeUpDesc", {
            defaultValue: "O tempo escolhido chegou ao fim.",
          })
        : t("personalOutlines.timer.overtimeDesc", {
            defaultValue: "Você já ultrapassou o tempo escolhido.",
          });

  const handleDisplayTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 60) return;
    lastTapRef.current = now;
    timer.toggleMode();
  };

  const applyCustom = () => {
    const n = Number(customMin);
    if (!Number.isFinite(n) || n <= 0) return;
    timer.setTarget(Math.round(n) * 60);
    setTargetOpen(false);
  };

  const controlsLabel = hasOutlineControls && controlLevel === 0
    ? t("personalOutlines.timer.showOutlineControls", { defaultValue: "Mostrar controles do esboço" })
    : hasOutlineControls && controlLevel === 1
      ? t("personalOutlines.timer.showTimerControls", { defaultValue: "Mostrar também os controles do cronômetro" })
      : controlLevel === 0
        ? t("personalOutlines.timer.showControls", { defaultValue: "Mostrar botões" })
        : t("personalOutlines.timer.hideControls", { defaultValue: "Recolher botões" });

  const wrapClass = cn(
    "select-none border border-border",
    isFullscreen
      ? "flex w-full shrink-0 flex-col justify-center border-b bg-background/85 backdrop-blur"
      : "flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 sm:gap-x-1.5 min-h-7 px-1.5 rounded-md",
    isAuto && !isFullscreen && "bg-muted/40",
    !isAuto && preset.chipBg,
    className,
  );

  const iconBtnSize = isFullscreen ? "h-3.5 w-3.5 sm:h-4 sm:w-4" : "h-3.5 w-3.5";
  const iconBtnClass = cn(
    "p-0 rounded-md transition-colors shrink-0",
    isFullscreen ? "h-7 w-7 sm:h-8 sm:w-8" : "h-7 w-7",
    isAuto ? "hover:bg-muted" : preset.iconColor,
  );
  const displayClass = cn(
    "tabular-nums font-semibold cursor-pointer select-none",
    isFullscreen ? size.preset.fullscreenText : size.preset.toolbarText,
    isAuto ? alertColorClass(timer.alertLevel) : preset.chipText,
  );
  const endLabelClass = cn(
    "tabular-nums font-bold whitespace-nowrap tracking-tight",
    "text-primary",
    isFullscreen ? size.preset.fullscreenText : size.preset.toolbarText,
  );

  return (
    <div
      className={wrapClass}
      role="group"
      aria-label={t("personalOutlines.timer.label", { defaultValue: "Cronômetro do esboço" })}
    >
      <div className={cn(
        "flex flex-wrap items-center justify-center gap-1 min-w-0 max-w-full",
        isFullscreen && "w-full px-2 sm:px-3 py-1 sm:py-1.5 pr-12 sm:pr-12 min-h-8 sm:min-h-9",
      )}>
      <Popover open={targetOpen} onOpenChange={setTargetOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={iconBtnClass}
            title={t("personalOutlines.timer.setTarget", { defaultValue: "Definir tempo alvo" })}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={t("personalOutlines.timer.setTarget", { defaultValue: "Definir tempo alvo" })}
          >
            <TimerIcon className={iconBtnSize} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2 z-[140]" align="center">
          <div className="text-xs font-semibold mb-2 text-muted-foreground">
            {t("personalOutlines.timer.setTarget", { defaultValue: "Definir tempo alvo" })}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {PRESETS_MIN.map((m) => {
              const active = timer.targetSec === m * 60;
              return (
                <Button
                  key={m}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => {
                    timer.setTarget(m * 60);
                    setCustomMin(String(m));
                    setTargetOpen(false);
                  }}
                >
                  {m}
                  {t("personalOutlines.timer.minShort", { defaultValue: "min" })}
                </Button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 mt-3">
            <Input
              type="number"
              min={1}
              max={120}
              value={customMin}
              onChange={(e) => setCustomMin(e.target.value)}
              className="h-8 text-xs"
              placeholder={t("personalOutlines.timer.custom", { defaultValue: "Personalizado" })}
            />
            <Button type="button" size="sm" className="h-8" onClick={applyCustom}>
              {t("personalOutlines.timer.apply", { defaultValue: "OK" })}
            </Button>
          </div>

          <Separator className="my-3" />

          <div className="space-y-1.5">
            <label className="flex items-center justify-between gap-2 text-xs">
              <span>{t("personalOutlines.timer.sound", { defaultValue: "Som nos avisos" })}</span>
              <input type="checkbox" checked={soundOn} onChange={toggleSound} className="h-4 w-4 accent-primary" />
            </label>
            {sensorOff && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 w-full text-xs"
                onClick={() => { resetSensorDismiss(outlineId); setSensorOff(false); }}
              >
                {t("personalOutlines.timer.sensorReenable", { defaultValue: "Reativar aviso \"Esqueceu de iniciar?\"" })}
              </Button>
            )}
          </div>

          <Separator className="my-3" />

          <div className="text-xs font-semibold mb-2 text-muted-foreground">
            {t("personalOutlines.timer.accessibility", {
              defaultValue: "Acessibilidade / Cores",
            })}
          </div>
          <div
            className="grid grid-cols-2 gap-1.5"
            role="radiogroup"
            aria-label={t("personalOutlines.timer.accessibility", {
              defaultValue: "Acessibilidade / Cores",
            })}
          >
            {TIMER_THEMES.map((p) => {
              const active = themeId === p.id;
              const label = t(p.labelKey, { defaultValue: p.id });
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setThemeId(p.id);
                    setTargetOpen(false);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-md border p-1.5 text-left text-[11px] transition",
                    active
                      ? "border-primary ring-1 ring-primary"
                      : "border-border hover:bg-muted",
                  )}
                  title={label}
                >
                  <span
                    className={cn(
                      "inline-flex items-center justify-center w-9 h-6 rounded text-[10px] font-bold tabular-nums border",
                      p.swatchBg,
                      p.swatchText,
                    )}
                    aria-hidden="true"
                  >
                    12
                  </span>
                  <span className="truncate flex-1">{label}</span>
                </button>
              );
            })}
          </div>
          {extraSettings ? <><Separator className="my-2" />{extraSettings}</> : null}
        </PopoverContent>
      </Popover>

      <button
        type="button"
        className={displayClass}
        onClick={handleDisplayTap}
        title={t("personalOutlines.timer.toggleMode", {
          defaultValue: "Alternar contagem regressiva/crescente",
        })}
      >
        {display}
      </button>

      {endLabel && (
        <button
          type="button"
          onClick={() => { void activateTimerEnd(timer.isRunning, timer.start, timer.pause, () => appConfirm({
            title: t("personalOutlines.timer.pauseConfirmTitle"),
            description: t("personalOutlines.timer.pauseConfirmDesc"),
            confirmLabel: t("personalOutlines.timer.pause"),
            cancelLabel: t("common.cancel"),
            aboveFullscreen: true,
          })); }}
          className={cn(endLabelClass, "rounded focus-visible:outline focus-visible:outline-ring") }
          aria-label={t("personalOutlines.timer.endAt", { defaultValue: "Hora de término estimada" })}
        >
          {t("personalOutlines.timer.endShort", { defaultValue: "Término" })}: {endLabel}
        </button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={cn(iconBtnClass, hasOutlineControls ? "h-7 w-10 px-1" : "h-6 w-6")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggleControls}
        aria-expanded={controlLevel > 0}
        aria-controls={hasOutlineControls ? `${outlineControlsId} ${timerControlsId}` : timerControlsId}
        title={controlsLabel}
        aria-label={controlsLabel}
      >
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-transform",
            controlLevel === 0 && "-rotate-90",
            controlLevel === 2 && "rotate-180",
          )}
        />
        {hasOutlineControls && (
          <span
            className="inline-flex shrink-0 gap-0.5"
            aria-hidden="true"
            data-testid="timer-controls-level"
            data-level={controlLevel}
          >
            {[1, 2].map((level) => (
              <span
                key={level}
                className={cn(
                  "h-1 w-1 rounded-full border border-current",
                  controlLevel >= level ? "bg-current" : "bg-transparent opacity-40",
                )}
              />
            ))}
          </span>
        )}
      </Button>
      </div>

      {hasOutlineControls && (
        <div
          id={outlineControlsId}
          className={cn("w-full min-w-0 border-t border-border", controlLevel < 1 && "hidden")}
        >
          {outlineControls}
        </div>
      )}

      <div
        id={timerControlsId}
        className={cn(
          "flex items-center justify-center gap-1 shrink-0",
          isFullscreen && "w-full border-t border-border px-2 py-0.5",
          controlLevel !== 2 && "hidden",
        )}
      >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={iconBtnClass}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => timer.toggle()}
        title={
          timer.isRunning
            ? t("personalOutlines.timer.pause", { defaultValue: "Pausar" })
            : t("personalOutlines.timer.play", { defaultValue: "Iniciar" })
        }
        aria-label={
          timer.isRunning
            ? t("personalOutlines.timer.pause", { defaultValue: "Pausar" })
            : t("personalOutlines.timer.play", { defaultValue: "Iniciar" })
        }
      >
        {timer.isRunning ? (
          <Pause className={iconBtnSize} />
        ) : (
          <Play className={iconBtnSize} />
        )}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={iconBtnClass}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setResetOpen(true)}
        title={t("personalOutlines.timer.reset", { defaultValue: "Reiniciar" })}
        aria-label={t("personalOutlines.timer.reset", { defaultValue: "Reiniciar" })}
      >
        <RotateCcw className={iconBtnSize} />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={iconBtnClass}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => size.decrease()}
        disabled={!size.canDecrease}
        title={t("personalOutlines.timer.zoomOut", {
          defaultValue: "Diminuir tamanho",
        })}
        aria-label={t("personalOutlines.timer.zoomOut", {
          defaultValue: "Diminuir tamanho",
        })}
      >
        <ZoomOut className={iconBtnSize} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={iconBtnClass}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => size.increase()}
        disabled={!size.canIncrease}
        title={t("personalOutlines.timer.zoomIn", {
          defaultValue: "Aumentar tamanho",
        })}
        aria-label={t("personalOutlines.timer.zoomIn", {
          defaultValue: "Aumentar tamanho",
        })}
      >
        <ZoomIn className={iconBtnSize} />
      </Button>
      </div>

      {timer.staleSince !== null && (
        <div className="flex w-full flex-wrap items-center justify-center gap-1.5 text-xs" role="status">
          <span className="text-muted-foreground">
            {t("personalOutlines.timer.staleNotice", {
              time: new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hour12: false }).format(timer.staleSince),
              defaultValue: "Estava ligado desde {{time}} e foi pausado.",
            })}
          </span>
          <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => timer.start()}>
            {t("personalOutlines.timer.continue", { defaultValue: "Continuar" })}
          </Button>
          <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => timer.reset()}>
            {t("personalOutlines.timer.zero", { defaultValue: "Zerar" })}
          </Button>
        </div>
      )}

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="z-[150]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("personalOutlines.timer.resetConfirmTitle", {
                defaultValue: "Deseja reiniciar o cronômetro?",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("personalOutlines.timer.resetConfirmDesc", {
                defaultValue: "O tempo decorrido voltará a 00:00.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("common.cancel", { defaultValue: "Cancelar" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                timer.reset();
                setResetOpen(false);
              }}
            >
              {t("personalOutlines.timer.resetConfirm", {
                defaultValue: "Confirmar",
              })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={warnMilestone !== null}
        onOpenChange={(open) => {
          if (!open) setWarnMilestone(null);
        }}
      >
        <AlertDialogContent className="z-[160] border-destructive bg-destructive text-destructive-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive-foreground">
              <AlertTriangle className="h-5 w-5" />
              {warnTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-destructive-foreground/90">
              {warnDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setWarnMilestone(null)}
              className="bg-background text-foreground hover:bg-background/90"
            >
              {t("common.ok", { defaultValue: "OK" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
