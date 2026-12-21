// Confirmação de designações por WhatsApp (refeições, transporte e companhia
// no ministério). Lógica pura: monta o texto conforme quem envia (SC, esposa
// ou anciãos) e o endereço wa.me. Nada é gravado no servidor.
import { splitMinistryModality, ministryModalityLabel } from "@/lib/ministry-modality";
import { COUNTRIES } from "@/lib/countries";

export type WaKind = "meal" | "transport" | "field";
export type WaSenderKind = "sc" | "wife" | "elder";
export type Treatment = "m" | "f";

export interface WaItem {
  id: string;
  kind: WaKind;
  /** Quem recebe: anfitrião, motorista ou companhia. */
  name: string;
  phone: string;
  /** Data ISO (aaaa-mm-dd) ou null. */
  date: string | null;
  time: string | null;
  mealType?: string | null;
  location?: string | null;
  route?: string | null;
  period?: string | null;
  modality?: string | null;
  companionFor?: string | null;
  notes?: string | null;
}

export interface WaSender { kind: WaSenderKind; scName: string; wifeName: string; scPhone: string }

/** Tradutor simples (i18next `t` serve): chave + variáveis → texto. */
export type Tr = (key: string, vars?: Record<string, string>) => string;

const clean = (v: string | null | undefined): string => (v ?? "").replace(/\s+/g, " ").trim();

/**
 * Só os dígitos do que foi digitado (sem "00" inicial). Qualquer número serve:
 * quem aceita ou recusa é o WhatsApp. Sem nenhum dígito = null (sem botão).
 */
export function waPhone(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  let d = s.replace(/\D/g, "");
  if (s.startsWith("00")) d = d.slice(2);
  return d ? d : null;
}

/** País ("" = outro, número digitado já com o código) e o número sem o código. */
export interface WaPhoneParts { country: string; local: string }

const BY_DIAL = [...COUNTRIES].sort((x, y) => y.dial.length - x.dial.length);
function dialMatch(d: string, preferred?: string): { country: string; local: string } | null {
  const pref = preferred ? COUNTRIES.find((c) => c.code === preferred) : undefined;
  const hit = pref && d.startsWith(pref.dial) ? pref : BY_DIAL.find((c) => d.startsWith(c.dial));
  return hit && d.length > hit.dial.length ? { country: hit.code, local: d.slice(hit.dial.length) } : null;
}

/**
 * Sugere o país de um telefone salvo, só como ponto de partida editável:
 * com "+" ou "00" vale o código digitado; número longo que já começa com um
 * código conhecido também; senão o último país escolhido neste aparelho;
 * senão 10–11 dígitos = Brasil e 9 dígitos começando com 9 = Angola.
 */
export function splitWaPhone(raw: string | null | undefined, preferred?: string | null): WaPhoneParts {
  const s = (raw ?? "").trim();
  let d = s.replace(/\D/g, "");
  if (!d) return { country: preferred ?? "", local: "" };
  if (s.startsWith("+") || s.startsWith("00")) {
    if (s.startsWith("00")) d = d.slice(2);
    return dialMatch(d) ?? { country: "", local: d };
  }
  d = d.replace(/^0+/, "");
  if (d.length >= 12) { const m = dialMatch(d, preferred ?? undefined); if (m) return m; }
  if (preferred && COUNTRIES.some((c) => c.code === preferred)) return { country: preferred, local: d };
  if (d.length === 10 || d.length === 11) return { country: "BR", local: d };
  if (d.length === 9 && d.startsWith("9")) return { country: "AO", local: d };
  return { country: "", local: d };
}

/** Dígitos para o wa.me: código do país escolhido + número. Vazio = nada a abrir. */
export function waDigits(parts: WaPhoneParts): string {
  const local = parts.local.replace(/\D/g, "");
  const c = COUNTRIES.find((x) => x.code === parts.country);
  if (!c) return local.replace(/^00/, "");
  const bare = local.replace(/^0+/, "");
  return bare ? `${c.dial}${bare}` : "";
}

export function waUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export type GreetingKey = "morning" | "afternoon" | "night";
/** 05h00–11h59 bom dia; 12h00–17h59 boa tarde; 18h00–04h59 boa noite. */
export function greetingKey(hour: number): GreetingKey {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "night";
}

