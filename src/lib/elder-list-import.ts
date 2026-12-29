// Leitura do arquivo de contatos do JW Hub (.csv) para a lista prévia de anciãos.
// Roda só no aparelho; guarda apenas nome completo e usuário, o resto é descartado.
import { IMPORT_MAX_BYTES, normalizeName, parseCsvRows, splitNumber } from "@/lib/congregation-import";
import { MAX_ALLOWED_PER_CONGREGATION, usernameFromEmail, usernameKey, type ListedElder } from "@/lib/elder-list";
import { parseJwHubElderList } from "@/lib/jwhub-elder-list";

export interface ElderListGroup { congregation: string; number: string | null; elders: ListedElder[] }
export interface ElderListImport { groups: ElderListGroup[]; total: number; skippedNoUser: number; skippedOther: number; source?: "jwhub-extension"; warnings?: string[] }

const has = (h: string, ...parts: string[]) => parts.some((p) => h.includes(p));

export function parseElderList(text: string): ElderListImport {
  const rows = parseCsvRows(text);
  const head = (rows[0] ?? []).map(normalizeName);
  const body = rows.slice(1);
  const emailCols = head.map((h, i) => (has(h, "e-mail", "email", "correo") ? i : -1)).filter((i) => i >= 0);
  // A coluna certa é a do e-mail do JW Hub; e-mails soltos dentro do endereço nunca são lidos.
  const iMail = emailCols.find((i) => has(head[i] ?? "", "jw")) ?? emailCols.find((i) => body.some((r) => usernameFromEmail(r[i] ?? "")));
  const iCong = head.findIndex((h) => h === "congregacao" || h === "congregation" || h === "congregacion");
  if (iMail === undefined || iCong < 0) throw new Error("Não encontrei as colunas de congregação e de e-mail do JW Hub neste arquivo.");
  const iNum = head.findIndex((h) => h.startsWith("numero da congregacao") || h.startsWith("congregation number") || h.startsWith("numero de la congregacion"));
  const iPriv = head.findIndex((h) => has(h, "privilegio", "privilege"));
  const col = (...names: string[]) => { for (const n of names) { const i = head.findIndex((h) => h.includes(n)); if (i >= 0) return i; } return -1; };
  const iFirst = col("primeiro nome", "first name", "primer nombre");
  const iMid = col("nomes do meio", "middle", "outros nomes", "segundo nombre");
  const iLast = head.findIndex((h, i) => i !== iMid && i !== iFirst && has(h, "ultimo sobrenome", "last name", "apellido", "sobrenome"));
  const iSuf = head.findIndex((h) => has(h, "sufixo", "suffix", "sufijo"));
  const isElder = (r: string[]) => /ancia|elder/.test(normalizeName(r[iPriv] ?? ""));
  const onlyElders = iPriv >= 0 && body.some(isElder);
  const groups = new Map<string, ElderListGroup & { seen: Set<string> }>();
  let total = 0, skippedNoUser = 0, skippedOther = 0;
  for (const r of body) {
    const raw = (r[iCong] ?? "").trim();
    if (!raw) continue;
    if (onlyElders && !isElder(r)) { skippedOther++; continue; }
    const user = usernameFromEmail(r[iMail] ?? "");
    const fullName = [iFirst, iMid, iLast, iSuf].map((i) => (i >= 0 ? (r[i] ?? "").trim() : "")).filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 120);
    if (!user || fullName.length < 2) { skippedNoUser++; continue; }
    const { name, number: inName } = splitNumber(raw);
    const num = iNum >= 0 && /^\d{3,6}$/.test((r[iNum] ?? "").trim()) ? (r[iNum] ?? "").trim() : inName;
    const key = normalizeName(name);
    let g = groups.get(key);
    if (!g) { g = { congregation: name, number: num, elders: [], seen: new Set() }; groups.set(key, g); }
    if (g.seen.has(usernameKey(user)) || g.elders.length >= MAX_ALLOWED_PER_CONGREGATION) continue;
    g.seen.add(usernameKey(user));
    g.elders.push({ fullName, jwUsername: user });
    total++;
  }
  return { groups: [...groups.values()].map(({ congregation, number, elders }) => ({ congregation, number, elders })), total, skippedNoUser, skippedOther };
}

export async function parseElderListFile(file: { name: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> }): Promise<ElderListImport> {
  if (file.size > IMPORT_MAX_BYTES) throw new Error("Arquivo grande demais (máx. 10 MB).");
  const ext = file.name.toLowerCase().split(".").pop();
  const text = new TextDecoder("utf-8").decode(await file.arrayBuffer());
  if (ext === "json") return parseJwHubElderList(text);
  if (ext !== "csv" && ext !== "txt") throw new Error("Use o arquivo .csv de contatos ou o arquivo .json da extensão Visita SC.");
  return parseElderList(text);
}

/** Liga a congregação do arquivo à do app pelo nome ou pelo número. */
export function matchCongregation(group: { congregation: string; number: string | null }, list: { id: string; name: string }[]): string | null {
  const want = normalizeName(group.congregation);
  const byName = list.filter((c) => normalizeName(splitNumber(c.name).name) === want || normalizeName(c.name) === want);
  if (byName.length === 1 && byName[0]) return byName[0].id;
  if (group.number) {
    const byNum = list.filter((c) => new RegExp(`(^|\\D)${group.number}(\\D|$)`).test(c.name));
    if (byNum.length === 1 && byNum[0]) return byNum[0].id;
  }
  // "02 Mayé-Mayé" no app e "Mayé-Mayé 02" no arquivo: mesmas palavras em outra ordem.
  const words = (s: string) => normalizeName(s).split(/[^a-z0-9]+/).filter(Boolean).sort().join(" ");
  const loose = list.filter((c) => words(splitNumber(c.name).name) === words(group.congregation));
  return loose.length === 1 && loose[0] ? loose[0].id : null;
}

/** Filtra o arquivo importado para manter apenas os anciãos da congregação aberta. */
export function filterElderImportForCongregation(
  parsed: ElderListImport,
  congregation: { id: string; name: string },
): ElderListImport {
  const groups = parsed.groups.filter((g) => matchCongregation(g, [congregation]) === congregation.id);
  const total = groups.reduce((n, g) => n + g.elders.length, 0);
  return {
    groups,
    total,
    skippedNoUser: parsed.skippedNoUser,
    skippedOther: parsed.skippedOther,
    ...(parsed.source ? { source: parsed.source } : {}),
    ...(parsed.warnings ? { warnings: parsed.warnings } : {}),
  };
}
