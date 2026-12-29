// Arquivo gerado pela extensão Visita SC · Lista de anciãos.
// A leitura é local e estrita: dados adulterados ou incompletos não alteram a lista atual.
import { normalizeName, splitNumber } from "@/lib/congregation-import";
import { MAX_ALLOWED_PER_CONGREGATION, usernameFromEmail, usernameKey, type ListedElder } from "@/lib/elder-list";
import type { ElderListGroup, ElderListImport } from "@/lib/elder-list-import";

export const JWHUB_ELDERS_FORMAT = "visita-sc-jwhub-elders";
export const JWHUB_ELDERS_VERSION = 1;
const MAX_GROUPS = 100;
const MAX_TOTAL = 6000;

type JsonObject = Record<string, unknown>;
const object = (value: unknown): value is JsonObject => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
const fail = (message: string): never => { throw new Error(message); };

function validUser(value: unknown): string | null {
  const user = text(value);
  return usernameFromEmail(`${user}@jwpub.org`) ? user : null;
}

function readGroup(raw: unknown, index: number): ElderListGroup {
  if (!object(raw)) return fail(`A congregação ${index + 1} do arquivo é inválida.`);
  const split = splitNumber(text(raw.congregation));
  const number = raw.number === null || raw.number === undefined ? split.number : text(raw.number);
  if (number !== null && !/^\d{3,6}$/.test(number)) return fail(`O número da congregação ${split.name || index + 1} é inválido.`);
  if (split.name.length < 2 || split.name.length > 120) return fail(`O nome da congregação ${index + 1} é inválido.`);
  if (!Array.isArray(raw.elders) || raw.elders.length < 1) return fail(`A congregação ${split.name} não tem anciãos.`);
  if (raw.elders.length > MAX_ALLOWED_PER_CONGREGATION) return fail(`A congregação ${split.name} tem mais de ${MAX_ALLOWED_PER_CONGREGATION} anciãos; nada foi truncado.`);
  const elders: ListedElder[] = [];
  const seen = new Set<string>();
  for (const item of raw.elders) {
    if (!object(item)) return fail(`Há um ancião inválido em ${split.name}.`);
    const fullName = text(item.fullName);
    const jwUsername = validUser(item.jwUsername);
    if (fullName.length < 2 || fullName.length > 120 || !jwUsername) return fail(`Há um ancião sem nome ou usuário válido em ${split.name}.`);
    const key = usernameKey(jwUsername);
    if (seen.has(key)) continue;
    seen.add(key);
    elders.push({ fullName, jwUsername });
  }
  if (!elders.length) return fail(`A congregação ${split.name} não tem anciãos válidos.`);
  return { congregation: split.name, number, elders };
}

/** Lê somente o formato versionado da extensão; nunca executa conteúdo do arquivo. */
export function parseJwHubElderList(textInput: string): ElderListImport {
  let raw: unknown;
  try { raw = JSON.parse(textInput); } catch { return fail("O arquivo da extensão não é um JSON válido."); }
  if (!object(raw) || raw.format !== JWHUB_ELDERS_FORMAT || raw.version !== JWHUB_ELDERS_VERSION) return fail("Este não é o arquivo da extensão Visita SC · Lista de anciãos.");
  const source = object(raw.source) ? raw.source : null;
  const loaded = source?.loaded;
  const sourceTotal = source?.total;
  const sourceElders = source?.elders;
  if (typeof loaded !== "number" || typeof sourceTotal !== "number" || typeof sourceElders !== "number" || !Number.isInteger(loaded) || !Number.isInteger(sourceTotal) || !Number.isInteger(sourceElders)) return fail("A contagem do arquivo da extensão é inválida.");
  if (loaded < 1 || loaded !== sourceTotal || sourceTotal > MAX_TOTAL || sourceElders < 1 || sourceElders > sourceTotal) return fail("A lista da extensão está incompleta ou tem uma contagem divergente.");
  if (!Array.isArray(raw.groups) || raw.groups.length < 1 || raw.groups.length > MAX_GROUPS) return fail("O arquivo da extensão não tem uma lista de congregações válida.");
  const groups = raw.groups.map(readGroup);
  const total = groups.reduce((sum, group) => sum + group.elders.length, 0);
  if (total !== sourceElders) return fail("A quantidade de anciãos não confere com o arquivo da extensão.");
  const users = new Map<string, string>();
  for (const group of groups) {
    for (const elder of group.elders) {
      const key = usernameKey(elder.jwUsername);
      const previous = users.get(key);
      const groupKey = `${normalizeName(group.congregation)}|${group.number ?? ""}`;
      if (previous && previous !== groupKey) return fail(`O usuário ${elder.jwUsername} aparece em mais de uma congregação.`);
      users.set(key, groupKey);
    }
  }
  const warnings = Array.isArray(raw.warnings) ? raw.warnings.filter((item): item is string => typeof item === "string").map((item) => item.trim().slice(0, 200)).filter(Boolean).slice(0, 10) : [];
  return { groups, total, skippedNoUser: 0, skippedOther: 0, source: "jwhub-extension", warnings };
}
