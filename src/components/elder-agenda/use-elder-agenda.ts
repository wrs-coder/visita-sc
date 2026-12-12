import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAgendaAttachmentUrl, getElderAgenda, scAttachmentUploadUrl, scDeleteAttachment } from "@/lib/elder-agenda.functions";
import { supabase } from "@/integrations/supabase/client";
import { cloudAttachmentCount, responseIds } from "@/lib/elder-agenda/agenda";
import type { AgendaAttachmentApi } from "./AgendaAttachments";
import { authorSecret } from "./agenda-author";
import { withNetworkWindow } from "@/lib/net-policy";
import { clearAgendaCache, readAgendaCache, writeAgendaCache } from "@/lib/elder-agenda/agenda-cache";
import type { AgendaData, AgendaPublisher, AgendaSaver } from "./ElderAgendaView";
import { normalizeAgenda, type AgendaPayload } from "@/lib/elder-agenda/agenda";
import { listActions, runOrQueue, subscribeActions } from "@/lib/action-queue";
import { agendaScope, pendingAgendaPayload } from "@/lib/visit-week-pending";
import { cloudIsDownNow } from "@/lib/cloud-probe";

/** Aplica sobre a pauta carregada a versão ainda guardada na fila do aparelho. */
export function withPendingAgenda<T extends { payload: AgendaPayload }>(d: T, queueScope: string): T & { pendingSave: boolean } {
  const actions = listActions(queueScope);
  const p = pendingAgendaPayload(actions);
  return p ? { ...d, payload: normalizeAgenda(p as unknown as AgendaPayload), pendingSave: true } : { ...d, pendingSave: actions.length > 0 };
}

/** Carrega a pauta da visita da nuvem; sem internet, usa a cópia guardada no aparelho (somente leitura). */
export function useElderAgenda(visitId: string | null | undefined) {
  const fnGet = useServerFn(getElderAgenda);
  const fnUrl = useServerFn(getAgendaAttachmentUrl);
  const fnUp = useServerFn(scAttachmentUploadUrl);
  const fnDel = useServerFn(scDeleteAttachment);
  const [raw, setData] = useState<AgendaData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);

  const reload = useCallback(async () => {
    if (!visitId) return;
    setLoading(true); setError(null);
    const scope = `visit.${visitId}`;
    const q = agendaScope(scope);
    // Cópia primeiro: a pauta guardada aparece na hora; a nuvem atualiza por trás.
    const first = readAgendaCache(scope);
    if (first) setData((d) => d ?? withPendingAgenda({ ...first, fromDevice: true }, q));
    const useCopy = () => {
      const c = readAgendaCache(scope);
      if (c) setData(withPendingAgenda({ ...c, fromDevice: true }, q));
      else setError("Sem conexão. A pauta ainda não foi guardada neste aparelho.");
    };
    try {
      const r = await withNetworkWindow(() => fnGet({ data: { visitId } }));
      if (r.ok) { setData(withPendingAgenda(r, q)); writeAgendaCache(scope, r); setLoadedAt(Date.now()); }
      // Servidor parado também responde "sem pauta": só é verdade com a nuvem no ar.
      else if (await cloudIsDownNow()) useCopy();
      // Resposta do servidor sem pauta (visita finalizada ou sem acesso): a cópia do aparelho também sai.
      else { clearAgendaCache(scope); setData(null); setError(r.error); }
    } catch {
      useCopy();
    } finally { setLoading(false); }
  }, [visitId, fnGet]);

  useEffect(() => { void reload(); }, [reload]);

  // A fila subiu: tira a marca "guardado neste aparelho" e relê a versão da nuvem.
  useEffect(() => {
    if (!visitId) return;
    const q = agendaScope(`visit.${visitId}`);
    let had = listActions(q).length;
    return subscribeActions(() => {
      const now = listActions(q).length;
      if (had > 0 && now === 0) void reload();
      else if (now > 0) setData((d) => (d ? { ...d, pendingSave: true } : d));
      had = now;
    });
  }, [visitId, reload]);

  const save: AgendaSaver = useCallback(async (payload) => {
    if (!visitId) return { ok: false, error: "Sem visita." };
    // Respostas que esta tela já conhece: as que chegaram depois não são apagadas ao salvar.
    const knownResponseIds = [...new Set([...(raw ? responseIds(raw.payload) : []), ...responseIds(payload)])];
    const q = agendaScope(`visit.${visitId}`);
    // Um "enviar aos anciãos" já na fila fecha a versão anterior: o novo salvamento vai depois dele.
    const sends = listActions(q).filter((a) => a.action === "agenda.publish").length;
    const secret = authorSecret();
    const r = await withNetworkWindow(() => runOrQueue(
      "agenda.save",
      { visitId, payload: payload as unknown as Record<string, unknown>, ...(secret ? { authorSecret: secret } : {}), knownResponseIds },
      { area: "agenda", scope: q, coalesceKey: `${q}:save:${sends}`, queuedResult: { ok: true as boolean, error: undefined as string | undefined } },
    ));
    if (r.ok) setData((d) => { if (!d) return d; const next = { ...d, payload, pendingSave: !!r.queued || d.pendingSave }; writeAgendaCache(`visit.${visitId}`, next); return next; });
    if (r.ok && !r.queued) void reload(); // o que aparece = o que ficou salvo (inclui o que outros mandaram)
    return r.ok ? { ok: true, queued: !!r.queued } : { ok: false, error: r.error ?? "Não foi possível salvar." };
  }, [visitId, raw, reload]);

  const publish: AgendaPublisher = useCallback(async () => {
    if (!visitId) return { ok: false, error: "Sem visita." };
    const r = await withNetworkWindow(() => runOrQueue(
      "agenda.publish", { visitId },
      { area: "agenda", scope: agendaScope(`visit.${visitId}`), queuedResult: { ok: true as boolean, error: undefined as string | undefined } },
    ));
    if (r.ok && !r.queued) await reload();
    return r.ok ? { ok: true, queued: !!r.queued } : { ok: false, error: r.error ?? "Não foi possível enviar." };
  }, [visitId, reload]);

  const attachmentApi = useMemo<AgendaAttachmentApi | undefined>(() => {
    if (!visitId) return undefined;
    return {
      urlFor: async (path) => { const r = await withNetworkWindow(() => fnUrl({ data: { visitId, path } })); return r.ok ? r.url : null; },
      upload: async (blob, ext) => {
        const r = await withNetworkWindow(() => fnUp({ data: { visitId, ext, size: blob.size, currentCount: raw ? cloudAttachmentCount(raw.payload) : 0 } }));
        if (!r.ok) return { error: r.error };
        const { error: e } = await supabase.storage.from("elder-agenda-files").uploadToSignedUrl(r.path, r.token, blob, { contentType: ext === "pdf" ? "application/pdf" : "image/jpeg" });
        return e ? { error: "Não foi possível enviar." } : { path: r.path };
      },
      remove: async (path) => { await withNetworkWindow(() => fnDel({ data: { visitId, path } })); },
    };
  }, [visitId, fnUrl, fnUp, fnDel, raw]);
  const data = useMemo(() => (raw ? { ...raw, attachmentApi, loadedAt } : null), [raw, attachmentApi, loadedAt]);

  return { data, error, loading, reload, save, publish };
}
