import { describe, expect, it } from "vitest";
import { titleEditorContent, titleHtmlToPlain, titlePatch } from "./note-title";

describe("título formatado das anotações", () => {
  it("tira a formatação para obter o texto simples", () => {
    expect(titleHtmlToPlain('<p><strong>Reunião</strong> com <span style="font-size:12px">pioneiros</span> &amp; servos</p>')).toBe("Reunião com pioneiros & servos");
  });
  it("anotação antiga, sem formatação, abre com o texto simples", () => {
    expect(titleEditorContent("Pioneiros <2026>", undefined)).toBe("<p>Pioneiros &lt;2026&gt;</p>");
    expect(titleEditorContent("", undefined)).toBe("");
  });
  it("usa a formatação só quando ela diz o mesmo texto do título", () => {
    const html = "<p><em>Assembleia</em> de circuito</p>";
    expect(titleEditorContent("Assembleia de circuito", html)).toBe(html);
    expect(titleEditorContent("Outro título", html)).toBe("<p>Outro título</p>");
  });
  it("grava texto simples limitado a 300 letras e descarta formatação que não combina", () => {
    expect(titlePatch("  Visita  de outubro ", "<p>Visita de outubro</p>")).toEqual({ title: "Visita de outubro", titleHtml: "<p>Visita de outubro</p>" });
    expect(titlePatch("", "<p></p>")).toEqual({ title: "", titleHtml: "" });
    const long = "a".repeat(400);
    const r = titlePatch(long, `<p>${long}</p>`);
    expect(r.title).toHaveLength(300);
    expect(r.titleHtml).toBe("");
  });
});
