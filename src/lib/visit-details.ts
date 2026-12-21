// Lista única de detalhes de cada compromisso da semana. A Agenda do Início é a
// referência: o Resumo da semana, o acesso por convite e os PDFs usam estas mesmas
// linhas, então o que aparece num lugar aparece nos outros. Só monta texto; não busca nada.
import { companionForLabel } from "./visit-labels";
import { fieldModalityText } from "./enum-labels";

/** O 3º item "sc" marca as "Informações adicionais do superintendente": nas telas elas começam recolhidas. */
export type DetailRow = [label: string, value: string | null | undefined, kind?: "sc"];
export type Detail = { label: string; value: string; sc?: true };
/** Tradução com texto reserva: (chave, texto em português). */
export type LabelFn = (key: string, fallback: string) => string;
type Str = string | null | undefined;

/** Só as linhas preenchidas, sem ":" sobrando no rótulo. */
export const toDetails = (rows: ReadonlyArray<DetailRow>): Detail[] =>
  rows.filter(([, v]) => v != null && String(v).trim()).map(([label, value, kind]) => ({ label: label.replace(/:$/, ""), value: String(value).trim(), ...(kind === "sc" ? { sc: true as const } : {}) }));

/** Evento do Cronograma. */
export function scheduleDetailRows(L: LabelFn, e: { location?: Str; notes?: Str; companion?: Str }): DetailRow[] {
  return [
    [L("schedule.location", "Local"), e.location],
    [L("guest.labels.companionShort", "Acompanhante"), e.companion],
    [L("schedule.notes", "Observações"), e.notes],
  ];
}

