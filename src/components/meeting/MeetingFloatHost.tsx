// Dono da tela "Reuniões" e da boia do tempo, montado uma vez na moldura do app (_app.tsx):
// por isso a boia continua em qualquer tela. Também faz a limpeza de terça-feira e liga o
// envio das reuniões para a nuvem. Carrega as telas só quando são abertas.
import { lazy, Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  activeMeetingId, closeMeetings, getMeetingFloat, getMeetingFloatServer, hideMeetingFloat, hydrateMeetingFloat, minimizeMeeting, restoreMeeting, subscribeMeetingFloat,
} from "@/lib/meeting/meeting-float";
import { loadPrograms, purgeExpired, timerId, toTimerParts } from "@/lib/meeting/meeting-store";
import { MEETING_SYNC_EVENT, startMeetingAutoSync } from "@/lib/meeting/meeting-sync";
import { applyVisitWeek } from "@/lib/meeting/visit-week-meeting";
import { useVisitWeekInfo } from "./use-visit-week-info";

const MeetingHub = lazy(() => import("./MeetingHub"));
const MeetingFloatingTimer = lazy(() => import("./MeetingFloatingTimer"));

export default function MeetingFloatHost({ userId }: { userId: string }) {
  const st = useSyncExternalStore(subscribeMeetingFloat, getMeetingFloat, getMeetingFloatServer);
  useEffect(() => {
    hydrateMeetingFloat();
    purgeExpired(userId, undefined, activeMeetingId());
    return startMeetingAutoSync(userId);
  }, [userId]);
  return (
    <>
      {st.open && (
        <Suspense fallback={null}>
          <MeetingHub userId={userId} initialOpenId={st.open.progId} initialTiming={st.open.timing} onClose={closeMeetings} onMinimize={(id) => minimizeMeeting(id)} />
        </Suspense>
      )}
      {st.minimized && !st.open && <MinimizedFloat userId={userId} progId={st.minimized} />}
    </>
  );
}

function MinimizedFloat({ userId, progId }: { userId: string; progId: string }) {
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const on = () => setRev((n) => n + 1);
    window.addEventListener(MEETING_SYNC_EVENT, on);
    return () => window.removeEventListener(MEETING_SYNC_EVENT, on);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const prog = useMemo(() => loadPrograms(userId).find((p) => p.id === progId) ?? null, [userId, progId, rev]);
  const info = useVisitWeekInfo(userId, prog?.date ?? null);
  const parts = useMemo(() => (prog ? toTimerParts(applyVisitWeek(prog, info).program) : []), [prog, info]);
  useEffect(() => { if (!prog) hideMeetingFloat(); }, [prog]);
  if (!prog) return null;
  return (
    <Suspense fallback={null}>
      <MeetingFloatingTimer timerKey={timerId(prog)} parts={parts} onOpen={restoreMeeting} onHide={hideMeetingFloat} />
    </Suspense>
  );
}
