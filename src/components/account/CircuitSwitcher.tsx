// Seletor do circuito ativo. Só aparece quando há dois ou mais circuitos.
import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCircuits } from "@/hooks/use-circuits";
import { cn } from "@/lib/utils";

export function CircuitSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { circuits, activeId, active, multi, choose } = useCircuits();
  if (!multi) return null;
  const nameOf = (n: string) => n.trim() || t("account.circuits.unnamed");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("account.circuits.switcherLabel")}
        className={cn(
          "inline-flex h-8 max-w-[9.5rem] shrink-0 items-center gap-1 rounded-full border border-current/25 px-3 text-xs font-semibold",
          className,
        )}
      >
        <span className="truncate">{nameOf(active?.name ?? "")}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-2xl">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{t("account.circuits.switcherLabel")}</DropdownMenuLabel>
        {circuits.map((c) => (
          <DropdownMenuItem
            key={c.id}
            onSelect={() => {
              if (c.id === activeId) return;
              choose(c.id);
              toast.success(t("account.circuits.switched", { name: nameOf(c.name) }));
            }}
            className="gap-2 py-2.5"
          >
            <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", c.id === activeId ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>
              {c.id === activeId && <Check className="h-3 w-3" />}
            </span>
            <span className="min-w-0 flex-1 truncate">{nameOf(c.name)}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="gap-2 py-2.5">
          <Link to="/perfil"><Settings2 className="h-4 w-4" /> {t("account.circuits.manage")}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
