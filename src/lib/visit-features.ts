// Regra única dos recursos da semana da visita e dos campos pedidos aos
// anciãos. Sem escolha (null/ausente) = tudo ligado e todos os campos, como
// sempre foi. Ocultar nunca apaga: só deixa de mostrar.

export const FEATURE_TREE = [
  { key: "meals" },
  { key: "transport" },
  { key: "studies" },
  { key: "field" },
  { key: "meetings", children: ["midweek", "weekend", "pioneer", "elders"] },
  { key: "elderProgram", children: ["pastoral", "encouragement", "recommendations", "local"] },
  { key: "agenda" },
  { key: "checklist" },
] as const;

export type FeatureGroup = (typeof FEATURE_TREE)[number];
type ChildOf<G> = G extends { children: readonly (infer C)[] } ? C : never;
export type FeatureKey = FeatureGroup["key"] | ChildOf<FeatureGroup>;

export const FEATURE_KEYS: FeatureKey[] = FEATURE_TREE.flatMap((g) => [g.key, ...("children" in g ? g.children : [])]);
const KEY_SET = new Set<string>(FEATURE_KEYS);

function childrenOf(key: FeatureKey): readonly FeatureKey[] {
  const g = FEATURE_TREE.find((x) => x.key === key);
  return g && "children" in g ? g.children : [];
}
function parentOf(key: FeatureKey): FeatureKey | null {
  for (const g of FEATURE_TREE) if ("children" in g && (g.children as readonly string[]).includes(key)) return g.key;
  return null;
}

/** Lista limpa de recursos desligados (ignora chaves desconhecidas e repetidas). */
export function normalizeDisabled(x: unknown): FeatureKey[] {
  const raw = Array.isArray(x) ? x : x && typeof x === "object" ? (x as { disabled?: unknown }).disabled : null;
  if (!Array.isArray(raw)) return [];
  const out: FeatureKey[] = [];
  for (const k of raw) if (typeof k === "string" && KEY_SET.has(k) && !out.includes(k as FeatureKey)) out.push(k as FeatureKey);
  return out;
}

/** Exceções de uma visita: { chave: true (ligar) | false (desligar) }. */
export function normalizeOverrides(x: unknown): Partial<Record<FeatureKey, boolean>> {
  const out: Partial<Record<FeatureKey, boolean>> = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    if (KEY_SET.has(k) && typeof v === "boolean") out[k as FeatureKey] = v;
  }
  return out;
}

/** Escolha da conta + exceções da visita = o que fica desligado nesta visita. */
export function effectiveDisabled(account: readonly FeatureKey[], overrides: Partial<Record<FeatureKey, boolean>> = {}): FeatureKey[] {
  const set = new Set<FeatureKey>(account);
  for (const k of FEATURE_KEYS) {
    const v = overrides[k];
    if (v === true) set.delete(k);
    else if (v === false) set.add(k);
  }
  return FEATURE_KEYS.filter((k) => set.has(k));
}

/** O recurso aparece? Uma parte some com o recurso inteiro; o recurso some se todas as partes somem. */
export function featureOn(disabled: readonly string[] | null | undefined, key: FeatureKey): boolean {
  if (!disabled || disabled.length === 0) return true;
  if (disabled.includes(key)) return false;
  const parent = parentOf(key);
  if (parent && disabled.includes(parent)) return false;
  const kids = childrenOf(key);
  if (kids.length > 0 && kids.every((c) => disabled.includes(c))) return false;
  return true;
}

/** Liga/desliga um recurso. Religar o recurso inteiro devolve as partes como estavam. */
export function toggleFeature(disabled: readonly FeatureKey[], key: FeatureKey, on: boolean): FeatureKey[] {
  const set = new Set<FeatureKey>(disabled);
  if (on) {
    set.delete(key);
    const parent = parentOf(key);
    if (parent) set.delete(parent);
    const kids = childrenOf(key);
    // Todas as partes desligadas = recurso desligado; religar o recurso religa as partes.
    if (kids.length > 0 && kids.every((c) => set.has(c))) kids.forEach((c) => set.delete(c));
  } else set.add(key);
  return FEATURE_KEYS.filter((k) => set.has(k));
}

