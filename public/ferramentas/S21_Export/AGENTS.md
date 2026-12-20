# Architecture
- Individual documents use document-reader.js with the existing card format, page-local PDF annotations first and positional/OCR fallback; document-review.js holds candidates until explicit confirmation, so old exports and app/Android remain isolated.
- OCR runs in an on-device worker with resource-only caches shared by the two tool-scoped service workers; no personal document is uploaded, and optional resources are prepared before offline use.
- S-88 and totals XLSX remain outside this tool; the reader rejects them as individual cards, while the Analisador alone handles their import.
- Text PDFs without form fields pass their lines to the optional specialText hook; without the hook an S-1 report is rejected as not an individual card, so the Conversor never runs OCR on it.
- Encrypted PDFs skip pdf-lib (it cannot decrypt) and read form fields from pdf.js annotations through openPdf, which asks for the open password only when the file requires one and keeps it in page memory, so both tools read protected S-21 files without uploading anything.