// "Irma" (sem til) é nome próprio, por isso só "irmã" conta como tratamento.
const TITLE_RE = /^(irm[ãa]o|irmã|ir\.|brother|sister|bro\.|sis\.|hermano|hermana|hno\.|hna\.)\s+/i;
const FEMALE_RE = /^(irmã|sister|sis\.|hermana|hna\.)$/i;

/** Separa "Irmão/Irmã" já escrito no nome, para nunca duplicar o tratamento. */
export function splitTreatment(name: string): { treatment: Treatment | null; bare: string } {
  const n = clean(name);
  const m = TITLE_RE.exec(n);
  if (!m) return { treatment: null, bare: n };
  const title = (m[1] ?? "").toLowerCase();
  return { treatment: FEMALE_RE.test(title) ? "f" : "m", bare: n.slice(m[0].length).trim() };
}

/** Tratamento inicial: o que o nome já traz; na companhia, conforme é para o SC ou para a esposa; senão "Irmão". */
export function defaultTreatment(item: WaItem): Treatment {
  const t = splitTreatment(item.name).treatment;
  if (t) return t;
  if (item.kind === "field" && (item.companionFor ?? "").startsWith("esposa")) return "f";
  return "m";
}

/** "Wanderson e Deise Rodrigues": primeiro nome do SC, nome da esposa e o sobrenome. Sem esposa, só o SC. */
export function coupleSignature(scName: string, wifeName: string): string {
  const sc = clean(scName), wife = clean(wifeName);
  if (!wife) return sc;
  if (!sc) return wife;
  const [scFirst = "", ...scRest] = sc.split(" ");
  if (wife.includes(" ")) return `${scFirst} e ${wife}`;
  return [`${scFirst} e ${wife}`, scRest.join(" ")].filter(Boolean).join(" ");
}

/** Nome da esposa sozinha: com o sobrenome do SC quando ela só tem o primeiro nome cadastrado. */
export function wifeSignature(scName: string, wifeName: string): string {
  const wife = clean(wifeName);
  if (!wife || wife.includes(" ")) return wife;
  const rest = clean(scName).split(" ").slice(1).join(" ");
  return [wife, rest].filter(Boolean).join(" ");
}

export function fmtWaTime(time: string | null | undefined, lang: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
  if (!m) return "";
  const hh = (m[1] ?? "").padStart(2, "0"), mm = m[2] ?? "00";
  return lang.startsWith("pt") ? `${hh}h${mm}` : `${hh}:${mm}`;
}

export function fmtWaDate(iso: string | null | undefined, lang: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) return "";
  let wd = "";
  try { wd = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(d); } catch { wd = ""; }
  const dm = lang.startsWith("en") ? `${m[2]}/${m[3]}` : `${m[3]}/${m[2]}`;
  return wd ? `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${dm}` : dm;
}

function isStudy(modality: string | null | undefined): boolean {
  const k = splitMinistryModality(modality).key;
  return k === "estudos" || k === "estudos_revisitas";
}

export interface BuildOptions { sender: WaSender; treatment: Treatment; hour: number; lang: string; tr: Tr }

