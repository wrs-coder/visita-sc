// Alunos da escola: arquivo próprio da extensão (.json), Excel e Word → lista para conferir antes de gravar.
import { SchoolFileError, docxParagraphs, docxXml, readSheets, type FileLike } from "./files";
import { congKey, foldName, type StudentRow } from "./model";
import { decideSex, type Sex } from "./name-sex";

export const SCHOOL_FILE_FORMAT = "visita-sc-jwhub-pioneer-school";
export interface DraftStudent {
  full_name: string; congregation: string; congregation_number: string | null; phone: string | null; email: string | null;
  sex: Sex | null; sex_source: string | null; privilege: "elder" | "ms" | null; age: number | null;
  pioneer_start: string | null; last_school: string | null; attended: boolean | null; check_reason: string | null;
}
type Raw = { name?: string; congregation?: string; number?: string; phone?: string; email?: string; age?: string; start?: string; last?: string; reason?: string; role?: string; sex?: string };
const clean = (v: unknown, max = 200) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const NEVER = /^(nunca( cursou)?|never|nenhum[ao]?(\s*\(a\))?|none|ningun[ao]|nao|no|-|—)$/;
const UNKNOWN = /^(nao informado|desconhecido|unknown|\?)$/;

function toDraft(r: Raw, check: boolean): DraftStudent | null {
  let name = clean(r.name, 160), congregation = clean(r.congregation, 120), number = clean(r.number, 12) || null;
  if (name.length < 3 || !/\p{L}/u.test(name)) return null;
  const inCong = /^(.*?)\s*\((\d{3,8})\)$/.exec(congregation);
  if (inCong) { congregation = (inCong[1] ?? "").trim(); number ??= inCong[2] ?? null; }
  const comma = /^([^,]+),\s*(.+)$/.exec(name);
  if (comma) name = `${comma[2]} ${comma[1]}`.trim();
  const role = foldName(clean(r.role)), sexText = foldName(clean(r.sex));
  const privilege = /anciao|\belder|anciano/.test(role) ? "elder" : /servo|ministerial/.test(role) ? "ms" : null;
  const hubSex: Sex | null = /^(m|masc|homem|irmao|male|man|hombre|varon)/.test(sexText) ? "m" : /^(f|mulher|irma|woman|mujer)/.test(sexText) ? "f" : null;
  const last = clean(r.last, 60), lastF = foldName(last);
  const never = NEVER.test(lastF), unknown = UNKNOWN.test(lastF);
  const age = Number(clean(r.age).replace(",", "."));
  return {
    full_name: name, congregation, congregation_number: number, phone: clean(r.phone, 40) || null, email: clean(r.email, 160) || null,
    ...decideSex({ privilege, hubSex, fullName: name }), privilege, age: clean(r.age) && age >= 0 && age <= 120 ? Math.round(age * 10) / 10 : null,
    pioneer_start: clean(r.start, 60) || null, last_school: last && !never && !unknown ? last : null,
    attended: never ? false : last && !unknown ? true : null,
    check_reason: clean(r.reason, 500) || (check ? "—" : null),
  };
}

const HEADERS: Array<[keyof Raw, RegExp]> = [
  ["reason", /^motivo|reason/], ["last", /ultima.*escola|escola.*pioneir|last.*school|ultima.*escuela/], ["start", /inicio|start/], ["age", /idade|\bage\b|edad/],
  ["phone", /telefone|celular|phone|whats|telefono|movil/], ["email", /e-?mail|correo/], ["role", /designac|privilegio|ancia|funcao/], ["sex", /^sexo|^sex$|genero|gender/],
  ["number", /^numero|^n[ºo°.]|^number/], ["congregation", /congrega/], ["name", /nome|aluno|name|nombre|pioneiro/],
];
function headerMap(row: string[]): Map<number, keyof Raw> | null {
  const map = new Map<number, keyof Raw>();
  row.forEach((c, i) => { const f = foldName(c); const hit = f && HEADERS.find(([k, re]) => re.test(f) && ![...map.values()].includes(k)); if (hit) map.set(i, hit[0]); });
  const keys = [...map.values()];
  return keys.includes("name") && keys.length >= 2 ? map : null;
}
/** Linhas em colunas: acha o cabeçalho pelos títulos (em qualquer ordem). */
export function rowsToDrafts(rows: string[][], check = false): DraftStudent[] {
  const at = rows.slice(0, 20).findIndex((r) => headerMap(r));
  if (at < 0) return [];
  const map = headerMap(rows[at] ?? []) ?? new Map<number, keyof Raw>();
  const out: DraftStudent[] = [];
  for (const row of rows.slice(at + 1)) {
    const raw: Raw = {};
    for (const [i, k] of map) raw[k] = row[i] ?? "";
    const d = toDraft(raw, check);
    if (d) out.push(d);
  }
  return out;
}
/** Texto livre: "Nome — Congregação (12345) — 9xx xxx xxx"; um título "Congregação X" vale para os nomes abaixo. */
export function linesToDrafts(lines: string[]): DraftStudent[] {
  const out: DraftStudent[] = [];
  let current = "";
  for (const line of lines) {
    const h = /^congrega[cç][aã]o:?\s+(.+)$/i.exec(line);
    if (h) { current = h[1] ?? ""; continue; }
    const cols = line.replace(/^\s*(?:\d{1,3}[.)ºª-]|[•●-])\s*/, "").split(/\t+|\s+[-–—/|;]\s+|;/).map((x) => x.trim()).filter(Boolean);
    const phone = cols.find((c) => /^\+?[\d\s().-]{7,}$/.test(c)), email = cols.find((c) => /@/.test(c));
    const rest = cols.filter((c) => c !== phone && c !== email);
    const congregation = rest[1] ?? current;
    const name = rest[0] ?? "";
    if (!congregation || name.split(" ").length < 2 || name.split(" ").length > 8 || /[:!?]/.test(name)) continue;
    const d = toDraft({ name, congregation, phone: phone?.replace(/^tel\.?\s*/i, "") ?? "", email: email ?? "" }, false);
    if (d) out.push(d);
  }
  return out;
}

