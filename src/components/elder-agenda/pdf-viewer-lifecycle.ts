/** pdf.js 6 exposes disposal on its loading task, not its document proxy. */
export interface PdfDisposable {
  destroy?: () => Promise<void> | void;
  loadingTask?: { destroy?: () => Promise<void> | void };
}

export function releasePdf(doc: PdfDisposable | null): void {
  if (!doc) return;
  try {
    const target = typeof doc.loadingTask?.destroy === "function" ? doc.loadingTask : doc;
    if (typeof target.destroy !== "function") return;
    Promise.resolve(target.destroy()).catch((error: unknown) => {
      console.warn("[AttachmentViewer] PDF cleanup failed", error);
    });
  } catch (error) {
    console.warn("[AttachmentViewer] PDF cleanup failed", error);
  }
}
