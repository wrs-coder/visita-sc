// Texto das linhas do alerta/confirmação da atualização de visita (puro: recebe o tradutor).
import { fieldModalityText } from "@/lib/enum-labels";
import { ministryModalityLabel } from "@/lib/ministry-modality";
import { companionForLabel, mealTypeLabel } from "@/lib/visit-labels";
import type { Area, FilledItem, PlanItem } from "./plan";

type T = (key: string, opts?: Record<string, unknown>) => string;
const L = (t: T, key: string, def: string) => t(`visitUpdate.${key}`, { defaultValue: def });

const AREA: Record<Area, [string, string]> = {
  field: ["area.field", "Reunião de campo"], study: ["area.study", "Companhia"], meal: ["area.meal", "Refeição"],
  transport: ["area.transport", "Transporte"], meeting: ["area.meeting", "Reuniões"], checklist: ["area.checklist", "Checklist"], elder: ["area.elder", "Programa dos anciãos"],
};
const SLOT: Record<string, [string, string]> = {
  midweek: ["slot.midweek", "Reunião do meio de semana"], weekend: ["slot.weekend", "Reunião do fim de semana"],
  pioneer: ["slot.pioneer", "Reunião com os pioneiros"], elders: ["slot.elders", "Reunião com anciãos e servos"],
  pastoral: ["slot.pastoral", "Pastoreio"], encouragement: ["slot.encouragement", "Encorajamento"],
  recommendations: ["slot.recommendations", "Recomendações"], local: ["slot.local", "Assuntos locais"],
};
const WHAT: Record<string, [string, string]> = {
  modality: ["what.modality", "Modalidade"], time: ["what.time", "Horário"], requested: ["what.requested", "Campos pedidos aos anciãos"],
  scInfo: ["what.scInfo", "Informações do superintendente"], rowNew: ["what.rowNew", "novo no modelo"], row: ["what.row", "fora do modelo novo"],
  companionFor: ["what.companionFor", "Acompanhante para"], mealType: ["what.mealType", "Tipo de refeição"], transport: ["what.transport", "Tipo e horários"],
  service_talk_theme: ["what.serviceTalk", "Tema do discurso de serviço"], public_talk_theme: ["what.publicTalk", "Tema do discurso público"],
  talk_theme_title: ["what.talkTitle", "Discurso do superintendente"], theme: ["what.theme", "Tema"], meeting_at: ["what.meetingAt", "Dia e horário"],
  meeting_location: ["field.meeting_location", "Local"], territory_number: ["field.territory_number", "Território S-13"],
  territory_location: ["field.territory_location", "Localização do território"], auxiliary_leaders: ["field.auxiliary_leaders", "Dirigentes auxiliares"],
  closing_prayer: ["field.closing_prayer", "Oração final"], opening_prayer: ["field.opening_prayer", "Oração inicial"], chairman: ["field.chairman", "Presidente"],
  meeting_point: ["field.meeting_point", "Local de encontro"], acompanhante: ["field.acompanhante", "Acompanhante"], contact_phone: ["field.contact_phone", "Telefone"],
  notes: ["field.notes", "Observações"], host_name: ["field.host_name", "Anfitrião"], location: ["field.location", "Local"], driver_name: ["field.driver_name", "Motorista"],
  description: ["field.description", "Descrição"], link_or_notes: ["field.link_or_notes", "Anotações"],
};
const pick = (t: T, map: Record<string, [string, string]>, key: string): string => { const e = map[key]; return e ? L(t, e[0], e[1]) : key; };
export const whatLabel = (t: T, what: string): string => pick(t, WHAT, what);
export const areaLabel = (t: T, area: Area): string => pick(t, AREA, area);

export function dayLabel(iso: string | null | undefined, lang: string): string {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const wd = new Intl.DateTimeFormat(lang, { weekday: "short" }).format(d).replace(".", "");
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function slotLabel(t: T, it: { area: Area; slot?: string | null }): string {
  const sl = it.slot ?? "";
  if (!sl) return "";
  if (it.area === "meal") return mealTypeLabel(t, sl) ?? sl;
  if (it.area === "meeting" || it.area === "elder") return pick(t, SLOT, sl);
  if (it.area === "transport") return t(`transport.eventType.${sl}`, { defaultValue: sl });
  return sl;
}
/** "Reunião de campo · Sex 25/12 · Tarde" */
export function whereLabel(t: T, lang: string, it: { area: Area; date?: string | null; slot?: string | null }): string {
  const head = it.area === "meeting" ? "" : areaLabel(t, it.area);
  return [head, dayLabel(it.date, lang), slotLabel(t, it)].filter(Boolean).join(" · ");
}
function valueLabel(t: T, it: PlanItem, v: string | null | undefined): string {
  if (!v) return L(t, "empty", "vazio");
  if (it.what === "modality") return it.area === "study" ? ministryModalityLabel(v) : fieldModalityText(v);
  if (it.what === "companionFor") return companionForLabel(t, v) ?? v;
  if (it.what === "mealType") return mealTypeLabel(t, v) ?? v;
  return v;
}
export function changeText(t: T, lang: string, it: PlanItem): string {
  const where = whereLabel(t, lang, it);
  if (it.what === "rowNew") return `${where}${it.value ? ` · ${it.value}` : ""} (${whatLabel(t, "rowNew")})`;
  const hasValues = it.from !== undefined || it.to !== undefined;
  return hasValues && (it.from || it.to) ? `${where}: ${whatLabel(t, it.what)} ${valueLabel(t, it, it.from)} → ${valueLabel(t, it, it.to)}` : `${where}: ${whatLabel(t, it.what)}`;
}
export function discardText(t: T, lang: string, it: PlanItem): string {
  const where = whereLabel(t, lang, it);
  if (it.what === "row") return it.value ? `${where}: ${it.value}` : `${where} (${L(t, "emptyRow", "sem nada preenchido")})`;
  return `${where}: ${whatLabel(t, it.what)} — ${it.value ?? ""}`;
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** HTML simples (títulos e parágrafos) para a exportação em Word do que já está preenchido. */
export function filledHtml(t: T, lang: string, visits: Array<{ title: string; filled: FilledItem[] }>): string {
  const out: string[] = [];
  for (const v of visits) {
    out.push(`<h2>${esc(v.title)}</h2>`);
    if (!v.filled.length) { out.push(`<p>${esc(L(t, "export.nothing", "Nada preenchido até agora."))}</p>`); continue; }
    let lastArea: Area | null = null;
    for (const f of v.filled) {
      if (f.area !== lastArea) { out.push(`<h3>${esc(areaLabel(t, f.area))}</h3>`); lastArea = f.area; }
      const where = [dayLabel(f.date, lang), slotLabel(t, f)].filter(Boolean).join(" · ");
      if (where) out.push(`<p><strong>${esc(where)}</strong></p>`);
      for (const fl of f.fields) out.push(`<p>${esc(whatLabel(t, fl.key))}: ${esc(fl.value)}</p>`);
    }
  }
  return out.join("");
}
