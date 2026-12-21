// Linhas de uma reunião da semana, iguais em todas as telas de leitura
// (acesso por código, esposa, Resumo da Semana). A lista vem de visit-details.ts.
import { useTranslation } from "react-i18next";
import { meetingDetailRows, meetingInput, toDetails, type MeetingDetailInput, type MeetingExtras, type MeetingRow } from "@/lib/visit-details";

export function MeetingLines({ kind, row, extras, labelClass = "text-muted-foreground" }: { kind: MeetingDetailInput["kind"]; row: MeetingRow; extras?: MeetingExtras; labelClass?: string }) {
  const { t } = useTranslation();
  const rows = toDetails(meetingDetailRows((k, d) => t(k, { defaultValue: d }), meetingInput(kind, row, extras)));
  return (
    <>
      {rows.map((d, i) => (
        <div key={i} className="text-xs whitespace-pre-wrap break-words"><span className={labelClass}>{d.label}: </span>{d.value}</div>
      ))}
    </>
  );
}