/** Texto completo da mensagem. Linhas sem informação não aparecem. */
export function buildWaMessage(item: WaItem, o: BuildOptions): string {
  const { tr, lang, sender } = o;
  const personal = sender.kind !== "elder";
  const who = `${tr(o.treatment === "f" ? "waConfirm.sister" : "waConfirm.brother")} ${splitTreatment(item.name).bare}`.trim();
  const date = fmtWaDate(item.date, lang), time = fmtWaTime(item.time, lang);
  const bullet = (label: string, value: string | null | undefined): string[] => {
    const v = clean(value);
    return v ? [`• ${tr(`waConfirm.labels.${label}`)}: ${v}`] : [];
  };
  const when = date && time ? tr("waConfirm.dateAt", { date, time }) : date || time;

  let lines: string[] = [];
  if (item.kind === "meal") {
    lines = [
      ...bullet("meal", item.mealType ? tr(`meals.${item.mealType}`) : ""),
      ...bullet("date", when),
      ...bullet("place", item.location),
      ...bullet("mealNotes", item.notes),
    ];
  } else if (item.kind === "transport") {
    lines = [...bullet("date", when), ...bullet("route", item.route), ...bullet("notes", item.notes)];
  } else {
    const period = clean(item.period);
    const fieldWhen = [date, period ? (time ? `${period} (${time})` : period) : time].filter(Boolean).join(" — ");
    lines = [
      ...bullet("date", fieldWhen),
      ...bullet("meetingPoint", item.location),
      ...bullet("modality", item.modality === undefined ? "" : ministryModalityLabel(item.modality)),
      ...bullet("companionOf", item.companionFor ? tr(`fieldStudies.companionRoles.${item.companionFor}`) : ""),
      ...bullet("notes", item.notes),
    ];
  }

  const out: string[] = [];
  if (personal) {
    out.push(tr("waConfirm.hello", { who, greeting: tr(`waConfirm.greeting.${greetingKey(o.hour)}`) }));
    if (item.kind !== "transport") out.push(tr("waConfirm.hope"));
    out.push("", tr(`waConfirm.personal.${item.kind}.intro`));
    if (item.kind === "transport") out.push("", tr("waConfirm.personal.transport.intro2"));
    if (lines.length) out.push("", ...lines);
    const single = item.kind === "field";
    if (single && isStudy(item.modality)) out.push("", tr("waConfirm.studyAsk"));
    out.push("", tr(single ? "waConfirm.doubtMe" : "waConfirm.doubtUs"));
    if (!single) out.push("", tr(`waConfirm.personal.${item.kind}.thanks`));
    const couple = coupleSignature(sender.scName, sender.wifeName);
    const wife = wifeSignature(sender.scName, sender.wifeName);
    let lead: string, name: string;
    if (single) {
      const asWife = sender.kind === "wife" && !!wife;
      lead = tr(asWife ? "waConfirm.sign.sister" : "waConfirm.sign.brother");
      name = asWife ? wife : clean(sender.scName);
    } else if (clean(sender.wifeName) && clean(sender.scName)) {
      lead = tr("waConfirm.sign.couple"); name = couple;
    } else {
      const asWife = sender.kind === "wife" && !!wife;
      lead = tr(asWife ? "waConfirm.sign.sister" : "waConfirm.sign.brother"); name = asWife ? wife : clean(sender.scName);
    }
    if (name) out.push("", lead, name);
  } else {
    out.push(tr("waConfirm.helloPlain", { who }), "", tr(`waConfirm.elder.${item.kind}.intro`));
    if (lines.length) out.push("", ...lines);
    const phone = clean(sender.scPhone);
    if (phone) out.push("", tr("waConfirm.elder.contact", { phone }));
    out.push("", tr(`waConfirm.elder.${item.kind}.thanks`));
  }
  return out.join("\n");
}

/* ---- Adaptadores: linhas das telas → item de confirmação ---- */
type S = string | null | undefined;

export function mealWaItem(m: { id: string; meal_date?: S; type?: S; host_name?: S; location?: S; meal_time?: S; contact_phone?: S; notes?: S }): WaItem {
  return { id: `meal:${m.id}`, kind: "meal", name: clean(m.host_name), phone: m.contact_phone ?? "", date: m.meal_date ?? null, time: m.meal_time ?? null,
    mealType: m.type ?? null, location: m.location ?? null, notes: m.notes ?? null };
}

export function transportWaItem(r: { id: string; event_date?: S; driver_name?: S; contact_phone?: S; description?: S; notes?: S; departure_time?: S }): WaItem {
  return { id: `transport:${r.id}`, kind: "transport", name: clean(r.driver_name), phone: r.contact_phone ?? "", date: r.event_date ?? null,
    time: r.departure_time ?? null, route: r.description ?? null, notes: r.notes ?? null };
}

export function fieldWaItem(a: { id: string; event_date?: S; period?: S; meeting_point?: S; meeting_time?: S; acompanhante?: S; acompanhante_for?: S; contact_phone?: S; notes?: S; ministry_modality?: S }): WaItem {
  return { id: `field:${a.id}`, kind: "field", name: clean(a.acompanhante), phone: a.contact_phone ?? "", date: a.event_date ?? null, time: a.meeting_time ?? null,
    period: a.period ?? null, location: a.meeting_point ?? null, modality: a.ministry_modality ?? null, companionFor: a.acompanhante_for ?? null, notes: a.notes ?? null };
}

/** Só o que dá para enviar: com nome e telefone válido. */
export function sendable(item: WaItem): boolean {
  return !!waPhone(item.phone);
}

/** Atalhos da seleção em grupo: por tipo de refeição ou por quem é acompanhado. */
export function batchGroupKey(item: WaItem): string {
  if (item.kind === "meal") return item.mealType ?? "";
  if (item.kind === "field") return (item.companionFor ?? "").startsWith("esposa") ? "wife" : "sc";
  return "";
}
