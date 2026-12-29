/* Visita SC · leitura local da página do JW Hub. Não lê senha, cookies ou sessão. */
(function (root) {
  "use strict";

  const FORMAT = "visita-sc-jwhub-elders";
  const VERSION = 1;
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

  function isElder(card) {
    const badges = fold(card.querySelector(".badges")?.textContent ?? "");
    return /\b(anciao|elder|anciano)s?\b/.test(badges);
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
    let skippedNoUser = 0;
    let skippedOther = 0;
    let invalid = 0;
    let duplicates = 0;
    let conflicts = 0;
    let tooMany = 0;

    for (const card of cards) {
      const rawName = visibleName(card);
      if (!rawName) { invalid++; continue; }
      const user = usernameFromEmail(card.querySelector("bdi.email")?.textContent ?? "");
      const congregation = congregationOf(card);
      if (!user || !congregation) { skippedNoUser++; continue; }
      if (!isElder(card)) { skippedOther++; continue; }
      const fullName = firstNameFirst(rawName);
      if (fullName.length < 2 || fullName.length > 120) { invalid++; continue; }
      const groupKey = `${fold(congregation.congregation)}|${congregation.number ?? ""}`;
      let group = byGroup.get(groupKey);
      if (!group) {
        group = { ...congregation, elders: [], seen: new Set() };
        byGroup.set(groupKey, group);
      }
      const userKey = user.toLowerCase();
      const previousGroup = userGroups.get(userKey);
      if (previousGroup && previousGroup !== groupKey) { conflicts++; continue; }
      userGroups.set(userKey, groupKey);
      if (group.seen.has(userKey)) { duplicates++; continue; }
      group.seen.add(userKey);
      group.elders.push({ fullName, jwUsername: user });
      total++;
    }

    const groups = [...byGroup.values()].map(({ congregation, number, elders }) => ({ congregation, number, elders }));
    tooMany = groups.filter((group) => group.elders.length > MAX_PER_CONGREGATION).length;
    const loaded = counter?.loaded ?? 0;
    const totalOnPage = counter?.total ?? 0;
    let reason = "ready";
    if (!counter) reason = "counter";
    else if (loaded !== totalOnPage || totalOnPage < 1) reason = "incomplete";
    else if (cards.length !== loaded) reason = "cards";
    else if (skippedOther) reason = "nonElders";
    else if (skippedNoUser || invalid) reason = "records";
    else if (conflicts) reason = "conflicts";
    else if (tooMany) reason = "limit";
    const canExport = reason === "ready" && total > 0;
    return {
      canExport,
      reason,
      loaded,
      totalOnPage,
      cards: cards.length,
      total,
      groups,
      skippedNoUser,
      skippedOther,
      invalid,
      duplicates,
      conflicts,
      tooMany,
      loadMoreLabel: counter?.loadMoreLabel ?? "",
    };
  }

  function buildExport(result, createdAt) {
    if (!result.canExport) throw new Error("A lista ainda não pode ser exportada.");
    return {
      format: FORMAT,
      version: VERSION,
      createdAt: clean(createdAt),
      source: { loaded: result.loaded, total: result.totalOnPage, elders: result.total },
      groups: result.groups,
      warnings: result.duplicates ? [`${result.duplicates} registro(s) repetido(s) foram ignorados.`] : [],
    };
  }

  root.VisitaScJwHubReader = { FORMAT, VERSION, MAX_PER_CONGREGATION, clean, fold, usernameFromEmail, firstNameFirst, parseCongregation, readDocument, buildExport };
})(globalThis);
