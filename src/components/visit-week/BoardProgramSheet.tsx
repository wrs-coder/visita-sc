// Painel (estilo One UI) antes de gerar o Quadro de anúncios: liga/desliga as duas frases opcionais.
// A escolha fica só no aparelho; o PDF é gerado sob demanda.
import { describeError } from "@/lib/error-messages";
import { useState } from "react";
import { toast } from "sonner";
import { LayoutPanelTop, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { BOARD_BOTTOM_PHRASE, BOARD_TOP_PHRASE } from "@/lib/visit-week/board-program";

const KEY = "board.phrases";
type Prefs = { top: boolean; bottom: boolean; themes: boolean; prayers: boolean; field: boolean; template: "full" | "simple"; fieldDetailed: boolean };
function loadPrefs(): Prefs {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>;
    return { top: o.top !== false, bottom: o.bottom !== false, themes: o.themes !== false, prayers: o.prayers !== false, field: o.field !== false, template: o.template === "simple" ? "simple" : "full", fieldDetailed: o.fieldDetailed === true };
  } catch { return { top: true, bottom: true, themes: true, prayers: true, field: true, template: "full", fieldDetailed: false }; }
}

function Row({ id, title, text, checked, onChange }: { id: string; title: string; text: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 px-4 py-3.5 cursor-pointer">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-foreground">{title}</span>
        <span className="mt-0.5 block text-[13px] italic leading-snug text-muted-foreground break-words">{text}</span>
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5 shrink-0" />
    </label>
  );
}

export default function BoardProgramSheet({ open, onOpenChange, visitId, userId }: {
  open: boolean; onOpenChange: (v: boolean) => void; visitId: string; userId: string;
}) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Prefs>) => setPrefs((cur) => {
    const next = { ...cur, ...p };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* cheio */ }
    return next;
  });

  const run = async () => {
    setBusy(true);
    try {
      const m = await import("@/components/visit-week/board-program-export");
      const r = await m.exportBoardProgram(visitId, userId, { topPhrase: prefs.top, bottomPhrase: prefs.bottom, specialThemes: prefs.themes, specialPrayers: prefs.prayers, fieldPrayer: prefs.field, template: prefs.template, fieldDetailed: prefs.fieldDetailed });
      if (r.missing.length) toast.warning(`Quadro pronto. Faltam no Programa da visita: ${r.missing.join(", ")}.`);
      else toast.success("Quadro de anúncios pronto.");
      onOpenChange(false);
    } catch (e) {
      toast.error(describeError(e, "Não foi possível gerar o quadro."));
    } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DrawerContent className="max-h-[90dvh]">
        <DrawerHeader className="text-left">
          <DrawerTitle className="flex items-center gap-2"><LayoutPanelTop className="h-5 w-5 text-primary" /> Quadro de anúncios</DrawerTitle>
        </DrawerHeader>
        <div className="space-y-4 overflow-y-auto overflow-x-hidden px-4 pb-6">
          <div role="radiogroup" aria-label="Modelo do quadro" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
            {([["full", "Completo"], ["simple", "Simplificado"]] as const).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={prefs.template === v} onClick={() => set({ template: v })}
                className={`h-9 rounded-full text-sm font-medium transition-colors ${prefs.template === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
                {label}
              </button>
            ))}
          </div>
          <p className="px-1 text-xs text-muted-foreground break-words">
            {prefs.template === "full"
              ? "Todas as partes do meio de semana com os oradores; fim de semana só com horários e temas."
              : "Temas dos discursos, cânticos, reuniões especiais completas e o serviço de campo em destaque."}
          </p>
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Frases do quadro</p>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border bg-card">
            <Row id="board-top" title="Frase do topo" text={BOARD_TOP_PHRASE} checked={prefs.top} onChange={(v) => set({ top: v })} />
            <Row id="board-bottom" title="Frase do rodapé" text={BOARD_BOTTOM_PHRASE} checked={prefs.bottom} onChange={(v) => set({ bottom: v })} />
          </div>
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Reuniões especiais</p>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border bg-card">
            <Row id="board-themes" title="Temas" text="Tema da reunião com os pioneiros e da reunião com anciãos e servos" checked={prefs.themes} onChange={(v) => set({ themes: v })} />
            <Row id="board-prayers" title="Orações" text="Oração inicial e final das reuniões com pioneiros e com anciãos e servos" checked={prefs.prayers} onChange={(v) => set({ prayers: v })} />
          </div>
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Serviço de campo</p>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border bg-card">
            {prefs.template === "full" && (
              <Row id="board-field-detail" title="Campo detalhado" text="Manhã e tarde separados, com modalidade, território e oração de cada saída" checked={prefs.fieldDetailed} onChange={(v) => set({ fieldDetailed: v })} />
            )}
            <Row id="board-field" title="Oração" text="Quem faz a oração em cada saída de campo" checked={prefs.field} onChange={(v) => set({ field: v })} />
          </div>
          <p className="px-1 text-xs text-muted-foreground">Tudo cabe em uma folha. Itens vazios no Programa da visita não aparecem.</p>
          <Button className="h-12 w-full rounded-full text-base" onClick={run} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Gerar PDF
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
