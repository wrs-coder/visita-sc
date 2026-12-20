// Dados do discurso no esboço do ancião: preenchidos à mão, sem buscar nada da visita.
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TALK_KINDS, FIELDS_BY_KIND, DEFAULT_LABELS, fieldLabelKey, isTalkKind, type TalkInfo, type TalkField } from "@/lib/talk-outline-info";

export function ElderTalkFields({ talk, onChange }: { talk: TalkInfo | undefined; onChange: (t: TalkInfo) => void }) {
  const { t } = useTranslation();
  const tr = (k: string, d: string) => t(k, { defaultValue: d });
  const kind = talk?.kind ?? null;
  const set = (f: TalkField, v: string) => onChange({ ...(talk ?? {}), [f]: v });
  return (
    <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 w-full max-w-full min-w-0">
      <div className="grid gap-1.5 min-w-0">
        <Label>{tr("talkOutline.kindLabel", "Tipo de esboço")}</Label>
        <Select value={kind ?? "__none"} onValueChange={(v) => onChange({ ...(talk ?? {}), kind: isTalkKind(v) ? v : null })}>
          <SelectTrigger className="w-full max-w-full min-w-0">
            <SelectValue placeholder={tr("talkOutline.kindPh", "Escolha o tipo")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">{tr("talkOutline.kindNone", "Sem tipo")}</SelectItem>
            {TALK_KINDS.map((k) => (
              <SelectItem key={k} value={k}>{tr(`talkOutline.kinds.${k}`, DEFAULT_LABELS[k])}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {kind && (
        <div className="grid gap-3 md:grid-cols-2 min-w-0">
          {FIELDS_BY_KIND[kind].map((f) => {
            const l = fieldLabelKey(kind, f);
            return (
              <div key={f} className="grid gap-1.5 min-w-0">
                <Label>{tr(l.key, l.fallback)}</Label>
                <Input value={talk?.[f] ?? ""} onChange={(e) => set(f, e.target.value)} className="w-full max-w-full min-w-0" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
