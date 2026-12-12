// Balões de versículo abertos por cima da nota (pilha no topo da tela). Lógica pura:
// a mesma citação nunca abre duas vezes; só os mais novos ficam inteiros; só o ✕ fecha.
import type { CitationMatch } from "@/lib/bible-refs";

export interface OpenVerse { key: string; match: CitationMatch; collapsed: boolean }
export const MAX_FULL_VERSES = 3;
const AUTO_KEY = "notes.verseAutoOpen";

export function verseKey(m: CitationMatch): string {
  return [m.bookId, m.chapter, m.verses?.length ? m.verses.join(",") : m.verse, m.verseEnd ?? "", m.chapterEnd ?? "", m.chapterEndVerse ?? ""].join("|");
}

/** Abre (ou só reexpande, se já estiver aberto). Do 4º em diante os mais antigos encolhem. */
export function pushVerse(list: OpenVerse[], m: CitationMatch, maxFull = MAX_FULL_VERSES): OpenVerse[] {
  const key = verseKey(m);
  if (list.some((v) => v.key === key)) return list.map((v) => (v.key === key ? { ...v, collapsed: false } : v));
  const next = [...list, { key, match: m, collapsed: false }];
  let full = 0;
  for (let i = next.length - 1; i >= 0; i--) {
    const v = next[i]!;
    if (v.collapsed) continue;
    full++;
    if (full > maxFull) next[i] = { ...v, collapsed: true };
  }
  return next;
}
export const closeVerse = (list: OpenVerse[], key: string) => list.filter((v) => v.key !== key);
export const toggleVerse = (list: OpenVerse[], key: string) => list.map((v) => (v.key === key ? { ...v, collapsed: !v.collapsed } : v));

/** Texto da referência depois do nome do livro: "3:16", "3:16-18", "1:3, 5", "5:3–6:2". */
export function verseRefTail(m: CitationMatch): string {
  if (m.verses?.length) return `${m.chapter}:${m.verses.join(", ")}`;
  if (m.chapterEnd && m.chapterEnd > m.chapter) return `${m.chapter}:${m.verse}–${m.chapterEnd}:${m.chapterEndVerse ?? ""}`;
  return `${m.chapter}:${m.verse}${m.verseEnd && m.verseEnd > m.verse ? `-${m.verseEnd}` : ""}`;
}

/** Versículos pedidos dentro do capítulo da citação (`last` = último versículo existente no capítulo). */
export function versesToShow(m: CitationMatch, last: number): number[] {
  if (m.verses?.length) return [...m.verses];
  const end = m.chapterEnd && m.chapterEnd > m.chapter ? Math.max(m.verse, last) : m.verseEnd && m.verseEnd > m.verse ? m.verseEnd : m.verse;
  const out: number[] = [];
  for (let v = m.verse; v <= end; v++) out.push(v);
  return out;
}

/** "Abrir versículo ao digitar": ligado por padrão; a escolha fica neste aparelho. */
export function loadVerseAuto(): boolean { try { return localStorage.getItem(AUTO_KEY) !== "0"; } catch { return true; } }
export function saveVerseAuto(on: boolean): void { try { localStorage.setItem(AUTO_KEY, on ? "1" : "0"); } catch { /* */ } }
