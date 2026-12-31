// Acesso guiado das telas: mesmo cartão de passos da Pauta, no rodapé (não trava a tela),
// contornando o item real. Aparece uma vez por aparelho; espera janelas e outros guias fecharem.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { GUIDE_RING } from "@/components/guide/GuidedAccess";
import { guideStep } from "@/lib/first-run";
import { SCREEN_GUIDE_EVENT, markScreenGuideSeen, screenGuideSeen, screenGuideSteps, type ScreenGuideId, type ScreenGuideStep } from "@/lib/screen-guide";

const RING = [...GUIDE_RING.split(" "), "rounded-xl"];
const all = (target: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`));
const visible = (target: string) => all(target).find((el) => el.offsetParent !== null) ?? null;
/** Não abre por cima de uma janela, do guia do Perfil ou do guia da Pauta. */
const busy = () => guideStep() !== null
  || !!document.querySelector('[role="dialog"],[role="alertdialog"],[data-testid="guide-card"],[data-testid="agenda-guide"],[data-testid="screen-guide"]');

export function ScreenGuide({ id }: { id: ScreenGuideId }) {
  const { t } = useTranslation();
  const [steps, setSteps] = useState<ScreenGuideStep[] | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    let tm = 0;
    const start = () => { const s = screenGuideSteps(id, (tg) => all(tg).length > 0); if (s.length) { setI(0); setSteps(s); } };
    const auto = () => { if (busy()) { tm = window.setTimeout(auto, 1500); return; } start(); };
    if (!screenGuideSeen(id)) tm = window.setTimeout(auto, 800);
    const redo = (e: Event) => { if ((e as CustomEvent<string>).detail === id) start(); };
    window.addEventListener(SCREEN_GUIDE_EVENT, redo);
    return () => { window.clearTimeout(tm); window.removeEventListener(SCREEN_GUIDE_EVENT, redo); };
  }, [id]);
  const step = steps?.[i];
  useEffect(() => {
    if (!step?.target) return;
    const el = visible(step.target);
    if (!el) return;
    el.classList.add(...RING);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => el.classList.remove(...RING);
  }, [step]);
  if (!steps || !step) return null;
  const close = () => { markScreenGuideSeen(id); setSteps(null); };
  const last = i >= steps.length - 1;
  return (
    <div role="region" aria-label={t("screenGuide.title")} data-testid="screen-guide"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-primary/40 bg-card p-4 shadow-lg">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{t("agendaGuide.step", { n: i + 1, total: steps.length })}</p>
      <p className="mt-0.5 text-sm font-semibold">{t(step.titleKey)}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t(step.textKey)}</p>
      <div className="mt-3 flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={close}>{t("guide.skip")}</Button>
        <span className="flex-1" />
        {i > 0 ? <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => setI(i - 1)}>{t("guide.back")}</Button> : null}
        <Button type="button" size="sm" className="rounded-full" onClick={() => (last ? close() : setI(i + 1))}>{t(last ? "guide.finish" : "guide.next")}</Button>
      </div>
    </div>
  );
}
