// Aba "Pauta" do Resumo da Semana: o superintendente vê a pauta exatamente como
// os anciãos recebem (última versão enviada, sem cartões só dele). Somente leitura.
import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { CalendarClock, ChevronRight, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAgendaAttachmentUrl, scPreviewElderAgenda } from "@/lib/elder-agenda.functions";
import { readAgendaCache, writeAgendaCache } from "@/lib/elder-agenda/agenda-cache";
import { withNetworkWindow } from "@/lib/net-policy";
import { ElderAgendaView, type AgendaData, type AgendaSaver } from "./ElderAgendaView";

const noSave: AgendaSaver = async () => ({ ok: false, error: "Somente leitura." });

export default function ScElderAgendaPreview({ visitId }: { visitId: string }) {
  const { t } = useTranslation();
  const fnGet = useServerFn(scPreviewElderAgenda);
  const fnUrl = useServerFn(getAgendaAttachmentUrl);
  const scope = `preview.${visitId}`;
  const [data, setData] = useState<AgendaData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    // Cópia primeiro: aparece na hora; a nuvem atualiza por trás.
    const first = readAgendaCache(scope);
    if (first) setData((d) => d ?? { ...first, fromDevice: true });
    const useCopy = () => {
      const c = readAgendaCache(scope);
      if (c) setData({ ...c, fromDevice: true }); else setError(t("guest.agendaPreview.noCopy"));
    };
    try {
      const r = await withNetworkWindow(() => fnGet({ data: { visitId } }));
      if (r.ok) { setData(r); writeAgendaCache(scope, r); setLoadedAt(Date.now()); }
      else if (first) useCopy();
      else setError(r.error);
    } catch (err) {
      console.error("[agenda-preview] Erro ao carregar a prévia:", err);
      useCopy();
    }
  }, [fnGet, visitId, scope, t]);
  useEffect(() => { void load(); }, [load]);

  const editLink = (
    <Link to="/pauta-ancioes" className="inline-flex shrink-0 items-center text-xs font-medium text-primary hover:underline">
      {t("guest.agendaPreview.edit")}<ChevronRight className="h-3 w-3" aria-hidden />
    </Link>
  );

  if (error) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={() => void load()}>{t("guest.agendaPreview.retry")}</Button>
      </div>
    );
  }
  if (!data) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  if (data.notPublished) {
    return (
      <Card><CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <CalendarClock className="h-8 w-8 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">{t("guest.agendaPreview.notSent")}</p>
        <Button asChild variant="outline" size="sm"><Link to="/pauta-ancioes">{t("guest.agendaPreview.open")}</Link></Button>
      </CardContent></Card>
    );
  }

  const attachmentApi = {
    urlFor: async (path: string) => { const r = await withNetworkWindow(() => fnUrl({ data: { visitId, path } })); return r.ok ? r.url : null; },
  };
  return (
    <div className="space-y-3">
      <div role="note" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        <Eye className="h-4 w-4 shrink-0" aria-hidden />
        <span className="min-w-0">{t("guest.agendaPreview.banner")}</span>
        {editLink}
      </div>
      <ElderAgendaView key={data.visitId} data={{ ...data, preview: true, attachmentApi, loadedAt }} save={noSave} onRefresh={load} />
    </div>
  );
}