export function parseSchoolFile(json: unknown): DraftStudent[] | null {
  const f = json as { format?: unknown; version?: unknown; people?: unknown } | null;
  if (!f || f.format !== SCHOOL_FILE_FORMAT || !Array.isArray(f.people)) return null;
  const out: DraftStudent[] = [];
  for (const item of f.people.slice(0, 1000)) {
    const p = (item ?? {}) as Record<string, unknown>;
    const d = toDraft({
      name: clean(p["fullName"]), congregation: clean(p["congregation"]), number: clean(p["number"]), phone: clean(p["phone"]), email: clean(p["email"]), age: clean(p["age"]),
      start: clean(p["pioneerStart"]), last: clean(p["lastSchool"]), reason: clean(p["reason"], 500), role: p["role"] === "elder" ? "elder" : p["role"] === "ms" ? "ministerial" : "", sex: clean(p["sex"]),
    }, p["status"] === "check");
    if (d) out.push(d);
  }
  return out;
}

export async function readStudentFile(file: FileLike): Promise<DraftStudent[]> {
  const name = file.name.toLowerCase();
  if (file.size > 10 * 1024 * 1024) throw new SchoolFileError("tooLarge");
  if (/\.(doc|xls)$/.test(name)) throw new SchoolFileError("oldDoc");
  const buf = await file.arrayBuffer();
  let out: DraftStudent[] = [];
  if (name.endsWith(".json")) {
    let json: unknown;
    try { json = JSON.parse(new TextDecoder().decode(buf).replace(/^\uFEFF/, "")); } catch (err) { console.error("[Escola] arquivo .json:", err); throw new SchoolFileError("format"); }
    const got = parseSchoolFile(json);
    if (!got) throw new SchoolFileError("format");
    out = got;
  } else if (name.endsWith(".xlsx")) {
    for (const s of await readSheets(buf)) { const n = foldName(s.name); if (n !== "resumo") out.push(...rowsToDrafts(s.rows, n === "conferir")); }
  } else if (name.endsWith(".docx")) {
    const xml = await docxXml(buf);
    const tables = (xml.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g) ?? []).map((t) => (t.match(/<w:tr\b[^>]*?>[\s\S]*?<\/w:tr>/g) ?? []).map((tr) => (tr.match(/<w:tc\b[^>]*?>[\s\S]*?<\/w:tc>/g) ?? []).map((c) => docxParagraphs(c).join(" ").trim())));
    for (const t of tables) { const got = rowsToDrafts(t); out.push(...(got.length ? got : linesToDrafts(t.map((r) => r.filter(Boolean).join("\t"))))); }
    out.push(...linesToDrafts(docxParagraphs(xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, "")).flatMap((p) => p.split("\n"))));
  } else throw new SchoolFileError("format");
  // Repetido dentro do mesmo arquivo (mesmo nome e congregação) entra uma vez.
  const seen = new Set<string>();
  out = out.filter((d) => { const k = `${foldName(d.full_name)}|${congKey(d)}`; if (seen.has(k)) return false; seen.add(k); return true; });
  if (!out.length) throw new SchoolFileError("empty");
  return out;
}

export type MatchKind = "new" | "update" | "answered" | "same";
export interface StudentMatch { draft: DraftStudent; current: StudentRow | null; kind: MatchKind; patch: Partial<StudentRow> }
const FIELDS = ["phone", "email", "privilege", "age", "pioneer_start", "last_school", "attended", "congregation_number"] as const;
/** Liga aos alunos já inscritos (nome + congregação). Quem respondeu não muda; marca de sexo feita à mão fica. */
export function matchStudents(drafts: DraftStudent[], existing: StudentRow[]): StudentMatch[] {
  const congNames = (s: { congregation: string; congregation_number?: string | null }) => [congKey(s), foldName(s.congregation)];
  return drafts.map((draft) => {
    const current = existing.find((s) => foldName(s.full_name) === foldName(draft.full_name) && congNames(s).some((k) => k && congNames(draft).includes(k))) ?? null;
    if (!current) return { draft, current, kind: "new", patch: {} };
    if (current.status !== "pending") return { draft, current, kind: "answered", patch: {} };
    const patch: Partial<StudentRow> = {};
    for (const k of FIELDS) { const v = draft[k]; if (v != null && v !== current[k]) (patch as Record<string, unknown>)[k] = v; }
    if (draft.privilege && current.sex !== "m") Object.assign(patch, { sex: "m", sex_source: "privilege" });
    else if (current.sex_source !== "manual" && draft.sex && (draft.sex_source === "jwhub" || !current.sex) && draft.sex !== current.sex) Object.assign(patch, { sex: draft.sex, sex_source: draft.sex_source });
    return { draft, current, kind: Object.keys(patch).length ? "update" : "same", patch };
  });
}
