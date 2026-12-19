// Nome legível de um aparelho a partir do "user agent" (sem plugin nativo).

export interface DeviceLabel { label: string; platform: "android" | "ios" | "web"; kind: "phone" | "computer" }

function browserName(ua: string): string {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "";
}

function systemName(ua: string): string {
  if (/Windows/.test(ua)) return "Windows";
  if (/Android/.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Mac OS X|Macintosh/.test(ua)) return "Mac";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Linux/.test(ua)) return "Linux";
  return "";
}

/** Ex.: "SM-A546E · Android" (app), "Chrome · Windows" (navegador). Vazio quando não dá para saber. */
export function deviceLabelFromUA(ua: string | null | undefined, nativeApp = false): DeviceLabel {
  const s = ua ?? "";
  const system = systemName(s);
  const phone = /Android|iPhone|iPad|iPod|Mobile/.test(s);
  const platform: DeviceLabel["platform"] = nativeApp && system === "Android" ? "android" : nativeApp && system === "iOS" ? "ios" : "web";
  const model = s.match(/Android [\d.]+;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/)?.[1]?.trim();
  const realModel = model && !/^(K|wv|Mobile|Tablet)$/i.test(model) ? model : "";
  const first = system === "Android" && realModel ? realModel : /iPhone/.test(s) ? "iPhone" : /iPad/.test(s) ? "iPad" : "";
  const parts = nativeApp ? [first, system] : [first, browserName(s), system];
  const label = parts.filter((x, i, a) => x && a.indexOf(x) === i).join(" · ");
  return { label: label.slice(0, 80), platform, kind: phone ? "phone" : "computer" };
}
