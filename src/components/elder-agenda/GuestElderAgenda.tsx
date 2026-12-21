// Pauta no acesso "Corpo de anciãos" (sem cadastro): edita só o que o SC liberou; sem internet usa a cópia do aparelho.
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { guestGetAgendaAttachmentUrl, guestGetElderAgenda } from "@/lib/elder-agenda.functions";
import { listActions, runOrQueue, subscribeActions } from "@/lib/action-queue";
import { agendaScope } from "@/lib/visit-week-pending";
import { cloudIsDownNow } from "@/lib/cloud-probe";
import { withPendingAgenda } from "./use-elder-agenda";
import { clearAgendaCache, readAgendaCache, writeAgendaCache } from "@/lib/elder-agenda/agenda-cache";
import { authorSecret } from "./agenda-author";
import { guestDeviceKey } from "@/lib/guest-access";
import { ElderAgendaView, type AgendaData, type AgendaSaver } from "./ElderAgendaView";

export function GuestElderAgenda({ inviteCode }: { inviteCode: string }) {
  const fnGet = useServerFn(guestGetElderAgenda);
  const fnUrl = useServerFn(guestGetAgendaAttachmentUrl);
  const [data, setData] = useState<AgendaData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const scope = `code.${inviteCode}`;
  const load = useCallback(async () => {
    setError(null);
    const q = agendaScope(scope);
    // Cópia primeiro: a pauta guardada aparece na hora; a nuvem atualiza por trás.
    const first = readAgendaCache(scope);
    if (first) setData((d) => d ?? withPendingAgenda({ ...first, fromDevice: true }, q));
    const useCopy = () => {
      const c = readAgendaCache(scope);
      if (c) setData(withPendingAgenda({ ...c, fromDevice: true }, q)); else setError("Sem conexão. A pauta ainda não foi guardada neste aparelho.");
    };
    try {
      const deviceKey = guestDeviceKey(inviteCode);
      const r = await fnGet({ data: { inviteCode, ...(deviceKey ? { deviceKey } : {}) } });
      if (r.ok) { setData(withPendingAgenda(r, q)); writeAgendaCache(scope, r); setLoadedAt(Date.now()); }
      else if (await cloudIsDownNow()) useCopy();
      else { clearAgendaCache(scope); setData(null); setError(r.error); }
    } catch { useCopy(); }
  }, [fnGet, inviteCode, scope]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const q = agendaScope(scope);
    let had = listActions(q).length;
    return subscribeActions(() => {
      const now = listActions(q).length;
      if (had > 0 && now === 0) void load();
      had = now;
    });
  }, [scope, load]);
  const save: AgendaSaver = async (payload) => {
    const q = agendaScope(scope);
    const secret = authorSecret();
    const r = await runOrQueue(
      "agenda.guestSave",
      { inviteCode, payload: payload as unknown as Record<string, unknown>, ...(secret ? { authorSecret: secret } : {}) },
      { area: "agenda", scope: q, coalesceKey: `${q}:save`, queuedResult: { ok: true as boolean, error: undefined as string | undefined } },
    );
    if (r.ok) { setData((d) => { if (!d) return d; const next = { ...d, payload, pendingSave: !!r.queued }; writeAgendaCache(scope, next); return next; }); if (!r.queued) void load(); }
    return r.ok ? { ok: true, queued: !!r.queued } : { ok: false, error: r.error ?? "Não foi possível salvar." };
  };
  if (error) return <div className="text-center py-8 space-y-3"><p className="text-sm text-muted-foreground">{error}</p><Button variant="outline" onClick={() => void load()}>Tentar de novo</Button></div>;
  if (!data) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  const attachmentApi = { urlFor: async (path: string) => { const deviceKey = guestDeviceKey(inviteCode); const r = await fnUrl({ data: { inviteCode, path, ...(deviceKey ? { deviceKey } : {}) } }); return r.ok ? r.url : null; } };
  return <ElderAgendaView key={data.visitId} data={{ ...data, attachmentApi, loadedAt }} save={save} onRefresh={load} />;
}
