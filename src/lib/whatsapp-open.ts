// Abertura do WhatsApp no aplicativo instalado por duas formas, uma reserva da outra.
// - "direct": navegação comum para o link wa.me; o aplicativo intercepta e entrega ao
//   sistema, que abre o WhatsApp instalado (ou o navegador do aparelho).
// - "browser": navegador interno do aplicativo (@capacitor/browser), o mesmo dos anexos.
// O aparelho nem sempre avisa quando nada abriu; por isso a tela oferece também
// "Tentar de outro modo", que chama a outra forma. No site o link <a> comum continua.

export type WaOpenWay = "direct" | "browser";
export type WaOpeners = Record<WaOpenWay, (url: string) => void | Promise<void>>;

export const otherWaWay = (way: WaOpenWay): WaOpenWay => (way === "direct" ? "browser" : "direct");

/** Tenta `first`; se lançar erro, tenta a outra. Devolve a forma que funcionou ou null. */
export async function openWithFallback(url: string, first: WaOpenWay, openers: WaOpeners): Promise<WaOpenWay | null> {
  for (const way of [first, otherWaWay(first)]) {
    try {
      await openers[way](url);
      return way;
    } catch (err) {
      console.warn(`[WhatsApp] abrir (${way}) falhou:`, err);
    }
  }
  return null;
}

export function isNativeApp(): boolean {
  try {
    const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
    return !!w.Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
}

const nativeOpeners: WaOpeners = {
  direct: (url) => { window.location.assign(url); },
  browser: async (url) => {
    const mod = await import("@capacitor/browser");
    await mod.Browser.open({ url });
  },
};

/** Só para o aplicativo instalado. */
export function openWhatsAppNative(url: string, first: WaOpenWay = "direct"): Promise<WaOpenWay | null> {
  return openWithFallback(url, first, nativeOpeners);
}
