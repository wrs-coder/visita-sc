export type TimerControlsLevel = 0 | 1 | 2;

/** Recolhido → esboço → cronômetro → recolhido. Sem esboço, abre o cronômetro direto. */
export function nextTimerControlsLevel(
  current: TimerControlsLevel,
  hasOutlineControls: boolean,
): TimerControlsLevel {
  if (!hasOutlineControls) return current === 0 ? 2 : 0;
  if (current === 0) return 1;
  if (current === 1) return 2;
  return 0;
}

/** Lê o nível novo e entende a preferência da versão anterior sem apagá-la. */
export function timerControlsLevelFromStorage(
  raw: string | null,
  legacyCollapsedRaw: string | null,
  hasOutlineControls: boolean,
  defaultLevel: TimerControlsLevel,
): TimerControlsLevel {
  if (raw === "0") return 0;
  if (raw === "1") return hasOutlineControls ? 1 : 2;
  if (raw === "2") return 2;
  if (legacyCollapsedRaw === "1") return 0;
  if (legacyCollapsedRaw === "0") return hasOutlineControls ? 1 : 2;
  return defaultLevel;
}
