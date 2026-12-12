// Preenchimento automático dos oradores da reunião a partir de uma lista colada (um por linha, em ordem).
// Regras: cântico sozinho não recebe nome; "Cântico e oração" recebe; "Comentários iniciais" e
// "Comentários finais" usam o mesmo nome (uma linha só); todas as outras partes recebem um nome.
// Dois nomes na mesma linha ("A e B" ou "A/B") = parte de demonstração, aceitos juntos como "A / B".
// O conselho não é parte guardada, então nunca entra na contagem.
import type { MeetingPart } from "./meeting-store";

const PRAYER = /ora[cç][aã]o|prayer|oraci[oó]n/i;

/** Parte que recebe orador? */
export function takesSpeaker(p: MeetingPart): boolean {
  if (p.kind === "song") return PRAYER.test(p.theme);
  return true;
}

/** Limpa uma linha: tira numeração ("1.", "2 -"), e junta pares de demonstração como "A / B". */
export function normalizeSpeakerLine(line: string): string {
  const s = line.replace(/^\s*\d{1,2}\s*[.)\-–:]\s*/, "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  const pair = s.split(/\s*\/\s*|\s+e\s+|\s+&\s+/i).map((x) => x.trim()).filter(Boolean);
  return (pair.length >= 2 ? pair.slice(0, 2).join(" / ") : s).slice(0, 120);
}

export function parseSpeakerLines(text: string): string[] {
  return text.split(/\r?\n/).map(normalizeSpeakerLine).filter(Boolean).slice(0, 80);
}

export interface SpeakerAssignment { byId: Map<string, string>; used: number; missing: number; extra: number }

/** Distribui os nomes nas partes na ordem mostrada. `skip` = partes já preenchidas automaticamente (ex.: SC). */
export function assignSpeakers(parts: MeetingPart[], names: string[], skip: Set<string> = new Set()): SpeakerAssignment {
  const byId = new Map<string, string>();
  let i = 0, missing = 0;
  let commentsName: string | null = null;
  for (const p of parts) {
    if (skip.has(p.id) || !takesSpeaker(p)) continue;
    if (p.kind === "comments") {
      if (commentsName == null) { if (i < names.length) commentsName = names[i++]; else { missing++; continue; } }
      byId.set(p.id, commentsName);
      continue;
    }
    if (i < names.length) byId.set(p.id, names[i++]); else missing++;
  }
  return { byId, used: i, missing, extra: Math.max(0, names.length - i) };
}

// ---- Lista única do diálogo "Oradores": o que já está preenchido e o que vai entrar ----
/** program/sc = veio do Programa da visita ou é o superintendente (travado); typed = digitado à mão; new = entra pela lista. */
export type SpeakerOrigin = "program" | "sc" | "typed" | "new" | "empty";
export interface SpeakerRow { id: string; theme: string; name: string; origin: SpeakerOrigin }
export interface SpeakerPlan {
  rows: SpeakerRow[]; byId: Map<string, string>;
  /** Já preenchidos (travados + digitados mantidos), novos pela lista, e ainda sem nome. */
  filled: number; fresh: number; empty: number;
  /** Nomes que faltam para as partes vazias e nomes sobrando na lista. */
  missing: number; extra: number;
}

/**
 * Distribui a lista SOMENTE nas partes sem orador, na ordem.
 * - `locked`: nomes vindos do Programa da visita/superintendente: nunca são trocados.
 * - Nomes digitados à mão ficam, a menos que `replaceTyped` esteja ligado.
 * - Comentários iniciais e finais usam o mesmo nome; se um deles já tem nome, a lista não gasta um nome com o outro.
 */
export function planSpeakers(parts: MeetingPart[], names: string[], locked: ReadonlyMap<string, "program" | "sc"> = new Map(), replaceTyped = false): SpeakerPlan {
  const rows: SpeakerRow[] = [];
  const byId = new Map<string, string>();
  let i = 0, missing = 0;
  const keeps = (p: MeetingPart) => locked.has(p.id) || (!replaceTyped && !!p.assigned.trim());
  let commentsName: string | null = parts.find((p) => p.kind === "comments" && keeps(p))?.assigned.trim() || null;
  const commentsFromList = commentsName == null;
  let commentsMissed = false;
  for (const p of parts) {
    if (!takesSpeaker(p)) continue;
    const lock = locked.get(p.id);
    if (lock) { rows.push({ id: p.id, theme: p.theme, name: p.assigned, origin: lock }); continue; }
    if (keeps(p)) { rows.push({ id: p.id, theme: p.theme, name: p.assigned, origin: "typed" }); continue; }
    let name: string | null = null;
    if (p.kind === "comments") {
      if (commentsName == null && i < names.length) commentsName = names[i++] ?? null;
      name = commentsName;
      // Sem lista ainda: comentários vazios só herdam o nome que já existe no outro comentário.
      if (name == null && !commentsMissed) { missing++; commentsMissed = true; }
    } else if (i < names.length) name = names[i++] ?? null;
    else missing++;
    if (name != null && (names.length > 0 || !commentsFromList)) { byId.set(p.id, name); rows.push({ id: p.id, theme: p.theme, name, origin: "new" }); }
    else rows.push({ id: p.id, theme: p.theme, name: "", origin: "empty" });
  }
  const fresh = rows.filter((r) => r.origin === "new").length;
  const empty = rows.filter((r) => r.origin === "empty").length;
  return { rows, byId, filled: rows.length - fresh - empty, fresh, empty, missing, extra: Math.max(0, names.length - i) };
}
