// Lista prévia de anciãos (acesso por código): regras puras, usadas na tela do
// superintendente e no servidor. Sem dependências, para o servidor poder importar.

export const MAX_ALLOWED_PER_CONGREGATION = 60;

export interface ListedElder { fullName: string; jwUsername: string }
export interface AllowedEntry extends ListedElder { id: string; congregationId: string }

const PARTICLES = new Set(["de", "da", "do", "dos", "das", "e", "di", "del", "la", "van", "von"]);

function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Palavras do nome sem acentos, sem maiúsculas e sem "de/da/dos". */
export function nameKeys(name: string): string[] {
  const out: string[] = [];
  for (const w of fold(name).split(/[^a-z0-9]+/)) {
    if (w.length < 2 || PARTICLES.has(w) || out.includes(w)) continue;
    out.push(w);
  }
  return out;
}

/** O ancião pode digitar qualquer um dos nomes dele: cada campo precisa estar dentro do nome completo. */
export function namesMatch(keys: string[], firstName: string, lastName: string): boolean {
  const a = nameKeys(firstName), b = nameKeys(lastName);
  if (!a.length || !b.length) return false;
  return [...a, ...b].every((w) => keys.includes(w));
}

/** Usuário do JW Hub = o que vem antes de "@jwpub…" ou "@bethel…". Outros e-mails não servem. */
export function usernameFromEmail(email: string): string | null {
  const m = email.trim().match(/^([^\s@<>"',;]{3,80})@(?:jwpub|bethel)[\w.-]*$/i);
  return m?.[1] ?? null;
}

export function usernameKey(s: string): string {
  return s.trim().toLowerCase();
}

function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] ?? 3;
}

export type ListMatch<T extends ListedElder> =
  | { kind: "listed"; entry: T }        // usuário e nomes conferem
  | { kind: "nameDiffers"; entry: T }   // usuário da lista, nome diferente
  | { kind: "userDiffers"; entry: T }   // nome da lista (ou usuário quase igual), usuário diferente
  | null;

/** Compara um pedido com a lista da congregação. Sugestão só quando aponta para uma única pessoa. */
export function matchRequest<T extends ListedElder>(req: { firstName: string; lastName: string; jwUsername: string }, list: T[]): ListMatch<T> {
  const key = usernameKey(req.jwUsername);
  const same = list.find((e) => usernameKey(e.jwUsername) === key);
  if (same) return { kind: namesMatch(nameKeys(same.fullName), req.firstName, req.lastName) ? "listed" : "nameDiffers", entry: same };
  const byName = list.filter((e) => namesMatch(nameKeys(e.fullName), req.firstName, req.lastName));
  if (byName.length === 1 && byName[0]) return { kind: "userDiffers", entry: byName[0] };
  if (byName.length > 1) return null;
  const near = list.filter((e) => distance(usernameKey(e.jwUsername), key) <= 2);
  return near.length === 1 && near[0] ? { kind: "userDiffers", entry: near[0] } : null;
}

/** Reimportação: o que é novo, o que já estava igual e quem saiu do arquivo. */
export function diffList<T extends ListedElder>(current: T[], incoming: ListedElder[]): { added: ListedElder[]; same: ListedElder[]; absent: T[] } {
  const cur = new Map(current.map((e) => [usernameKey(e.jwUsername), e]));
  const inc = new Set(incoming.map((e) => usernameKey(e.jwUsername)));
  return {
    added: incoming.filter((e) => !cur.has(usernameKey(e.jwUsername))),
    same: incoming.filter((e) => cur.has(usernameKey(e.jwUsername))),
    absent: current.filter((e) => !inc.has(usernameKey(e.jwUsername))),
  };
}
