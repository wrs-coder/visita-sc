// Parte invisível do relógio da Pauta, montada uma vez por tela: envia o relógio do superintendente
// aos anciãos (ou recebe, no aparelho do ancião), mantém a tela acesa enquanto conta e toca o
// aviso de fim do tópico. Nada é gravado no banco.
import { useEffect, useMemo, useRef } from "react";
import { CLOCK_EVENT, readClock, setFollow, useAgendaTopicClock } from "@/lib/elder-agenda/topic-clock";
import { playTopicEnd, useClockPrefs } from "@/lib/elder-agenda/topic-clock-prefs";
import { buildSnap, canUseNetwork, followFromSnap, openClockReceiver, openClockSender, type ClockLink } from "@/lib/elder-agenda/topic-clock-sync";
import { acquireScreenWakeLock, releaseScreenWakeLock } from "@/lib/wake-lock";
import type { NumberedBlock } from "@/lib/elder-agenda/agenda";
import { toPlans } from "./AgendaTopicPill";

export function AgendaClockHost({ visitId, list, role }: { visitId: string; list: NumberedBlock[]; /** "off" = prévia: sem envio nem recebimento. */ role: "sender" | "receiver" | "off" }) {
  const [prefs] = useClockPrefs();
  const plans = useMemo(() => toPlans(list), [list]);
  const plansRef = useRef(plans); plansRef.current = plans;
  const c = useAgendaTopicClock(visitId, plans);

  // Envio (superintendente) ou recebimento (anciãos); reabre quando a internet volta.
  const sending = role === "sender" && prefs.send;
  useEffect(() => {
    if (role === "off" || (role === "sender" && !sending)) return;
    let link: ClockLink | null = null; let dead = false;
    const open = async () => {
      if (link || dead || !canUseNetwork()) return;
      try {
        const l = role === "sender"
          ? await openClockSender(visitId, () => buildSnap(readClock(visitId), plansRef.current, Date.now()))
          : await openClockReceiver(visitId, (s) => setFollow(visitId, followFromSnap(s, Date.now())));
        if (dead) l.close(); else link = l;
      } catch (e) { console.warn("[Pauta] relógio ao vivo indisponível", e); }
    };
    const close = () => { link?.close(); link = null; };
    const push = () => link?.push();
    void open();
    const onOnline = () => void open();
    window.addEventListener("online", onOnline); window.addEventListener("offline", close);
    if (role === "sender") window.addEventListener(CLOCK_EVENT, push);
    return () => { dead = true; close(); window.removeEventListener("online", onOnline); window.removeEventListener("offline", close); window.removeEventListener(CLOCK_EVENT, push); };
  }, [visitId, role, sending]);

  // Tela acesa enquanto o relógio conta.
  const awake = prefs.awake && c.running;
  useEffect(() => {
    if (!awake) return;
    void acquireScreenWakeLock();
    return () => { void releaseScreenWakeLock(); };
  }, [awake]);

  // Fim do tempo do tópico: um aviso por tópico, só na passagem pelo limite.
  const used = c.used(c.index); const plan = (c.plans[c.index]?.minutes ?? 0) * 60;
  const last = useRef<{ key: string; used: number }>({ key: "", used: 0 });
  useEffect(() => {
    const key = `${visitId}:${c.plans[c.index]?.id ?? ""}`;
    const prev = last.current; last.current = { key, used };
    if (prefs.sound && c.running && plan > 0 && prev.key === key && prev.used < plan && used >= plan && used - prev.used < 5) playTopicEnd();
  }, [used, plan, c.running, c.index, c.plans, prefs.sound, visitId]);
  return null;
}
