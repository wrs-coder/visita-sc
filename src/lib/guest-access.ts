// Acesso do Corpo de Anciãos por código, com identificação: regras puras e a
// cópia guardada neste aparelho (chave secreta do aparelho + dados informados).
// O servidor guarda só a chave embaralhada; a conferência do nome é do SC.

export const MAX_DEVICES_PER_MEMBER = 3;
export const PAIRING_MINUTES = 5;
export const GUEST_KEY_RE = /^[a-f0-9]{48}$/;
export const PAIRING_CODE_RE = /^\d{6}$/;

export interface GuestIdentity { firstName: string; lastName: string; jwUsername: string }
export interface GuestAccess extends GuestIdentity { key: string }
export type IdentityField = keyof GuestIdentity;

/** Nome sem espaços sobrando, no máximo 60 letras. */
export function cleanName(s: string): string {
  return s.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Usuário do JW Hub como foi digitado, sem espaços nas pontas. */
export function cleanJwUsername(s: string): string {
  return s.trim().slice(0, 80);
}

/** Comparação do usuário sem diferenciar maiúsculas. */
export function jwUsernameKey(s: string): string {
  return cleanJwUsername(s).toLowerCase();
}

/** Os três campos são obrigatórios; devolve os que faltam ou estão inválidos. */
export function identityErrors(v: GuestIdentity): IdentityField[] {
  const bad: IdentityField[] = [];
  if (cleanName(v.firstName).length < 2) bad.push("firstName");
  if (cleanName(v.lastName).length < 2) bad.push("lastName");
  if (!/^\S{3,80}$/.test(cleanJwUsername(v.jwUsername))) bad.push("jwUsername");
  return bad;
}

export function cleanIdentity(v: GuestIdentity): GuestIdentity {
  return { firstName: cleanName(v.firstName), lastName: cleanName(v.lastName), jwUsername: cleanJwUsername(v.jwUsername) };
}

/** Código temporário só com os 6 dígitos (aceita "123 456"). */
export function cleanPairingCode(s: string): string {
  return s.replace(/\D/g, "").slice(0, 6);
}

/** Endereço do QR Code que abre a tela de entrada já com o código temporário. */
export function pairingUrl(origin: string, inviteCode: string, pairingCode: string): string {
  return `${origin.replace(/\/$/, "")}/visitante/identificar?c=${encodeURIComponent(inviteCode)}&par=${pairingCode}`;
}

/** Vale só para o código da congregação (sem "*", que é o acesso antigo da esposa). */
export function isElderCodeShape(code: string): boolean {
  return /^[A-Z0-9]{4,12}$/.test(code);
}

// ---- cópia neste aparelho ----
const PREFIX = "visita-sc:guest-access:";

export function newGuestKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function readGuestAccess(code: string): GuestAccess | null {
  try {
    const v = JSON.parse(localStorage.getItem(PREFIX + code) ?? "null") as Partial<GuestAccess> | null;
    if (!v || typeof v.key !== "string" || !GUEST_KEY_RE.test(v.key)) return null;
    return { key: v.key, firstName: String(v.firstName ?? ""), lastName: String(v.lastName ?? ""), jwUsername: String(v.jwUsername ?? "") };
  } catch {
    return null;
  }
}

export function guestDeviceKey(code: string | null | undefined): string | undefined {
  return code ? readGuestAccess(code)?.key : undefined;
}

export function saveGuestAccess(code: string, access: GuestAccess): void {
  try { localStorage.setItem(PREFIX + code, JSON.stringify(access)); } catch { /* quota */ }
}

export function clearGuestAccess(code: string): void {
  try { localStorage.removeItem(PREFIX + code); } catch { /* noop */ }
}

/** Recusa do servidor que pede a identificação (primeira vez ou aparelho desconectado). */
export function accessRefusal(r: unknown): "identify" | "revoked" | "blocked" | "pending" | null {
  const reason = (r as { ok?: boolean; reason?: unknown } | null)?.reason;
  return (r as { ok?: boolean } | null)?.ok === false && (reason === "identify" || reason === "revoked" || reason === "blocked" || reason === "pending") ? reason : null;
}

// ---- Acesso desconectado pelo superintendente (usuário bloqueado) ----
const BLOCKED_KEY = "visita-sc:guest-blocked";
export interface BlockedNotice { code: string; congregationName: string }

/** Guarda neste aparelho que o acesso foi desconectado, para abrir a tela de exportação. */
export function saveBlockedNotice(code: string, congregationName?: string | null): void {
  try { localStorage.setItem(BLOCKED_KEY, JSON.stringify({ code, congregationName: (congregationName ?? "").slice(0, 120) })); } catch { /* quota */ }
}
export function parseBlockedNotice(raw: string | null): BlockedNotice | null {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<BlockedNotice> | null;
    if (!v || typeof v.code !== "string" || !isElderCodeShape(v.code)) return null;
    return { code: v.code, congregationName: typeof v.congregationName === "string" ? v.congregationName : "" };
  } catch { return null; }
}
export function readBlockedNotice(): BlockedNotice | null {
  try { return parseBlockedNotice(localStorage.getItem(BLOCKED_KEY)); } catch { return null; }
}
export function clearBlockedNotice(): void {
  try { localStorage.removeItem(BLOCKED_KEY); } catch { /* noop */ }
}

// ---- Pedido aguardando a aprovação do superintendente ----
/** Intervalo mínimo entre dois toques em "Verificar agora" (a tela nunca consulta sozinha). */
export const APPROVAL_CHECK_GAP_MS = 10_000;
const PENDING_PREFIX = "visita-sc:guest-pending:";
export interface PendingRequest { sentAt: string; congregationName: string; refused?: boolean }
export function savePendingRequest(code: string, req: PendingRequest): void {
  try { localStorage.setItem(PENDING_PREFIX + code, JSON.stringify(req)); } catch { /* quota */ }
}
export function readPendingRequest(code: string): PendingRequest | null {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_PREFIX + code) ?? "null") as Partial<PendingRequest> | null;
    if (!v || typeof v.sentAt !== "string") return null;
    return { sentAt: v.sentAt, congregationName: typeof v.congregationName === "string" ? v.congregationName : "", ...(v.refused ? { refused: true } : {}) };
  } catch { return null; }
}
export function clearPendingRequest(code: string): void {
  try { localStorage.removeItem(PENDING_PREFIX + code); } catch { /* noop */ }
}
/** Pode consultar de novo? Só depois do intervalo mínimo desde o último toque. */
export function canCheckApproval(lastCheckAt: number | null, now: number): boolean {
  return lastCheckAt === null || now - lastCheckAt >= APPROVAL_CHECK_GAP_MS;
}

/** Só o primeiro aparelho da lista recebe aprovação automática. */
export function shouldAutoApproveListedDevice(otherApproved: boolean, strict: boolean, matched: boolean): boolean {
 return !otherApproved && !strict && matched;
}
