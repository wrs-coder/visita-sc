// Porta de entrada dos Esboços dos anciãos: copia uma única vez os esboços feitos
// na área simples e só então abre a tela (carregada sob demanda, só no aparelho).
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { loadWs } from "@/lib/guest-workspace-store";
import { migrateSimpleOutlines } from "@/lib/elder-outlines-store";

const Workspace = React.lazy(() =>
  import("@/components/elder-outlines/ElderOutlinesWorkspace").then((m) => ({ default: m.ElderOutlinesWorkspace })),
);

export function ElderOutlinesHost({ space, wsKey, onFocusChange }: {
  /** Gaveta dos esboços (código da congregação ou conta do ancião). */
  space: string;
  /** Chave da área simples de onde vêm os esboços antigos. */
  wsKey: string;
  onFocusChange?: (focused: boolean) => void;
}) {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    setReady(false);
    (async () => {
      try {
        const ws = await loadWs(wsKey);
        const old = ws.items.filter((i) => i.kind === "outline");
        await migrateSimpleOutlines(space, old, t("elderOutlines.previousFolder", { defaultValue: "Esboços anteriores" }));
      } catch (err) {
        console.error("[Esboços dos anciãos] cópia dos esboços anteriores:", err);
      }
      if (alive) setReady(true);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space, wsKey]);
  const loading = <p className="p-6 text-center text-sm text-muted-foreground">{t("common.loading", { defaultValue: "Carregando…" })}</p>;
  if (!ready) return loading;
  return (
    <React.Suspense fallback={loading}>
      <Workspace key={space} space={space} onFocusChange={onFocusChange} />
    </React.Suspense>
  );
}
