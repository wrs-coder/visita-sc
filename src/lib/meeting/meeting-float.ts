// Estado da tela "Reuniões" e da boia do tempo, fora das rotas: quem abre é o botão ⏱ do Início,
// quem mostra é o MeetingFloatHost na moldura do app, então trocar de tela não fecha a boia.
// A reunião minimizada fica guardada no aparelho para a boia voltar depois de reabrir o app.
export interface MeetingFloatState {
  open: { progId: string | null; timing: boolean } | null;
  minimized: string | null;
}
export type DockSize = "s" | "m" | "l";
const SIZES: DockSize[] = ["s", "m", "l"];
const MIN_KEY = "meeting.minimizedId";
const SIZE_KEY = "meeting.dockSize";

/** A− / A+: um passo por toque, parando nas pontas. */
export function stepSize(size: DockSize, dir: 1 | -1): DockSize {
  const i = Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + dir));
  return SIZES[i] ?? "m";
}
export const asDockSize = (v: unknown): DockSize => (v === "s" || v === "l" ? v : "m");
export function loadDockSize(): DockSize { try { return asDockSize(localStorage.getItem(SIZE_KEY)); } catch { return "m"; } }
export function saveDockSize(s: DockSize): void { try { localStorage.setItem(SIZE_KEY, s); } catch { /* */ } }

let state: MeetingFloatState = { open: null, minimized: null };
let hydrated = false;
const SERVER: MeetingFloatState = { open: null, minimized: null };
const subs = new Set<() => void>();
const set = (n: MeetingFloatState) => {
  state = n;
  try { if (n.minimized) localStorage.setItem(MIN_KEY, n.minimized); else localStorage.removeItem(MIN_KEY); } catch { /* */ }
  subs.forEach((f) => f());
};

export const subscribeMeetingFloat = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getMeetingFloat = () => state;
export const getMeetingFloatServer = () => SERVER;

/** Lê a boia guardada (uma vez, só no navegador). */
export function hydrateMeetingFloat(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try { const id = localStorage.getItem(MIN_KEY); if (id && !state.open && !state.minimized) set({ open: null, minimized: id }); } catch { /* */ }
}

/** Botão ⏱: abre a lista, ou volta ao controle da reunião minimizada. */
export function openMeetings(): void {
  set(state.minimized ? { open: { progId: state.minimized, timing: true }, minimized: null } : { open: { progId: null, timing: false }, minimized: null });
}
export const closeMeetings = () => set({ open: null, minimized: null });
export const minimizeMeeting = (progId: string) => set({ open: null, minimized: progId });
export const restoreMeeting = () => { if (state.minimized) set({ open: { progId: state.minimized, timing: true }, minimized: null }); };
/** ✕ da boia: some da tela; o tempo continua guardado. */
export const hideMeetingFloat = () => set({ open: state.open, minimized: null });
/** Reunião com o controle ou a boia abertos agora (não é apagada pela limpeza de terça). */
export const activeMeetingId = () => state.minimized ?? state.open?.progId ?? null;
