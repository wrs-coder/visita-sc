import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const D = join(process.cwd(), "public", "ferramentas", "Analisador");
describe("Analisador sem internet", () => {
  it("guarda só arquivos das ferramentas, nunca do app", () => {
    const sw = readFileSync(join(D, "sw.js"), "utf8");
    const files = [...sw.matchAll(/"(\/[^"]+)"/g)].map((m) => m[1] ?? "");
    expect(files.length).toBeGreaterThan(5);
    const ocr = ["/__l5e/assets-v1/066d19f9-0827-4c12-b46d-95fb223e8a76/", "/__l5e/assets-v1/5aebf18c-ccb6-4559-8a3f-169e1ff9cf8b/"];
    for (const f of files) expect(f.startsWith("/ferramentas/") || ocr.includes(f)).toBe(true);
  });
  it("registra com escopo só da pasta do Analisador", () => {
    const html = readFileSync(join(D, "index.html"), "utf8");
    expect(html).toContain('scope:"/ferramentas/Analisador/"');
  });
});
