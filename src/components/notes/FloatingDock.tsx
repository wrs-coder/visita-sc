/**
 * Boia flutuante genérica (estilo One UI): fica parada ao rolar, arrasta e
 * se prende à borda mais próxima; a posição fica salva neste aparelho.
 *
 * - mode "grip": arrasta só pela alça ⋮ (o conteúdo continua clicável).
 * - mode "whole": a boia toda arrasta; um toque sem arrastar chama onTap.
 * - mode "free": a boia toda arrasta e fica onde for solta (não gruda na borda);
 *   os botões de dentro continuam clicáveis (o arrasto só começa depois de 8 px).
 *
 * Portal: vai para o diálogo mais próximo (Radix bloqueia cliques fora dele)
 * ou para o body (listas com content-visibility prendem position:fixed).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GripVertical, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { clampFree, FLOAT_MARGIN, freeFromSide, loadFloatPos, loadFreePos, saveFloatPos, saveFreePos, snapFloat, type FloatPos, type FreePos } from "@/lib/timer-float-prefs";

export function FloatingDock({
  storageKey, defaultPos, topReserved = 96, mode = "grip", onTap, onClose, gripLabel, closeLabel, className, children, hidden,
}: {
  storageKey?: string;
  defaultPos: FloatPos;
  topReserved?: number;
  mode?: "grip" | "whole" | "free";
  onTap?: () => void;
  onClose?: () => void;
  gripLabel?: string;
  closeLabel?: string;
  className?: string;
  children: ReactNode;
  hidden?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLSpanElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<FloatPos>(() => loadFloatPos(storageKey) ?? defaultPos);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null);
  const free = mode === "free";
  const [freePos, setFreePos] = useState<FreePos | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const dlg = sentinel.current?.closest<HTMLElement>('[role="dialog"]');
    setTarget(dlg ?? document.body);
  }, []);

  // Mantém dentro da tela (rotação, teclado, posição salva antiga).
  useEffect(() => {
    if (!target) return;
    const fix = () => {
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect();
      if (free) {
        setFreePos((p) => {
          const base = p ?? (storageKey ? loadFreePos(storageKey) : null) ?? freeFromSide((storageKey ? loadFloatPos(storageKey) : null) ?? defaultPos, r.width, window.innerWidth);
          const n = clampFree(base.x, base.y, r.width, r.height, window.innerWidth, window.innerHeight, topReserved);
          return p && p.x === n.x && p.y === n.y ? p : n;
        });
        return;
      }
      setPos((p) => snapFloat(p.side === "left" ? 0 : window.innerWidth, p.y, r.width, r.height, window.innerWidth, window.innerHeight, topReserved));
    };
    fix();
    window.addEventListener("resize", fix);
    // O conteúdo pode mudar de tamanho (A− / A+): reencaixa na tela.
    let raf = 0;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fix); };
    const ro = typeof ResizeObserver !== "undefined" && free && ref.current ? new ResizeObserver(later) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => { window.removeEventListener("resize", fix); ro?.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, topReserved, free, hidden]);

  const onDown = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    start.current = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    if (!free) { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); return; }
    // Boia solta: segue o dedo pela janela (sem capturar o ponteiro), para os botões de dentro
    // continuarem recebendo o toque e um arrasto rápido não "escapar" da boia.
    const move = (ev: PointerEvent) => {
      const s = start.current; if (!s) return;
      if (!s.moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 8) return;
      s.moved = true; dragged.current = true;
      setDrag({ x: ev.clientX - s.dx, y: ev.clientY - s.dy });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      const s = start.current; start.current = null;
      const node = ref.current;
      if (!s || !s.moved || !node) { setDrag(null); return; }
      const b = node.getBoundingClientRect();
      const n = clampFree(ev.clientX - s.dx, ev.clientY - s.dy, b.width, b.height, window.innerWidth, window.innerHeight, topReserved);
      setFreePos(n); if (storageKey) saveFreePos(n, storageKey); setDrag(null);
      window.setTimeout(() => { dragged.current = false; }, 0);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = start.current; if (!s) return;
    if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
    s.moved = true;
    setDrag({ x: e.clientX - s.dx, y: e.clientY - s.dy });
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current; start.current = null;
    const el = ref.current;
    if (!s || !s.moved || !el) { setDrag(null); if (s && !s.moved && mode === "whole") onTap?.(); return; }
    const r = el.getBoundingClientRect();
    const next = snapFloat(e.clientX - s.dx, e.clientY - s.dy, r.width, r.height, window.innerWidth, window.innerHeight, topReserved);
    setPos(next); if (storageKey) saveFloatPos(next, storageKey); setDrag(null);
  };

  const style: React.CSSProperties = drag
    ? { left: drag.x, top: drag.y }
    : free
      ? (freePos ? { left: freePos.x, top: freePos.y } : { top: defaultPos.y, [defaultPos.side]: FLOAT_MARGIN, visibility: "hidden" })
      : {
        top: pos.y,
        [pos.side]: `calc(${FLOAT_MARGIN}px + env(safe-area-inset-${pos.side}, 0px))`,
        transition: "top 180ms ease, left 180ms ease, right 180ms ease",
      };
  const handlers = { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp };

  return (
    <>
      <span ref={sentinel} hidden aria-hidden />
      {target && !hidden && createPortal(
        <div
          ref={ref}
          style={style}
          className={cn("fixed z-[110] max-w-[calc(100vw-1rem)]", (mode === "whole" || free) && "touch-none select-none", free && "cursor-grab active:cursor-grabbing", className)}
          {...(mode === "whole" ? handlers : free ? { onPointerDown: onDown } : {})}
          {...(free ? { onClickCapture: (e: React.MouseEvent) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); } } } : {})}
        >
          {mode === "grip" ? (
            <div className="flex items-center gap-0.5 rounded-2xl border bg-background/95 p-1 shadow-lg backdrop-blur">
              <button
                type="button"
                aria-label={gripLabel}
                title={gripLabel}
                className="flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground active:cursor-grabbing"
                {...handlers}
              >
                <GripVertical className="h-4 w-4" />
              </button>
              {children}
              {onClose && (
                <button
                  type="button"
                  aria-label={closeLabel}
                  title={closeLabel}
                  onClick={onClose}
                  className="flex h-9 w-6 shrink-0 items-center justify-center rounded-lg text-muted-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : children}
        </div>,
        target,
      )}
    </>
  );
}
