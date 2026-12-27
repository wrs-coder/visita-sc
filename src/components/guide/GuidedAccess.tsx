// Acesso guiado do primeiro acesso da comissão de serviço: cartão fixo no rodapé (não trava a
// tela, para o usuário poder digitar nos campos destacados). Estado só no aparelho (first-run.ts).
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { GUIDE_EVENT, guideStep, type GuideStep } from "@/lib/first-run";

/** Passo atual do acesso guiado (null = não está em andamento). Lido só depois de montar. */
export function useGuideStep(): GuideStep | null {
  const [step, setStep] = useState<GuideStep | null>(null);
  useEffect(() => {
    const read = () => setStep(guideStep());
    read();
    window.addEventListener(GUIDE_EVENT, read);
    return () => window.removeEventListener(GUIDE_EVENT, read);
  }, []);
  return step;
}

/** Destaque do campo que o passo está explicando. */
export const GUIDE_RING = "ring-2 ring-primary ring-offset-2 ring-offset-background";

export function GuideCard({ n, title, children, onSkip, onBack, onNext, nextLabel, busy }: {
  n: GuideStep; title: string; children: ReactNode;
  onSkip: () => void; onBack?: (() => void) | undefined; onNext: () => void; nextLabel?: string; busy?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div role="region" aria-label={t("guide.step", { n })} data-testid="guide-card"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-primary/40 bg-card p-4 shadow-lg">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{t("guide.step", { n })}</p>
      <p className="mt-0.5 text-sm font-semibold">{title}</p>
      <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      <div className="mt-3 flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={onSkip}>{t("guide.skip")}</Button>
        <span className="flex-1" />
        {onBack ? <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onBack}>{t("guide.back")}</Button> : null}
        <Button type="button" size="sm" className="rounded-full" disabled={!!busy} onClick={onNext}>{nextLabel ?? t("guide.next")}</Button>
      </div>
    </div>
  );
}
