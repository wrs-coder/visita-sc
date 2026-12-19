// Lista única de detalhes de cada compromisso da semana. A Agenda do Início é a
// referência: o Resumo da semana, o acesso por convite e os PDFs usam estas mesmas
// linhas, então o que aparece num lugar aparece nos outros. Só monta texto; não busca nada.
import { companionForLabel } from "./visit-labels";

export type DetailRow = [label: string, value: string | null | undefined];
export type Detail = { label: string; value: string };
/** Tradução com texto reserva: (chave, texto em português). */
export type LabelFn = (key: string, fallback: string) => string;
type Str = string | null | undefined;

/** Só as linhas preenchidas, sem ":" sobrando no rótulo. */
export const toDetails = (rows: ReadonlyArray<DetailRow>): Detail[] =>
  rows.filter(([, v]) => v != null && String(v).trim()).map(([label, value]) => ({ label: label.replace(/:$/, ""), value: String(value).trim() }));

const hm = (t: Str) => (t ? t.slice(0, 5) : null);

/** Estudos e revisitas (designação de campo). */
export function studyDetailRows(L: LabelFn, a: { meeting_point?: Str; acompanhante?: Str; acompanhante_for?: Str; contact_phone?: Str; notes?: Str }): DetailRow[] {
  return [
    [L("fieldStudies.meetingPoint", "Local de encontro"), a.meeting_point],
    [L("fieldStudies.companion", "Acompanhante para estudos"), a.acompanhante],
    [L("fieldStudies.companionFor", "Acompanhante para"), companionForLabel((k) => L(k, k), a.acompanhante_for)],
    [L("fieldStudies.contactPhone", "Telefone de contato"), a.contact_phone],
    [L("schedule.notes", "Observações"), a.notes],
  ];
}

/** Reunião para o serviço de campo. */
export function fieldMeetingDetailRows(L: LabelFn, f: { meeting_location?: Str; territory_number?: Str; territory_location?: Str; auxiliary_leaders?: Str; closing_prayer?: Str }): DetailRow[] {
  return [
    [L("meetingsTalks.field.location", "Local da Reunião de Campo"), f.meeting_location],
    [`${L("dashboard.territory", "Território")} S-13`, f.territory_number],
    [L("meetingsTalks.field.territoryLocation", "Localização do território"), f.territory_location],
    [L("meetingsTalks.field.auxiliaryLeaders", "Dirigentes auxiliares"), f.auxiliary_leaders],
    [L("meetingsTalks.field.closingPrayer", "Oração final"), f.closing_prayer],
  ];
}

/** Refeição. */
export function mealDetailRows(L: LabelFn, m: { host_name?: Str; location?: Str; contact_phone?: Str; notes?: Str }): DetailRow[] {
  return [
    [L("meals.host", "Anfitrião"), m.host_name],
    [L("schedule.location", "Local"), m.location],
    [L("fieldStudies.contactPhone", "Telefone de contato"), m.contact_phone],
    [L("schedule.notes", "Observações"), m.notes],
  ];
}

/** Transporte. */
export function transportDetailRows(L: LabelFn, tr: { driver_name?: Str; departure_time?: Str; return_time?: Str; contact_phone?: Str; description?: Str; notes?: Str }): DetailRow[] {
  return [
    [L("transport.driver", "Motorista"), tr.driver_name],
    [L("transport.departure", "Saída"), hm(tr.departure_time)],
    [L("transport.return", "Retorno"), hm(tr.return_time)],
    [L("fieldStudies.contactPhone", "Telefone de contato"), tr.contact_phone],
    [L("transport.description", "Descrição"), tr.description],
    [L("schedule.notes", "Observações"), tr.notes],
  ];
}

export type MeetingDetailInput = {
  kind: "midweek" | "weekend" | "pioneer" | "elders";
  theme?: Str; location?: Str; chairman?: Str; opening_prayer?: Str; closing_prayer?: Str;
  public_talk_theme?: Str; final_talk?: Str; final_song?: Str; opening_song?: Str; closing_song?: Str;
};

/** Reuniões da semana (meio de semana, fim de semana, pioneiros, anciãos e servos). */
export function meetingDetailRows(L: LabelFn, mt: MeetingDetailInput): DetailRow[] {
  if (mt.kind === "midweek") return [
    [L("meetingsTalks.midweek.chairman", "Presidente da Reunião"), mt.chairman],
    [L("meetingsTalks.midweek.serviceTalk", "Tema: Discurso de serviço"), mt.theme],
    [L("meetingsTalks.fromTemplate.finalSong", "Cântico final"), mt.final_song],
    [L("meetingsTalks.midweek.closingPrayer", "Oração Final"), mt.closing_prayer],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
  ];
  if (mt.kind === "weekend") return [
    [L("meetingsTalks.fromTemplate.openingSong", "Cântico inicial"), mt.opening_song],
    [L("meetingsTalks.weekend.publicTalk", "Discurso Público"), mt.public_talk_theme],
    [L("meetingsTalks.weekend.finalTalk", "Discurso Final"), mt.final_talk],
    [L("meetingsTalks.fromTemplate.closingSong", "Cântico final"), mt.closing_song],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
  ];
  return [
    [L(`meetingsTalks.${mt.kind}.theme`, "Tema:"), mt.theme],
    [L(`meetingsTalks.${mt.kind}.openingPrayer`, "Oração Inicial"), mt.opening_prayer],
    [L(`meetingsTalks.${mt.kind}.closingPrayer`, "Oração Final"), mt.closing_prayer],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
  ];
}
