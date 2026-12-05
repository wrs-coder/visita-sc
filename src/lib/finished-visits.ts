// Visitas já finalizadas neste aparelho. Evita que uma leitura em cache
// (ou um apagamento ainda pendente) faça o aviso "Finalizar agora" voltar.
const KEY = "visitasc.finishedVisits";

export function readFinishedVisits(): Set<string> {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function markVisitFinished(id: string): void {
  try {
    const s = readFinishedVisits();
    s.add(id);
    localStorage.setItem(KEY, JSON.stringify([...s].slice(-200)));
  } catch { /* sem armazenamento: segue só com o estado da tela */ }
}

export function withoutFinished<T extends { id: string }>(rows: T[], finished = readFinishedVisits()): T[] {
  return rows.filter((r) => !finished.has(r.id));
}

/** Primeira terça-feira depois do fim da visita (yyyy-MM-dd). */
export function finishDeadline(endDate: string): string {
  const d = new Date(`${endDate.slice(0, 10)}T12:00:00Z`);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 2);
  return d.toISOString().slice(0, 10);
}

/**
 * Visita encerrada some do aviso "Finalizar" no mais tardar na terça-feira
 * seguinte ao encerramento, mesmo que outro aparelho ainda não tenha avisado.
 */
export function withinFinishWindow<T extends { end_date: string }>(rows: T[], today: string): T[] {
  return rows.filter((r) => !r.end_date || today < finishDeadline(r.end_date));
}
