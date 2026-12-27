// Diálogos da atualização de visita pelos modelos: pergunta ao salvar um modelo,
// alerta com os dados afetados (e exportação em Word) e confirmação do que mudou.
// Montado uma vez no app; as telas chamam askTemplateSaved / reviewVisitUpdate.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2, ChevronDown, Copy, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DOCX_MIME, htmlToDocx, safeFileName } from "@/lib/docx-export";
import { saveBlob } from "@/lib/share";
import { weekRangeLabel } from "@/lib/file-names";
import { changeText, discardText, filledHtml } from "@/lib/visit-update/labels";
import { applyVisitUpdate, listTemplateVisits, previewVisitUpdate, type VisitUpdateRequest } from "@/lib/visit-update/visit-update.functions";
import type { UpdateTemplateType, VisitUpdateResult } from "@/lib/visit-update/types";

export type VisitUpdateOutcome = "applied" | "cancelled" | "nochange" | "failed";
type Ask = { kind: "template"; type: UpdateTemplateType; templateId: string; name: string; resolve: (v: VisitUpdateOutcome) => void }
  | { kind: "visit"; request: VisitUpdateRequest; resolve: (v: VisitUpdateOutcome) => void };

let push: ((a: Ask) => void) | null = null;
/** Depois de salvar um modelo: pergunta se aplica nas próximas visitas que o usam. */
export function askTemplateSaved(type: UpdateTemplateType, templateId: string, name: string): Promise<VisitUpdateOutcome> {
  return new Promise((resolve) => { if (push) push({ kind: "template", type, templateId, name, resolve }); else resolve("failed"); });
}
/** Antes de trocar data/modelos de uma visita (ou a partir do aviso "Modelo alterado"): mostra o que muda e aplica se confirmado. */
export function reviewVisitUpdate(request: VisitUpdateRequest): Promise<VisitUpdateOutcome> {
  return new Promise((resolve) => { if (push) push({ kind: "visit", request, resolve }); else resolve("failed"); });
}

type VisitRef = { id: string; title: string; congregation: string; startDate: string; endDate: string };
type Review = { request: VisitUpdateRequest; preview: VisitUpdateResult };
type Step = { name: "idle" } | { name: "loading" } | { name: "ask"; visits: VisitRef[]; picked: Set<string> } | { name: "review"; items: Review[] } | { name: "done"; items: VisitUpdateResult[] };

// "pending" cobre o que precisa ser gravado sem aparecer em "Muda" (ex.: modelo ligado, campos vazios preenchidos).
const hasEffect = (p: VisitUpdateResult) => p.shiftDays !== 0 || p.changes.length > 0 || p.discards.length > 0 || (p.pending ?? 0) > 0;