// ---------- Campos pedidos aos anciãos ----------

export const REQUEST_PARTS = {
  meals: { kind: "program", feature: "meals", fields: ["host_name", "location", "contact_phone"], locked: ["host_name"] },
  transport: { kind: "program", feature: "transport", fields: ["driver_name", "contact_phone", "notes"], locked: ["driver_name"] },
  studies: { kind: "program", feature: "studies", fields: ["acompanhante", "meeting_point", "contact_phone"], locked: ["acompanhante"] },
  midweek: { kind: "meetings", feature: "midweek", fields: ["chairman", "closing_prayer"], locked: [] },
  weekend: { kind: "meetings", feature: "weekend", fields: ["chairman"], locked: [] },
  pioneer: { kind: "meetings", feature: "pioneer", fields: ["opening_prayer", "closing_prayer", "location"], locked: [] },
  elders: { kind: "meetings", feature: "elders", fields: ["opening_prayer", "closing_prayer", "location"], locked: [] },
  pastoral: { kind: "elderProgram", feature: "pastoral", fields: ["companion", "family_name", "address", "family_members", "spiritual_info"], locked: ["family_name"] },
  encouragement: { kind: "elderProgram", feature: "encouragement", fields: ["person_name", "address", "contact", "health_info", "spiritual_info"], locked: ["person_name"] },
  recommendations: { kind: "elderProgram", feature: "recommendations", fields: ["full_name", "family_members", "field_group", "info"], locked: ["full_name"] },
  local: { kind: "elderProgram", feature: "local", fields: ["suggested_by", "subject", "sources", "info"], locked: ["subject"] },
  checklist: { kind: "checklist", feature: "checklist", fields: ["link_or_notes"], locked: [] },
} as const satisfies Record<string, { kind: TemplateKind; feature: FeatureKey; fields: readonly string[]; locked: readonly string[] }>;

export type TemplateKind = "program" | "meetings" | "elderProgram" | "checklist";
export type RequestPart = keyof typeof REQUEST_PARTS;
export type RequestedMap = Partial<Record<RequestPart, string[]>>;
export const REQUEST_PART_KEYS = Object.keys(REQUEST_PARTS) as RequestPart[];
export const TEMPLATE_KINDS: TemplateKind[] = ["program", "meetings", "elderProgram", "checklist"];

export function partsOfKind(kind: TemplateKind): RequestPart[] {
  return REQUEST_PART_KEYS.filter((p) => REQUEST_PARTS[p].kind === kind);
}

/** Mapa limpo parte → campos pedidos. Parte ausente = todos os campos. Campo travado sempre entra. */
export function normalizeRequested(x: unknown, kind?: TemplateKind): RequestedMap {
  const out: RequestedMap = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const part of REQUEST_PART_KEYS) {
    const def = REQUEST_PARTS[part];
    if (kind && def.kind !== kind) continue;
    const raw = (x as Record<string, unknown>)[part];
    if (!Array.isArray(raw)) continue;
    const all = def.fields as readonly string[];
    const picked = all.filter((f) => raw.includes(f) || (def.locked as readonly string[]).includes(f));
    out[part] = picked;
  }
  return out;
}

/** O ancião vê este campo? O superintendente vê sempre. */
export function fieldRequested(requested: RequestedMap | null | undefined, part: RequestPart, field: string, isSuper: boolean): boolean {
  if (isSuper) return true;
  const list = requested?.[part];
  if (!Array.isArray(list)) return true;
  if ((REQUEST_PARTS[part].locked as readonly string[]).includes(field)) return true;
  return list.includes(field);
}

