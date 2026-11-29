// Cartão S-21 no formato oficial (igual ao Analisador), só leitura.
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { AnalysisS21 } from "@/lib/elder-agenda/analysis-import";

const Box = ({ on, label }: { on: boolean; label: string }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap"><span aria-hidden>{on ? "☑" : "☐"}</span>{label}</span>
);

export function S21Official({ s }: { s: AnalysisS21 }) {
  const st = s.status.toLowerCase();
  const items: ReactNode[] = [];
  s.cards.forEach((c, i) => {
    const prev = i > 0 ? s.cards[i - 1]?.year : null;
    if (prev && c.year && prev - c.year > 1) for (let g = prev - 1; g > c.year; g--) items.push(
      <p key={`g${g}`} className="rounded-xl border border-dashed px-3 py-2 text-xs text-muted-foreground">Cartão {g - 1}/{g} não importado</p>);
    items.push(
      <details key={i} open={i === 0} className="group rounded-2xl border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-sm font-semibold">Ano de serviço {c.year ?? "?"}<ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" /></summary>
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-muted"><tr><th className="px-2 py-1 text-left">Ano {c.year ?? "?"}</th><th>Part.</th><th>Est.</th><th>P. aux.</th><th>Horas</th><th className="text-left">Observações</th></tr></thead>
            <tbody>
              {c.rows.map((r, j) => (
                <tr key={j} className="border-t"><td className="px-2 py-1">{r.m}</td><td className="text-center">{r.p ? "☑" : "☐"}</td><td className="text-center">{r.s}</td><td className="text-center">{r.a ? "☑" : "☐"}</td><td className="text-center">{r.h}</td><td className="px-1">{r.c}</td></tr>
              ))}
              <tr className="border-t font-semibold"><td className="px-2 py-1" colSpan={4}>Total</td><td className="text-center">{c.total}</td><td /></tr>
            </tbody>
          </table>
        </div>
      </details>);
  });
  return (
    <div className="space-y-3">
      <p className="text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Registro de publicador · S-21</p>
      <div className="space-y-1 rounded-2xl bg-muted/50 p-3 text-xs">
        <p><b>Nome:</b> {s.name}</p>
        <p className="flex flex-wrap gap-x-3"><span><b>Nascimento:</b> {s.birth}</span><Box on={s.sex === "M"} label="Masc." /><Box on={s.sex === "F"} label="Fem." /></p>
        <p><b>Batismo:</b> {s.baptism}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-0.5">
          <Box on={s.appt === "Ancião"} label="Ancião" /><Box on={s.appt === "Servo ministerial"} label="Servo" />
          <Box on={st.includes("regular")} label="P. regular" /><Box on={st.includes("especial")} label="P. especial" /><Box on={st.includes("missionário")} label="Missionário" />
        </p>
        {[s.group, s.appt, s.status].filter(Boolean).length ? <p className="text-muted-foreground">{[s.group, s.appt, s.status].filter(Boolean).join(" · ")}</p> : null}
      </div>
      {items}
    </div>
  );
}
