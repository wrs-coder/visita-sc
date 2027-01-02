// Arquivo do Analisador (.visitasc, app "visitasc-analise") lido só no aparelho e levado à Pauta.
// Tudo é texto puro com limites: o arquivo vem de fora e vai para a pauta que os anciãos leem.

export type AnalysisBlock =
  | { t: "tiles"; items: AnalysisTile[]; duo?: string[][] }
  | { t: "list"; title: string; items: AnalysisListItem[] }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "text"; title: string; text: string; s303?: AnalysisS303 }
  | { t: "potentials"; title: string; data: AnalysisPotentials };
export interface AnalysisPerson { name: string; detail: string; ref: string }
/** Linha de lista; com `ref` o nome abre o cartão S-21 (arquivos antigos não trazem `ref`). */
export interface AnalysisListItem { name: string; detail: string; ref?: string }
/** Teto de pessoas com cartão S-21 por seção: a congregação inteira, cada pessoa uma vez. */
export const MAX_ANALYSIS_PEOPLE = 300;
/** Card do resumo; com `people` fica interativo (pessoas → cartão S-21 em `section.s21[ref]`). */
export interface AnalysisTile { key?: string; label: string; value: string; hint?: string; people?: AnalysisPerson[]; related?: { label: string; people: AnalysisPerson[] } }
/** Um único cartão de Potenciais; as páginas são as três pílulas já conhecidas. */
export interface AnalysisPotentials { total: string; counts: string[]; pages: AnalysisPage[] }
/** S-303 da última visita: só texto, redesenhado na tela (S303Official). `text` do bloco é a versão corrida para apps antigos. */
export interface AnalysisS303 { number: string; dates: string; name: string; city: string; state: string; sc: string; circuit: string; body: string; form: string; links: { text: string; url: string }[] }
export interface AnalysisPage { label: string; blocks: AnalysisBlock[] }
export interface AnalysisSection { key: string; title: string; congregation: string; period: string; createdAt: string; pages: AnalysisPage[]; s21?: Record<string, AnalysisS21> }
export interface AnalysisS21Row { m: string; p: boolean; s: string; a: boolean; h: string; c: string }
export interface AnalysisS21Card { year: number | null; rows: AnalysisS21Row[]; total: string }
export interface AnalysisS21 { name: string; birth: string; baptism: string; appt: string; status: string; sex?: "M" | "F"; group?: string; cards: AnalysisS21Card[] }
export type AnalysisRecPurpose = "elder" | "ministerial_servant";
export interface AnalysisRec { name: string; purpose: AnalysisRecPurpose; fieldGroup: string; family: string[]; s21: AnalysisS21[] }
export interface AnalysisFile { congregation: string; period: string; createdAt: string; sections: AnalysisSection[]; recs: AnalysisRec[] }

export const MAX_ANALYSIS_FILE_BYTES = 3 * 1024 * 1024;
export const SECTION_KEYS = ["summary", "monthly", "pr", "desig", "totalsCheck", "s88"] as const;

const o = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
/** Texto puro: tira marcação e caracteres de controle. */
export const plain = (v: unknown, max = 300): string =>
  (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);

/** Mesmo limite dos títulos recebidos; edição vazia ou longa é recusada, nunca truncada. */
export const MAX_ANALYSIS_TITLE = 120;
export function analysisTitle(value: string): string | null {
  const title = plain(value, value.length).trim();
  return title && title.length <= MAX_ANALYSIS_TITLE ? title : null;
}
/** Troca só o nome; páginas e referências S-21 permanecem intactas. */
export function renameAnalysis(section: AnalysisSection, value: string): AnalysisSection | null {
  const title = analysisTitle(value);
  return title ? { ...section, title } : null;
}
/** Nomes automáticos da seção do Progresso: ela pode trazer só o S-303, só o Progresso ou os dois. */
const AUTO_PROGRESS = ["Progresso das visitas", "S-303 da última visita"];
/** A chave identifica a reimportação; o título escolhido pelo SC não é sobrescrito. */
export function importTitles(file: AnalysisFile, existing: AnalysisSection[]): Record<string, string> {
  return Object.fromEntries(file.sections.map((s) => {
    const old = existing.find((a) => a.key === s.key)?.title;
    return [s.key, old == null || (s.key === "progress" && AUTO_PROGRESS.includes(old)) ? s.title : old];
  }));
}

