import { describe, expect, it } from "vitest";
import { normalizeDropCode, openDrop, sealDrop } from "./transfer-drop";

describe("Ponte Rápida", () => {
  it("lê código digitado ou de QR", () => {
    expect(normalizeDropCode("749 182")).toBe("749182");
    expect(normalizeDropCode("749-182")).toBe("749182");
    expect(normalizeDropCode("https://visitasc.com.br/ferramentas/Analisador/?receber=749182")).toBe("749182");
    expect(normalizeDropCode("12345")).toBeNull();
  });
  it("só o código certo abre o pacote, e adulteração é rejeitada", async () => {
    const box = await sealDrop("749182", "{\"a\":1}");
    expect(await openDrop("749182", box)).toBe("{\"a\":1}");
    await expect(openDrop("749183", box)).rejects.toBeTruthy();
    const bad = { ...box, data: box.data.slice(0, -4) + (box.data.endsWith("AAAA") ? "BBBB" : "AAAA") };
    await expect(openDrop("749182", bad)).rejects.toBeTruthy();
  }, 20000);
});
