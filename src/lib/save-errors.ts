// Mensagens claras para falhas reais de gravação no aparelho, no idioma do aplicativo.
import i18n from "@/i18n";

export function describeLocalSaveError(e: unknown): string {
  const name = (e as { name?: string })?.name ?? "";
  const msg = (e as { message?: string })?.message ?? String(e ?? "");
  if (/quota/i.test(name) || /quota|exceeded|no space|disk full/i.test(msg)) return i18n.t("errors.deviceFull");
  return i18n.t("errors.deviceSave");
}