function normPeople(raw: unknown): AnalysisPerson[] {
  return arr(raw, MAX_ANALYSIS_PEOPLE).map((y) => ({ name: plain(o(y).name, 120), detail: plain(o(y).detail, 300), ref: plain(o(y).ref, 120) })).filter((y) => y.name);
}
function normBlock(raw: unknown): AnalysisBlock | null {
  const r = o(raw);
  if (r.t === "tiles") {
    const items = arr(r.items, 30).map((x): AnalysisTile => {
      const q = o(x), t: AnalysisTile = { label: plain(q.label, 120), value: plain(q.value, 20) };
      const key = plain(q.key, 40), hint = plain(q.hint, 300);
      if (key) t.key = key;
      if (hint) t.hint = hint;
      if (Array.isArray(q.people)) {
        const people = normPeople(q.people);
        if (people.length) t.people = people;
      }
      const rel = o(q.related);
      if (Array.isArray(rel.people)) {
        const people = normPeople(rel.people);
        if (people.length) t.related = { label: plain(rel.label, 120) || "Anciãos e servos sem estudos", people };
      }
      return t;
    });
    const duo = arr(r.duo, 30).map((pair) => arr(pair, 2).map((x) => plain(x, 40))).filter((pair) => pair.length === 2);
    return { t: "tiles", items, ...(duo.length ? { duo } : {}) };
  }
  if (r.t === "list") return { t: "list", title: plain(r.title, 120), items: arr(r.items, 400).map((x) => { const ref = plain(o(x).ref, 120); return { name: plain(o(x).name, 120), detail: plain(o(x).detail, 300), ...(ref ? { ref } : {}) }; }).filter((x) => x.name) };
  if (r.t === "table") return { t: "table", head: arr(r.head, 20).map((x) => plain(x, 40)), rows: arr(r.rows, 300).map((row) => arr(row, 20).map((x) => plain(x, 80))) };
  if (r.t === "text") {
    const s303 = normS303(r.s303);
    return { t: "text", title: plain(r.title, 120), text: plain(r.text, 5000), ...(s303 ? { s303 } : {}) };
  }
  if (r.t === "potentials") {
    const d = o(r.data), pages = arr(d.pages, 3).map(normPage).filter((p) => p.blocks.length);
    if (!pages.length) return null;
    return { t: "potentials", title: plain(r.title, 120) || "Potenciais designações", data: { total: plain(d.total, 20), counts: arr(d.counts, 3).map((x) => plain(x, 20)), pages } };
  }
  return null;
}
/** Só endereços oficiais (https, jw.org) viram link; o resto continua como texto. */
export function officialUrl(v: unknown): string {
  try {
    const u = new URL(plain(v, 500));
    return u.protocol === "https:" && !u.username && !u.password && /(^|\.)jw\.org$/.test(u.hostname) ? u.href : "";
  } catch { return ""; }
}
function normS303(raw: unknown): AnalysisS303 | null {
  const r = o(raw), body = plain(r.body, 5000).trim();
  if (!body) return null;
  return {
    number: plain(r.number, 120), dates: plain(r.dates, 120), name: plain(r.name, 120), city: plain(r.city, 120), state: plain(r.state, 120),
    sc: plain(r.sc, 120), circuit: plain(r.circuit, 120), body, form: plain(r.form, 24),
    links: arr(r.links, 20).map((x) => ({ text: plain(o(x).text, 200), url: officialUrl(o(x).url) })).filter((x) => x.text && x.url),
  };
}
function normPage(raw: unknown): AnalysisPage {
  const r = o(raw);
  return { label: plain(r.label, 60) || "Página", blocks: arr(r.blocks, 40).map(normBlock).filter((b): b is AnalysisBlock => !!b) };
}
/** Seção já gravada no cartão da pauta (ou vinda do arquivo). */
export function normalizeSection(raw: unknown): AnalysisSection | null {
  const r = o(raw);
  const key = plain(r.key, 30);
  if (!key) return null;
  const pages = arr(r.pages, 40).map(normPage).filter((p) => p.blocks.length);
  if (!pages.length) return null;
  const out: AnalysisSection = { key, title: plain(r.title, 120) || "Análise", congregation: plain(r.congregation, 120), period: plain(r.period, 80), createdAt: plain(r.createdAt, 40), pages };
  const s21: Record<string, AnalysisS21> = {};
  Object.entries(o(r.s21)).slice(0, MAX_ANALYSIS_PEOPLE).forEach(([k, v]) => { const ref = plain(k, 120), c = normS21(v); if (ref && c) s21[ref] = c; });
  if (Object.keys(s21).length) out.s21 = s21;
  return out;
}
function normS21(raw: unknown): AnalysisS21 | null {
  const r = o(raw);
  const name = plain(r.name, 120);
  if (!name) return null;
  return {
    name, birth: plain(r.birth, 20), baptism: plain(r.baptism, 20), appt: plain(r.appt, 40), status: plain(r.status, 60),
    ...(r.sex === "M" || r.sex === "F" ? { sex: r.sex } : {}), ...(plain(r.group, 60) ? { group: plain(r.group, 60) } : {}),
    cards: arr(r.cards, 6).map((c) => {
      const q = o(c);
      const y = Number(q.year);
      return {
        year: Number.isInteger(y) && y > 1900 && y < 3000 ? y : null, total: plain(q.total, 20),
        rows: arr(q.rows, 12).map((row) => {
          if (Array.isArray(row)) return { m: plain(row[0], 20), p: row[1] === true, s: plain(row[2], 10), a: row[3] === true, h: plain(row[4], 10), c: plain(row[5], 200) };
          const x = o(row);
          return { m: plain(x.m, 20), p: x.p === true, s: plain(x.s, 10), a: x.a === true, h: plain(x.h, 10), c: plain(x.c, 200) };
        }),
      };
    }),
  };
}
export function normalizeS21List(raw: unknown): AnalysisS21[] {
  return arr(raw, 12).map(normS21).filter((x): x is AnalysisS21 => !!x);
}

