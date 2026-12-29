/* Visita SC · leitura local da página do JW Hub. Não lê senha, cookies ou sessão. */
(function (root) {
  "use strict";

  const FORMAT = "visita-sc-jwhub-elders";
  const VERSION = 1;
  const LIST_FORMAT = "visita-sc-jwhub-list";
  const LIST_VERSION = 1;
  const MAX_PER_CONGREGATION = 60;

  const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  const fold = (value) => clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function usernameFromEmail(email) {
    const match = clean(email).match(/^([^\s@<>"',;]{3,80})@([a-z0-9.-]+)$/i);
    if (!match) return null;
    const domain = match[2].toLowerCase();
    return domain === "jwpub.org" || domain.endsWith(".jwpub.org") ? match[1] : null;
  }

  function firstNameFirst(raw) {
    const name = clean(raw);
    const comma = name.indexOf(",");
    if (comma < 0) return name;
    const surname = clean(name.slice(0, comma));
    const given = clean(name.slice(comma + 1));
    return surname && given ? `${given} ${surname}` : name;
  }

  function parseCongregation(raw) {
    const value = clean(raw);
    const match = value.match(/\((\d{3,6})\)/);
    const name = clean(value.replace(/\(\d{3,6}\)/, " ").replace(/^[\s\-–·:]+|[\s\-–·]+$/g, ""));
    return name.length >= 2 ? { congregation: name, number: match ? match[1] : null } : null;
  }

  function visibleName(card) {
    const nodes = Array.from(card.querySelectorAll(".person-name .transliteration__vernacular"));
    const node = nodes.find((item) => {
      const transliteration = item.closest("ptrn-transliteration");
      return !item.hidden && !(transliteration && transliteration.hasAttribute("hidden"));
    });
    return node ? clean(node.textContent) : "";
  }

  const KINDS = ["elder", "ms", "rp", "a2"];
  const FILTER_LABELS = {
    elder: ["anciao", "anciaos", "elder", "elders", "anciano", "ancianos"],
    ms: ["servo ministerial", "servos ministeriais", "ministerial servant", "ministerial servants", "siervo ministerial", "siervos ministeriales"],
    rp: ["pioneiro regular", "pioneiros regulares", "regular pioneer", "regular pioneers", "precursor regular", "precursores regulares"],
  };

  function kindOfLabel(raw) {
    const label = fold(raw).replace(/[^a-z0-9()\- ]/g, " ").replace(/\s+/g, " ").trim();
    if (!label || label.length > 80) return null;
    if (/peticao para fazer mais|application to do more|\(a-2\)/.test(label)) return "a2";
    for (const kind of Object.keys(FILTER_LABELS)) if (FILTER_LABELS[kind].includes(label)) return kind;
    return null;
  }

  /** Sugere o tipo só quando a página mostra um único filtro ativo conhecido; na dúvida devolve null e o usuário escolhe. */
  function detectFilter(doc) {
    const found = new Set();
    const marked = '[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [class*="chip"], [class*="tag"], [class*="pill"], [class*="active"], [class*="selected"]';
    for (const node of Array.from(doc.querySelectorAll(marked))) {
      if (node.closest("article")) continue;
      const kind = kindOfLabel(node.textContent);
      if (kind) found.add(kind);
    }
    return found.size === 1 ? [...found][0] : null;
  }

  function congregationOf(card) {
    const pairs = Array.from(card.querySelectorAll("dl.data .data__pair"));
    const byLabel = pairs.filter((pair) => {
      const label = fold(pair.querySelector("dt")?.textContent ?? "");
      return label === "congregacao" || label === "congregation" || label === "congregacion";
    });
    const candidates = byLabel.length
      ? byLabel
      : pairs.filter((pair) => /\(\d{3,6}\)/.test(clean(pair.querySelector("dd")?.textContent ?? "")));
    if (candidates.length !== 1) return null;
    return parseCongregation(candidates[0].querySelector("dd")?.textContent ?? "");
  }

  function counterOf(doc) {
    const candidates = [];
    for (const p of Array.from(doc.querySelectorAll("p.text-small"))) {
      const numbers = clean(p.textContent).match(/\d+/g) ?? [];
      if (numbers.length !== 2) continue;
      const loaded = Number(numbers[0]);
      const total = Number(numbers[1]);
      if (Number.isInteger(loaded) && Number.isInteger(total) && loaded >= 0 && total >= loaded) {
        candidates.push({ loaded, total });
      }
    }
    const unique = [...new Map(candidates.map((item) => [`${item.loaded}:${item.total}`, item])).values()];
    if (unique.length !== 1) return null;
    const button = doc.querySelector('button[data-dd-action-name="Common_BtnLoadXMore"]');
    return { ...unique[0], loadMoreLabel: button ? clean(button.textContent) : "" };
  }

  function readDocument(doc) {
    const counter = counterOf(doc);
    const cards = Array.from(doc.querySelectorAll("article.card")).filter((card) => card.querySelector(".person-name"));
    const byGroup = new Map();
    const userGroups = new Map();
    let total = 0;
    let missingUser = 0;
    let invalid = 0;
    let duplicates = 0;
    let conflicts = 0;

    for (const card of cards) {
      const name = visibleName(card);
      const congregation = congregationOf(card);
      const fullName = firstNameFirst(name);
      if (!name || !congregation || fullName.length < 2 || fullName.length > 120) { invalid++; continue; }
      const user = usernameFromEmail(card.querySelector("bdi.email")?.textContent ?? "");
      const groupKey = `${fold(congregation.congregation)}|${congregation.number ?? ""}`;
      let group = byGroup.get(groupKey);
      if (!group) {
        group = { ...congregation, people: [], seen: new Set() };
        byGroup.set(groupKey, group);
      }
      if (user) {
        const userKey = user.toLowerCase();
        const previousGroup = userGroups.get(userKey);
        if (previousGroup && previousGroup !== groupKey) conflicts++;
        else userGroups.set(userKey, groupKey);
      }
      const personKey = user ? `u:${user.toLowerCase()}` : `n:${fold(name)}`;
      if (group.seen.has(personKey)) { duplicates++; continue; }
      group.seen.add(personKey);
      group.people.push({ name, fullName, jwUsername: user });
      if (!user) missingUser++;
      total++;
    }

    const groups = [...byGroup.values()].map(({ congregation, number, people }) => ({ congregation, number, people }));
    const tooMany = groups.filter((group) => group.people.length > MAX_PER_CONGREGATION).length;
    const loaded = counter?.loaded ?? 0;
    const totalOnPage = counter?.total ?? 0;
    let reason = "ready";
    if (!counter) reason = "counter";
    else if (loaded !== totalOnPage || totalOnPage < 1) reason = "incomplete";
    else if (cards.length !== loaded) reason = "cards";
    else if (invalid) reason = "records";
    const canExport = reason === "ready" && total > 0;
    // O arquivo do Visita SC alimenta o acesso por código: exige usuário em todos e respeita o limite por congregação.
    let eldersReason = "ready";
    if (!canExport) eldersReason = reason;
    else if (missingUser) eldersReason = "noUser";
    else if (conflicts) eldersReason = "conflicts";
    else if (tooMany) eldersReason = "limit";
    return {
      canExport,
      canExportElders: canExport && eldersReason === "ready",
      reason,
      eldersReason,
      suggestedKind: detectFilter(doc),
      loaded,
      totalOnPage,
      cards: cards.length,
      total,
      groups,
      missingUser,
      invalid,
      duplicates,
      conflicts,
      tooMany,
      loadMoreLabel: counter?.loadMoreLabel ?? "",
    };
  }

  /** target "visitasc": só anciãos, com usuário. target "analisador": só nome e congregação, sem e-mail. */
  function buildExport(result, options) {
    const kind = options?.kind;
    const target = options?.target;
    const createdAt = clean(options?.createdAt);
    if (!KINDS.includes(kind)) throw new Error("Escolha o tipo da lista.");
    if (!result?.canExport) throw new Error("A lista ainda não pode ser exportada.");
    const warnings = result.duplicates ? [`${result.duplicates} registro(s) repetido(s) foram ignorados.`] : [];
    if (target === "visitasc") {
      if (kind !== "elder" || !result.canExportElders) throw new Error("O arquivo do Visita SC é só para a lista de anciãos com usuário.");
      return {
        format: FORMAT,
        version: VERSION,
        createdAt,
        source: { loaded: result.loaded, total: result.totalOnPage, elders: result.total },
        groups: result.groups.map((group) => ({ congregation: group.congregation, number: group.number, elders: group.people.map((person) => ({ fullName: person.fullName, jwUsername: person.jwUsername })) })),
        warnings,
      };
    }
    if (target !== "analisador") throw new Error("Destino desconhecido.");
    return {
      format: LIST_FORMAT,
      version: LIST_VERSION,
      kind,
      createdAt,
      source: { loaded: result.loaded, total: result.totalOnPage, people: result.total },
      groups: result.groups.map((group) => ({ congregation: group.congregation, number: group.number, names: group.people.map((person) => person.name) })),
      warnings,
    };
  }

  root.VisitaScJwHubReader = { FORMAT, VERSION, LIST_FORMAT, LIST_VERSION, KINDS, MAX_PER_CONGREGATION, detectFilter, clean, fold, usernameFromEmail, firstNameFirst, parseCongregation, readDocument, buildExport };
})(globalThis);