export function VisitUpdateHost() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const fnList = useServerFn(listTemplateVisits);
  const fnPreview = useServerFn(previewVisitUpdate);
  const fnApply = useServerFn(applyVisitUpdate);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [step, setStep] = useState<Step>({ name: "idle" });
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState(false);
  const L = (k: string, d: string, o?: Record<string, unknown>) => t(`visitUpdate.${k}`, { defaultValue: d, ...o });
  const visitLine = (v: { congregation: string; startDate: string; endDate: string }) => `${v.congregation} · ${weekRangeLabel(v.startDate, v.endDate, lang)}`;

  const finish = (outcome: VisitUpdateOutcome) => { ask?.resolve(outcome); setAsk(null); setStep({ name: "idle" }); setBusy(false); setDetails(false); };

  const loadReview = async (requests: VisitUpdateRequest[]): Promise<Review[] | null> => {
    const out: Review[] = [];
    for (const request of requests) {
      const r = await fnPreview({ data: request });
      if (!r.ok) { toast.error(r.error); return null; }
      out.push({ request, preview: r });
    }
    return out;
  };

  useEffect(() => {
    push = (a) => {
      setAsk(a);
      setStep({ name: "loading" });
      void (async () => {
        try {
          if (a.kind === "template") {
            const r = await fnList({ data: { type: a.type, templateId: a.templateId } });
            if (!r.visits.length) { a.resolve("nochange"); setAsk(null); setStep({ name: "idle" }); return; }
            setStep({ name: "ask", visits: r.visits, picked: new Set(r.visits.map((v) => v.id)) });
          } else {
            const items = await loadReview([a.request]);
            if (!items) { a.resolve("failed"); setAsk(null); setStep({ name: "idle" }); return; }
            if (!items.some((i) => hasEffect(i.preview))) { a.resolve("nochange"); setAsk(null); setStep({ name: "idle" }); return; }
            setStep({ name: "review", items });
          }
        } catch {
          a.resolve("failed"); setAsk(null); setStep({ name: "idle" });
        }
      })();
    };
    return () => { push = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const offline = () => toast.error(L("offline", "Sem conexão agora. Tente de novo com internet."));

  const toReview = async () => {
    if (step.name !== "ask") return;
    setBusy(true);
    try {
      const items = await loadReview(step.visits.filter((v) => step.picked.has(v.id)).map((v) => ({ visitId: v.id })));
      if (items) setStep({ name: "review", items });
    } catch { offline(); }
    setBusy(false);
  };

  const exportFilled = async () => {
    if (step.name !== "review") return;
    setBusy(true);
    try {
      const title = L("export.title", "Dados preenchidos pelos anciãos");
      const html = filledHtml(t, lang, step.items.map((i) => ({ title: visitLine(i.preview.visit), filled: i.preview.filled })));
      const blob = await htmlToDocx(title, html);
      await saveBlob(blob, { filename: `${safeFileName(title, "dados-preenchidos")}.docx`, mimeType: DOCX_MIME });
    } catch { toast.error(L("export.failed", "Não foi possível gerar o arquivo.")); }
    setBusy(false);
  };

  const apply = async () => {
    if (step.name !== "review") return;
    setBusy(true);
    const done: VisitUpdateResult[] = [];
    try {
      for (const it of step.items) {
        if (!hasEffect(it.preview)) continue;
        const r = await fnApply({ data: it.request });
        if (!r.ok) { toast.error(`${it.preview.visit.congregation}: ${r.error}`); break; }
        done.push(r);
      }
    } catch { offline(); }
    setBusy(false);
    if (!done.length) return;
    ask?.resolve("applied");
    setAsk((a) => (a ? { ...a, resolve: () => undefined } : a));
    setStep({ name: "done", items: done });
  };

  const summaryText = (items: VisitUpdateResult[]) => items.map((p) => [
    visitLine({ congregation: p.visit.congregation, startDate: p.visit.newStartDate, endDate: p.visit.newEndDate }),
    ...p.changes.map((c) => `• ${changeText(t, lang, c)}`),
    ...p.discards.map((d) => `✕ ${discardText(t, lang, d)}`),
    L("done.kept", "{{count}} informações mantidas", { count: p.kept }),
  ].join("\n")).join("\n\n");

  const open = step.name !== "idle" && step.name !== "loading";
  const close = () => finish(step.name === "done" ? "applied" : "cancelled");

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !busy) close(); }}>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        {step.name === "ask" && ask?.kind === "template" && (
          <>
            <DialogHeader>
              <DialogTitle>{L("ask.title", "Aplicar nas próximas visitas?")}</DialogTitle>
              <DialogDescription>{L("ask.body", "O modelo “{{name}}” é usado por estas visitas agendadas. Deseja aplicar o modelo salvo nelas?", { name: ask.name })}</DialogDescription>
            </DialogHeader>
            <ul className="space-y-1">
              {step.visits.map((v) => (
                <li key={v.id}>
                  <label className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg border bg-card px-3 py-2">
                    <Checkbox checked={step.picked.has(v.id)} onCheckedChange={(c) => { const next = new Set(step.picked); if (c) next.add(v.id); else next.delete(v.id); setStep({ ...step, picked: next }); }} />
                    <span className="min-w-0 truncate text-sm">{visitLine(v)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">{L("ask.noHint", "“Não” deixa as visitas como estão; elas mostram o aviso “Modelo alterado” para atualizar depois.")}</p>
            <DialogFooter className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" className="h-11" disabled={busy} onClick={() => finish("cancelled")}>{t("common.no", { defaultValue: "Não" })}</Button>
              <Button className="h-11" disabled={busy || step.picked.size === 0} onClick={() => void toReview()}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t("common.yes", { defaultValue: "Sim" })}
              </Button>
            </DialogFooter>
          </>
        )}

        {step.name === "review" && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 shrink-0 text-warning" />{L("review.title", "Dados afetados")}</DialogTitle>
              <DialogDescription>{L("review.body", "Confira o que muda antes de atualizar. Nada é aplicado sem a sua confirmação.")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {step.items.map(({ preview: p }) => (
                <section key={p.visit.id} className="space-y-2 rounded-lg border bg-card p-3 text-sm">
                  <h3 className="font-semibold">{visitLine(p.visit)}</h3>
                  {p.shiftDays !== 0 && (
                    <p>{L("review.dates", "Nova data: {{range}}. Tudo o que está marcado acompanha a nova semana.", { range: weekRangeLabel(p.visit.newStartDate, p.visit.newEndDate, lang) })}</p>
                  )}
                  {!hasEffect(p) && <p className="text-muted-foreground">{L("review.nothing", "Nada muda nesta visita.")}</p>}
                  {hasEffect(p) && p.shiftDays === 0 && p.changes.length === 0 && p.discards.length === 0 && (
                    <p>{L("review.fillOnly", "O modelo será aplicado a esta visita e os campos vazios serão preenchidos.")}</p>
                  )}
                  {p.changes.length > 0 && (
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{L("review.changes", "Muda")}</div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">{p.changes.map((c, i) => <li key={i} className="break-words">{changeText(t, lang, c)}</li>)}</ul>
                    </div>
                  )}
                  {p.kept > 0 && <p className="text-muted-foreground">{L("review.kept", "Mantido: {{count}} informações já preenchidas.", { count: p.kept })}</p>}
                  {p.discards.length > 0 ? (
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wider text-destructive">{L("review.discards", "Será descartado")}</div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">{p.discards.map((d, i) => <li key={i} className="break-words">{discardText(t, lang, d)}</li>)}</ul>
                    </div>
                  ) : hasEffect(p) && <p className="text-muted-foreground">{L("review.noDiscard", "Nada preenchido é descartado.")}</p>}
                </section>
              ))}
            </div>
            <Button variant="outline" className="h-11 w-full" disabled={busy} onClick={() => void exportFilled()}>
              <Download className="mr-2 h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{L("export.button", "Exportar o que os anciãos já preencheram")}</span>
            </Button>
            <DialogFooter className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" className="h-11" disabled={busy} onClick={() => finish("cancelled")}>{t("common.cancel", { defaultValue: "Cancelar" })}</Button>
              <Button className="h-11" disabled={busy || !step.items.some((i) => hasEffect(i.preview))} onClick={() => void apply()}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{L("review.apply", "Atualizar")}
              </Button>
            </DialogFooter>
          </>
        )}

        {step.name === "done" && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />{L("done.title", "Visita atualizada")}</DialogTitle>
              <DialogDescription>{L("done.body", "Confirmação do que foi alterado.")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {step.items.map((p) => (
                <section key={p.visit.id} className="space-y-1 rounded-lg border bg-card p-3 text-sm">
                  <h3 className="font-semibold">{visitLine({ congregation: p.visit.congregation, startDate: p.visit.newStartDate, endDate: p.visit.newEndDate })}</h3>
                  <p>{L("done.changed", "{{count}} itens alterados", { count: p.changes.length })}</p>
                  <p>{L("done.kept", "{{count}} informações mantidas", { count: p.kept })}</p>
                  <p>{L("done.discarded", "{{count}} itens descartados", { count: p.discards.length })}</p>
                  {details && (
                    <ul className="list-disc space-y-0.5 pl-5 pt-1 text-muted-foreground">
                      {p.changes.map((c, i) => <li key={`c${i}`} className="break-words">{changeText(t, lang, c)}</li>)}
                      {p.discards.map((d, i) => <li key={`d${i}`} className="break-words">{discardText(t, lang, d)}</li>)}
                    </ul>
                  )}
                </section>
              ))}
            </div>
            <Button variant="ghost" className="h-11 w-full justify-between" aria-expanded={details} onClick={() => setDetails((v) => !v)}>
              {L("done.details", "Ver detalhes")}<ChevronDown className={`h-4 w-4 transition-transform ${details ? "rotate-180" : ""}`} />
            </Button>
            <DialogFooter className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" className="h-11" onClick={() => { void navigator.clipboard?.writeText(summaryText(step.items)).then(() => toast.success(L("done.copied", "Resumo copiado"))).catch(() => undefined); }}>
                <Copy className="mr-2 h-4 w-4" />{L("done.copy", "Copiar resumo")}
              </Button>
              <Button className="h-11" onClick={() => finish("applied")}>OK</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
