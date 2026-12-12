// Coração do "Apoie o desenvolvedor": pisca a cada 1 segundo. A cada 30 dias,
// por 2 dias, fica maior, alterna azul e vermelho e na terceira piscada mostra
// uma mãozinha — até a pessoa tocar. A animação é só CSS (src/styles.css) e
// respeita "reduzir animações" do aparelho.
import { useEffect, useState } from "react";
import { Hand, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { SUPPORT_NUDGE_EVENT, supportNudgeActive, supportPulseActive } from "@/lib/support-nudge";

export function useSupportNudge(): boolean {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () => setActive(supportNudgeActive());
    sync();
    const visible = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener(SUPPORT_NUDGE_EVENT, sync);
    document.addEventListener("visibilitychange", visible);
    return () => { window.removeEventListener(SUPPORT_NUDGE_EVENT, sync); document.removeEventListener("visibilitychange", visible); };
  }, []);
  return active;
}

export function SupportHeart({ className }: { className?: string }) {
  const nudge = useSupportNudge();
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    const sync = () => setPulse(supportPulseActive());
    const visible = () => { if (document.visibilityState === "visible") sync(); };
    sync();
    window.addEventListener(SUPPORT_NUDGE_EVENT, sync);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener(SUPPORT_NUDGE_EVENT, sync);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  return (
    <span className={cn("support-heart h-4 w-4", className)} data-nudge={nudge ? "1" : "0"} data-pulse={pulse ? "1" : "0"} aria-hidden="true">
      <Heart className="support-heart-icon h-full w-full" fill="currentColor" />
      <Hand className="support-heart-hand h-full w-full" />
    </span>
  );
}
