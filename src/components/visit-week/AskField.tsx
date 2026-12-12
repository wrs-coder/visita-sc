// Mostra um campo só quando o superintendente pediu aos anciãos.
// O superintendente vê sempre, com o selo "Oculto para os anciãos".
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EyeOff } from "lucide-react";
import { useVisitAccess } from "@/hooks/use-visit-access";
import { EldersSubtitle } from "@/components/templates/TemplateChrome";
import { fieldRequested, type FeatureKey, type RequestPart, type RequestedMap } from "@/lib/visit-features";

type Ask = {
  on: (k: FeatureKey) => boolean;
  asks: (part: RequestPart, field: string) => boolean;
  hidden: (part: RequestPart, field: string) => boolean;
  /** Preenchidos/total entre os campos pedidos aos anciãos. */
  count: (part: RequestPart, values: Record<string, string | null | undefined>) => { filled: number; total: number };
};

const OPEN: Ask = {
  on: () => true,
  asks: () => true,
  hidden: () => false,
  count: (_p, values) => {
    const v = Object.values(values);
    return { filled: v.filter((x) => (x ?? "").trim()).length, total: v.length };
  },
};

const Ctx = createContext<Ask>(OPEN);

export function countAsked(requested: RequestedMap, part: RequestPart, values: Record<string, string | null | undefined>) {
  let filled = 0, total = 0;
  for (const [f, v] of Object.entries(values)) {
    if (!fieldRequested(requested, part, f, false)) continue;
    total++;
    if ((v ?? "").trim()) filled++;
  }
  return { filled, total };
}

export function VisitAccessProvider({ visitId, children }: { visitId: string | null | undefined; children: ReactNode }) {
  const { on, asks, hidden, requested } = useVisitAccess(visitId);
  const value = useMemo<Ask>(() => ({ on, asks, hidden, count: (part, values) => countAsked(requested, part, values) }), [on, asks, hidden, requested]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAsk(): Ask { return useContext(Ctx); }

export function HiddenFromEldersBadge() {
  const { t } = useTranslation();
  return (
    <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground">
      <EyeOff className="h-3 w-3" aria-hidden />{t("visitFeatures.hiddenFromElders")}
    </p>
  );
}

export function AskField({ part, field, className, children }: { part: RequestPart; field: string; className?: string; children: ReactNode }) {
  const a = useAsk();
  if (!a.asks(part, field)) return null;
  return (
    <div className={className}>
      {children}
      {a.hidden(part, field) ? <HiddenFromEldersBadge /> : null}
    </div>
  );
}

/** Linha "A ser preenchido pelos Anciãos" contando só os campos pedidos. */
export function AskedSubtitle({ part, values, plusFilled = 0, plusTotal = 0, className }: {
  part: RequestPart; values: Record<string, string | null | undefined>; plusFilled?: number; plusTotal?: number; className?: string;
}) {
  const c = useAsk().count(part, values);
  return <EldersSubtitle className={className} filled={c.filled + plusFilled} total={c.total + plusTotal} />;
}
