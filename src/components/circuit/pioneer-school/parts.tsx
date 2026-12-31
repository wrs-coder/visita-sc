// Peças pequenas repetidas nas telas da escola.
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, ChevronDown, Circle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { DECLINE_REASONS, type ParticipantRow, type StudentTag } from "@/lib/pioneer-school/model";

export function StatusIcon({ status }: { status: string }) {
  const { t } = useTranslation();
  const label = t(`pioneerSchool.status.${status}`);
  const c = "h-4 w-4 shrink-0";
  return status === "confirmed" ? <CheckCircle2 className={cn(c, "text-primary")} aria-label={label} /> : status === "declined" ? <XCircle className={cn(c, "text-destructive")} aria-label={label} /> : <Circle className={cn(c, "text-muted-foreground")} aria-label={label} />;
}
const TAG: Record<StudentTag, string> = {
  elder: "bg-primary/15 text-primary", ms: "bg-accent text-accent-foreground ring-1 ring-primary/40", brother: "bg-muted text-foreground ring-1 ring-border", elderly: "bg-warning/25 text-foreground", family: "bg-success/20 text-foreground",
};
export function Tag({ tag }: { tag: StudentTag }) {
  const { t } = useTranslation();
  return <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none", TAG[tag])}>{t(`pioneerSchool.tags.${tag}`)}</span>;
}
/** Título recolhível: o conteúdo é escondido, nunca desmontado. */
export function Fold({ open, onToggle, title, right, children, className, style }: { open: boolean; onToggle: () => void; title: ReactNode; right?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl bg-muted/40", className)}>
      <div className="flex items-center" style={style}>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 text-left text-sm font-medium">
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <span className="min-w-0 flex-1">{title}</span>
        </button>
        {right && <div className="flex shrink-0 items-center gap-1 pr-2">{right}</div>}
      </div>
      <div hidden={!open}>{children}</div>
    </div>
  );
}
export function Pills<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("min-h-9 rounded-full border px-3 text-xs font-medium", value === v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{l}</button>
      ))}
    </div>
  );
}
export function useSchoolLabels() {
  const { t } = useTranslation();
  return {
    role: (p: Pick<ParticipantRow, "role" | "role_other">) => (p.role === "other" ? p.role_other?.trim() || t("pioneerSchool.roles.other") : t(`pioneerSchool.roles.${p.role}`)),
    day: (n: number) => t(`pioneerSchool.days.${n}`),
    reason: (r: string | null) => (r && (DECLINE_REASONS as readonly string[]).includes(r) ? t(`pioneerSchool.reasons.${r}`) : r ?? ""),
  };
}
