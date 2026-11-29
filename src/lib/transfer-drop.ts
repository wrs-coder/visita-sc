// Ponte Rápida: o Analisador (computador) envia um pacote criptografado no próprio aparelho;
// o celular recebe digitando ou lendo o código de 6 dígitos. O servidor só guarda o pacote
// ilegível por 10 minutos e o apaga na primeira leitura. O mesmo formato está em
// public/ferramentas/Analisador/app.js (sendDrop/receiveDrop) — mantenha os dois iguais.
export const DROP_ITERATIONS = 200_000;
export const MAX_DROP_CHARS = 4_500_000;

export function normalizeDropCode(raw: string): string | null {
  const m = String(raw || "").match(/(\d{3})\D?(\d{3})(?!.*\d{3}\D?\d{3})/);
  return m ? m[1] + m[2] : null;
}

const enc = new TextEncoder();
const toB64 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function dropLookup(code: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("visitasc-drop|" + code)));
  return Array.from(h, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function keyFor(code: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: DROP_ITERATIONS, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function sealDrop(code: string, text: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFor(code, salt), enc.encode(text)));
  return { lookup: await dropLookup(code), salt: toB64(salt), iv: toB64(iv), data: toB64(ct) };
}

export async function openDrop(code: string, box: { salt: string; iv: string; data: string }): Promise<string> {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(box.iv) as BufferSource }, await keyFor(code, fromB64(box.salt)), fromB64(box.data) as BufferSource);
  return new TextDecoder().decode(pt);
}

/** Recebe pelo código: busca no servidor (uso único) e abre no aparelho. */
export async function receiveDrop(rawCode: string, base = ""): Promise<{ kind: string; text: string }> {
  const code = normalizeDropCode(rawCode);
  if (!code) throw new Error("Digite os 6 números do código.");
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20_000);
  let r: Response;
  try { r = await fetch(`${base}/api/public/drop?l=${await dropLookup(code)}`, { cache: "no-store", signal: ctl.signal }); }
  catch { throw new Error("Sem conexão. A Ponte Rápida precisa de internet; use o arquivo .visitasc."); }
  finally { clearTimeout(t); }
  if (r.status === 429) throw new Error("Muitas tentativas erradas. Aguarde 10 minutos.");
  if (r.status === 404) throw new Error("Código não encontrado ou expirado. Gere um novo no Analisador.");
  if (!r.ok) throw new Error("Não foi possível receber agora. Tente de novo.");
  const box = await r.json() as { kind: string; salt: string; iv: string; data: string };
  try { return { kind: box.kind, text: await openDrop(code, box) }; }
  catch { throw new Error("O pacote recebido está danificado."); }
}