/** Texto para compartilhar: cada campo preenchido numa linha recuada, sem omitir nada. */
export const detailTextLines = (rows: ReadonlyArray<DetailRow>): string[] => toDetails(rows).map((d) => `   ${d.label}: ${d.value}`);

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
export function fieldMeetingDetailRows(L: LabelFn, f: { modality?: Str; modality_other?: Str; meeting_location?: Str; territory_number?: Str; territory_location?: Str; auxiliary_leaders?: Str; closing_prayer?: Str; observations?: Str }): DetailRow[] {
  return [
    [L("guest.labels.modality", "Modalidade"), fieldModalityText(f.modality, f.modality_other)],
    [L("meetingsTalks.field.location", "Local da Reunião de Campo"), f.meeting_location],
    [`${L("dashboard.territory", "Território")} S-13`, f.territory_number],
    [L("meetingsTalks.field.territoryLocation", "Localização do território"), f.territory_location],
    [L("meetingsTalks.field.auxiliaryLeaders", "Dirigentes auxiliares"), f.auxiliary_leaders],
    [L("meetingsTalks.field.closingPrayer", "Oração final"), f.closing_prayer],
    [L("meetingsTalks.fromTemplate.fieldObservations", "Informações adicionais do superintendente"), f.observations, "sc"],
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
export function transportDetailRows(L: LabelFn, tr: { driver_name?: Str; departure_time?: Str; return_time?: Str; contact_phone?: Str; description?: Str; notes?: Str; event_type?: Str; direction?: Str; all_day?: boolean | null }): DetailRow[] {
  return [
    [L("transport.driver", "Motorista"), tr.driver_name],
    [L("dashboard.transportType", "Tipo"), tr.event_type ? L(`transport.eventType.${tr.event_type}`, tr.event_type) : null],
    [L("dashboard.transportDirection", "Direção"), tr.direction ? L(`transport.direction.${tr.direction}`, tr.direction) : null],
    [L("transport.allDay", "Apoiar todos os eventos/horários"), tr.all_day ? L("common.yes", "Sim") : null],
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
  public_talk_theme?: Str; final_talk?: Str; final_song?: Str; opening_song?: Str; closing_song?: Str; observations?: Str;
};

/** Reuniões da semana (meio de semana, fim de semana, pioneiros, anciãos e servos). */
export function meetingDetailRows(L: LabelFn, mt: MeetingDetailInput): DetailRow[] {
  if (mt.kind === "midweek") return [
    [L("meetingsTalks.midweek.chairman", "Presidente da Reunião"), mt.chairman],
    [L("meetingsTalks.midweek.serviceTalk", "Tema: Discurso de serviço"), mt.theme],
    [L("meetingsTalks.fromTemplate.finalSong", "Cântico final"), mt.final_song],
    [L("meetingsTalks.midweek.closingPrayer", "Oração Final"), mt.closing_prayer],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
    [L("meetingsTalks.fromTemplate.observations", "Informações adicionais do superintendente"), mt.observations, "sc"],
  ];
  if (mt.kind === "weekend") return [
    [L("meetingsTalks.midweek.chairman", "Presidente da Reunião"), mt.chairman],
    [L("meetingsTalks.fromTemplate.openingSong", "Cântico inicial"), mt.opening_song],
    [L("meetingsTalks.weekend.publicTalk", "Discurso Público"), mt.public_talk_theme],
    [L("meetingsTalks.weekend.finalTalk", "Discurso Final"), mt.final_talk],
    [L("meetingsTalks.fromTemplate.closingSong", "Cântico final"), mt.closing_song],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
    [L("meetingsTalks.fromTemplate.observations", "Informações adicionais do superintendente"), mt.observations, "sc"],
  ];
  return [
    [L(`meetingsTalks.${mt.kind}.theme`, "Tema:"), mt.theme],
    [L(`meetingsTalks.${mt.kind}.openingPrayer`, "Oração Inicial"), mt.opening_prayer],
    [L(`meetingsTalks.${mt.kind}.closingPrayer`, "Oração Final"), mt.closing_prayer],
    [L("meetingsTalks.fromTemplate.location", "Local"), mt.location],
    [L("meetingsTalks.fromTemplate.observations", "Informações adicionais do superintendente"), mt.observations, "sc"],
  ];
}

/** Extras do modelo/visita que completam cada reunião (cânticos e informações do superintendente). */
export type MeetingExtras = {
  midweek?: { observations?: Str; final_song?: Str } | null;
  weekend?: { opening_song?: Str; closing_song?: Str; observations?: Str } | null;
  pioneer?: { observations?: Str } | null;
  elders?: { observations?: Str } | null;
} | null | undefined;
export type MeetingRow = {
  chairman?: Str; service_talk_theme?: Str; closing_prayer?: Str; opening_prayer?: Str;
  public_talk_theme?: Str; talk_theme_title?: Str; theme?: Str; location?: Str;
};

/** Junta a linha da reunião com os extras: é o que toda tela de leitura mostra, sem omitir campo preenchido. */
export function meetingInput(kind: MeetingDetailInput["kind"], row: MeetingRow, ex?: MeetingExtras): MeetingDetailInput {
  if (kind === "midweek") return { kind, chairman: row.chairman, theme: row.service_talk_theme, final_song: ex?.midweek?.final_song, closing_prayer: row.closing_prayer, observations: ex?.midweek?.observations };
  if (kind === "weekend") return { kind, chairman: row.chairman, public_talk_theme: row.public_talk_theme, final_talk: row.talk_theme_title, opening_song: ex?.weekend?.opening_song, closing_song: ex?.weekend?.closing_song, observations: ex?.weekend?.observations };
  return { kind, theme: row.theme, location: row.location, opening_prayer: row.opening_prayer, closing_prayer: row.closing_prayer, observations: ex?.[kind]?.observations };
}

// ---------- Aviso discreto: falta algo que foi pedido aos anciãos ----------
const blankInfo = (v: unknown) => typeof v !== "string" || !v.trim() || v.trim() === "—";
const FIELD_OPTIONAL = ["territory_number", "territory_location", "auxiliary_leaders", "closing_prayer"] as const;
type ElderPart = "studies" | "meals" | "transport";
const ELDER_ASKED: Record<ElderPart, readonly string[]> = {
  studies: ["acompanhante", "meeting_point", "contact_phone"],
  meals: ["host_name", "location", "contact_phone"],
  transport: ["driver_name", "contact_phone"],
};
const ELDER_LOCKED: Record<ElderPart, string> = { studies: "acompanhante", meals: "host_name", transport: "driver_name" };

/** Companhia, refeição ou transporte: algum campo pedido aos anciãos ainda está vazio? (mapa ausente = todos pedidos) */
export function elderInfoMissing(part: ElderPart, item: object, requested?: Partial<Record<string, string[]>> | null): boolean {
  const row = item as Record<string, unknown>;
  const list = requested?.[part];
  return ELDER_ASKED[part].some((f) => (!Array.isArray(list) || list.includes(f) || f === ELDER_LOCKED[part]) && blankInfo(row[f]));
}
/** Reunião de campo: falta o local ou algum dos campos pedidos na linha (lista nula = visita antiga, todos pedidos). */
export function fieldMeetingInfoMissing(item: object): boolean {
  const f = item as Record<string, unknown>;
  const req = Array.isArray(f["requested_fields"]) ? (f["requested_fields"] as string[]) : FIELD_OPTIONAL;
  return blankInfo(f["meeting_location"]) || FIELD_OPTIONAL.some((k) => req.includes(k) && blankInfo(f[k]));
}
