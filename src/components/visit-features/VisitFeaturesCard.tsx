// Meu Perfil → Recursos do aplicativo → "Recursos da semana da visita".
// A escolha vale na hora neste aparelho e sobe para a nuvem quando houver sinal.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { appConfirm } from "@/components/ui/app-dialogs";
import { cn } from "@/lib/utils";
import { useAccountFeatures } from "@/hooks/use-visit-access";
import { toggleFeature, type FeatureKey } from "@/lib/visit-features";
import { FeatureSwitchList } from "./FeatureSwitchList";

const FOLD_KEY = "visita-sc:visit-features-card-closed";

export function VisitFeaturesCard() {
  const { t } = useTranslation();
  const { userId, disabled, save } = useAccountFeatures();
  const [closed, setClosed] = useState(() => {
    try { return typeof localStorage !== "undefined" && localStorage.getItem(FOLD_KEY) === "1"; } catch { return false; }
  });
  const [busy, setBusy] = useState(false);
  if (!userId) return null;

  const fold = () => setClosed((v) => {
    try { localStorage.setItem(FOLD_KEY, v ? "0" : "1"); } catch (err) { console.error("[visit-features] Preferência não guardada:", err); }
    return !v;
  });

  const apply = async (next: FeatureKey[]) => {
    setBusy(true);
    try {
      const r = await save(next);
      if (!r.ok) toast.error(r.error ?? t("visitFeatures.saveFailed"));
      else if (r.queued) toast.success(t("visitFeatures.savedOnDevice"));
    } catch (err) {
      console.error("[visit-features] Erro ao salvar:", err);
      toast.error(t("visitFeatures.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const onToggle = async (key: FeatureKey, on: boolean) => {
    if (!on) {
      const ok = await appConfirm({
        title: t("visitFeatures.offTitle", { name: t(`visitFeatures.features.${key}`) }),
        description: t("visitFeatures.offBody"),
        destructive: false,
      });
      if (!ok) return;
    }
    await apply(toggleFeature(disabled, key, on));
  };

  const offCount = disabled.length;
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 space-y-3">
        <button type="button" onClick={fold} aria-expanded={!closed} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-left">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold">{t("visitFeatures.title")}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {offCount === 0 ? t("visitFeatures.allOn") : t("visitFeatures.someOff", { count: offCount })}
            </span>
          </span>
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", !closed && "rotate-180")} aria-hidden />
        </button>
        <div className={cn("space-y-3", closed && "hidden")}>
          <p className="text-xs text-muted-foreground">{t("visitFeatures.hint")}</p>
          <FeatureSwitchList disabled={disabled} onToggle={onToggle} busy={busy} />
          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" disabled={busy || offCount === 0} onClick={() => apply([])}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />{t("visitFeatures.restore")}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
