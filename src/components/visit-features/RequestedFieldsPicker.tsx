// "O que os anciãos preenchem": o superintendente marca, em cada modelo,
// quais campos pede aos anciãos. Sem escolha = todos os campos, como antes.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { ChevronDown, Lock } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { listActions, runOrQueue, type ActionResult } from "@/lib/action-queue";

const QUEUED: ActionResult = { ok: true };
import { readFnWithMirrorSafe } from "@/lib/local-first";
import { getTemplateRequestedFields } from "@/lib/visit-features.functions";
import {
  REQUEST_PARTS, normalizeRequested, partsOfKind, type RequestPart, type RequestedMap, type TemplateKind,
} from "@/lib/visit-features";

const coalesce = (kind: TemplateKind, id: string) => `features.requested:${kind}:${id}`;

function pendingFor(kind: TemplateKind, templateId: string): RequestedMap | null {
  const a = listActions().find((x) => x.coalesceKey === coalesce(kind, templateId));
  const d = a?.data as { requested?: unknown } | undefined;
  return d ? normalizeRequested(d.requested, kind) : null;
}

export function RequestedFieldsPicker({ kind, templateId, parts, className }: {
  kind: TemplateKind;
  templateId: string | null | undefined;
  /** Mostra só estas partes (padrão: todas do modelo). */
  parts?: RequestPart[];
  className?: string;
}) {
  const { t } = useTranslation();
  const fn = useServerFn(getTemplateRequestedFields);
  const qc = useQueryClient();
  const key = ["template-requested-fields", kind, templateId ?? "none"] as const;
  const { data } = useQuery({
    queryKey: key,
    enabled: !!templateId,
    queryFn: async () => {
      const { data: res } = await readFnWithMirrorSafe(`template-requested:${kind}:${templateId}`, () =>
        fn({ data: { kind, templateId: templateId! } }),
      );
      return res?.ok ? normalizeRequested(res.requested, kind) : null;
    },
  });
  const [local, setLocal] = useState<RequestedMap | null>(null);
  const [openPart, setOpenPart] = useState<Record<string, boolean>>({});
  const [openAll, setOpenAll] = useState(false);
  useEffect(() => { setLocal(templateId ? pendingFor(kind, templateId) : null); }, [kind, templateId]);
  if (!templateId) return null;

  const requested: RequestedMap = local ?? data ?? {};
  const list = parts ?? partsOfKind(kind);
  const picked = (part: RequestPart): string[] => requested[part] ?? [...REQUEST_PARTS[part].fields];

  const toggle = async (part: RequestPart, field: string, on: boolean) => {
    const cur = picked(part);
    const nextPart = on ? [...cur, field] : cur.filter((f) => f !== field);
    const next = normalizeRequested({ ...requested, [part]: nextPart }, kind);
    setLocal(next);
    try {
      const r = await runOrQueue("features.requested", { kind, templateId, requested: next }, {
        area: "settings", coalesceKey: coalesce(kind, templateId), queuedResult: QUEUED,
      });
      if (!r.ok) { toast.error(r.error ?? t("visitFeatures.saveFailed")); setLocal(null); return; }
      if (r.queued) toast.success(t("visitFeatures.savedOnDevice"));
      else { qc.setQueryData(key, next); void qc.invalidateQueries({ queryKey: ["visit-template-extras"] }); }
    } catch (err) {
      console.error("[visit-features] Erro ao salvar os campos pedidos:", err);
      toast.error(t("visitFeatures.saveFailed"));
      setLocal(null);
    }
  };

  const totalPicked = list.reduce((n, p) => n + picked(p).length, 0);
  const totalAll = list.reduce((n, p) => n + REQUEST_PARTS[p].fields.length, 0);

  return (
    <div className={cn("rounded-xl border bg-muted/20", className)}>
      <button type="button" aria-expanded={openAll} onClick={() => setOpenAll((v) => !v)}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 py-2.5 text-left">
        <span className="min-w-0 truncate text-sm font-medium">{t("visitFeatures.requestedTitle")}</span>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] tabular-nums text-primary">{totalPicked}/{totalAll}</span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", openAll && "rotate-180")} aria-hidden />
      </button>
      <div className={cn("space-y-2 px-3 pb-3", !openAll && "hidden")}>
        <p className="text-xs text-muted-foreground">{t("visitFeatures.requestedHint")}</p>
        {list.map((part) => {
          const def = REQUEST_PARTS[part];
          const cur = picked(part);
          const single = list.length === 1;
          const isOpen = single || !!openPart[part];
          return (
            <div key={part} className="rounded-lg border bg-background">
              {!single && (
                <button type="button" aria-expanded={isOpen} onClick={() => setOpenPart((o) => ({ ...o, [part]: !isOpen }))}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 py-2 text-left">
                  <span className="min-w-0 truncate text-sm font-medium">{t(`visitFeatures.features.${def.feature}`)}</span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">{cur.length}/{def.fields.length}</span>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden />
                </button>
              )}
              <ul className={cn("space-y-1 px-3 pb-2", single && "pt-2", !isOpen && "hidden")}>
                {def.fields.map((f) => {
                  const locked = (def.locked as readonly string[]).includes(f);
                  const id = `rq-${kind}-${part}-${f}`;
                  return (
                    <li key={f} className="flex items-center gap-2 py-1">
                      {locked ? (
                        <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      ) : (
                        <Checkbox id={id} checked={cur.includes(f)} onCheckedChange={(v) => void toggle(part, f, v === true)} />
                      )}
                      <label htmlFor={locked ? undefined : id} className="min-w-0 flex-1 text-sm">
                        {t(`visitFeatures.fields.${part}.${f}`)}
                        {locked ? <span className="ml-1 text-[11px] text-muted-foreground">· {t("visitFeatures.alwaysAsked")}</span> : null}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
