// "Informações adicionais do superintendente": começam sempre recolhidas e só abrem no toque.
// O texto fica escondido (nunca desmontado) e sai por extenso na impressão.
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ScInfoFold({ label, children, className, labelClass }: { label: string; children: ReactNode; className?: string; labelClass?: string }) {
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <div className={cn("min-w-0", className)}>
      <button type="button" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className={cn("flex min-h-11 w-full items-center gap-1.5 text-left text-xs font-medium print:min-h-0", labelClass)}>
        <Icon className="h-4 w-4 shrink-0 print:hidden" aria-hidden />
        <span className="min-w-0 break-words">{label}</span>
      </button>
      <div className={cn("pl-5 pb-1 text-xs whitespace-pre-wrap break-words [overflow-wrap:anywhere] print:block print:pl-0", !open && "hidden")}>{children}</div>
    </div>
  );
}
