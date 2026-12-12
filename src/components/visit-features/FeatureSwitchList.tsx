// Lista de chaves dos recursos da semana da visita (recurso inteiro ou parte).
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { FEATURE_TREE, featureOn, type FeatureKey } from "@/lib/visit-features";

export function FeatureSwitchList({ disabled, onToggle, busy = false }: {
  disabled: readonly FeatureKey[];
  onToggle: (key: FeatureKey, on: boolean) => void;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <ul className="divide-y rounded-xl border bg-background">
      {FEATURE_TREE.map((g) => {
        const kids: readonly FeatureKey[] = "children" in g ? g.children : [];
        const groupOn = featureOn(disabled, g.key);
        const isOpen = !!open[g.key];
        const label = t(`visitFeatures.features.${g.key}`);
        return (
          <li key={g.key}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5">
              {kids.length > 0 ? (
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [g.key]: !isOpen }))}
                  className="flex min-w-0 items-center gap-1.5 text-left text-sm font-medium">
                  <span className="min-w-0 truncate">{label}</span>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden />
                  <span className="sr-only">{isOpen ? t("collapse.collapse", { defaultValue: "Recolher" }) : t("collapse.expand", { defaultValue: "Expandir" })}</span>
                </button>
              ) : (
                <span className="min-w-0 truncate text-sm font-medium">{label}</span>
              )}
              <Switch checked={groupOn} disabled={busy} onCheckedChange={(v) => onToggle(g.key, v)} aria-label={label} />
            </div>
            {kids.length > 0 && (
              <ul className={cn("border-t bg-muted/30", !isOpen && "hidden")}>
                {kids.map((k) => {
                  const kidLabel = t(`visitFeatures.features.${k}`);
                  return (
                    <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 pl-7 pr-3">
                      <span className="min-w-0 truncate text-sm text-muted-foreground">{kidLabel}</span>
                      <Switch checked={featureOn(disabled, k)} disabled={busy} onCheckedChange={(v) => onToggle(k, v)} aria-label={kidLabel} />
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
