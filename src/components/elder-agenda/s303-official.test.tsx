import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { emptyAgenda, newCard, normalizeAgenda } from "@/lib/elder-agenda/agenda";
import { importTitles, normalizeSection, parseAnalysisFile, type AnalysisSection } from "@/lib/elder-agenda/analysis-import";
import { copyAnalysisCard } from "@/lib/elder-agenda/analysis-copy";
import { S303Official } from "./S303Official";

const s303 = { number: "12345", dates: "1 a 6 de junho", name: "Central", city: "Lagoa", state: "XY", sc: "Nome Fictício", circuit: "9", body: "Primeiro.\n\n* Artigo oficial | nota", form: "S-303-T 1/25",
  links: [{ text: "Artigo oficial", url: "https://www.jw.org/artigo" }] };
const raw = { key: "progress", title: "Progresso das visitas", pages: [{ label: "S-303", blocks: [{ t: "text", title: "S-303", text: "Primeiro.", s303 }] }] };
const block = (s: AnalysisSection | null | undefined) => { const b = s?.pages[0]?.blocks[0]; return b?.t === "text" ? b : undefined; };

describe("S-303 na Pauta", () => {
  it("sobrevive a salvar, reabrir e copiar para outro tópico", () => {
    const p = emptyAgenda(), section = normalizeSection(raw)!;
    p.blocks[0]!.cards.push(newCard("analysis", { id: "v", analysis: section }));
    const back = normalizeAgenda(JSON.parse(JSON.stringify(p)));
    expect(block(back.blocks[0]!.cards.find((c) => c.id === "v")?.analysis)?.s303).toEqual(s303);
    const copied = copyAnalysisCard(back, back.blocks[0]!.id, "v", back.blocks[1]!.id)!;
    expect(block(copied.blocks[1]!.cards.at(-1)?.analysis)?.s303).toEqual(s303);
  });
  it("aceita link só do site oficial e tira marcação do texto", () => {
    const bad = { ...s303, body: "<b>Texto</b>", links: [{ text: "a", url: "javascript:alert(1)" }, { text: "b", url: "https://jw.org.exemplo.com/" }, { text: "c", url: "https://wol.jw.org/pt" }] };
    const b = block(normalizeSection({ ...raw, pages: [{ label: "S-303", blocks: [{ t: "text", title: "", text: "", s303: bad }] }] }));
    expect(b?.s303?.body).toBe("Texto");
    expect(b?.s303?.links).toEqual([{ text: "c", url: "https://wol.jw.org/pt" }]);
  });
  it("arquivo antigo, sem S-303, continua como texto comum", () => {
    const f = parseAnalysisFile(JSON.stringify({ app: "visitasc-analise", sections: [{ key: "summary", title: "Resumo", pages: [{ label: "Geral", blocks: [{ t: "text", title: "Anotações", text: "Oi" }] }] }] }));
    expect(block(f.sections[0])).toEqual({ t: "text", title: "Anotações", text: "Oi" });
  });
  it("nome automático acompanha o conteúdo; nome escolhido pelo SC fica", () => {
    const f = { congregation: "", period: "", createdAt: "", recs: [], sections: [normalizeSection(raw)!] };
    const old = (title: string) => [{ ...f.sections[0]!, title }];
    expect(importTitles(f, old("S-303 da última visita"))["progress"]).toBe("Progresso das visitas");
    expect(importTitles(f, old("Minha comparação"))["progress"]).toBe("Minha comparação");
  });
  it("mostra os campos do formulário e o link dentro do texto", () => {
    const html = renderToStaticMarkup(<S303Official d={s303} />);
    for (const t of ["12345", "1 a 6 de junho", "Central", "Lagoa", "XY", "Nome Fictício", "S-303-T 1/25", "* <a href=\"https://www.jw.org/artigo\""]) expect(html).toContain(t);
  });
});
