// Circuitos do superintendente: lista, circuito ativo neste aparelho e os
// filtros que as telas usam. Com um circuito só, nenhum filtro muda nada.
//
// O circuito ativo é lembrado em cada aparelho (localStorage por usuário).
// A lista e o mapa congregação → circuito vêm do servidor e ficam guardados
// no aparelho, para as telas abrirem sem a nuvem.

export interface Circuit { id: string; name: string; sort_order: number }
export interface CircuitState { circuits: Circuit[]; congCircuit: Record<string, string> }
type WithCircuit = { circuit_id?: string | null };

export const CIRCUITS_EVENT = "visita-sc:circuits-changed";
const EMPTY: CircuitState = { circuits: [], congCircuit: {} };
const stateKey = (uid: string) => `visita-sc:circuits:${uid}`;
const activeKey = (uid: string) => `visita-sc:active-circuit:${uid}`;

// ── Regras puras ─────────────────────────────────────────────────────────

export function sortCircuits(list: Circuit[]): Circuit[] {
  return [...list].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

/** Circuito ativo: o lembrado no aparelho, se ainda existir; senão o primeiro. */
export function resolveActiveId(circuits: Circuit[], stored: string | null): string | null {
  if (stored && circuits.some((c) => c.id === stored)) return stored;
  return sortCircuits(circuits)[0]?.id ?? null;
}

export const isMultiCircuit = (circuits: Circuit[]) => circuits.length > 1;

/** Registro sem circuito (cópia antiga do aparelho) pertence ao primeiro. */
export function rowCircuitId(row: WithCircuit, circuits: Circuit[]): string | null {
  return row.circuit_id ?? sortCircuits(circuits)[0]?.id ?? null;
}

export function congCircuitId(cong: { id: string } & WithCircuit, st: CircuitState): string | null {
  return st.congCircuit[cong.id] ?? rowCircuitId(cong, st.circuits);
}

/** Semanas, eventos e Grandes Eventos do circuito ativo. */
export function keepCircuitRows<T extends WithCircuit>(rows: T[], st: CircuitState, active: string | null): T[] {
  if (!isMultiCircuit(st.circuits) || !active) return rows;
  return rows.filter((r) => rowCircuitId(r, st.circuits) === active);
}

export function keepCongregations<T extends { id: string } & WithCircuit>(rows: T[], st: CircuitState, active: string | null): T[] {
  if (!isMultiCircuit(st.circuits) || !active) return rows;
  return rows.filter((r) => congCircuitId(r, st) === active);
}

/** Visitas cujas congregações pertencem ao circuito ativo. */
export function keepVisits<T extends { congregation_id?: string | null }>(rows: T[], st: CircuitState, active: string | null): T[] {
  if (!isMultiCircuit(st.circuits) || !active) return rows;
  return rows.filter((v) => !v.congregation_id || congCircuitId({ id: v.congregation_id }, st) === active);
}

export interface OtherCircuitMark { circuitId: string; circuitName: string; start: string; end: string; label: string }

/** Semanas ocupadas nos outros circuitos, para o itinerário avisar. */
export function otherCircuitMarks(
  input: {
    visits: Array<{ congregation_id: string; start_date: string; end_date: string | null; title?: string | null }>;
    weeks: Array<WithCircuit & { start_date: string; end_date: string; label?: string | null }>;
    congNames: Record<string, string>;
  },
  st: CircuitState,
  active: string | null,
  fromDay = "",
): OtherCircuitMark[] {
  if (!isMultiCircuit(st.circuits) || !active) return [];
  const nameOf = (id: string) => st.circuits.find((c) => c.id === id)?.name.trim() ?? "";
  const out: OtherCircuitMark[] = [];
  for (const v of input.visits) {
    const cid = congCircuitId({ id: v.congregation_id }, st);
    if (!cid || cid === active) continue;
    const end = v.end_date || v.start_date;
    if (end < fromDay) continue;
    out.push({ circuitId: cid, circuitName: nameOf(cid), start: v.start_date, end, label: input.congNames[v.congregation_id] ?? v.title ?? "" });
  }
  for (const w of input.weeks) {
    const cid = rowCircuitId(w, st.circuits);
    if (!cid || cid === active || w.end_date < fromDay) continue;
    out.push({ circuitId: cid, circuitName: nameOf(cid), start: w.start_date, end: w.end_date, label: w.label ?? "" });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

// ── Estado guardado no aparelho ──────────────────────────────────────────

let boundUser: string | null = null;
let state: CircuitState = EMPTY;
let storedActive: string | null = null;

function emit() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CIRCUITS_EVENT));
}

/** Liga o estado ao usuário que entrou (lê a cópia do aparelho uma vez). */
export function bindCircuitUser(userId: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const uid = userId ?? null;
  if (uid === boundUser) return;
  boundUser = uid;
  state = EMPTY;
  storedActive = null;
  if (!uid) return;
  try {
    const raw = localStorage.getItem(stateKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CircuitState>;
      state = { circuits: Array.isArray(parsed.circuits) ? parsed.circuits : [], congCircuit: parsed.congCircuit ?? {} };
    }
    storedActive = localStorage.getItem(activeKey(uid));
  } catch { /* sem cópia */ }
}

export function getCircuitState(): CircuitState { return state; }
export function activeCircuitId(): string | null { return resolveActiveId(state.circuits, storedActive); }
export function activeCircuitName(): string | null {
  const id = activeCircuitId();
  return state.circuits.find((c) => c.id === id)?.name.trim() || null;
}

export function setCircuitState(next: CircuitState): void {
  const same = JSON.stringify(next) === JSON.stringify(state);
  state = next;
  if (boundUser) { try { localStorage.setItem(stateKey(boundUser), JSON.stringify(next)); } catch { /* quota */ } }
  if (!same) emit();
}

export function setActiveCircuit(id: string): void {
  if (storedActive === id) return;
  storedActive = id;
  if (boundUser) { try { localStorage.setItem(activeKey(boundUser), id); } catch { /* quota */ } }
  emit();
}

// Atalhos usados pelas telas (leem o estado do aparelho).
export const keepActiveRows = <T extends WithCircuit>(rows: T[]) => keepCircuitRows(rows, state, activeCircuitId());
export const keepActiveCongs = <T extends { id: string } & WithCircuit>(rows: T[]) => keepCongregations(rows, state, activeCircuitId());
export const keepActiveVisits = <T extends { congregation_id?: string | null }>(rows: T[]) => keepVisits(rows, state, activeCircuitId());
/** Circuito a gravar num registro novo; sem lista no aparelho, o servidor escolhe o primeiro. */
export const circuitForInsert = (): { circuit_id?: string } => {
  const id = activeCircuitId();
  return id ? { circuit_id: id } : {};
};
