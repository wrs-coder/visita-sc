import { describe, expect, it, vi } from "vitest";
import { renderAgendaPdf, type AgendaPdfStyle } from "./agenda-pdf";
import { emptyAgenda, emptyAuto, withParts } from "./agenda";

async function urlsOf(blob: Blob) {
  const { PDFDocument, PDFName, PDFArray, PDFDict, PDFString } = await import("pdf-lib");
  const doc = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
  const urls: string[] = [];
  for (const page of doc.getPages()) {
    const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
    for (let i = 0; i < (annots?.size() ?? 0); i++) {
      const a = annots!.lookup(i, PDFDict).lookup(PDFName.of("A"), PDFDict);
      urls.push(a.lookup(PDFName.of("URI"), PDFString).decodeText());
    }
  }
  return urls;
}

describe("pauta: PDF", () => {
  for (const style of ["formal", "cards", "timeline"] as AgendaPdfStyle[]) {
    it(`${style}: todos os links da linha ficam clicáveis`, async () => {
      const p = emptyAgenda();
      p.blocks = p.blocks.map((b) => ({ ...b, cards: b.cards.map((c) => (c.id === "reco" ? { ...c, items: [withParts({ id: "v", kind: "video" as const, parts: [{ id: "a", title: "Vídeo A", url: "https://www.jw.org/a" }, { id: "b", title: "Vídeo B", url: "https://www.jw.org/b" }] })] } : c)) }));
      const blob = await renderAgendaPdf({ payload: p, auto: { ...emptyAuto(), meetingAt: "2026-11-24T22:30:00Z" }, congregation: "Central", range: "17/11 a 22/11/2026", style });
      const urls = await urlsOf(blob);
      expect(urls).toContain("https://www.jw.org/a");
      expect(urls).toContain("https://www.jw.org/b");
    });
  }
});


import * as pdfEngine from "@/lib/pdf/pdf-engine";
import { newCard } from "./agenda";
describe("PDF com título escolhido da análise", () => {
  for (const style of ["formal", "cards", "timeline"] as AgendaPdfStyle[]) {
    it(`${style}: usa o título salvo sem alterar a seção`, async () => {
      const original = pdfEngine.createJsPdfCompat;
      const printed: string[] = [];
      const spy = vi.spyOn(pdfEngine, "createJsPdfCompat").mockImplementation(async (...args) => {
        const pdf = await original(...args); const text = pdf.text.bind(pdf);
        pdf.text = (...args) => { printed.push(String(args[0])); return text(...args); };
        return pdf;
      });
      try {
        const p = emptyAgenda();
        const analysis = { key: "summary", title: "Resumo revisado", congregation: "Teste", period: "6 meses", createdAt: "", pages: [{ label: "Grupo 1", blocks: [{ t: "text" as const, title: "", text: "42" }] }] };
        p.blocks[0]!.cards.push(newCard("analysis", { analysis }));
        const before = structuredClone(p);
        const blob = await renderAgendaPdf({ payload: p, auto: emptyAuto(), congregation: "Teste", range: "27/12", style });
        expect(blob.size).toBeGreaterThan(1000);
        expect(printed.join(" ")).toContain("Resumo revisado: Grupo 1 (ver no app).");
        expect(p).toEqual(before);
      } finally { spy.mockRestore(); }
    });
  }
});