/** Campo com texto que os anciãos não veem (selo "Oculto para os anciãos" do superintendente). */
export function hiddenFromElders(requested: RequestedMap | null | undefined, part: RequestPart, field: string): boolean {
  return !fieldRequested(requested, part, field, false);
}

/** Quantos campos pedidos ainda estão vazios numa linha. */
export function missingRequested(requested: RequestedMap | null | undefined, part: RequestPart, row: Record<string, unknown>): number {
  let n = 0;
  for (const f of REQUEST_PARTS[part].fields) {
    if (!fieldRequested(requested, part, f, false)) continue;
    const v = row[f];
    if (typeof v !== "string" || !v.trim()) n++;
  }
  return n;
}

// ---------- Retrato enviado aos acessos (anciãos, esposa, resumo) ----------

export type VisitAccess = {
  /** Desligados nesta visita (conta + exceções). */
  disabled: FeatureKey[];
  /** Exceções só desta visita. */
  overrides: Partial<Record<FeatureKey, boolean>>;
  /** Campos pedidos aos anciãos, por parte. */
  requested: RequestedMap;
};

export const OPEN_ACCESS: VisitAccess = { disabled: [], overrides: {}, requested: {} };

type Rows = Array<Record<string, unknown>>;
type SnapshotLike = {
  meals?: unknown; mealDayNotes?: unknown; field?: unknown; fieldMeetings?: unknown; transport?: unknown;
  checklist?: unknown; midweek?: unknown; weekend?: unknown; pioneer?: unknown; elders?: unknown;
  elderProgram?: unknown;
};

function strip(rows: unknown, requested: RequestedMap, part: RequestPart): unknown {
  if (!Array.isArray(rows) || !Array.isArray(requested[part])) return rows;
  return (rows as Rows).map((r) => {
    const next = { ...r };
    for (const f of REQUEST_PARTS[part].fields) if (!fieldRequested(requested, part, f, false) && f in next) next[f] = null;
    return next;
  });
}

/**
 * Tira do retrato o que está desligado (para todos) e, para quem não é o
 * superintendente, os campos que ele não pediu. Devolve um objeto novo.
 */
export function applyAccessToSnapshot<T extends SnapshotLike>(snap: T, access: VisitAccess, opts: { stripFields: boolean }): T {
  const d = access.disabled;
  const on = (k: FeatureKey) => featureOn(d, k);
  const rq = opts.stripFields ? access.requested : {};
  const out: SnapshotLike = { ...snap };
  if (!on("meals")) { out.meals = []; out.mealDayNotes = []; } else out.meals = strip(snap.meals, rq, "meals");
  out.transport = on("transport") ? strip(snap.transport, rq, "transport") : [];
  out.field = on("studies") ? strip(snap.field, rq, "studies") : [];
  if (!on("field")) out.fieldMeetings = [];
  out.checklist = on("checklist") ? strip(snap.checklist, rq, "checklist") : [];
  out.midweek = on("midweek") ? strip(snap.midweek, rq, "midweek") : [];
  out.weekend = on("weekend") ? strip(snap.weekend, rq, "weekend") : [];
  out.pioneer = on("pioneer") ? strip(snap.pioneer, rq, "pioneer") : [];
  out.elders = on("elders") ? strip(snap.elders, rq, "elders") : [];
  const ep = snap.elderProgram as (Record<string, unknown> & { sections?: Record<string, string> }) | null | undefined;
  if (ep) {
    if (!on("elderProgram")) out.elderProgram = null;
    else {
      const next: Record<string, unknown> = { ...ep, sections: { ...(ep.sections ?? {}) } };
      for (const sec of ["pastoral", "encouragement", "recommendations", "local"] as const) {
        if (!on(sec)) { next[sec] = []; (next["sections"] as Record<string, string>)[sec] = ""; }
        else next[sec] = strip(ep[sec], rq, sec);
      }
      out.elderProgram = next;
    }
  }
  return out as T;
}
