import { describe, expect, it, vi } from "vitest";
import { releasePdf } from "./pdf-viewer-lifecycle";

describe("PDF attachment lifecycle", () => {
  it("closes pdf.js 6 through its loading task instead of missing document.destroy", () => {
    const destroy = vi.fn();
    releasePdf({ loadingTask: { destroy } });
    expect(destroy).toHaveBeenCalledOnce();
  });
  it("does not destroy both task and proxy", () => {
    const task = vi.fn(); const proxy = vi.fn();
    releasePdf({ loadingTask: { destroy: task }, destroy: proxy });
    expect(task).toHaveBeenCalledOnce(); expect(proxy).not.toHaveBeenCalled();
  });
  it("allows close before the loading task exists", () => {
    expect(() => releasePdf(null)).not.toThrow();
    expect(() => releasePdf({})).not.toThrow();
  });
  it("cleanup rejection cannot reach the application error boundary", async () => {
    const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    releasePdf({ loadingTask: { destroy: () => Promise.reject(new Error("already closed")) } });
    await Promise.resolve(); expect(log).toHaveBeenCalledOnce(); log.mockRestore();
  });
});
