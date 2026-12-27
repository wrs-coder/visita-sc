import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { classifyError, describeError } from "./error-messages";

describe("mensagens de erro no idioma do aplicativo", () => {
  it("o aviso em inglês do serviço de e-mail nunca aparece cru", () => {
    const raw = { __isAuthError: true, status: 400, code: "email_address_invalid", message: "This email address is not allowed. Placeholder, reserved, or mistyped domains such as example.com or gmai.com cannot receive email." };
    expect(classifyError(raw)).toBe("emailInvalid");
    expect(describeError(raw)).not.toMatch(/not allowed|Placeholder/);
  });
  it("erros conhecidos do serviço têm frase própria", () => {
    expect(classifyError(new TypeError("Failed to fetch"))).toBe("network");
    expect(classifyError({ code: "23505", message: "duplicate key value violates unique constraint", details: null })).toBe("duplicate");
    expect(classifyError({ code: "42501", message: "new row violates row-level security policy" })).toBe("permission");
    expect(classifyError({ status: 429, message: "x" })).toBe("rateLimit");
    expect(classifyError({ __isAuthError: true, message: "Invalid login credentials" })).toBe("credentials");
    expect(classifyError({ code: "PGRST116", message: "JSON object requested, multiple rows returned", details: "", hint: null })).toBe("generic");
  });
  it("erro de serviço desconhecido vira a frase simples, sem o texto técnico", () => {
    expect(describeError({ code: "XX000", message: "internal error at 0x1" })).toBe(i18n.t("errors.generic"));
  });
  it("mensagem escrita pelo próprio aplicativo é mantida", () => {
    expect(classifyError(new Error("Arquivo inválido."))).toBeNull();
    expect(describeError(new Error("Arquivo inválido."))).toBe("Arquivo inválido.");
    expect(describeError(null, "Não foi possível ler o arquivo.")).toBe("Não foi possível ler o arquivo.");
  });
  it("segue o idioma escolhido", async () => {
    await i18n.changeLanguage("en");
    expect(describeError(new TypeError("Failed to fetch"))).toMatch(/internet/i);
    expect(describeError({ code: "XX000", message: "boom" })).toBe("Could not complete. Please try again.");
    await i18n.changeLanguage("es");
    expect(describeError({ code: "XX000", message: "boom" })).toBe("No se pudo completar. Inténtalo de nuevo.");
    await i18n.changeLanguage("pt");
    expect(describeError({ code: "XX000", message: "boom" })).toBe("Não foi possível concluir. Tente de novo.");
  });
});
