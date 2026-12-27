// Convite para importar a Bíblia ao abrir Esboços. Estado só no aparelho (a Bíblia
// importada também é do aparelho). "Farei o download" não grava nada: o convite volta
// na próxima abertura.
const KEY = "bibleInvite.v1";
export const BIBLE_DOWNLOAD_URL = "https://www.jw.org/pt/biblioteca/biblia/nwt/livros/";

export type BibleInviteState = { dismissed?: boolean; snoozeDay?: string };

export function localDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Mostra só sem Bíblia, sem dispensa, e nunca no mesmo dia em que foi fechado no ✕. */
export function shouldShowBibleInvite(hasBible: boolean, st: BibleInviteState, today: string): boolean {
  if (hasBible || st.dismissed) return false;
  return !st.snoozeDay || today > st.snoozeDay;
}

export function readBibleInvite(): BibleInviteState {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as BibleInviteState) : {};
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}
function write(st: BibleInviteState): void {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* aparelho cheio: o convite só volta a aparecer */ }
}
/** ✕: só volta no dia seguinte. */
export function snoozeBibleInvite(today: string = localDay()): void { write({ snoozeDay: today }); }
/** "Usarei sem a Bíblia": não aparece mais. */
export function dismissBibleInvite(): void { write({ dismissed: true }); }
