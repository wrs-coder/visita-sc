import { useState } from "react";
import i18n from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { analysisTitle, MAX_ANALYSIS_TITLE } from "@/lib/elder-agenda/analysis-import";

/** Edição só do título, separada da leitura dos dados e da identidade do cartão. */
export function AnalysisTitleDialog({ title, onClose, onSave }: {
  title: string; onClose: () => void; onSave: (title: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState(title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    const next = analysisTitle(value);
    if (!next) { setError(i18n.t("agendaAnalysis.invalidTitle")); return; }
    setBusy(true); setError("");
    try { if (await onSave(next)) onClose(); else setError(i18n.t("agendaAnalysis.saveError")); }
    catch (e) { console.error("[Pauta] falha ao salvar título", e); setError(i18n.t("agendaAnalysis.saveError")); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-w-sm">
      <DialogHeader><DialogTitle>{i18n.t("agendaAnalysis.editTitle")}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="space-y-1">
          <Label htmlFor="analysis-title">{i18n.t("agendaAnalysis.title")}</Label>
          <Input id="analysis-title" value={value} maxLength={MAX_ANALYSIS_TITLE} disabled={busy}
            aria-invalid={!!error} aria-describedby={error ? "analysis-title-error" : "analysis-title-hint"}
            onChange={(e) => { setValue(e.target.value); setError(""); }} />
        </div>
        <DialogDescription><span id="analysis-title-hint">{i18n.t("agendaAnalysis.hint")}</span></DialogDescription>
        {error ? <p id="analysis-title-error" role="alert" className="text-sm text-destructive">{error}</p> : null}
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{i18n.t("common.cancel")}</Button>
          <Button type="submit" disabled={busy}>{i18n.t("common.save")}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
