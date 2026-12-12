// Mudanças que o servidor não aceitou quando a fila do aparelho subiu (sem
// permissão, prazo encerrado). Nada some: a pessoa vê o motivo, pode copiar
// o texto guardado e só então descartar.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { discardRefusedAction, type ActionArea, type QueuedAction } from "@/lib/action-queue";
import { useActionQueueState } from "@/hooks/use-action-queue";

/** Texto legível do que estava guardado (campos preenchidos, recado, pauta). */
export function refusedActionText(a: QueuedAction): string {
  const out: string[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 6 || v == null) return;
    if (typeof v === "string") {
      const plain = v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (plain.length > 2 && !/^[0-9a-f-]{32,36}$/i.test(plain)) out.push(plain);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1));
    else if (typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        if (/id$|^id|secret|code|visitId|section|type|perm|key/i.test(k)) continue;
        walk(x, depth + 1);
      }
    }
  };
  walk(a.data, 0);
  return [...new Set(out)].join("\n");
}

export function RefusedActionsBanner({ hidden = false }: { hidden?: boolean }) {
  const { t } = useTranslation();
  const { refused } = useActionQueueState();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  if (hidden || refused.length === 0) return null;
  const areaLabel = (a: ActionArea) => t(`actionQueue.area.${a}`);

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(t("actionQueue.copied")); }
    catch { toast.error(t("actionQueue.copyFailed")); }
  };

  return (
    <div role="status" className="border-b bg-muted text-foreground safe-x">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-1.5 text-left">
        <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <span className="min-w-0 truncate text-sm font-medium">{t("actionQueue.refusedTitle", { count: refused.length })}</span>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />}
      </button>
      {open && (
        <ul className="space-y-3 px-3 pb-3 text-sm">
          {refused.map((a) => {
            const text = refusedActionText(a);
            return (
              <li key={a.id} className="space-y-1.5 rounded-xl border bg-background p-3">
                <p className="font-medium">{areaLabel(a.area)}</p>
                <p className="text-muted-foreground">{a.lastError ?? t("actionQueue.noReason")}</p>
                {shown === a.id && text ? (
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-2 text-xs">{text}</pre>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {text ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setShown((cur) => (cur === a.id ? null : a.id))}>
                        {shown === a.id ? t("actionQueue.hideText") : t("actionQueue.showText")}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void copy(text)}>{t("actionQueue.copy")}</Button>
                    </>
                  ) : null}
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => discardRefusedAction(a.id)}>
                    {t("actionQueue.discard")}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
