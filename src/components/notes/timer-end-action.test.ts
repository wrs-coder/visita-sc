import { describe, expect, it, vi } from "vitest";
import { activateTimerEnd } from "./timer-end-action";

describe("Término shortcut", () => {
  it("starts immediately when stopped", async () => {
    const start = vi.fn(), pause = vi.fn(), confirm = vi.fn();
    await activateTimerEnd(false, start, pause, confirm);
    expect(start).toHaveBeenCalledOnce();
    expect(pause).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
  });
  it("keeps running when pause is cancelled", async () => {
    const start = vi.fn(), pause = vi.fn();
    await activateTimerEnd(true, start, pause, async () => false);
    expect(start).not.toHaveBeenCalled();
    expect(pause).not.toHaveBeenCalled();
  });
  it("pauses only after confirmation", async () => {
    const pause = vi.fn();
    let approve: (value: boolean) => void = () => {};
    const pending = new Promise<boolean>((resolve) => { approve = resolve; });
    const action = activateTimerEnd(true, vi.fn(), pause, () => pending);
    expect(pause).not.toHaveBeenCalled();
    approve(true);
    await action;
    expect(pause).toHaveBeenCalledOnce();
  });
});