/** Lê o arquivo do Analisador; lança erro com mensagem simples quando não é um arquivo válido. */
export function parseAnalysisFile(text: string): AnalysisFile {
  if (text.length > MAX_ANALYSIS_FILE_BYTES) throw new Error("O arquivo é grande demais.");
  let d: Record<string, unknown>;
  try { d = o(JSON.parse(text)); } catch { throw new Error("Este arquivo não é do Analisador."); }
  if (d.app !== "visitasc-analise") throw new Error("Este arquivo não é do Analisador. Use “Enviar para a Pauta” no Analisador.");
  const congregation = plain(d.congregation, 120), period = plain(d.period, 80), createdAt = plain(d.createdAt, 40);
  const sections = arr(d.sections, 10).map((s) => normalizeSection({ ...o(s), congregation, period, createdAt })).filter((s): s is AnalysisSection => !!s);
  const recs = arr(d.recs, 30).map((x): AnalysisRec | null => {
    const r = o(x);
    const name = plain(r.name, 120);
    if (!name) return null;
    return {
      name, purpose: r.purpose === "ministerial_servant" ? "ministerial_servant" : "elder", fieldGroup: plain(r.fieldGroup, 120),
      family: arr(r.family, 10).map((f) => plain(f, 120)).filter(Boolean), s21: normalizeS21List(r.s21),
    };
  }).filter((x): x is AnalysisRec => !!x);
  if (!sections.length && !recs.length) throw new Error("O arquivo não tem informações para importar.");
  return { congregation, period, createdAt, sections, recs };
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !["de", "da", "do", "das", "dos", "e"].includes(w));
/** Semelhança de nomes sem acentos e sem ordem: parte dos nomes do menor que aparece no maior. */
export function nameScore(a: string, b: string): number {
  const x = norm(a), y = norm(b);
  if (!x.length || !y.length) return 0;
  const [small, big] = x.length <= y.length ? [x, y] : [y, x];
  const hit = small.filter((w) => big.includes(w)).length;
  const firstOk = x[0] === y[0];
  return (hit / small.length) * (firstOk ? 1 : 0.6);
}
/** Melhor nome da pauta para um S-21 (id), ou null quando nenhum parece o mesmo irmão. */
export function bestMatch(name: string, candidates: { id: string; name: string }[]): string | null {
  let best: string | null = null, top = 0;
  for (const c of candidates) { const s = nameScore(name, c.name); if (s > top) { top = s; best = c.id; } }
  return top >= 0.66 ? best : null;
}

/** Subcard escolhido: página `page` da seção `from`. */
export interface SubRef { from: string; page: number }
/** Layout da importação: para cada seção de destino, a lista ordenada de subcards. */
export type ImportLayout = Record<string, SubRef[]>;

export function defaultLayout(file: AnalysisFile): ImportLayout {
  return Object.fromEntries(file.sections.map((s) => [s.key, s.pages.map((_, page) => ({ from: s.key, page }))]));
}

/** Move um subcard para outra seção (no fim) ou para outra posição na mesma. */
export function moveSub(layout: ImportLayout, from: string, index: number, to: string, toIndex?: number): ImportLayout {
  const src = (layout[from] ?? []).slice();
  const [it] = src.splice(index, 1);
  if (!it) return layout;
  const next = { ...layout, [from]: src };
  const dst = (from === to ? src : (layout[to] ?? []).slice());
  const at = toIndex == null ? dst.length : Math.max(0, Math.min(dst.length, toIndex));
  dst.splice(at, 0, it);
  next[to] = dst;
  return next;
}

/** Monta as seções finais: só subcards escolhidos, na ordem do SC; um subcard vindo de outra seção leva o nome dela. */
export function composeSections(file: AnalysisFile, layout: ImportLayout, off: Set<string> = new Set()): AnalysisSection[] {
  const byKey = new Map(file.sections.map((s) => [s.key, s]));
  const out: AnalysisSection[] = [];
  for (const s of file.sections) {
    const refs = (layout[s.key] ?? []).filter((r) => !off.has(`${r.from}:${r.page}`));
    const pages: AnalysisPage[] = [];
    const s21: Record<string, AnalysisS21> = {};
    for (const r of refs) {
      const src = byKey.get(r.from), p = src?.pages[r.page];
      if (!src || !p) continue;
      pages.push(r.from === s.key ? p : { ...p, label: plain(`${src.title} · ${p.label}`, 60) });
      if (src.s21) Object.assign(s21, src.s21);
    }
    if (!pages.length) continue;
    const sec: AnalysisSection = { ...s, pages };
    delete sec.s21;
    if (Object.keys(s21).length) sec.s21 = s21;
    out.push(sec);
  }
  return out;
}
