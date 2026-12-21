// Linhas de uma reunião da semana, iguais em todas as telas de leitura
// (acesso por código, esposa, Resumo da Semana). A lista vem de visit-details.ts.
import { useTranslation } from "react-i18next";
import { meetingDetailRows, meetingInput, toDetails, type MeetingDetailInput, type MeetingExtras, type MeetingRow } from "@/lib/visit-details";
import { ScInfoFold } from "./ScInfoFold";

/** `expanded`: impressão/PDF, onde as informações do superintendente saem por extenso. */
export function MeetingLines({ kind, row, extras, labelClass = "text-muted-foreground", expanded = false }: { kind: MeetingDetailInput["kind"]; row: MeetingRow; extras?: MeetingExtras; labelClass?: string; expanded?: boolean }) {
  const { t } = useTranslation();
  const rows = toDetails(meetingDetailRows((k, d) => t(k, { defaultValue: d }), meetingInput(kind, row, extras)));
  return (
    <>
      {rows.map((d, i) => d.sc && !expanded
        ? <ScInfoFold key={i} label={d.label} labelClass="text-blue-600 dark:text-blue-400">{d.value}</ScInfoFold>
        : <div key={i} className="text-xs whitespace-pre-wrap break-words"><span className={labelClass}>{d.label}: </span>{d.value}</div>)}
    </>
  );
}
