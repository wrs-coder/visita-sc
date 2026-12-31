// Abertura segura de .xlsx, .docx e .zip no aparelho, com os mesmos limites da importação de Word.
import JSZip from "jszip";
import { DOCX_MAX_BYTES, DOCX_MAX_ENTRIES, DOCX_MAX_UNZIPPED } from "@/lib/docx-import";

export type FileLike = { name: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> };
/** Erros com chave de tradução (pioneerSchool.fileError.*). */
export class SchoolFileError extends Error { constructor(public readonly code: "tooLarge" | "unsafe" | "oldDoc" | "format" | "empty" | "noTasks") { super(code); } }

type Entry = { _data?: { uncompressedSize?: number } };
export async function openSafeZip(buf: ArrayBuffer): Promise<JSZip> {
  if (buf.byteLength > DOCX_MAX_BYTES) throw new SchoolFileError("tooLarge");
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(buf); } catch (err) { console.error("[Escola] arquivo compactado:", err); throw new SchoolFileError("format"); }
  const names = Object.keys(zip.files);
  if (names.length > DOCX_MAX_ENTRIES || names.some((n) => /vbaProject/i.test(n))) throw new SchoolFileError("unsafe");
  const total = Object.values(zip.files).reduce((a, f) => a + ((f as unknown as Entry)._data?.uncompressedSize ?? 0), 0);
  if (total > DOCX_MAX_UNZIPPED) throw new SchoolFileError("tooLarge");
  return zip;
}
export async function readXml(zip: JSZip, path: string): Promise<string | null> {
  const xml = await zip.file(path)?.async("string");
  if (xml == null) return null;
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new SchoolFileError("unsafe");
  return xml;
}
export const unescapeXml = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const tagText = (xml: string, tag: string) => unescapeXml((xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>[\\s\\S]*?</${tag}>`, "g")) ?? []).map((t) => t.replace(/<[^>]+>/g, "")).join(""));

export interface Sheet { name: string; rows: string[][] }
const colIndex = (ref: string) => [...ref.replace(/\d+/g, "")].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
/** Todas as planilhas, com as células na coluna certa (as vazias continuam vazias). */
export async function readSheets(buf: ArrayBuffer): Promise<Sheet[]> {
  const zip = await openSafeZip(buf);
  const wb = await readXml(zip, "xl/workbook.xml");
  if (!wb) throw new SchoolFileError("format");
  const rels = (await readXml(zip, "xl/_rels/workbook.xml.rels")) ?? "";
  const target = new Map<string, string>();
  for (const r of rels.match(/<Relationship\s[^>]*>/g) ?? []) {
    const id = /\bId="([^"]+)"/.exec(r)?.[1], t = /\bTarget="([^"]+)"/.exec(r)?.[1];
    if (id && t) target.set(id, t.startsWith("/") ? t.slice(1) : `xl/${t}`);
  }
  const shared = ((await readXml(zip, "xl/sharedStrings.xml")) ?? "").match(/<si>[\s\S]*?<\/si>/g)?.map((si) => tagText(si, "t")) ?? [];
  const out: Sheet[] = [];
  let i = 0;
  for (const s of wb.match(/<sheet\s[^>]*>/g) ?? []) {
    i++;
    const path = target.get(/\br:id="([^"]+)"/.exec(s)?.[1] ?? "") ?? `xl/worksheets/sheet${i}.xml`;
    const xml = await readXml(zip, path);
    if (!xml) continue;
    const rows: string[][] = [];
    for (const row of xml.match(/<row\b[^>]*?>[\s\S]*?<\/row>/g) ?? []) {
      const cells: string[] = [];
      for (const c of row.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) ?? []) {
        const ref = /\br="([A-Z]+\d+)"/.exec(c)?.[1];
        const at = ref ? colIndex(ref) : cells.length;
        if (at > 100) continue;
        const v = /<v>([\s\S]*?)<\/v>/.exec(c)?.[1];
        const type = /\bt="([^"]+)"/.exec(c)?.[1];
        while (cells.length < at) cells.push("");
        cells[at] = (type === "s" && v != null ? shared[Number(v)] ?? "" : type === "inlineStr" ? tagText(c, "t") : unescapeXml(v ?? "")).trim();
      }
      if (cells.some((x) => x)) rows.push(cells);
    }
    out.push({ name: unescapeXml(/\bname="([^"]+)"/.exec(s)?.[1] ?? ""), rows });
  }
  return out;
}

/** Parágrafos de um trecho de Word (respeita quebras de linha e tabulações). */
export function docxParagraphs(xml: string): string[] {
  return (xml.match(/<w:p\b[^>]*?>[\s\S]*?<\/w:p>/g) ?? []).map((p) => unescapeXml(
    p.replace(/<w:pPr>[\s\S]*?<\/w:pPr>/, "").replace(/<w:tab\b[^>]*\/>/g, "\t").replace(/<w:br\b[^>]*\/>/g, "\n").replace(/<w:noBreakHyphen\s*\/>/g, "-").replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, "").replace(/<[^>]+>/g, ""),
  ).replace(/[ \u00A0]+/g, " ").trim());
}
export async function docxXml(buf: ArrayBuffer): Promise<string> {
  const xml = await readXml(await openSafeZip(buf), "word/document.xml");
  if (!xml) throw new SchoolFileError("format");
  return xml;
}
