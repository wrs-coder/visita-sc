import { describe, expect, it, vi } from "vitest";
import { openWithFallback, otherWaWay } from "./whatsapp-open";

const URL = "https://wa.me/244923563468?text=oi";

describe("abrir o WhatsApp com reserva", () => {
  it("usa a primeira forma quando ela funciona e não chama a outra", async () => {
    const direct = vi.fn(); const browser = vi.fn();
    expect(await openWithFallback(URL, "direct", { direct, browser })).toBe("direct");
    expect(direct).toHaveBeenCalledWith(URL);
    expect(browser).not.toHaveBeenCalled();
  });
  it("cai para a outra forma quando a primeira falha", async () => {
    const direct = vi.fn(() => { throw new Error("recusado"); }); const browser = vi.fn(async () => {});
    expect(await openWithFallback(URL, "direct", { direct, browser })).toBe("browser");
    expect(browser).toHaveBeenCalledWith(URL);
  });
  it("a reserva vale nos dois sentidos", async () => {
    const direct = vi.fn(); const browser = vi.fn(async () => { throw new Error("sem navegador"); });
    expect(await openWithFallback(URL, "browser", { direct, browser })).toBe("direct");
    expect(otherWaWay("direct")).toBe("browser");
    expect(otherWaWay("browser")).toBe("direct");
  });
  it("devolve null quando nenhuma das duas abre", async () => {
    const fail = vi.fn(() => { throw new Error("x"); });
    expect(await openWithFallback(URL, "direct", { direct: fail, browser: fail })).toBeNull();
    expect(fail).toHaveBeenCalledTimes(2);
  });
});
