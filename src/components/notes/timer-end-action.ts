/** The end-time shortcut never pauses a running timer without approval. */
export async function activateTimerEnd(
  isRunning: boolean,
  start: () => void,
  pause: () => void,
  confirmPause: () => Promise<boolean>,
): Promise<void> {
  if (!isRunning) {
    start();
  } else if (await confirmPause()) {
    pause();
  }
}
