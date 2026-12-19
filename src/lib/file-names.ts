// Nomes de arquivo legíveis para o que o app exporta (PDF, imagem, planilha).
// Só tira o que o sistema de arquivos não aceita; acentos e espaços ficam.
const BAD = /[\\/:*?"<>|\u0000-\u001F]+/g;
const tidy = (s: string | null | undefined) => (s ?? "").replace(BAD, " ").replace(/\s+/g, " ").trim();

/** "Programação da visita - Central.pdf": junta as partes preenchidas com " - ". */
export function docFileName(parts: ReadonlyArray<string | null | undefined>, ext: string): string {
  const base = parts.map(tidy).filter(Boolean).join(" - ").slice(0, 120).trim() || "Documento";
  return `${base}.${ext.replace(/^\./, "")}`;
}

const utc = (iso: string) => { const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`); return Number.isNaN(d.getTime()) ? null : d; };
const lang3 = (lang?: string) => { const l = (lang ?? "pt").toLowerCase(); return l.startsWith("en") ? "en" : l.startsWith("es") ? "es" : "pt"; };
const monthName = (d: Date, lang: string) => new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : lang, { month: "long", timeZone: "UTC" }).format(d);

/** Segunda a domingo da semana em que a data cai (datas ISO). */
export function weekOf(dateIso: string): { start: string; end: string } | null {
  const d = utc(dateIso);
  if (!d) return null;
  const start = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000);
  const end = new Date(start.getTime() + 6 * 86_400_000);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

/** "Semana de 14 a 20 de dezembro" (ou "Semana de 28 de dezembro a 3 de janeiro"). */
export function weekRangeLabel(startIso: string, endIso: string, lang?: string): string {
  const a = utc(startIso), b = utc(endIso), l = lang3(lang);
  if (!a || !b) return "";
  const d1 = a.getUTCDate(), d2 = b.getUTCDate(), m1 = monthName(a, l), m2 = monthName(b, l);
  const same = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  if (l === "en") return same ? `Week of ${m1} ${d1} to ${d2}` : `Week of ${m1} ${d1} to ${m2} ${d2}`;
  if (l === "es") return same ? `Semana del ${d1} al ${d2} de ${m1}` : `Semana del ${d1} de ${m1} al ${d2} de ${m2}`;
  return same ? `Semana de ${d1} a ${d2} de ${m1}` : `Semana de ${d1} de ${m1} a ${d2} de ${m2}`;
}

/** "19-12-2026" para nomes de arquivo com data. */
export function fileDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}
