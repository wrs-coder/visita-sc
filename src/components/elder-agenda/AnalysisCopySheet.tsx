import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MAX_CARDS, type AgendaBlock } from "@/lib/elder-agenda/agenda";

export function AnalysisCopySheet({ title, sourceId, blocks, numbers, onCopy, onClose }: {
  title: string; sourceId: string; blocks: AgendaBlock[]; /** Same topic numbers the agenda shows. */ numbers: Map<string, number>; onCopy: (targetId: string) => Promise<boolean>; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const targets = blocks.filter(b => b.id !== sourceId);
  return <Sheet open onOpenChange={v => { if (!v && !busy) onClose(); }}>
    <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-8 md:mx-auto md:max-w-xl">
      <SheetHeader><SheetTitle>{t("agendaAnalysis.copy.title")}</SheetTitle><SheetDescription>{title} · {t("agendaAnalysis.copy.choose")}</SheetDescription></SheetHeader>
      <div className="my-4 divide-y rounded-2xl border">
        {targets.map(b => {
          const full = b.cards.length >= MAX_CARDS;
          return <button key={b.id} type="button" disabled={busy || full} onClick={async () => {
            if (busy) return;
            setBusy(true);
            try { if (await onCopy(b.id)) onClose(); } finally { setBusy(false); }
          }} aria-label={t("agendaAnalysis.copy.to", { title: b.title })}
            className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left disabled:opacity-50">
            <span className="min-w-0"><span className="block break-words text-sm font-medium">{numbers.has(b.id) ? `${numbers.get(b.id)}. ` : ""}{b.title}</span>
              <span className="block text-xs text-muted-foreground">{full ? t("agendaAnalysis.copy.full", { max: MAX_CARDS }) : t("agendaAnalysis.copy.count", { count: b.cards.length, max: MAX_CARDS })}</span></span>
            <ChevronRight className="size-4 shrink-0" aria-hidden />
          </button>;
        })}
      </div>
      {!targets.length ? <p className="mb-4 text-sm text-muted-foreground">{t("agendaAnalysis.copy.noTargets")}</p> : null}
      <Button variant="outline" className="w-full" disabled={busy} onClick={onClose}>{t("common.cancel")}</Button>
    </SheetContent>
  </Sheet>;
}