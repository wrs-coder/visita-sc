// Faixa fina "Nuvem indisponível": aparece quando o servidor responde com
// erro ou não responde. Nunca bloqueia a tela; some sozinha quando a nuvem
// volta. Também mostra o aviso "Precisa da nuvem" para ações que só
// funcionam com o servidor no ar.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, CloudOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NEEDS_CLOUD_EVENT, isCloudDown, probeCloud, subscribeCloudStatus } from "@/lib/cloud-status";
import { flushQueue, queueSize, subscribe as subscribeQueue } from "@/lib/offline-queue";
import { rawFetch } from "@/lib/connection-mode";
import { flushActions, type ActionArea } from "@/lib/action-queue";
import { useActionQueueState } from "@/hooks/use-action-queue";

export function CloudStatusBanner() {
  const { t } = useTranslation();
  const [down, setDown] = useState(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const [trying, setTrying] = useState(false);
  const actions = useActionQueueState();

  useEffect(() => {
    setDown(isCloudDown());
    setPending(queueSize());
    const offStatus = subscribeCloudStatus((d) => {
      setDown(d);
      if (!d) {
        setOpen(false);
        void flushQueue().catch(() => undefined);
        void flushActions(true).catch(() => undefined);
      }
    });
    const offQueue = subscribeQueue((n) => setPending(n));
    let lastWarn = 0;
    const onNeedsCloud = () => {
      const now = Date.now();
      if (now - lastWarn < 4000) return;
      lastWarn = now;
      toast.warning(t("cloudStatus.needsCloudTitle"), { description: t("cloudStatus.needsCloudDesc") });
    };
    window.addEventListener(NEEDS_CLOUD_EVENT, onNeedsCloud);
    return () => {
      offStatus();
      offQueue();
      window.removeEventListener(NEEDS_CLOUD_EVENT, onNeedsCloud);
    };
  }, [t]);

  if (!down) return null;

  const retry = async () => {
    const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
    if (!base || !key) return;
    setTrying(true);
    try {
      const stillDown = await probeCloud((u, i) => rawFetch(u, i), base, key);
      if (stillDown) toast.message(t("cloudStatus.stillDown"));
    } finally {
      setTrying(false);
    }
  };

  return (
    <div role="status" className="border-b bg-muted text-foreground safe-x">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-1.5 text-left"
      >
        <CloudOff className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{t("cloudStatus.title")}</span>
          <span className="block truncate text-xs text-muted-foreground">{t("cloudStatus.subtitle")}</span>
        </span>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />}
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3 text-sm">
          <p className="text-muted-foreground">
            {pending + actions.total > 0 ? t("cloudStatus.pending", { count: pending + actions.total }) : t("cloudStatus.nothingPending")}
          </p>
          {actions.total > 0 && (
            <ul className="list-disc pl-5 text-muted-foreground">
              {(Object.keys(actions.counts) as ActionArea[]).filter((a) => actions.counts[a] > 0).map((a) => (
                <li key={a}>{t(`actionQueue.area.${a}`)} ({actions.counts[a]})</li>
              ))}
            </ul>
          )}
          <Button size="sm" variant="outline" onClick={() => void retry()} disabled={trying}>
            {trying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("cloudStatus.retry")}
          </Button>
        </div>
      )}
    </div>
  );
}
