import type { ReactNode } from "react";
import { ScInfoFold } from "./ScInfoFold";

/** O 3º item "sc" marca as informações adicionais do superintendente (começam recolhidas). */
export type InfoRow = [label: string, value: ReactNode | null | undefined | false, kind?: "sc"];

const filled = (v: InfoRow[1]) => v !== null && v !== undefined && v !== false && !(typeof v === "string" && !v.trim());

/**
 * Lista "título → informação" única de todas as telas de consulta. Linhas vazias somem;
 * nada é cortado. As linhas vêm de visit-details.ts.
 */
export function InfoList({ rows }: { rows: ReadonlyArray<InfoRow> }) {
  const visible = rows.filter(([, v]) => filled(v));
  if (!visible.length) return null;
  const plain = visible.filter(([, , k]) => k !== "sc");
  const sc = visible.filter(([, , k]) => k === "sc");
  return (
    <div className="min-w-0">
      {plain.length > 0 && (
        <dl className="grid grid-cols-1 gap-y-1 text-xs sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-x-3">
          {plain.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label.replace(/:$/, "")}</dt>
              <dd className="min-w-0 break-words whitespace-pre-wrap font-medium text-foreground mb-1 sm:mb-0">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {sc.map(([label, value]) => (
        <ScInfoFold key={label} label={label.replace(/:$/, "")} labelClass="text-blue-600 dark:text-blue-400">{value}</ScInfoFold>
      ))}
    </div>
  );
}
