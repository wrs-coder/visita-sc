/* Visita SC · leitura local da página do JW Hub. Não lê senha, cookies ou sessão. */
(function (root) {
  "use strict";

  const FORMAT = "visita-sc-jwhub-elders";
  const VERSION = 1;
  const LIST_FORMAT = "visita-sc-jwhub-list";
  const LIST_VERSION = 2;
  const BUNDLE_FORMAT = "visita-sc-jwhub-bundle";
  const BUNDLE_VERSION = 1;
  const MAX_PER_CONGREGATION = 60;

  const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  const fold = (value) => clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const pad2 = (value) => String(value).padStart(2, "0");
  const MONTHS = {
    janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
    julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
    julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  };
  const NO_DATE = /^(?:(?:nenhum|nenhuma|ninguno|ninguna)(?:\s*(?:\([ao]s?\)|\/[ao]s?))?|none|n\/a|na|nunca|never|[-–—]+)$/;

  function validIso(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return "";
    if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return "";
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return "";
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  /** Normaliza datas do JW Hub (dd/mm/aaaa, aaaa-mm-dd ou por extenso pt/en/es) para AAAA-MM-DD. */
  function isoDate(raw) {
    const text = clean(raw).replace(/\s*\(\d+(?:[.,]\d+)?\)\s*$/, "");
    const folded = fold(text).replace(/\s*\.+$/, "");
    if (!folded || NO_DATE.test(folded)) return "";
    let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T|\s|$)/);
    if (match) return validIso(Number(match[1]), Number(match[2]), Number(match[3]));
    match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) return validIso(Number(match[3]), Number(match[2]), Number(match[1]));
    const plain = folded.replace(/,/g, " ");
    match = plain.match(/^(\d{1,2})\s+(?:de\s+)?([a-z]+)\s+(?:de\s+)?(\d{4})$/);
    if (match) return validIso(Number(match[3]), MONTHS[match[2]] ?? 0, Number(match[1]));
    match = plain.match(/^([a-z]+)\s+(\d{1,2})\s+(\d{4})$/);
    if (match) return validIso(Number(match[3]), MONTHS[match[1]] ?? 0, Number(match[2]));
    return "";
  }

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

  const QUICK = ["elder", "ms", "rp"];

  /**
   * Lê a área de filtros do JW Hub: pílulas dos filtros ativos, o contador "Filtros ativos: N" e os três botões rápidos
   * (Ancião, Servo ministerial, Pioneiro regular — a posição é a mesma em qualquer idioma; ligado = bg-p100).
   * Só sugere o tipo com um único filtro de tipo e contador coerente; na dúvida devolve null e o usuário escolhe.
   */
  function readFilters(doc) {
    const root = doc.querySelector("ptrn-pills");
    const pills = root ? Array.from(root.querySelectorAll(".pill__text")).map((node) => clean(node.textContent)).filter(Boolean) : [];
    let declared = null;
    if (root) {
      const numbers = clean(root.querySelector("p.text-normal")?.textContent).match(/\d+/g) ?? [];
      if (numbers.length === 1) declared = Number(numbers[0]);
    }
    const bar = doc.querySelector(".grid.buttons");
    const buttons = bar ? Array.from(bar.children).filter((node) => node.tagName === "BUTTON").slice(0, 3) : [];
    const quickFound = buttons.length === 3 && buttons.every((button) => button.classList.contains("bg-p100") || button.classList.contains("bg-g0"));
    const quick = quickFound ? QUICK.filter((_, index) => buttons[index].classList.contains("bg-p100")) : [];
    const kinds = [...new Set([...quick, ...pills.map(kindOfLabel).filter(Boolean)])];
    const found = Boolean(root) || quickFound;
    // Contador diferente das pílulas lidas, ou botão ligado sem pílula correspondente = leitura duvidosa.
    const consistent = found && (declared === null || declared === pills.length) && (!root || quick.length <= pills.length);
    return {
      found,
      consistent,
      pills: pills.slice(0, 20).map((text) => text.slice(0, 120)),
      kinds,
      none: found && consistent && !pills.length && !quick.length,
      suggestedKind: consistent && kinds.length === 1 ? kinds[0] : null,
    };
  }

  const RP_VALUE = /^(pioneiros? regular(es)?|regular pioneers?|precursor(es)? regular(es)?)$/;
  /** Designações da pessoa: ancião/servo pelos selos (lidos um a um) e pioneiro regular pelo campo "Modalidades". */
  function rolesOf(card) {
    const badges = Array.from(card.querySelectorAll(".badges li")).map((node) => kindOfLabel(node.textContent));
    const roles = [];
    if (badges.includes("elder")) roles.push("elder");
    if (badges.includes("ms")) roles.push("ms");
    const values = Array.from(card.querySelectorAll("dl.data .data__pair dd")).flatMap((node) => fold(node.textContent).split(/[,;\n]/).map((part) => part.replace(/\s+/g, " ").trim()));
    if (values.some((value) => RP_VALUE.test(value))) roles.push("rp");
    return { roles, badges: badges.length };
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

  /** Data de início como pioneiro regular (só a data, sem contatos; entra só na lista de pioneiros do Analisador). */
  function pioneerStartOf(card) {
    const pairs = Array.from(card.querySelectorAll("dl.data .data__pair"));
    for (const pair of pairs) {
      const label = fold(pair.querySelector("dt")?.textContent ?? "");
      if (/data inicial de pioneiro|most recent pioneer start|latest pioneer start|fecha de inicio.*precursor/.test(label)) {
        return isoDate(pair.querySelector("dd")?.textContent ?? "");
      }
    }
    return "";
  }

  /** Sexo só quando a página do JW Hub mostra o campo; vazio nos demais casos. */
  function sexOf(raw) {
    const text = fold(raw);
    if (/^(m|masculino|homem|male|man|varon|hombre)$/.test(text)) return "m";
    return /^(f|feminino|femenino|mulher|female|woman|mujer)$/.test(text) ? "f" : "";
  }

  /** Campos exclusivos da Escola de Pioneiros; não entram nos arquivos antigos. */
  function schoolFields(card) {
    const pairs = Array.from(card.querySelectorAll("dl.data .data__pair"));
    const fields = pairs.map((pair) => ({
      label: fold(pair.querySelector("dt")?.textContent ?? ""),
      value: clean(pair.querySelector("dd")?.textContent ?? ""),
    }));
    const pick = (test) => fields.find((field) => test(field.label))?.value ?? "";
    const ageText = pick((label) => ["idade", "age", "edad"].includes(label));
    const age = /^\d{1,3}(?:[.,]\d+)?$/.test(ageText) ? Number(ageText.replace(",", ".")) : null;
    return {
      age: age !== null && age >= 0 && age <= 120 ? age : null,
      pioneerStart: pick((label) => /data inicial de pioneiro|most recent pioneer start|latest pioneer start|fecha de inicio.*precursor/.test(label)),
      lastSchool: pick((label) => /data da escola.*pioneiro|most recent pioneer service school|latest pioneer service school|fecha.*escuela.*precursor/.test(label)),
      lastSchoolKnown: fields.some((field) => /data da escola.*pioneiro|most recent pioneer service school|latest pioneer service school|fecha.*escuela.*precursor/.test(field.label)),
      phone: pick((label) => ["celular", "telefone", "telefone celular", "mobile", "mobile phone", "cell phone", "telefono", "movil", "telefono movil"].includes(label)),
      sex: sexOf(pick((label) => ["sexo", "genero", "sex", "gender"].includes(label))),
      email: pick((label) => ["e-mail", "email", "correo electronico"].includes(label)),
    };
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

  function readDocument(doc, options) {
    const counter = counterOf(doc);
    const cards = Array.from(doc.querySelectorAll("article.card")).filter((card) => card.querySelector(".person-name"));
    const byGroup = new Map();
    const userGroups = new Map();
    const schoolPeople = [];
    let total = 0;
    let missingUser = 0;
    let invalid = 0;
    let duplicates = 0;
    let conflicts = 0;
    let withBadges = 0;
    let withRoles = 0;
    const filters = readFilters(doc);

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
      const read = rolesOf(card);
      if (read.badges) withBadges++;
      if (read.roles.length) withRoles++;
      const pioneerStart = pioneerStartOf(card);
      group.people.push({ name, fullName, jwUsername: user, roles: read.roles, ...(pioneerStart ? { pioneerStart } : {}) });
      if (options?.includeSchool) schoolPeople.push({ fullName, ...congregation, ...schoolFields(card), role: read.roles.includes("elder") ? "elder" : read.roles.includes("ms") ? "ms" : "" });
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
    else if (filters.none) eldersReason = "noFilter";
    else if (filters.found && filters.consistent && !filters.kinds.includes("elder")) eldersReason = "notElderFilter";
    else if (missingUser) eldersReason = "noUser";
    else if (conflicts) eldersReason = "conflicts";
    else if (tooMany) eldersReason = "limit";
    return {
      canExport,
      canExportElders: canExport && eldersReason === "ready",
      reason,
      eldersReason,
      suggestedKind: filters.suggestedKind,
      filters,
      // Selos existem mas nenhum foi reconhecido: provavelmente outro idioma; as designações ficam em branco.
      rolesUnread: withBadges > 0 && withRoles === 0,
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
      ...(options?.includeSchool ? { schoolPeople } : {}),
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
    const filters = Array.isArray(result.filters?.pills) ? result.filters.pills.slice(0, 20).map((text) => clean(text).slice(0, 120)).filter(Boolean) : [];
    if (target === "visitasc") {
      if (kind !== "elder" || !result.canExportElders) throw new Error("O arquivo do Visita SC é só para a lista de anciãos com usuário.");
      return {
        format: FORMAT,
        version: VERSION,
        createdAt,
        source: { loaded: result.loaded, total: result.totalOnPage, elders: result.total },
        groups: result.groups.map((group) => ({ congregation: group.congregation, number: group.number, elders: group.people.map((person) => ({ fullName: person.fullName, jwUsername: person.jwUsername })) })),
        warnings,
        filters,
      };
    }
    if (target !== "analisador") throw new Error("Destino desconhecido.");
    return {
      format: LIST_FORMAT,
      version: LIST_VERSION,
      kind,
      createdAt,
      source: { loaded: result.loaded, total: result.totalOnPage, people: result.total },
      groups: result.groups.map((group) => ({
        congregation: group.congregation,
        number: group.number,
        people: group.people.map((person) => ({
          name: person.name,
          roles: result.rolesUnread ? null : QUICK.filter((role) => (person.roles ?? []).includes(role)),
          ...(kind === "rp" && person.pioneerStart ? { pioneerStart: person.pioneerStart } : {}),
        })),
      })),
      warnings,
      filters,
    };
  }

  /** Reúne de 1 a 4 listas do Analisador (Anciãos, Servos, Pioneiros regulares e Petição A-2) num único arquivo. */
  function buildBundle(items, options) {
    const raw = Array.isArray(items) ? items : Object.values(items || {});
    const byKind = new Map();
    for (const item of raw) {
      if (!item || item.format !== LIST_FORMAT || !KINDS.includes(item.kind)) continue;
      byKind.set(item.kind, item);
    }
    const lists = KINDS.map((kind) => byKind.get(kind)).filter(Boolean);
    if (!lists.length) throw new Error("Adicione pelo menos uma lista ao pacote do Analisador.");
    return { format: BUNDLE_FORMAT, version: BUNDLE_VERSION, createdAt: clean(options?.createdAt), lists };
  }

  root.VisitaScJwHubReader = { FORMAT, VERSION, LIST_FORMAT, LIST_VERSION, BUNDLE_FORMAT, BUNDLE_VERSION, KINDS, MAX_PER_CONGREGATION, readFilters, clean, fold, isoDate, usernameFromEmail, firstNameFirst, parseCongregation, readDocument, buildExport, buildBundle };
})(globalThis);
