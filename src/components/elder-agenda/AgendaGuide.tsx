// Acesso guiado da Pauta: cartão de passos no rodapé (não trava a tela) que contorna o item real.
// Aparece uma vez por aparelho e volta pelo botão "?" da Pauta. Nada é gravado na nuvem.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { GUIDE_RING } from "@/components/guide/GuidedAccess";
import { AGENDA_GUIDE_EVENT, agendaGuideSeen, guideStepsFor, markAgendaGuideSeen, type AgendaGuideRole, type AgendaGuideStep } from "@/lib/elder-agenda/agenda-guide";

const RING = [...GUIDE_RING.split(" "), "rounded-xl"];
const all = (target: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`));
/** Primeiro item visível; itens dentro de um tópico recolhido não contam como visíveis. */
const visible = (target: string) => all(target).find((el) => el.offsetParent !== null) ?? null;

export function AgendaGuide({ role }: { role: AgendaGuideRole }) {
  const { t } = useTranslation();
  const [steps, setSteps] = useState<AgendaGuideStep[] | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    const start = () => { const s = guideStepsFor(role, (tg) => all(tg).length > 0); if (s.length) { setI(0); setSteps(s); } };
    // Primeira abertura neste aparelho: espera a pauta desenhar antes de procurar os itens.
    const tm = agendaGuideSeen(role) ? 0 : window.setTimeout(() => { if (!document.querySelector('[data-testid="screen-guide"]')) start(); }, 800);
    window.addEventListener(AGENDA_GUIDE_EVENT, start);
    return () => { if (tm) window.clearTimeout(tm); window.removeEventListener(AGENDA_GUIDE_EVENT, start); };
  }, [role]);
  const step = steps?.[i];
  useEffect(() => {
    if (!step) return;
    const el = visible(step.target);
    if (!el) return;
    el.classList.add(...RING);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => el.classList.remove(...RING);
  }, [step]);
  if (!steps || !step) return null;
  const close = () => { markAgendaGuideSeen(role); setSteps(null); };
  const last = i >= steps.length - 1;
  return (
    <div role="region" aria-label={t("agendaGuide.title")} data-testid="agenda-guide"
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
