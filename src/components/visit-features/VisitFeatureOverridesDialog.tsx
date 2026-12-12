// Exceção só para a visita aberta: "nesta visita, ligar Transporte".
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useVisitAccess } from "@/hooks/use-visit-access";
import { FEATURE_KEYS, toggleFeature, type FeatureKey } from "@/lib/visit-features";
import { FeatureSwitchList } from "./FeatureSwitchList";

/** O que muda em relação à escolha da conta. */
export function overridesFor(account: readonly FeatureKey[], wanted: readonly FeatureKey[]): Partial<Record<FeatureKey, boolean>> {
  const out: Partial<Record<FeatureKey, boolean>> = {};
  for (const k of FEATURE_KEYS) {
    const inAccount = account.includes(k);
    const inWanted = wanted.includes(k);
    if (inAccount !== inWanted) out[k] = !inWanted;
  }
  return out;
}

export function VisitFeatureOverridesButton({ visitId, visitTitle }: { visitId: string; visitTitle?: string | null }) {
  const { t } = useTranslation();
  const access = useVisitAccess(visitId);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!access.isSuper) return null;
  const changed = Object.keys(access.overrides).length;

  const apply = async (next: Partial<Record<FeatureKey, boolean>>) => {
    setBusy(true);
    try {
      const r = await access.saveOverrides(next);
      if (!r.ok) toast.error(r.error ?? t("visitFeatures.saveFailed"));
      else if (r.queued) toast.success(t("visitFeatures.savedOnDevice"));
    } catch (err) {
      console.error("[visit-features] Erro ao salvar a exceção:", err);
      toast.error(t("visitFeatures.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-muted-foreground active:bg-muted">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        {t("visitFeatures.thisVisit")}{changed > 0 ? ` (${changed})` : ""}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("visitFeatures.thisVisitTitle")}</DialogTitle>
            <DialogDescription>
              {visitTitle ? `${visitTitle} · ` : ""}{t("visitFeatures.thisVisitHint")}
            </DialogDescription>
          </DialogHeader>
          <FeatureSwitchList
            disabled={access.disabled}
            busy={busy}
            onToggle={(key, on) => void apply(overridesFor(access.accountDisabled, toggleFeature(access.disabled, key, on)))}
          />
          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" disabled={busy || changed === 0} onClick={() => void apply({})}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />{t("visitFeatures.followAccount")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
