/* Analisador de congregações — regras puras (sem tela). Usa a leitura do Conversor S-21 (S21). */
(function (root) {
  var MES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  var NEW_PUB = /novo\s+publicador|in[ií]cio\s+como\s+publicador|iniciou\s+como\s+publicador|come[cç]ou\s+a\s+pregar/i;

  function S() { return root.S21; }
  // Hoje do aparelho (testes podem fixar com setToday). O mês atual nunca é avaliado: relatórios ainda não entregues.
  var TODAY = null;
  function setToday(d) { TODAY = d ? new Date(d) : null; }
  // Confirmações do superintendente por pessoa (id de qualquer cartão dela): { irregular|newBap|newUnbap|rpLow: true|false }.
  // true = entra na lista mesmo sem o cálculo apontar; false = sai da lista; ausente = vale o cálculo automático.
  var CONFIRM = {}, CONFIRM_KEYS = ["irregular", "newBap", "newUnbap", "rpLow"];
  function setConfirm(map) { CONFIRM = map && typeof map === "object" ? map : {}; }
  function confirmOf(h) { var ids = [h.main.id].concat((h.cards || []).map(function (q) { return q.id; })); for (var i = 0; i < ids.length; i++) if (CONFIRM[ids[i]]) return CONFIRM[ids[i]]; return {}; }
  // Prazo do relatório: até o dia 20 o mês anterior ainda pode ser entregue. Dias 1–5: cedo (nem atrasado nem irregular); 6–20: atrasado.
  // Mês que já consta no S-21 de totais ou no S-1 (enviado a Betel) está fechado em qualquer dia.
  var CLOSED = {};
  function setClosedMonths(list) { CLOSED = {}; (list || []).forEach(function (k) { CLOSED[k] = true; }); }
  function deadline() { var d = TODAY || new Date(), k = closedMonth(); if (d.getDate() > 20 || CLOSED[k]) return null; return { month: k, late: d.getDate() > 5, due: "20/" + String(d.getMonth() + 1).padStart(2, "0") }; }
  /** "" | "early" | "late": mês em prazo e em branco no cartão (resposta "não pregou" do arquivo, observação ou qualquer dado já é relatório). */
  function pendingState(p, m) { var dl = deadline(); if (!dl || !m || m.month !== dl.month || outOfTotals(p) || m.answered || shared(m) || hasData(m)) return ""; return dl.late ? "late" : "early"; }
  function pendBlank(h, k) { var e = h.months[k]; return !!e && !!pendingState(e.p, e.m) && !(h.firstShared && k < h.firstShared); }
  function overdueLabel(n) { return n + (n === 1 ? " relatório atrasado" : " relatórios atrasados"); }
  function closedMonth() { var d = TODAY || new Date(), y = d.getFullYear(), m = d.getMonth(); if (m === 0) { y--; m = 12; } return y + "-" + String(m).padStart(2, "0"); }
  function capMonth(k) { var c = closedMonth(); return !k || k > c ? c : k; }
  function ym(y, m) { return y + "-" + String(m).padStart(2, "0"); }
  function addMonths(k, n) { var t = +k.slice(0, 4) * 12 + (+k.slice(5, 7) - 1) + n; return ym(Math.floor(t / 12), (t % 12) + 1); }
  function monthsBetween(from, to) { var out = []; if (!from || !to || from > to) return out; for (var k = from; k <= to; k = addMonths(k, 1)) out.push(k); return out; }
  /** Só apresentação: o período é inclusivo e, sem período escolhido, nenhum mês perde destaque. */
  function inPeriod(month, period) {
    if (!period || !period.from || !period.to) return true;
    return !!month && month >= period.from && month <= period.to;
  }
  function label(k) { return MES[+k.slice(5, 7) - 1] + " " + k.slice(0, 4); }
  function dateBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
  function shared(m) { return !!(m && (m.participated || (m.hours || 0) > 0 || (m.studies || 0) > 0)); }
  function hasData(m) { return !!(m && (m.participated || m.auxiliary || m.studies != null || m.hours != null || m.comments)); }
  function fullName(p) { return [p.firstname, p.middlename, p.lastname].join(" ").replace(/\s+/g, " ").trim() || p.file || "Sem nome"; }

  /** Nomes abreviados: todo nome curto precisa caber no completo, começando pelo mesmo primeiro nome. */
  function similarNames(a, b) {
    var words = function (v) { return normName(v).replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean); };
    var x = words(a), y = words(b);
    if (x.length < 2 || y.length < 2 || x[0] !== y[0]) return false;
    var match = function (w, list) { return list.some(function (z) { return w === z || (w.length === 1 && z[0] === w) || (z.length === 1 && w[0] === z); }); };
    var short = x.length <= y.length ? x : y, long = x.length <= y.length ? y : x;
    return short.every(function (w) { return match(w, long); });
  }

  /** Pares prováveis: nascimento preenchido e igual, anos diferentes e grafias parecidas. */
  function linkCandidates(cards, touchedIds) {
    var touched = {}; (touchedIds || []).forEach(function (id) { touched[id] = true; });
    var filter = !!touchedIds, seen = {}, out = [];
    for (var i = 0; i < cards.length; i++) for (var j = i + 1; j < cards.length; j++) {
      var a = cards[i], b = cards[j];
      if (filter && !touched[a.id] && !touched[b.id]) continue;
      if (!a.birth || a.birth !== b.birth || cardYear(a) === cardYear(b)) continue;
      var an = fullName(a), bn = fullName(b);
      if (normName(an) === normName(bn) || !similarNames(an, bn)) continue;
      var ka = String(a.id || i), kb = String(b.id || j), key = ka < kb ? ka + "|" + kb : kb + "|" + ka;
      if (seen[key]) continue; seen[key] = true;
      if ((cardYear(a) || 0) > (cardYear(b) || 0)) { var swap = a; a = b; b = swap; }
      out.push({ a: a, b: b });
    }
    return out;
  }

  /** Une a identidade, não os cartões: anos, grupos, meses e IDs continuam intactos. */
  function unifyCards(a, b, keep) {
    var source = keep === "a" ? a : b;
    [a, b].forEach(function (p) {
      var parts = S().splitName(fullName(source));
      p.firstname = parts.firstname; p.middlename = parts.middlename; p.lastname = parts.lastname;
    });
    return [a, b];
  }

  // Preserva o formato já usado pelo leitor S-21 e pelos exportadores.
  /** Pioneiro especial e missionário em campo: contam como pioneiros regulares, mas os números dos seus S-21 ficam fora de todos os totais. */
  function outOfTotals(p) { return !!p && (p.special === "sp" || p.special === "fm"); }
  /** Documento guardado à parte (nunca pessoa). O "special" de um cartão ("sp"/"fm") não é documento. */
  function isDoc(rd) { return !!rd && (rd.special === "s88" || rd.special === "a2" || rd.special === "s1" || rd.special === "s303" || rd.special === "totals"); }
  function statusOf(p) { return p.special === "fm" ? "FieldMissionary" : p.special === "sp" ? "Special Pioneer" : p.status; }
  function setStatus(p, status) {
    p.special = status === "FieldMissionary" ? "fm" : status === "Special Pioneer" ? "sp" : "";
    p.status = p.special ? "Regular Pioneer" : status;
    p.notes = (p.notes || []).filter(function (n) { return n !== "Marcado como pioneiro especial" && n !== "Marcado como missionário em campo"; });
    return p;
  }
  /** Aviso ao trocar um cartão do mesmo ano por outro com menos meses preenchidos (provável ano digitado errado). */
  function replaceWarning(oldCard, newCard) {
    var n = function (p) { return (p.months || []).filter(hasData).length; };
    var a = n(oldCard), b = n(newCard);
    return b < a ? "Cartão do mesmo ano trocado por outro com menos meses preenchidos (" + a + " → " + b + "). Confira o Ano de serviço no PDF." : "";
  }
  function exportTiles(tiles, opts) { return tiles.filter(function (t) { return t.key !== "apptNoStudies" || !opts || opts.apptNoStudies !== false; }); }

  /** Meses em que algum cartão tem relatório (meses depois disso ainda não aconteceram). */
  function reportedMonths(cards) {
    var set = {};
    var c = closedMonth();
    cards.forEach(function (p) { p.months.forEach(function (m) { if (m.month && m.month <= c && hasData(m)) set[m.month] = true; }); });
    return Object.keys(set).sort();
  }

  /** Todos os meses cobertos pelos cartões (para escolher o período). */
  function coveredMonths(cards) {
    var set = {};
    cards.forEach(function (p) { p.months.forEach(function (m) { if (m.month) set[m.month] = true; }); });
    var keys = Object.keys(set).sort();
    return keys.length ? monthsBetween(keys[0], keys[keys.length - 1]) : [];
  }

  /** Ano de serviço do cartão: "2025/2026" = 2026 (set/2025 a ago/2026). */
  function cardYear(p) {
    var m0 = p.months && p.months[0] && p.months[0].month;
    if (m0) return +m0.slice(0, 4) + 1;
    return (S() && S().serviceYearEnd(p.serviceYear)) || null;
  }
  function serviceYears(cards) {
    var set = {}; cards.forEach(function (p) { var y = cardYear(p); if (y) set[y] = true; });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }
  function periodOf(year) { return year ? { from: (year - 1) + "-09", to: year + "-08" } : { from: "", to: "" }; }
  /** Ano de serviço de um mês "aaaa-mm" (set em diante = ano seguinte). */
  function yearOfMonth(k) { return k ? +k.slice(0, 4) + (+k.slice(5, 7) >= 9 ? 1 : 0) : null; }
  /** Últimos n meses com relatório na congregação (pode atravessar dois anos de serviço). */
  function lastMonths(cards, n) {
    var r = reportedMonths(cards); if (!r.length) return { from: "", to: "" };
    // Os n meses antes do mês atual do aparelho; dados antigos (sem relatório nessa janela) usam o último mês com relatório.
    var to = closedMonth();
    if (!r.some(function (k) { return k > addMonths(to, -n) && k <= to; })) to = r[r.length - 1];
    return { from: addMonths(to, -(n - 1)), to: to };
  }
  /** Anos de serviço tocados por um período. */
  function periodYears(from, to) { var s = {}; monthsBetween(from, to).forEach(function (k) { s[yearOfMonth(k)] = true; }); return Object.keys(s).map(Number).sort(); }
  /** Período padrão: o ano de serviço do cartão mais recente. */
  function defaultPeriod(cards) { var ys = serviceYears(cards); return periodOf(ys[ys.length - 1]); }

  /** Cartões → pessoas (cartões da mesma pessoa juntados). Área = área do cartão mais recente. */
  function people(cards) {
    return S().groupPeople(cards).map(function (g) {
      var first = null, baptism = "";
      g.keys.forEach(function (k) { if (!first && shared(g.months[k].m)) first = k; });
      g.cards.forEach(function (p) { if (p.baptism && (!baptism || p === g.main)) baptism = p.baptism; });
      return { name: fullName(g.main), main: g.main, cards: g.cards, area: g.main.area, months: g.months, keys: g.keys, firstShared: first, baptism: baptism };
    });
  }

  /**
   * Análise do período. opts: { from, to, studyRule: "last" | "last3" | "any3", area: "all" | id }.
   * Só contam os meses do período que já têm relatório na congregação e que estão no cartão da pessoa.
   */
  function analyze(cards, opts) {
    opts = opts || {};
    var reported = {}; reportedMonths(cards).forEach(function (k) { reported[k] = true; });
    var period = monthsBetween(opts.from, opts.to);
    var live = period.filter(function (k) { return reported[k]; });
    var rule = opts.studyRule || "last";
    var start = opts.from ? opts.from + "-01" : "", end = opts.to ? opts.to + "-31" : "";
    var dl = deadline();
    var c = { elder: 0, ms: 0, bap: 0, unbap: 0, newUnbap: 0 };
    var L = { elder: [], ms: [], bap: [], unbap: [], aux: [], newBap: [], irregular: [], apptAux: [], studies: [], apptNoStudies: [], rpLow: [], newUnbap: [], overdue: [] };

    people(cards).forEach(function (h) {
      if (opts.area && opts.area !== "all" && h.area !== opts.area) return;
      // Inativo fica só em Inativos: o Geral conta como a soma dos grupos (a tela entrega os inativos com a área "in").
      if (h.area === "in" && opts.area !== "in") return;
      var p = h.main, base = { id: p.id, name: h.name, area: h.area };
      var unbap = p.status === "Unbaptized Publisher" && !h.baptism;
      if (p.appt === "Elder") c.elder++;
      if (p.appt === "MS") c.ms++;
      if (unbap) c.unbap++; else c.bap++;
      var role = p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "";
      var person = Object.assign({ detail: role }, base);
      if (p.appt === "Elder") L.elder.push(person);
      if (p.appt === "MS") L.ms.push(person);
      L[unbap ? "unbap" : "bap"].push(person);

      // Meses de cartão de pioneiro especial/missionário não entram nas listas calculadas dos relatórios.
      // Mês ainda no prazo e em branco não é avaliado; do dia 6 ao 20 a pessoa entra em "relatórios atrasados".
      var mine = live.filter(function (k) { return !!h.months[k] && !outOfTotals(h.months[k].p) && !pendBlank(h, k); });
      if (dl && dl.late && live.indexOf(dl.month) >= 0 && pendBlank(h, dl.month)) L.overdue.push(Object.assign({ months: [dl.month], detail: "Sem relatório de " + label(dl.month) + " · prazo até " + dl.due }, base));
      var at = function (k) { return h.months[k] && h.months[k].m; };
      var cardAt = function (k) { return h.months[k] && h.months[k].p; };
      var cf = confirmOf(h);
      // Aplica a confirmação do superintendente por cima do cálculo automático.
      var put = function (key, item) {
        if (cf[key] === false) return;
        if (item) L[key].push(item);
        else if (cf[key] === true) L[key].push(Object.assign({ detail: "Confirmado pelo superintendente", confirmed: true }, base));
      };

      // Novos publicadores não batizados
      var nuItem = null;
      if (unbap) {
        var noted = h.keys.some(function (k) { return k <= opts.to && NEW_PUB.test((at(k) && at(k).comments) || ""); });
        var fresh = h.firstShared && h.firstShared >= opts.from && h.firstShared <= opts.to && h.keys.some(function (k) { return k < h.firstShared; });
        if (noted || fresh) nuItem = Object.assign({ detail: h.firstShared ? "Começou em " + label(h.firstShared) : "Observação: novo publicador" }, base);
      }
      put("newUnbap", nuItem);

      // Pioneiros auxiliares diferentes (a mesma pessoa conta uma vez)
      var auxMonths = mine.filter(function (k) {
        var q = cardAt(k);
        return q.status !== "Regular Pioneer" && (at(k).auxiliary || (q.status === "Continuous Auxiliary Pioneer" && hasData(at(k))));
      });
      if (auxMonths.length) {
        var auxItem = Object.assign({ months: auxMonths, detail: auxMonths.map(label).join(", ") }, base);
        L.aux.push(auxItem);
        if (p.appt === "Elder" || p.appt === "MS") L.apptAux.push(Object.assign({}, auxItem, { detail: (p.appt === "Elder" ? "Ancião" : "Servo ministerial") + " · " + auxItem.detail }));
      }

      // Novos batizados
      put("newBap", h.baptism && start && h.baptism >= start && h.baptism <= end ? Object.assign({ detail: "Batismo em " + dateBr(h.baptism) }, base) : null);

      // Irregulares: pelo menos um mês sem pregar (meses antes de começar a pregar não contam)
      var missing = mine.filter(function (k) { return !shared(at(k)) && !(h.firstShared && k < h.firstShared); });
      put("irregular", missing.length ? Object.assign({ months: missing, detail: "Sem pregar: " + missing.map(label).join(", ") }, base) : null);

      // Dirigem estudos (regra escolhida)
      var withSt = mine.filter(function (k) { return (at(k).studies || 0) > 0; });
      var ok = false;
      // Só meses que estão no cartão da pessoa: mês sem cartão nunca conta como "não dirigiu".
      if (rule === "last") ok = mine.length > 0 && withSt.indexOf(mine[mine.length - 1]) >= 0;
      else if (rule === "last3") { var last3 = mine.slice(-3); ok = last3.length > 0 && last3.every(function (k) { return withSt.indexOf(k) >= 0; }); }
      else ok = withSt.length >= 3;
      if (ok) L.studies.push(Object.assign({ months: withSt, detail: "Estudos: " + withSt.map(function (k) { return label(k) + " (" + at(k).studies + ")"; }).join(", ") }, base));
      else if (role && mine.length) {
        var gaps = live.filter(function (k) { return !h.months[k]; });
        L.apptNoStudies.push(Object.assign({ gaps: gaps, detail: role + " · Não atende ao critério de estudos selecionado" + (gaps.length ? " · Faltam dados: " + gaps.map(label).join(", ") : "") }, base));
      }

      // Pioneiros regulares abaixo de 50 horas
      var low = mine.filter(function (k) { return statusOf(cardAt(k)) === "Regular Pioneer" && (at(k).hours || 0) + (at(k).credit || 0) < 50; });
      put("rpLow", low.length ? Object.assign({ months: low, detail: low.map(function (k) { var hr = at(k).hours; return label(k) + ": " + (hr == null ? "sem horas" : hr + " h") + (at(k).credit ? " + " + at(k).credit + " h de crédito" : ""); }).join(", ") }, base) : null);
    });

    Object.keys(L).forEach(function (k) { L[k].sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); }); });
    return {
      months: live, overdue: dl && L.overdue.length ? { month: dl.month, due: dl.due, count: L.overdue.length, label: overdueLabel(L.overdue.length) } : null,
      counts: { elder: c.elder, ms: c.ms, bap: c.bap, unbap: c.unbap, newUnbap: L.newUnbap.length, aux: L.aux.length, newBap: L.newBap.length, irregular: L.irregular.length, apptAux: L.apptAux.length, studies: L.studies.length, apptNoStudies: L.apptNoStudies.length, rpLow: L.rpLow.length },
      lists: L
    };
  }

  /** Nome comparável: sem acento, minúsculo, espaços únicos. */
  function normName(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  /**
   * Arquivos de pastas → grupos. items: [{ path: "Cong/Grupo 1/a.pdf", ... }].
   * Grupo = pasta-mãe do PDF; pasta com "pioneiro" → "rp"; PDF solto (sem subpasta quando a raiz tem subpastas, ou sem pasta) → null (grupo aberto).
   * Retorna [{ key, name, rp, items }] na ordem em que aparecem.
   */
  function folderGroups(items) {
    var pdf = items.filter(function (i) { return /\.(pdf|xlsx|png|jpe?g)$/i.test(i.path || ""); });
    var deep = {};
    pdf.forEach(function (i) { var s = i.path.split("/").filter(Boolean); if (s.length >= 3) deep[s[0]] = true; });
    var out = [], byKey = {};
    pdf.forEach(function (i) {
      var s = i.path.split("/").filter(Boolean), name = null;
      if (s.length >= 3) name = s[s.length - 2];
      else if (s.length === 2 && !deep[s[0]]) name = s[0];
      var rp = !!name && /pioneir/.test(normName(name));
      var ina = !!name && !rp && /inativ/.test(normName(name));
      var key = name === null ? "" : rp ? "rp" : ina ? "in" : normName(name);
      if (!byKey[key]) { byKey[key] = { key: key, name: name === null ? null : rp ? "Pioneiros regulares" : ina ? "Inativos" : name.trim(), rp: rp, inactive: ina, items: [] }; out.push(byKey[key]); }
      byKey[key].items.push(i);
    });
    return out;
  }

  /** Ordem crescente "natural": Grupo 2 antes de Grupo 10. */
  function sortGroups(groups) {
    return groups.slice().sort(function (a, b) { return String(a.name || "").localeCompare(String(b.name || ""), "pt", { numeric: true, sensitivity: "base" }); });
  }

  /** Totais mês a mês. opts: { from, to, area }. Só meses com relatório na congregação. */
  function monthlyTotals(cards, opts) {
    opts = opts || {};
    var reported = {}; reportedMonths(cards).forEach(function (k) { reported[k] = true; });
    var months = monthsBetween(opts.from, opts.to).filter(function (k) { return reported[k]; });
    var rows = {}, keys = ["pubReported", "pubStudies", "pubIrregular", "auxReported", "auxHours", "auxStudies", "rpReported", "rpHours", "rpStudies", "studies", "aux", "irregular", "newUnbap", "newBap"];
    months.forEach(function (k) { rows[k] = {}; keys.forEach(function (x) { rows[k][x] = 0; }); });
    var seen = { irregular: {}, pubIrregular: {}, aux: {} }, pid = 0, dl = deadline(), late = 0;
    people(cards).forEach(function (h) {
      var id = ++pid;
      if (opts.area && opts.area !== "all" && h.area !== opts.area) return;
      var unbap = h.main.status === "Unbaptized Publisher" && !h.baptism;
      months.forEach(function (k) {
        var t = rows[k], e = h.months[k];
        if (h.baptism && h.baptism.slice(0, 7) === k) t.newBap++;
        if (!e || outOfTotals(e.p)) return;
        if (pendBlank(h, k)) { if (dl.late && h.area !== "in") late++; return; }
        var m = e.m, q = e.p, st = m.studies || 0, hr = m.hours || 0, sh = shared(m);
        // Geral → Irregulares conta todos (pioneiro que não relatou também), igual ao cartão do resumo; Publicadores → Irregulares só publicadores.
        var irr = !sh && h.area !== "in" && !(h.firstShared && k < h.firstShared);
        t.studies += st;
        if (unbap && ((h.firstShared === k && h.keys.some(function (x) { return x < k; })) || NEW_PUB.test(m.comments || ""))) t.newUnbap++;
        if (q.status === "Regular Pioneer") { if (sh) t.rpReported++; t.rpHours += hr; t.rpStudies += st; if (irr) { t.irregular++; seen.irregular[id] = 1; } return; }
        if (m.auxiliary || (q.status === "Continuous Auxiliary Pioneer" && hasData(m))) { t.aux++; seen.aux[id] = 1; if (sh) t.auxReported++; t.auxHours += hr; t.auxStudies += st; if (irr) { t.irregular++; seen.irregular[id] = 1; } return; }
        if (sh) t.pubReported++;
        t.pubStudies += st;
        if (irr) { t.pubIrregular++; t.irregular++; seen.pubIrregular[id] = seen.irregular[id] = 1; }
      });
    });
    var distinct = {}; Object.keys(seen).forEach(function (x) { distinct[x] = Object.keys(seen[x]).length; });
    return { months: months, rows: rows, distinct: distinct, overdue: late ? { month: dl.month, due: dl.due, count: late, label: overdueLabel(late) } : null };
  }
  /** Coluna Total: "Relataram" não soma; Irregulares e Pioneiros auxiliares contam cada pessoa uma vez; o resto soma os meses. */
  function totalOf(tt, key) {
    if (/Reported$/.test(key)) return "";
    if (tt.distinct && tt.distinct[key] != null) return tt.distinct[key];
    return Math.round(tt.months.reduce(function (q, k) { return q + tt.rows[k][key]; }, 0) * 10) / 10;
  }
  var TOTAL_NOTE = "Total: em Irregulares e Pioneiros auxiliares, cada pessoa conta uma vez no período.";
  function totalsNote(tt) { var o = tt && tt.overdue; return TOTAL_NOTE + (o ? " " + label(o.month) + ": " + o.label + " (prazo até " + o.due + "), fora de Irregulares." : ""); }
  var TOTAL_SECTIONS = [
    { key: "pub", label: "Publicadores", rows: [["pubReported", "Relataram"], ["pubStudies", "Estudos"], ["pubIrregular", "Irregulares"]] },
    { key: "aux", label: "Pioneiros auxiliares", rows: [["auxReported", "Relataram"], ["auxHours", "Horas"], ["auxStudies", "Estudos"]] },
    { key: "rp", label: "Pioneiros regulares", rows: [["rpReported", "Relataram"], ["rpHours", "Horas"], ["rpStudies", "Estudos"]] },
    { key: "all", label: "Geral", rows: [["studies", "Estudos bíblicos"], ["aux", "Pioneiros auxiliares"], ["irregular", "Irregulares"], ["newUnbap", "Novos não batizados"], ["newBap", "Novos batizados"]] }
  ];
  /** Seções dos Totais mensais de cada área: a mesma escolha vale para a tela, os PDFs e o arquivo da Pauta. */
  function totalsSecs(id) { return TOTAL_SECTIONS.filter(function (s) { return id === "all" ? true : id === "rp" ? s.key === "rp" : s.key !== "rp"; }); }

  /**
   * Meta anual de pioneiro regular (600 h = 50 h/mês, set–ago).
   * Início como PR = primeiro mês com horas sem tique de auxiliar e sem observação de especial/missionário
   * (só pioneiros e missionários relatam horas). Depois do início, meses com 0 h continuam contando.
   * upTo = último mês com relatório na congregação dentro do ano (ou o informado); ano encerrado pelo mês do aparelho = até agosto.
   * starts (opcional) = { id do cartão principal: "aaaa-mm" } com o início informado pelo JW Hub (rpStarts): vale no lugar da regra do cartão,
   * sempre a partir do próprio mês, porque o pioneiro regular começa no dia 1. Quem começou depois do ano não entra na meta daquele ano.
   */
  var NOT_RP = /especial|mission[aá]ri/i;
  function prStart(h, mine) {
    // Hourglass: o primeiro mês marcado como pioneiro no ano do cartão é o início.
    var since = mine.map(function (k) { return h.months[k].p.rpSince; }).filter(function (v) { return v && mine.indexOf(v) >= 0; })[0];
    if (since) return since;
    var s = mine.filter(function (k) { var m = h.months[k].m; return ((m.hours || 0) > 0 || (m.credit || 0) > 0) && !m.auxiliary && !NOT_RP.test(m.comments || ""); })[0];
    if (!s) return mine[0];
    // Já era pioneiro regular no ano anterior: "pregou sem horas" não indica publicador.
    var prev = monthsBetween(addMonths(mine[0], -12), addMonths(mine[0], -1)).some(function (k) { var e = h.months[k]; return !!e && statusOf(e.p) === "Regular Pioneer" && (e.m.hours || 0) > 0 && !e.m.auxiliary; });
    // Meses em branco ou sem pregar antes da primeira hora contam como meses de pioneiro (0 h); o início só é adiado quando algum mês anterior mostra outra situação.
    var other = function (m) { return m.auxiliary || NOT_RP.test(m.comments || "") || (!prev && shared(m) && !((m.hours || 0) > 0)); };
    return mine.slice(0, mine.indexOf(s)).some(function (k) { return other(h.months[k].m); }) ? s : mine[0];
  }
  /** A decisão pertence ao ano do cartão; mudar o ano nunca transfere a exceção. */
  function specialConsideration(p) { return !!p && !!cardYear(p) && statusOf(p) === "Regular Pioneer" && p.considerationYear === cardYear(p); }
  function pioneerYear(cards, year, upTo, noPrev, starts) {
    var from = (year - 1) + "-09", to = year + "-08", all = monthsBetween(from, to);
    var rep = reportedMonths(cards).filter(function (k) { return k >= from && k <= to; });
    var closed = closedMonth() >= to;
    var last = upTo && upTo >= from ? (upTo > to ? to : upTo) : rep[rep.length - 1];
    var out = [];
    people(cards).forEach(function (h) {
      var mine = all.filter(function (k) { return h.months[k] && statusOf(h.months[k].p) === "Regular Pioneer"; });
      if (!mine.length) return;
      var at = function (k) { return h.months[k].m; };
      var consideration = mine.some(function (k) { return specialConsideration(h.months[k].p); });
      var known = starts && starts[h.main.id];
      if (known && known > to) return;
      var start = known ? (known > from ? known : from) : prStart(h, mine);
      var span = monthsBetween(start, to), elapsed = (last && last >= start ? monthsBetween(start, last) : []).filter(function (k) { return !pendBlank(h, k); });
      // Horas de crédito (Hourglass) somam na meta e ficam à mostra em separado.
      var credit = elapsed.reduce(function (s, k) { return s + ((h.months[k] && at(k).credit) || 0); }, 0);
      var done = elapsed.reduce(function (s, k) { return s + ((h.months[k] && at(k).hours) || 0); }, 0) + credit;
      var low = elapsed.filter(function (k) { return !h.months[k] || (at(k).hours || 0) + (at(k).credit || 0) < 50; })
        .map(function (k) { return { month: k, hours: h.months[k] && at(k).hours != null ? at(k).hours : null, comments: h.months[k] ? String(at(k).comments || "").trim() : "" }; });
      var fullYear = closed && last === to;
      var shortYear = fullYear && start === from && done < 600;
      var goalYear = 50 * span.length, goalNow = 50 * elapsed.length, left = span.length - elapsed.length;
      out.push({
        id: h.main.id, name: h.name, area: h.area, start: start, late: start > from,
        months: elapsed.length, done: done, credit: credit, goalYear: goalYear, goalNow: goalNow, diff: done - goalNow,
        avg: elapsed.length ? Math.round(done / elapsed.length * 10) / 10 : 0,
        need: left > 0 ? Math.max(0, Math.ceil((goalYear - done) / left)) : 0, left: left, low: low,
        consideration: consideration, fullYear: fullYear, shortYear: shortYear, missing: shortYear ? Math.round((600 - done) * 10) / 10 : 0,
        prevMissing: 0, prevLow: []
      });
    });
    if (!noPrev) {
      // Alerta do ano anterior aparece também no card do ano selecionado.
      var prev = {};
      pioneerYear(cards, year - 1, null, true, starts).list.forEach(function (x) { if (x.shortYear && !x.consideration) prev[normName(x.name)] = x; });
      out.forEach(function (x) { var p = prev[normName(x.name)]; if (p) { x.prevMissing = p.missing; x.prevLow = p.low; } });
    }
    out.sort(function (a, b) { return a.diff - b.diff || a.name.localeCompare(b.name, "pt"); });
    return { year: year, upTo: last || "", list: out };
  }

  // ---------- arquivos de dados (Circuit Manager .json / TSWin .xml) → cartões ----------
  var EN3 = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function blankCard(info, year) {
    var p = { file: info.file || "", firstname: info.firstname || "", middlename: info.middlename || "", lastname: info.lastname || "", suffix: "",
      sex: info.sex || "", birth: info.birth || "", baptism: info.baptism || "", appt: info.appt || "", status: info.status, serviceYear: "", months: [], notes: [], special: info.special || "" };
    for (var i = 0; i < 12; i++) p.months.push({ month: "", participated: false, studies: null, auxiliary: false, hours: null, comments: "" });
    S().setServiceYear(p, (year - 1) + "/" + year);
    return p;
  }
  function iso(v) { return parseDateAny(v); }
  /** rec por mês "aaaa-mm": { hours, studies, aux, rp, remark, any }. Gera um cartão por ano de serviço. */
  function cardsFrom(info, recs) {
    var years = {};
    Object.keys(recs).forEach(function (k) { years[yearOfMonth(k)] = true; });
    return Object.keys(years).map(Number).sort().map(function (y) {
      var anyRp = Object.keys(recs).some(function (k) { return yearOfMonth(k) === y && recs[k].rp; });
      var st = anyRp || info.rp ? "Regular Pioneer" : info.baptism ? "Baptized Publisher" : "Unbaptized Publisher";
      var p = blankCard(Object.assign({}, info, { status: st }), y);
      p.months.forEach(function (m) {
        var r = recs[m.month]; if (!r) return;
        var pio = r.rp || r.aux || st === "Regular Pioneer";
        m.participated = !!(r.hours > 0 || r.studies > 0 || r.any);
        m.studies = r.studies > 0 ? r.studies : (m.participated ? 0 : null);
        m.auxiliary = !!r.aux;
        m.hours = pio && r.hours > 0 ? r.hours : null;
        m.comments = r.remark || "";
      });
      return p;
    });
  }
  function nameParts(first, last) { var f = String(first || "").trim().split(/\s+/).filter(Boolean); return { firstname: f[0] || "", middlename: f.slice(1).join(" "), lastname: String(last || "").trim() }; }

  /** Circuit Manager / Hourglass (hourglass-export.json) → { file, groups: [{ key, name, rp, cards }] } */
  function fromCircuitJson(d, file) {
    if (!d || !Array.isArray(d.publishers) || !Array.isArray(d.reports)) throw new Error("formato");
    // Regras só deste arquivo: 0 minuto e sem estudos = não pregou; a marca do mês (Regular/Especial) só vale como pioneiro regular
    // com a situação de pioneiro no cadastro ou em 3+ meses seguidos; marca solta vira P.A. com aviso.
    var byUser = {}, first = "", last = "";
    d.reports.forEach(function (r) {
      var u = r.user && r.user.id; if (u == null || !r.year || !r.month) return;
      var k = ym(r.year, r.month), hrs = r.minutes != null ? Math.round(r.minutes / 6) / 10 : Number(r.minutes_as_hours) || 0, st = Number(r.studies) || 0;
      var raw = r.minutes != null ? Number(r.minutes) || 0 : hrs;
      (byUser[u] = byUser[u] || {})[k] = { hours: hrs, studies: st, aux: r.pioneer === "Auxiliary", mark: r.pioneer === "Regular" || r.pioneer === "Special", rp: false, remark: String(r.remarks || "").trim(), any: raw > 0 || st > 0, credit: Number(r.credithours) || 0 };
      if (!first || k < first) first = k; if (k > last) last = k;
    });
    var fsg = Array.isArray(d.fsGroups) ? d.fsGroups : [], gname = {};
    fsg.forEach(function (g, i) { gname[g.id] = String(g.name || "").trim() || "Grupo " + (i + 1); });
    var out = [], byKey = {}, issues = [], all = [], n = 0;
    var lastY = last ? yearOfMonth(last) : null, blankYears = lastY ? (yearOfMonth(first) < lastY ? [lastY - 1, lastY] : [lastY]) : [];
    d.publishers.forEach(function (pb) {
      var recs = byUser[pb.id], isPub = /Publisher|Pioneer|FieldMissionary/.test(pb.status || "");
      if (!recs && !(isPub && blankYears.length)) return;
      var rpStatus = /Regular Pioneer|FieldMissionary|Special Pioneer/.test(pb.status || "");
      var info = Object.assign(nameParts([pb.firstname, pb.middlename].filter(Boolean).join(" "), pb.lastname), {
        file: file, sex: pb.sex === "Female" ? "Female" : pb.sex === "Male" ? "Male" : "", birth: iso(pb.birth), baptism: iso(pb.baptism),
        appt: pb.appt === "Elder" ? "Elder" : pb.appt === "MS" ? "MS" : "", rp: false, special: pb.status === "FieldMissionary" ? "fm" : pb.status === "Special Pioneer" ? "sp" : "" });
      var who = fullName(info), cards;
      if (recs) {
        var keys = Object.keys(recs).sort(), rpYear = {}, loose = [];
        keys.forEach(function (k) {
          if (!recs[k].mark) return;
          var run = 1, a, b;
          for (a = addMonths(k, -1); recs[a] && recs[a].mark; a = addMonths(a, -1)) run++;
          for (b = addMonths(k, 1); recs[b] && recs[b].mark; b = addMonths(b, 1)) run++;
          if (run >= 3) rpYear[yearOfMonth(k)] = true;
        });
        // Com a situação de pioneiro, vale a partir do ano do primeiro mês marcado; sem nenhuma marca não há como saber o início: todos os anos.
        var firstMark = keys.filter(function (k) { return recs[k].mark; })[0], sinceY = firstMark ? yearOfMonth(firstMark) : 0;
        keys.forEach(function (k) {
          var r = recs[k];
          if ((rpStatus && yearOfMonth(k) >= sinceY) || rpYear[yearOfMonth(k)]) { r.rp = true; return; }
          if (r.mark && r.any) { r.aux = true; loose.push(k); }
        });
        if (loose.length) issues.push({ note: true, name: who, why: "Mês marcado “Regular” no Hourglass contado como pioneiro auxiliar: " + loose.slice(0, 6).map(label).join(", ") + (loose.length > 6 ? "…" : "") + ". Confira a marcação." });
        cards = cardsFrom(info, recs);
        cards.forEach(function (c) {
          if (c.status !== "Regular Pioneer") c.special = "";
          else { var fm = c.months.filter(function (m) { return recs[m.month] && recs[m.month].mark; })[0]; if (fm) c.rpSince = fm.month; }
          // Relatório lançado sem pregar (0 minuto) é resposta, não mês em branco; crédito de horas fica à parte.
          c.months.forEach(function (m) { var r = recs[m.month]; if (!r) return; if (!hasData(m)) m.answered = true; if (r.credit > 0 && c.status === "Regular Pioneer") m.credit = r.credit; });
        }); // antes de ser pioneiro especial os meses contam nos totais
      } else {
        cards = blankYears.map(function (y) { return blankCard(Object.assign({}, info, { status: rpStatus ? "Regular Pioneer" : info.baptism ? "Baptized Publisher" : "Unbaptized Publisher" }), y); });
        issues.push({ note: true, name: who, why: "Sem nenhum relatório no arquivo: entrou com cartão em branco e aparece como inativo. Confira no Hourglass." });
      }
      n++; all = all.concat(cards);
      var name = pb.group_id != null ? (gname[pb.group_id] || "Grupo " + pb.group_id) : null;
      // Todos os cartões acompanham o mais recente (pasta única por pessoa); cada mês continua contando pela situação do seu cartão.
      var rp = cards[cards.length - 1].status === "Regular Pioneer", key = rp ? "rp" : name === null ? "" : normName(name);
      if (!byKey[key]) { byKey[key] = { key: key, name: rp ? "Pioneiros regulares" : name, rp: rp, cards: [] }; out.push(byKey[key]); }
      byKey[key].cards = byKey[key].cards.concat(cards);
    });
    return { file: file, people: n, groups: out, s88: circuitAttendance(d), totals: first ? reportTotals(all, first, last) : circuitTotals(d), issues: issues };
  }
  /** Totais do .json pelo mês trabalhado, somados dos próprios relatórios (o bloco do arquivo soma pelo mês em que foi lançado). */
  function reportTotals(cards, from, to) {
    var out = { pub: {}, aux: {}, rp: {} }, tt = monthlyTotals(cards, { from: from, to: to }), r1 = function (v) { return Math.round(v * 10) / 10; };
    tt.months.forEach(function (k) {
      var t = tt.rows[k];
      // calc: somado dos relatórios, não é o total enviado a Betel (não fecha o prazo do mês).
      if (t.pubReported) out.pub[k] = { count: t.pubReported, studies: t.pubStudies, hours: null, calc: true };
      if (t.auxReported) out.aux[k] = { count: t.auxReported, studies: t.auxStudies, hours: r1(t.auxHours), calc: true };
      if (t.rpReported) out.rp[k] = { count: t.rpReported, studies: t.rpStudies, hours: r1(t.rpHours), calc: true };
    });
    return out;
  }
  function ymOf(x) { var m = /^(\d{4})-(\d{1,2})/.exec(String((x && x.month) || "")); if (m) return ym(+m[1], +m[2]); return x && x.year && x.month ? ym(+x.year, +x.month) : ""; }
  /** Assistência do .json (Hourglass / Circuit Manager) → mesmo formato do S-88. Meses zerados são ignorados; grupos de assistência do mesmo mês somam. */
  function circuitAttendance(d) {
    var a = d && d.attendance, list = Array.isArray(a) ? a : a && Array.isArray(a.attendance) ? a.attendance : [], out = {};
    list.forEach(function (x) {
      var k = ymOf(x); if (!k) return;
      [["we", "weAvg", "weCount", "weTotal"], ["mw", "mwAvg", "mwCount", "mwTotal"]].forEach(function (f) {
        var avg = Number(x[f[1]]) || 0, cnt = Number(x[f[2]]) || 0, tot = Number(x[f[3]]) || 0;
        if (!avg && tot && cnt) avg = tot / cnt;
        if (!avg) return;
        var o = (out[k] = out[k] || {}), prev = o[f[0]];
        o[f[0]] = { meetings: prev ? Math.max(prev.meetings || 0, cnt) : cnt || null, total: (prev ? prev.total || 0 : 0) + tot || null, average: Math.round((prev ? prev.average : 0) + avg) };
      });
    });
    return out;
  }
  /** Totais mensais prontos do .json (reserva, só quando o arquivo não traz relatórios individuais). Mês sem ninguém relatando é ignorado. */
  function circuitTotals(d) {
    var out = { pub: {}, aux: {}, rp: {} };
    (d && Array.isArray(d.monthlyTotals) ? d.monthlyTotals : []).forEach(function (x) {
      var k = ymOf(x); if (!k) return;
      [["pub", "pub"], ["aux", "aux"], ["rp", "reg"]].forEach(function (f) {
        var b = x[f[1]]; if (!b || typeof b !== "object") return;
        var c = Number(b.count) || 0; if (!c) return;
        var hr = b.hours != null ? Number(b.hours) || 0 : Math.floor((Number(b.minutes) || 0) / 60);
        out[f[0]][k] = { count: c, studies: Number(b.studies) || 0, hours: f[0] === "pub" ? null : hr };
      });
    });
    return out;
  }

  function xmlText(block, tag) {
    var m = new RegExp("<" + tag.replace(/\./g, "\\.") + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag.replace(/\./g, "\\.") + ">").exec(block);
    return m ? m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim() : "";
  }
  /** TSWin (Active.xml) → { file, groups } */
  function fromTswinXml(text, file) {
    text = String(text || "");
    if (!/<PUBLIST[\s>]/.test(text)) throw new Error("formato");
    var pubs = text.match(/<Pub>[\s\S]*?<\/Pub>/g) || [];
    var out = [], byKey = {}, n = 0;
    pubs.forEach(function (b) {
      var recs = {};
      var re = /<(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+Year="(\d{4})">([\s\S]*?)<\/\1>/g, mm;
      while ((mm = re.exec(b))) {
        var body = mm[3], pio = xmlText(body, "Pio"), hrs = Number(xmlText(body, "Hours").replace(",", ".")) || 0, st = Number(xmlText(body, "BiSt.")) || 0, rem = xmlText(body, "Remark");
        if (!hrs && !st && !pio && !rem) continue;
        recs[ym(+mm[2], EN3.indexOf(mm[1]) + 1)] = { hours: hrs, studies: st, aux: /^Aux/i.test(pio), rp: /^(Reg|Spe|Sp)/i.test(pio), remark: rem, any: hrs > 0 || st > 0 };
      }
      if (!Object.keys(recs).length) return;
      n++;
      var svt = xmlText(b, "svt"), g = xmlText(b, "gender");
      var info = Object.assign(nameParts(xmlText(b, "fname"), xmlText(b, "lname")), {
        file: file, sex: /^f/i.test(g) ? "Female" : /^m/i.test(g) ? "Male" : "", birth: iso(xmlText(b, "birdate")), baptism: iso(xmlText(b, "bapdate")),
        appt: svt === "Elder" ? "Elder" : /^(MinSvt|MS)$/.test(svt) ? "MS" : "" });
      var cards = cardsFrom(info, recs);
      var rp = cards.some(function (c) { return c.status === "Regular Pioneer"; });
      var gr = xmlText(b, "group"), name = gr ? (/^\d+$/.test(gr) ? "Grupo " + gr : gr) : null;
      var key = rp ? "rp" : name === null ? "" : normName(name);
      if (!byKey[key]) { byKey[key] = { key: key, name: rp ? "Pioneiros regulares" : name, rp: rp, cards: [] }; out.push(byKey[key]); }
      byKey[key].cards = byKey[key].cards.concat(cards);
    });
    return { file: file, people: n, groups: out };
  }


  // ---------- datas em qualquer formato ----------
  var MESES = { jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
  function fullYr(t, now) {
    var n = +t; if (t.length >= 3) return n;
    var cur = (now || new Date()).getFullYear() % 100;
    return n > cur ? 1900 + n : 2000 + n;
  }
  function validDate(y, m, d) {
    if (!(y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return "";
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1) return "";
    return y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  /** Qualquer data ("06/05/1986", "6-5-86", "1986-05-06", "06 DE MAIO DE 1986", "6 de mai. 1986") → "aaaa-mm-dd" ou "". */
  function parseDateAny(v, now) {
    var s = normName(v == null ? "" : String(v)); if (!s) return "";
    var m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})/.exec(s);
    if (m) return validDate(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{2,4})$/.exec(s);
    if (m) return validDate(fullYr(m[3], now), +m[2], +m[1]);
    m = /^(\d{2})(\d{2})(\d{4})$/.exec(s);
    if (m) return validDate(+m[3], +m[2], +m[1]);
    m = /(\d{1,2})\s*(?:de\s+|[\/.\-]\s*)?([a-z]{3,})\.?\s*(?:de\s+|[\/.\-]\s*)?(\d{2,4})\b/.exec(s);
    if (m && MESES[m[2].slice(0, 3)]) return validDate(fullYr(m[3], now), MESES[m[2].slice(0, 3)], +m[1]);
    return "";
  }

  // ---------- inativos ----------
  var INATIVO = /inativ/;
  function cardText(p) {
    var parts = [p.file, p.special, p.inactiveFlag ? "inativo" : ""];
    (p.months || []).forEach(function (m) { parts.push(m.comments); });
    (p.notes || []).forEach(function (n) { parts.push(typeof n === "string" ? n : JSON.stringify(n)); });
    return normName(parts.filter(Boolean).join(" "));
  }
  /**
   * Situação de cada pessoa. Inativo = 6+ meses seguidos sem pregar terminando no último mês
   * do período (upTo). Pregou nesse mês → nunca inativo. A palavra "inativo" só gera aviso (flagNote).
   * overrides[normName] = true → "Não está inativo" (escolha manual).
   * Retorna { idDoCartão: { inactive, risk, streak, reason, flagNote, manual, key } }.
   */
  function inactiveMap(cards, upTo, overrides) {
    var rep = reportedMonths(cards), last = capMonth(upTo || rep[rep.length - 1]), out = {}, ov = overrides || {};
    people(cards).forEach(function (h) {
      var key = normName(h.name);
      var flag = h.cards.some(function (p) { return INATIVO.test(cardText(p)); });
      var streak = 0;
      // Mês ainda no prazo e em branco não entra na sequência.
      if (last) for (var k = pendBlank(h, last) ? addMonths(last, -1) : last; h.months[k] && !shared(h.months[k].m) && !(h.firstShared && k < h.firstShared); k = addMonths(k, -1)) streak++;
      var manual = !!ov[key], auto = streak >= 6, inactive = auto && !manual;
      var info = { inactive: inactive, auto: auto, manual: manual, key: key, risk: !auto && streak >= 4, streak: streak, reason: auto ? streak + " meses seguidos sem pregar" : "", flagNote: flag && !auto ? "Cartão diz “inativo”, mas a regra dos 6 meses não confirma" : "" };
      h.cards.forEach(function (p) { if (p.id != null) out[p.id] = info; });
    });
    return out;
  }

  var TILES = [
    { key: "elder", label: "Anciãos", list: true },
    { key: "ms", label: "Servos ministeriais", list: true },
    { key: "bap", label: "Publicadores batizados Ativos", hint: "inclui anciãos, servos e pioneiros", list: true },
    { key: "unbap", label: "Publicadores não batizados", list: true },
    { key: "newUnbap", label: "Novos publicadores não batizados", list: true },
    { key: "aux", label: "Pioneiros auxiliares diferentes", list: true },
    { key: "newBap", label: "Novos batizados", list: true },
    { key: "irregular", label: "Irregulares", list: true },
    { key: "apptAux", label: "Anciãos e servos como P.A.", list: true },
    { key: "studies", label: "Dirigem estudos", list: true },
    { key: "apptNoStudies", label: "Anciãos e servos sem estudos", list: true }
  ];
  /** Resumo próprio da área dos pioneiros regulares. */
  var RP_TILES = [
    { key: "elderRp", label: "Anciãos – Pioneiros Regulares", list: true },
    { key: "msRp", label: "Servos ministeriais – Pioneiros Regulares", list: true },
    { key: "studies", label: "Dirigem estudos", list: true },
    { key: "below", label: "Abaixo da média", hint: "atrás da meta anual de 600 h", list: true },
    { key: "short600", label: "Não completaram 600 h no ano anterior", list: true },
    { key: "apptNoStudies", label: "Anciãos e servos sem estudos", list: true }
  ];
  /** Análise da área "rp": analyze + pioneiros abaixo da meta do ano de serviço. */
  function analyzeRp(cards, opts, year) {
    var r = analyze(cards, Object.assign({}, opts, { area: "rp" }));
    var goals = year ? pioneerYear(cards, year, null, false, opts && opts.starts).list : [];
    var short600 = goals.filter(function (x) { return x.area === "rp" && ((!x.consideration && x.shortYear) || x.prevMissing); }).map(function (x) {
      return { id: x.id, name: x.name, area: x.area, detail: "Faltou " + String(!x.consideration && x.shortYear ? x.missing : x.prevMissing).replace(".", ",") + " h" };
    });
    short600.sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    r.lists.short600 = short600; r.counts.short600 = short600.length;
    var below = year ? goals.filter(function (x) { return x.area === "rp" && !x.consideration && x.diff < 0; }).map(function (x) {
      return { id: x.id, name: x.name, area: x.area, detail: "Faltam " + (Math.round(-x.diff * 10) / 10) + " h · média " + x.avg + " h/mês" };
    }) : [];
    people(cards).filter(function (h) { return h.area === "rp"; }).forEach(function (h) {
      var cf = confirmOf(h);
      if (goals.some(function (x) { return x.id === h.main.id && x.consideration; })) { below = below.filter(function (x) { return x.id !== h.main.id; }); return; }
      if (cf.rpLow === false) below = below.filter(function (x) { return x.id !== h.main.id; });
      else if (cf.rpLow === true && !below.some(function (x) { return x.id === h.main.id; })) below.push({ id: h.main.id, name: h.name, area: h.area, detail: "Confirmado pelo superintendente" });
    });
    below.sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    r.lists.below = below;
    r.counts.elderRp = r.counts.elder; r.counts.msRp = r.counts.ms; r.counts.below = below.length;
    r.lists.elderRp = r.lists.elder; r.lists.msRp = r.lists.ms;
    return r;
  }
  /** Possíveis pioneiros regulares: não marcados como PR, não inativos, com meses entre 35 h e 50 h (50 não entra). */
  function prCandidates(cards, info, decisions) {
    info = info || {}; decisions = decisions || {};
    var by = {};
    cards.forEach(function (p) {
      var k = fullName(p).toLowerCase(); if (!k) return;
      var e = by[k] = by[k] || { key: k, name: fullName(p), id: p.id, area: p.area, skip: false, months: [] };
      if (p.status === "Regular Pioneer" || p.area === "rp" || (info[p.id] && info[p.id].inactive)) e.skip = true;
      (p.months || []).forEach(function (m) { var h = m.hours; if (typeof h === "number" && h >= 35 && h < 50 && m.month && e.months.indexOf(m.month) < 0) e.months.push(m.month); });
    });
    return Object.keys(by).map(function (k) { return by[k]; }).filter(function (e) { return !e.skip && e.months.length && !decisions[e.key]; })
      .map(function (e) { e.months.sort(); delete e.skip; return e; }).sort(function (x, y) { return x.name.localeCompare(y.name, "pt"); });
  }

  // ---------- Potenciais designações (PR, servo ministerial, ancião) ----------
  var DESIG_TYPES = [{ key: "pr", label: "Pioneiros" }, { key: "ms", label: "Servos" }, { key: "el", label: "Anciãos" }];
  function desigDefaults() { return { pr: { ageMin: "", ageMax: "", bapMin: "", bapMax: "", aux: false, studies: false, other: "" }, ms: { ageMin: "", ageMax: "", aux: "", studies: false, other: "" }, el: { ageMin: "", ageMax: "", aux: false, studies: false, other: "" } }; }
  /** Anos completos entre a data (aaaa-mm-dd) e o fim do mês de referência. null se a data falta. */
  function yearsAt(iso, ref) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); if (!m || !ref) return null;
    var y = +ref.slice(0, 4), mo = +ref.slice(5, 7), a = y - +m[1];
    if (mo < +m[2]) a--;
    return a;
  }
  function numOr(v) { return v === "" || v == null || isNaN(+v) ? null : +v; }
  function studyOk(h, months, rule) {
    var mine = months.filter(function (k) { return !!h.months[k]; });
    var withSt = mine.filter(function (k) { return (h.months[k].m.studies || 0) > 0; });
    if (rule === "last3") { var l3 = mine.slice(-3); return l3.length > 0 && l3.every(function (k) { return withSt.indexOf(k) >= 0; }); }
    if (rule === "any3") return withSt.length >= 3;
    return mine.length > 0 && withSt.indexOf(mine[mine.length - 1]) >= 0;
  }
  function servedAux(h, months) { return months.some(function (k) { return h.months[k] && h.months[k].m.auxiliary; }); }
  /** Lista de candidatos por tipo. Regras fixas sempre; regras adicionais vêm dos filtros. Data que falta nunca exclui: vira "sem data". */
  function designations(cards, info, filters, decisions, opts) {
    info = info || {}; decisions = decisions || {}; opts = opts || {};
    var f = desigDefaults(), ff = filters || {};
    ["pr", "ms", "el"].forEach(function (t) { if (ff[t]) Object.keys(f[t]).forEach(function (k) { if (k in ff[t]) f[t][k] = ff[t][k]; }); });
    var ref = capMonth(opts.to), from = opts.from || addMonths(ref, -5);
    var period = monthsBetween(from, ref), last = function (n) { return monthsBetween(addMonths(ref, -(n - 1)), ref); };
    var rule = opts.studyRule || "last";
    var ppl = {}; people(cards).forEach(function (h) { ppl[h.name.toLowerCase()] = h; });
    function inactive(h) { return h.area === "in" || Object.keys(h.months).some(function (k) { var p = h.months[k].p; return p && info[p.id] && info[p.id].inactive; }) || (info[h.main.id] && info[h.main.id].inactive); }
    function extra(h, x, t, auxMonths) {
      var flags = [], age = yearsAt(h.main.birth, ref), amin = numOr(x.ageMin), amax = numOr(x.ageMax);
      if (amin != null || amax != null) { if (age == null) flags.push("sem data de nascimento"); else if ((amin != null && age < amin) || (amax != null && age > amax)) return null; }
      if (t === "pr") {
        var bap = yearsAt(h.baptism, ref), bmin = numOr(x.bapMin), bmax = numOr(x.bapMax);
        if (bmin != null || bmax != null) { if (bap == null) flags.push("sem data de batismo"); else if ((bmin != null && bap < bmin) || (bmax != null && bap > bmax)) return null; }
      }
      if (auxMonths && !servedAux(h, auxMonths)) return null;
      if (x.studies && !studyOk(h, period, rule)) return null;
      return { age: age, flags: flags };
    }
    function item(h, t, why, e) {
      return { type: t, key: h.name.toLowerCase(), id: h.main.id, name: h.name, area: h.area, why: why, age: e.age, flags: e.flags, other: f[t].other || "" };
    }
    var out = { pr: [], ms: [], el: [] };
    prCandidates(cards, info, decisions.pr || {}).forEach(function (c) {
      var h = ppl[c.key]; if (!h) return;
      var e = extra(h, f.pr, "pr", f.pr.aux ? period : null); if (!e) return;
      var x = item(h, "pr", c.months.length + (c.months.length === 1 ? " mês" : " meses") + " entre 35 h e 50 h", e); x.months = c.months; out.pr.push(x);
    });
    Object.keys(ppl).forEach(function (k) {
      var h = ppl[k], p = h.main; if (inactive(h) || p.sex !== "Male") return;
      var baptized = !!h.baptism || p.status !== "Unbaptized Publisher";
      if (!p.appt && baptized && !(decisions.ms || {})[k]) {
        var age = yearsAt(p.birth, ref);
        if (age == null || age >= 18) {
          var mx = f.ms.aux === "6" ? last(6) : f.ms.aux === "12" ? last(12) : null;
          var e = extra(h, f.ms, "ms", mx);
          if (e) { if (age == null && e.flags.indexOf("sem data de nascimento") < 0) e.flags.push("sem data de nascimento"); out.ms.push(item(h, "ms", "Batizado · " + (age == null ? "idade não informada" : age + " anos"), e)); }
        }
      }
      if (p.appt === "MS" && !(decisions.el || {})[k]) {
        var e2 = extra(h, f.el, "el", f.el.aux ? last(12) : null);
        if (e2) { var a2 = yearsAt(p.birth, ref); out.el.push(item(h, "el", "Servo ministerial" + (a2 == null ? "" : " · " + a2 + " anos"), e2)); }
      }
    });
    ["ms", "el"].forEach(function (t) { out[t].sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); }); });
    return out;
  }

  // ---------- S-21 de totais (Publicadores / Pioneiros auxiliares / Pioneiros regulares) ----------
  function totalsKind(name) {
    var n = normName(name).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim().replace(/^total (?:geral )?d(?:e|os?) /, "");
    if (/^publicador(es)?$/.test(n)) return "pub";
    if (/^pioneiros? auxiliar(es)?$/.test(n)) return "aux";
    if (/^pioneiros? regular(es)?( e especia(l|is))?$/.test(n)) return "rp";
    return "";
  }
  /**
   * Observação do S-21 de totais → quantos relataram. Aceita "Relatórios: 106", "Rel. 106", "AT 106", "106 publicadores", "(106)", "[106]" ou só "106".
   * Médias e horas ("Média: 16h39", "32h", "21,5") são ignoradas. Um só número possível → count; vários → options, para o usuário decidir.
   */
  function countFromObs(text) {
    var t = normName(text).replace(/\d+\s*h\s*\d*\b/g, " ").replace(/\d+\s*:\s*\d+/g, " ").replace(/\d+(?:[.,]\d+)?\s*%/g, " ")
      .replace(/\bmedia\W{0,3}\d+(?:[.,]\d+)?/g, " ").replace(/\d+(?:[.,]\d+)?\s*horas?\b/g, " ").replace(/\bhoras?\W{0,3}\d+(?:[.,]\d+)?/g, " ");
    var nums = [], m, re = /\d+(?:[.,]\d+)?/g;
    while ((m = re.exec(t))) { if (/[.,]/.test(m[0])) continue; var n = +m[0]; if (nums.indexOf(n) < 0) nums.push(n); }
    return nums.length === 1 ? { count: nums[0], options: null } : { count: null, options: nums.length ? nums.slice(0, 8) : null };
  }
  /** Mês de totais ainda espera a escolha do usuário entre os números da observação. */
  function obsPending(m) { return !!(m && Array.isArray(m.options) && m.options.length > 1 && m.pick === undefined && m.count == null); }
  function obsKey(kind, month, note) { return kind + "|" + month + "|" + normName(note); }
  /** Cartão lido pelo Conversor → { kind, months: { "aaaa-mm": { count, studies, hours } } }, ou null se não é cartão de totais. */
  function totalsFromCard(p) {
    var kind = totalsKind(fullName(p)); if (!kind) return null;
    var months = {};
    (p.months || []).forEach(function (m) {
      if (!m.month) return;
      var o = countFromObs(m.comments), c = o.count, st = m.studies, hr = m.hours, note = String(m.comments || "").trim().slice(0, 200);
      if (c == null && st == null && hr == null && !o.options) return;
      months[m.month] = { count: c, studies: st == null ? null : st, hours: kind === "pub" ? null : (hr == null ? null : hr) };
      if (note) months[m.month].note = note;
      if (o.options) months[m.month].options = o.options;
    });
    return { kind: kind, months: months };
  }
  var CHECK_ROWS = [
    ["pub", "count", "pubReported", "Publicadores relataram"], ["pub", "studies", "pubStudies", "Publicadores · estudos"],
    ["aux", "count", "auxReported", "P. auxiliares relataram"], ["aux", "hours", "auxHours", "P. auxiliares · horas"], ["aux", "studies", "auxStudies", "P. auxiliares · estudos"],
    ["rp", "count", "rpReported", "P. regulares relataram"], ["rp", "hours", "rpHours", "P. regulares · horas"], ["rp", "studies", "rpStudies", "P. regulares · estudos"]
  ];
  /**
   * Compara, mês a mês do período, três fontes: S-21 de totais (card), S-1 enviado à filial (s1) e a soma dos cartões individuais (sum).
   * Fonte ausente fica null; bad = duas fontes presentes diferem. opts.s88 acrescenta a assistência de fim de semana (S-88 × S-1).
   */
  function totalsCheck(cards, totals, opts, s1) {
    totals = totals || {}; opts = opts || {}; s1 = s1 || {};
    var s88 = opts.s88 || {};
    var months = monthsBetween(opts.from, capMonth(opts.to)).filter(function (k) { return !!s1[k] || ["pub", "aux", "rp"].some(function (t) { return totals[t] && totals[t][k]; }); });
    var sum = monthlyTotals(cards, { from: opts.from, to: opts.to });
    var rows = [];
    months.forEach(function (k) {
      CHECK_ROWS.forEach(function (r) {
        var tm = totals[r[0]] && totals[r[0]][k], cv = tm && tm[r[1]] != null ? tm[r[1]] : null;
        var sm = s1[k] && s1[k][r[0]], sv = sm && sm[r[1]] != null ? sm[r[1]] : null;
        if (cv == null && sv == null) return;
        var s = sum.rows[k] ? Math.round(sum.rows[k][r[2]] * 10) / 10 : null;
        var vals = [cv, sv, s].filter(function (x) { return x != null; });
        rows.push({ month: k, label: r[3], card: cv, s1: sv, sum: s, diff: s == null || cv == null ? null : Math.round((s - cv) * 10) / 10, bad: vals.some(function (v) { return v !== vals[0]; }) });
      });
      var w = s1[k] && s1[k].weekend != null ? s1[k].weekend : null, a = s88[k] && s88[k].we && s88[k].we.average != null ? Math.round(s88[k].we.average) : null;
      if (w != null) rows.push({ month: k, label: "Assistência fim de semana (S-88 × S-1)", card: a, s1: w, sum: null, diff: null, bad: a != null && a !== w, att: true });
    });
    return { months: months, rows: rows, hasS1: rows.some(function (r) { return r.s1 != null; }) };
  }

  // ---------- nomes de grupo equivalentes e pasta automática ----------
  /** "Grupo 01", "GRUPO  1" e "Grupo 1" são o mesmo grupo: zeros à esquerda dos números não contam. */
  function groupKey(name) { return normName(name).replace(/\b0+(\d)/g, "$1"); }
  function sameGroupName(a, b) { return groupKey(a) === groupKey(b); }
  /** Próximo "Grupo N" que ainda não existe (nunca repete um nome). */
  function nextGroupName(groups) { var used = {}; (groups || []).forEach(function (g) { used[groupKey(g.name)] = true; }); for (var n = 1; ; n++) if (!used["grupo " + n]) return "Grupo " + n; }
  /** Pasta automática antiga ("Grupo 1" criada sozinha) sem nenhum conteúdo: pode sumir. Com qualquer conteúdo, nunca. */
  function autoEmptyGroup(g, cards, done) {
    return !!g && g.id === "g1" && g.name === "Grupo 1" && !String(g.note || "").trim() && !String(g.overseer || "").trim() && !(done && done.g1) && !(cards || []).some(function (p) { return p.area === "g1"; });
  }

  // ---------- pasta "S-21 Totais, S-1 e S-88": edição manual sem inventar valores ----------
  /** Texto digitado → número; vazio continua vazio (null), zero só quando digitado. */
  function numIn(v) { var t = String(v == null ? "" : v).replace(",", ".").trim(); if (t === "") return null; var n = Number(t); return isFinite(n) && n >= 0 ? n : null; }
  function serviceMonths(endYear) { return monthsBetween((endYear - 1) + "-09", endYear + "-08"); }
  function allNull(o, keys) { return !o || keys.every(function (k) { return o[k] == null; }); }
  /** Remove meses em que nada foi informado, sem tocar nos demais. */
  function pruneTotals(t) {
    var out = { pub: {}, aux: {}, rp: {} };
    ["pub", "aux", "rp"].forEach(function (kd) { Object.keys((t && t[kd]) || {}).forEach(function (k) { var m = t[kd][k]; if (m && (!allNull(m, ["count", "studies", "hours"]) || obsPending(m))) out[kd][k] = m; }); });
    return out;
  }
  function pruneS88(s) {
    var out = {};
    Object.keys(s || {}).forEach(function (k) { ["we", "mw"].forEach(function (sd) { var v = s[k] && s[k][sd]; if (!allNull(v, ["meetings", "total", "average"])) (out[k] = out[k] || {})[sd] = v; }); });
    return out;
  }
  function pruneS1(s) {
    var out = {};
    Object.keys(s || {}).forEach(function (k) {
      var m = s[k] || {}, o = {};
      if (m.active != null) o.active = m.active; if (m.weekend != null) o.weekend = m.weekend;
      ["pub", "aux", "rp"].forEach(function (kd) { if (!allNull(m[kd], ["count", "studies", "hours"])) o[kd] = m[kd]; });
      if (Object.keys(o).length) out[k] = o;
    });
    return out;
  }

  // ---------- S-88 (assistência às reuniões) ----------
  /** Título de um quadro do S-88 → "we" (fim de semana), "mw" (meio de semana) ou "". Aceita acentos quebrados pelo PDF. */
  function s88TitleSide(text) {
    var t = String(text || "").normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");
    if (/(?:fimdesemana|findesemana|weekend)/.test(t)) return "we";
    if (/(?:meiodesemana|entresemana|midweek|reuni[a-z]{0,3}desemana)/.test(t)) return "mw";
    return "";
  }
  /**
   * Descobre, pelo título impresso acima de cada quadro, qual reunião ele registra.
   * layout = { texts: [{page,str,x,y}], fields: [{page,name,y}] } (y cresce para cima, como no PDF).
   * Devolve { 1: "we"|"mw", ... 4 } ou null quando os títulos não puderem ser lidos com segurança.
   */
  function s88Sides(layout) {
    if (!layout || !layout.texts || !layout.texts.length) return null;
    var lines = [];
    layout.texts.forEach(function (it) {
      if (!it || !String(it.str || "").trim()) return;
      var ln = null; for (var i = 0; i < lines.length; i++) if (lines[i].page === it.page && Math.abs(lines[i].y - it.y) <= 3) { ln = lines[i]; break; }
      if (!ln) lines.push(ln = { page: it.page, y: it.y, parts: [] });
      ln.parts.push({ x: it.x, str: String(it.str) });
    });
    var titles = [];
    lines.forEach(function (ln) {
      var txt = ln.parts.sort(function (a, b) { return a.x - b.x; }).map(function (p) { return p.str; }).join("");
      if (txt.length > 60) return; // cabeçalho das colunas ("Número de reuniões…") não é título
      var side = s88TitleSide(txt); if (side) titles.push({ page: ln.page, y: ln.y, side: side });
    });
    titles.sort(function (a, b) { return a.page - b.page || b.y - a.y; });
    if (titles.length !== 2 || titles[0].side === titles[1].side) return null;
    var top = {}; (layout.fields || []).forEach(function (fd) {
      var m = /(?:^|\.)(?:Service Year_([1-4])|([1-4])-(?:Meeting|Attendance|Average)_1)(?:\.|$)/.exec(String(fd.name || "")); if (!m) return;
      var q = +(m[1] || m[2]); if (!top[q] || fd.page < top[q].page || (fd.page === top[q].page && fd.y > top[q].y)) top[q] = { page: fd.page, y: fd.y };
    });
    var out = {};
    for (var q = 1; q <= 4; q++) {
      var pos = top[q];
      if (!pos) { out[q] = q <= 2 ? titles[0].side : titles[1].side; continue; } // sem posição: ordem de leitura da folha
      var best = null; titles.forEach(function (t) { if (t.page === pos.page && t.y >= pos.y - 2 && (!best || t.y < best.y)) best = t; });
      if (!best) return null;
      out[q] = best.side;
    }
    return out;
  }
  /** Campos do S-88 → { "aaaa-mm": { we: {meetings,total,average}, mw: {...} } }. A reunião de cada quadro vem de `sides` (título lido no PDF); sem ele, quadros 1 e 2 = fim de semana; 3 e 4 = meio de semana. */
  function parseS88(f, sides) {
    var out = {}, n = function (v) { var s = String(v == null ? "" : v).replace(",", ".").trim(); return s === "" || isNaN(+s) ? null : +s; };
    for (var q = 1; q <= 4; q++) {
      var sy = String(f["Service Year_" + q] || "").trim(); if (!sy) continue;
      var end = S() ? S().serviceYearEnd(sy) : null; if (!end) continue;
      var side = (sides && (sides[q] === "we" || sides[q] === "mw")) ? sides[q] : (q <= 2 ? "we" : "mw");
      for (var i = 1; i <= 12; i++) {
        var mt = n(f[q + "-Meeting_" + i]), tot = n(f[q + "-Attendance_" + i]), avg = n(f[q + "-Average_" + i]);
        if (mt == null && tot == null && avg == null) continue;
        var mon = 8 + i, y = end - 1; if (mon > 12) { mon -= 12; y++; }
        var k = ym(y, mon);
        if (avg == null && tot != null && mt) avg = Math.round(tot / mt);
        (out[k] = out[k] || {})[side] = { meetings: mt, total: tot, average: avg };
      }
    }
    return out;
  }
  function isS88(fields) { return !!fields && ("Service Year_1" in fields || "1-Attendance_1" in fields); }
  /** Assistência no período + comparativo com publicadores que relataram e estudos relatados. */
  function attendance(s88, cards, opts) {
    s88 = s88 || {}; opts = opts || {};
    var months = monthsBetween(opts.from, capMonth(opts.to));
    var sum = monthlyTotals(cards, { from: opts.from, to: opts.to });
    var rows = months.map(function (k) {
      var a = s88[k] || {}, t = sum.rows[k];
      return { month: k, we: a.we ? a.we.average : null, mw: a.mw ? a.mw.average : null, pubs: t ? t.pubReported + t.auxReported + t.rpReported : null, studies: t ? t.studies : null };
    });
    var avg = function (key) { var v = rows.map(function (r) { return r[key]; }).filter(function (x) { return x != null; }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; };
    var av = { we: avg("we"), mw: avg("mw"), pubs: avg("pubs"), studies: avg("studies") };
    // Potencial: todos os publicadores (inclui pioneiros, anciãos e servos) + estudos.
    av.potential = av.pubs == null && av.studies == null ? null : (av.pubs || 0) + (av.studies || 0);
    av.pctWe = av.potential && av.we != null ? Math.round(av.we * 100 / av.potential) : null;
    av.pctMw = av.potential && av.mw != null ? Math.round(av.mw * 100 / av.potential) : null;
    return { rows: rows, has: rows.some(function (r) { return r.we != null || r.mw != null; }), avg: av };
  }
  // ---------- Progresso: comparação entre visitas (até 6 análises salvas) ----------
  var PROGRESS_METRICS = [
    { key: "pubs", label: "Publicadores ativos", up: true },
    { key: "reported", label: "Média que relatou por mês", up: true, dec: true },
    { key: "elder", label: "Anciãos", up: true },
    { key: "ms", label: "Servos ministeriais", up: true },
    { key: "rp", label: "Pioneiros regulares", up: true },
    { key: "aux", label: "Pioneiros auxiliares diferentes", up: true },
    { key: "studies", label: "Estudos bíblicos (média por mês)", up: true, dec: true },
    { key: "conductors", label: "Dirigem estudos", up: true },
    { key: "newBap", label: "Novos batizados", up: true },
    { key: "irregular", label: "Irregulares", up: false },
    { key: "inactive", label: "Inativos", up: false },
    { key: "we", label: "Assistência fim de semana", up: true },
    { key: "mw", label: "Assistência meio de semana", up: true }
  ];
  var MAX_VISITS = 6;
  function round1(n) { return Math.round(n * 10) / 10; }
  /** Números de uma visita a partir de uma análise salva (.json do Back-up). null se não der para calcular. */
  function visitMetrics(d) {
    if (!d || !Array.isArray(d.cards) || !d.period || !d.period.from || !d.period.to) return null;
    var per = { from: String(d.period.from), to: String(d.period.to) };
    // Período sugerido (past): só os cartões até o ano de serviço daquele período, para valer a designação da época.
    var lastYear = d.past ? yearOfMonth(per.to) : null;
    var cards = JSON.parse(JSON.stringify(d.cards.filter(function (p) { return p && Array.isArray(p.months) && p.months.length === 12 && (!lastYear || !cardYear(p) || cardYear(p) <= lastYear); })));
    if (!cards.length) return null;
    cards.forEach(function (p, i) { if (p.id == null) p.id = "v" + i; });
    var info = inactiveMap(cards, per.to, d.past ? {} : d.notInactive || {});
    var inKeys = {};
    cards.forEach(function (p) { if (info[p.id] && info[p.id].inactive) { p.area = "in"; inKeys[info[p.id].key] = 1; } });
    var act = cards.filter(function (p) { return p.area !== "in"; });
    // Cada backup usa só suas próprias confirmações, nunca as da visita aberta.
    var savedConfirm = CONFIRM, r;
    try { setConfirm(d.past ? {} : d.confirm || {}); r = analyze(act, { from: per.from, to: per.to, studyRule: d.studyRule || "last" }); }
    finally { setConfirm(savedConfirm); }
    var tt = monthlyTotals(act, { from: per.from, to: per.to }), n = tt.months.length;
    var sum = function (f) { return tt.months.reduce(function (a, k) { return a + f(tt.rows[k]); }, 0); };
    var att = attendance(d.s88 || {}, act, per);
    var v = {
      pubs: r.counts.bap + r.counts.unbap,
      reported: n ? round1(sum(function (t) { return t.pubReported + t.auxReported + t.rpReported; }) / n) : null,
      elder: r.counts.elder, ms: r.counts.ms,
      rp: people(act).filter(function (h) { return h.main.status === "Regular Pioneer"; }).length,
      aux: r.counts.aux,
      studies: n ? round1(sum(function (t) { return t.studies; }) / n) : null,
      conductors: r.counts.studies, newBap: r.counts.newBap, irregular: r.counts.irregular,
      inactive: Object.keys(inKeys).length,
      we: att.has ? att.avg.we : null, mw: att.has ? att.avg.mw : null
    };
    return { congregation: String(d.congregation || ""), from: per.from, to: per.to, months: n, span: monthsBetween(per.from, per.to).length, people: people(cards).length, values: v };
  }
  /** Meses do período sem nenhum relatório nos cartões. */
  function missingMonths(cards, from, to) {
    var rep = {}; reportedMonths(cards).forEach(function (k) { rep[k] = true; });
    return monthsBetween(from, to).filter(function (k) { return !rep[k]; }).length;
  }
  /**
   * Visitas anteriores sugeridas pelos próprios cartões: blocos do tamanho do período atual, andando para trás,
   * sem sobreposição. Para no primeiro bloco com relatório em menos da metade dos meses.
   */
  function suggestVisits(cards, period, max) {
    var out = [];
    if (!period || !period.from || !period.to || period.from > period.to || !cards || !cards.length) return out;
    var len = monthsBetween(period.from, period.to).length, to = addMonths(period.from, -1);
    max = max == null ? MAX_VISITS - 1 : max;
    while (out.length < max) {
      var from = addMonths(to, -(len - 1)), miss = missingMonths(cards, from, to);
      if ((len - miss) * 2 < len) break;
      out.push({ from: from, to: to, months: len, missing: miss });
      to = addMonths(from, -1);
    }
    return out;
  }
  /** Confere um período ajustado à mão: "" (ok), "order" (De depois de Até) ou "overlap" (encosta em outra visita). */
  function checkVisitPeriod(others, from, to) {
    if (!/^\d{4}-\d{2}$/.test(from || "") || !/^\d{4}-\d{2}$/.test(to || "") || from > to) return "order";
    return (others || []).some(function (o) { return o && from <= o.to && to >= o.from; }) ? "overlap" : "";
  }
  /** Variação em % de a para b (null quando não dá para calcular). */
  function pctChange(a, b) {
    if (a == null || b == null) return null;
    if (a === 0) return b === 0 ? 0 : null;
    return round1((b - a) / a * 100);
  }
  /** "good" | "bad" | "same" | "" conforme o indicador (para irregulares e inativos, cair é bom). */
  function trendOf(m, a, b) {
    if (a == null || b == null) return "";
    if (a === b) return "same";
    return (b > a) === m.up ? "good" : "bad";
  }
  /** Ordena as visitas pela data e monta cada indicador com valores, variação total e passo a passo. */
  function compareVisits(visits) {
    var list = (visits || []).filter(Boolean).slice().sort(function (a, b) { return a.to < b.to ? -1 : a.to > b.to ? 1 : a.from < b.from ? -1 : 1; }).slice(-MAX_VISITS);
    var rows = PROGRESS_METRICS.map(function (m) {
      var vals = list.map(function (x) { var y = x.values[m.key]; return y == null ? null : y; });
      var known = vals.filter(function (y) { return y != null; });
      var first = known.length ? known[0] : null, last = known.length ? known[known.length - 1] : null;
      var steps = vals.map(function (y, i) { if (!i) return null; for (var j = i - 1; j >= 0; j--) if (vals[j] != null) return pctChange(vals[j], y); return null; });
      return { key: m.key, label: m.label, up: m.up, dec: !!m.dec, values: vals, first: first, last: last, diff: first != null && last != null ? round1(last - first) : null, pct: known.length > 1 ? pctChange(first, last) : null, trend: known.length > 1 ? trendOf(m, first, last) : "", steps: steps, max: known.length ? Math.max.apply(null, known) : 0 };
    }).filter(function (r) { return r.values.some(function (y) { return y != null; }); });
    return { visits: list, rows: rows };
  }
  function visitShort(v) { return MES[+v.to.slice(5, 7) - 1] + "/" + v.to.slice(2, 4); }

  var STUDY_RULES = [
    { key: "last", label: "Relatou estudos no último mês do período" },
    { key: "last3", label: "Relatou estudos nos 3 últimos meses seguidos" },
    { key: "any3", label: "Relatou estudos em pelo menos 3 meses do período" }
  ];

  /** Ano de serviço escolhido pelo viajante: move as chaves "aaaa-mm" para que o ano mais recente termine em toEnd. */
  function shiftYearKeys(obj, toEnd) {
    var keys = Object.keys(obj || {}), end = 0;
    keys.forEach(function (k) { var y = +k.slice(0, 4), m = +k.slice(5, 7); if (y) end = Math.max(end, m >= 9 ? y + 1 : y); });
    var d = toEnd && end ? toEnd - end : 0, out = {};
    keys.forEach(function (k) { out[d ? (+k.slice(0, 4) + d) + k.slice(4) : k] = obj[k]; });
    return out;
  }
  /** Alerta do cartão S-21: linha gravada nas anotações do grupo, com o nome da pessoa. Vazio = nada a gravar. */
  function alertLine(name, text) { var t = String(text || "").replace(/\s+/g, " ").trim(); return t ? "• " + String(name || "").trim() + ": " + t : ""; }
  /** Posição da pessoa na lista de onde o cartão foi aberto (anterior/próxima). Fora da lista = null. */
  function cardNav(ids, id) { var i = (ids || []).indexOf(id); return i < 0 ? null : { pos: i + 1, total: ids.length, prev: i > 0 ? ids[i - 1] : null, next: i < ids.length - 1 ? ids[i + 1] : null }; }
  function attendanceTone(pct) { return pct == null ? "" : pct >= 80 ? "good" : pct >= 60 ? "mid" : "bad"; }
  /** Busca de pessoas pelo nome, sem diferenciar acentos nem maiúsculas. Todas as palavras digitadas precisam aparecer. */
  function searchPeople(list, query) {
    var words = normName(query).split(" ").filter(Boolean);
    if (!words.length) return (list || []).slice();
    return (list || []).filter(function (h) { var n = normName(h.name); return words.every(function (w) { return n.indexOf(w) >= 0; }); });
  }
  /** Conferência por pessoa: chave = nome + nascimento; assinatura muda quando identificação ou meses mudam (grupo não conta). */
  function reviewKey(h) { return normName(h.name) + "|" + ((h.main && h.main.birth) || ""); }
  function reviewSig(h) {
    var cs = (h.cards || [h.main]).slice().sort(function (a, b) { return String(a.serviceYear).localeCompare(String(b.serviceYear)); });
    var txt = JSON.stringify(cs.map(function (p) {
      return [p.firstname, p.middlename, p.lastname, p.birth, p.baptism, p.sex, p.appt, statusOf(p), p.serviceYear, (p.months || []).map(function (m) { return [m.month || "", !!m.participated, m.studies == null ? "" : String(m.studies), !!m.auxiliary, m.hours == null ? "" : String(m.hours), m.comments || ""]; })];
    }));
    var h1 = 5381; for (var i = 0; i < txt.length; i++) h1 = ((h1 << 5) + h1 + txt.charCodeAt(i)) | 0;
    return (h1 >>> 0).toString(36) + "." + txt.length;
  }
  function isReviewed(map, h) { var r = map && map[reviewKey(h)]; return !!r && r.sig === reviewSig(h); }
  /** Lembrete de Back-up: há alterações sem Back-up há `days` dias ou mais e o lembrete não foi dispensado na última semana. 0 = não lembrar. */
  function backupDue(now, changedAt, snoozedAt, days) {
    var DAY = 86400000, c = Date.parse(changedAt || ""), z = Date.parse(snoozedAt || "");
    if (!c || now - c < (days || 3) * DAY) return 0;
    if (z && now - z < 7 * DAY) return 0;
    return Math.floor((now - c) / DAY);
  }
  // ---------- importação com conferência: compara o cartão lido com o que já está na análise ----------
  function cardCore(p) { var o = {}; Object.keys(p || {}).sort().forEach(function (k) { if (k !== "id" && k !== "area" && k !== "file") o[k] = p[k]; }); return JSON.stringify(o); }
  function cardSame(a, b) { return cardCore(a) === cardCore(b); }
  function shown(v) { return v == null || v === "" ? "—" : String(v); }
  var ID_FIELDS = [["Nome", fullName], ["Nascimento", function (p) { return dateBr(p.birth) || p.birth; }], ["Batismo", function (p) { return dateBr(p.baptism) || p.baptism; }], ["Sexo", function (p) { return p.sex; }], ["Designação", function (p) { return p.appt; }], ["Situação", statusOf], ["Ano de serviço", function (p) { return p.serviceYear; }]];
  var MONTH_FIELDS = [["Participou", function (m) { return m.participated ? "Sim" : "Não"; }], ["Estudos", function (m) { return m.studies; }], ["P. auxiliar", function (m) { return m.auxiliary ? "Sim" : "Não"; }], ["Horas", function (m) { return m.hours; }], ["Observação", function (m) { return m.comments; }]];
  /** Diferenças entre o cartão atual e o importado: identificação e meses. Lista vazia = nada visível mudou. */
  function cardDiff(oldCard, newCard) {
    var out = [];
    ID_FIELDS.forEach(function (f) { var a = shown(f[1](oldCard)), b = shown(f[1](newCard)); if (a !== b) out.push({ label: f[0], from: a, to: b }); });
    var om = oldCard.months || [], nm = newCard.months || [];
    for (var i = 0; i < Math.max(om.length, nm.length); i++) {
      var x = om[i] || {}, y = nm[i] || {}, when = y.month || x.month ? label(y.month || x.month) : "Mês " + (i + 1);
      MONTH_FIELDS.forEach(function (f) { var a = shown(f[1](x)), b = shown(f[1](y)); if (a !== b) out.push({ label: f[0] + " · " + when, from: a, to: b }); });
    }
    return out;
  }
  /**
   * Plano da importação, sem alterar nada: cada cartão lido vira "new", "upd" (mesma pessoa e ano, com diferença)
   * ou "same". Arquivo repetido no mesmo lote conta uma vez (vale o último). keyOf = chave pessoa + ano.
   */
  function importPlan(existing, incoming, keyOf) {
    var byKey = {}, pos = {}, items = [];
    (existing || []).forEach(function (p) { var k = keyOf(p); if (!(k in byKey)) byKey[k] = p; });
    (incoming || []).forEach(function (p, i) {
      var k = keyOf(p), old = byKey[k] || null;
      var it = { kind: !old ? "new" : cardSame(old, p) ? "same" : "upd", card: p, old: old, diff: old ? cardDiff(old, p) : [], index: i };
      if (k in pos) items[pos[k]] = it; else { pos[k] = items.length; items.push(it); }
    });
    return items;
  }

  // ---------- cobertura: o que os arquivos permitem afirmar em cada mês do período ----------
  /**
   * Por mês: pessoas com relatório, com zero escrito (preenchido sem participação), com o mês em branco e sem cartão
   * daquele ano; e se há S-21 de totais e S-88. Mês em branco nunca vira zero: o arquivo não diz se faltou lançar.
   */
  function coverage(cards, totals, s88, from, to) {
    var ppl = people(cards || []);
    return monthsBetween(from, to).map(function (k) {
      var r = { month: k, reported: 0, zero: 0, blank: 0, noCard: 0, totals: false, s88: !!(s88 && s88[k]) };
      ppl.forEach(function (h) { var e = h.months[k]; if (!e) r.noCard++; else if (shared(e.m)) r.reported++; else if (hasData(e.m)) r.zero++; else r.blank++; });
      r.totals = ["pub", "aux", "rp"].some(function (t) { return !!(totals && totals[t] && totals[t][k]); });
      r.ok = r.reported + r.zero > 0;
      return r;
    });
  }

  // ---------- roteiro da visita: lista escolhida pelo superintendente; não muda relatórios nem classificações ----------
  var ROUTE_STATES = [{ key: "check", label: "A conferir" }, { key: "talk", label: "Conversar na visita" }, { key: "done", label: "Conferido" }];
  function routeClean(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (x) { return x && typeof x === "object" && typeof x.key === "string" && x.key && !seen[x.key] && (seen[x.key] = 1); }).slice(0, 300).map(function (x) {
      return { key: x.key, name: String(x.name || "").slice(0, 160), status: ROUTE_STATES.some(function (s) { return s.key === x.status; }) ? x.status : "check", note: String(x.note || "").slice(0, 500) };
    });
  }
  /** Acrescenta a pessoa ao roteiro (uma vez só). Devolve uma lista nova. */
  function routeAdd(list, h) {
    var k = reviewKey(h), cur = routeClean(list);
    return cur.some(function (x) { return x.key === k; }) ? cur : cur.concat([{ key: k, name: h.name, status: "check", note: "" }]);
  }
  function routeRemove(list, key) { return routeClean(list).filter(function (x) { return x.key !== key; }); }

  // ---------- Progresso: avisos de cobertura e duração diferentes (não impedem a comparação) ----------
  /** span = meses do período; months = meses com relatório. Back-up antigo sem "span" → cobertura não disponível. */
  function progressCoverage(visits) {
    var rows = (visits || []).map(function (v) {
      var known = typeof v.span === "number" && v.span > 0;
      return { from: v.from, to: v.to, span: known ? v.span : null, months: known ? v.months : null, people: typeof v.people === "number" ? v.people : null, partial: known && v.months < v.span };
    });
    var spans = {}; rows.forEach(function (r) { if (r.span) spans[r.span] = 1; });
    return { rows: rows, differentSpan: Object.keys(spans).length > 1, partial: rows.some(function (r) { return r.partial; }), unknown: rows.some(function (r) { return r.span == null; }) };
  }

  /** Pioneiros da pasta já existente, sem inventar nova classificação nem duplicar cartões de anos diferentes. */
  function rpSummary(cards, opts) {
    var r = analyze(cards, Object.assign({}, opts, { area: "rp" }));
    var list = r.lists.bap.concat(r.lists.unbap).sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    var sp = {}; cards.forEach(function (p) { if (outOfTotals(p)) sp[p.id] = p.special === "fm" ? "Missionário em campo" : "Pioneiro especial"; });
    return { count: r.counts.bap + r.counts.unbap, sub: roleSub({ elder: r.counts.elder, ms: r.counts.ms }), list: list.map(function (i) { return Object.assign({}, i, { detail: [i.detail, sp[i.id] ? sp[i.id] + " · não entra nos totais" : ""].filter(Boolean).join(" · ") || "Pioneiro regular" }); }) };
  }
  // ---------- Petição A-2 (lista do JW Hub) ----------
  var A2_SKIP = { da: 1, de: 1, do: 1, das: 1, dos: 1, e: 1 };
  function a2Words(s) { return normName(s).replace(/[^a-z ]/g, " ").split(/\s+/).filter(function (w) { return w && !A2_SKIP[w]; }); }
  function a2Key(name) { return a2Words(name).sort().join(" "); }
  // Designações lidas no JW Hub pela extensão: opcionais (ausente = não lidas, sem alerta). Nunca mudam cartões sozinhas.
  var JW_ROLES = [["elder", "Ancião"], ["ms", "Servo ministerial"], ["rp", "Pioneiro regular"]];
  function jwRoles(r) { return Array.isArray(r) ? JW_ROLES.map(function (k) { return k[0]; }).filter(function (k) { return r.indexOf(k) >= 0; }) : null; }
  function jwRolesLabel(r) { var l = JW_ROLES.filter(function (k) { return (r || []).indexOf(k[0]) >= 0; }).map(function (k) { return k[1]; }); return l.length ? l.join(" · ") : "sem designação"; }
  function a2Clean(x) {
    var o = x && typeof x === "object" ? x : {}, seen = {}, list = [];
    (Array.isArray(o.list) ? o.list : []).slice(0, 2000).forEach(function (e) {
      var name = String((e && e.name) || "").slice(0, 160).trim(), k = a2Key(name); if (!k || seen[k]) return; seen[k] = 1;
      var it = { name: name, cong: String((e && e.cong) || "").slice(0, 120), role: String((e && e.role) || "").slice(0, 120) }, rl = jwRoles(e && e.roles); if (rl) it.roles = rl;
      list.push(it);
    });
    var links = {}; Object.keys(o.links && typeof o.links === "object" ? o.links : {}).slice(0, 2000).forEach(function (k) { if (typeof o.links[k] === "string") links[k] = o.links[k].slice(0, 220); });
    return { list: list, links: links, date: String(o.date || "").slice(0, 20) };
  }
  /**
   * Liga cada nome da lista A-2 a uma pessoa dos cartões. Nunca adivinha: nome igual (em qualquer ordem) liga direto;
   * nome abreviado só liga quando existe uma única pessoa possível e ela não serve a outro nome da lista; o resto fica "sem cartão".
   * links: escolha manual { chave do nome → reviewKey da pessoa, ou "" para ignorar o automático }.
   */
  function a2Link(cards, a2) {
    a2 = a2Clean(a2);
    var hs = people(cards), by = {}, used = {}, out = { matched: [], unmatched: [] };
    hs.forEach(function (h) { h._rk = reviewKey(h); h._w = a2Words(h.name); h._k = h._w.slice().sort().join(" "); by[h._rk] = h; });
    var fits = function (a, b) { var sh = a.length <= b.length ? a : b, lg = a.length <= b.length ? b : a; return sh.length >= 2 && sh.every(function (w) { return lg.some(function (z) { return w === z || (w.length === 1 && z[0] === w) || (z.length === 1 && w[0] === z); }); }); };
    var pend = [];
    a2.list.forEach(function (e) {
      var k = a2Key(e.name), man = a2.links[k];
      if (man !== undefined) { if (man && by[man] && !used[man]) { used[man] = 1; out.matched.push({ entry: e, h: by[man], how: "manual" }); } else out.unmatched.push({ entry: e, why: man ? "A pessoa vinculada não está mais nos cartões" : "Sem cartão S-21 vinculado" }); return; }
      var same = hs.filter(function (h) { return h._k === k; });
      if (same.length === 1 && !used[same[0]._rk]) { used[same[0]._rk] = 1; out.matched.push({ entry: e, h: same[0], how: "exact" }); return; }
      if (same.length > 1) { out.unmatched.push({ entry: e, why: "Mais de um cartão com este nome" }); return; }
      pend.push(e);
    });
    var cand = pend.map(function (e) { var w = a2Words(e.name); return hs.filter(function (h) { return !used[h._rk] && fits(w, h._w); }); }), claims = {};
    cand.forEach(function (c) { if (c.length === 1) claims[c[0]._rk] = (claims[c[0]._rk] || 0) + 1; });
    pend.forEach(function (e, i) {
      var c = cand[i];
      if (c.length === 1 && claims[c[0]._rk] === 1) { used[c[0]._rk] = 1; out.matched.push({ entry: e, h: c[0], how: "similar" }); }
      else out.unmatched.push({ entry: e, why: c.length ? "Mais de um cartão parecido" : "Sem cartão S-21 com este nome" });
    });
    return out;
  }
  function a2Plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  /** "2 Anciãos; 1 Servo ministerial; 1 Pioneiro regular" (só o que existe). */
  function roleSub(c, withRp) {
    var parts = [];
    if (c.elder) parts.push(a2Plural(c.elder, "Ancião", "Anciãos"));
    if (c.ms) parts.push(a2Plural(c.ms, "Servo ministerial", "Servos ministeriais"));
    if (withRp && c.rp) parts.push(a2Plural(c.rp, "Pioneiro regular", "Pioneiros regulares"));
    return parts.join("; ");
  }
  /** Subtítulo dos indicadores de designados, lendo a função que já está em cada item da lista. */
  /** Função ("elder" | "ms" | "") lida do texto que já está no item da lista. */
  function apptRole(item) {
    var detail = String(item && item.detail || "");
    return /^Ancião(?:\s·|$)/.test(detail) ? "elder" : /^Servo ministerial(?:\s·|$)/.test(detail) ? "ms" : "";
  }
  function apptSub(items) {
    var c = { elder: 0, ms: 0 };
    (items || []).forEach(function (i) { var r = apptRole(i); if (r) c[r]++; });
    return roleSub(c);
  }
  /** Card "Petição A-2" de uma área ("all" ou id). As designações vêm do cartão S-21 da pessoa. Não altera nenhum cálculo. */
  function a2Summary(cards, a2, area) {
    var lk = a2Link(cards, a2), c = { elder: 0, ms: 0, rp: 0 }, items = [], ids = {};
    lk.matched.forEach(function (m) {
      var h = m.h, p = h.main; ids[p.id] = 1;
      if (area && area !== "all" && h.area !== area) return;
      var isRp = h.area === "rp" || statusOf(p) === "Regular Pioneer", role = [p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "", isRp ? "Pioneiro regular" : ""].filter(Boolean);
      if (p.appt === "Elder") c.elder++; if (p.appt === "MS") c.ms++; if (isRp) c.rp++;
      var jd = jwRoleDiffs(h, m.entry.roles, JW_OTHER.a2);
      items.push({ id: p.id, name: h.name, area: h.area, key: h._rk, entry: m.entry.name, how: m.how, diffs: jd, detail: (role.join(" · ") || "Publicador") + (m.how === "similar" ? " · nome parecido na lista: " + m.entry.name : m.how === "manual" ? " · vinculado por você: " + m.entry.name : "") });
    });
    items.sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    return { count: items.length, elder: c.elder, ms: c.ms, rp: c.rp, sub: roleSub(c, true), list: items, unmatched: !area || area === "all" ? lk.unmatched : [], total: a2Clean(a2).list.length, ids: ids };
  }
  // ---------- Conferência com o JW Hub (listas da extensão: só nomes; nunca muda relatórios) ----------
  var JW_KINDS = [["elder", "Anciãos"], ["ms", "Servos ministeriais"], ["rp", "Pioneiros regulares"]];
  /** Guarda só { list: [{ name }], date } por tipo; tipo ausente = lista não importada; lista vazia = ninguém no JW Hub. */
  function jwhubClean(x) {
    var o = x && typeof x === "object" ? x : {}, out = {};
    JW_KINDS.forEach(function (k) {
      var d = o[k[0]]; if (!d || typeof d !== "object" || !Array.isArray(d.list)) return;
      var seen = {}, list = [];
      d.list.slice(0, 2000).forEach(function (e) {
        var name = String((e && e.name) || "").slice(0, 160).trim(), key = a2Key(name); if (!key || seen[key]) return; seen[key] = 1;
        var it = { name: name }, rl = jwRoles(e && e.roles); if (rl) it.roles = rl;
        var ps = k[0] === "rp" && typeof (e && e.pioneerStart) === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.pioneerStart.trim()) ? e.pioneerStart.trim() : "";
        if (ps) it.pioneerStart = ps;
        list.push(it);
      });
      out[k[0]] = { list: list, date: String(d.date || "").slice(0, 20) };
    });
    if (Object.keys(out).length && o.cong) out.cong = String(o.cong).slice(0, 140);
    return out;
  }
  /** Pioneiros regulares da lista do JW Hub cuja data de início cai dentro do período selecionado. Nunca cria cartão S-21. */
  /** Mês de início como pioneiro regular vindo do JW Hub, por cartão principal: { id: "aaaa-mm" }. Nome sem ligação segura fica de fora. */
  function rpStarts(cards, jwhub) {
    var rp = jwhubClean(jwhub).rp, out = {}, dates = {};
    if (!rp) return out;
    rp.list.forEach(function (e) { if (e.pioneerStart) dates[a2Key(e.name)] = e.pioneerStart; });
    if (!Object.keys(dates).length) return out;
    a2Link(cards, { list: rp.list, links: {} }).matched.forEach(function (m) { var d = dates[a2Key(m.entry.name)]; if (d) out[m.h.main.id] = d.slice(0, 7); });
    return out;
  }
  function newRpInPeriod(cards, jwhub, opts) {
    opts = opts || {};
    var rp = jwhubClean(jwhub).rp;
    if (!rp || !rp.list.some(function (e) { return !!e.pioneerStart; })) return { has: false, count: 0, list: [] };
    var start = opts.from ? opts.from + "-01" : "", end = opts.to ? opts.to + "-31" : "";
    if (!start || !end) return { has: true, count: 0, list: [] };
    var lk = a2Link(cards, { list: rp.list, links: {} }), items = [];
    var starts = {}; rp.list.forEach(function (e) { if (e.pioneerStart) starts[a2Key(e.name)] = e.pioneerStart; });
    var inRange = function (d) { return !!d && d >= start && d <= end; };
    lk.matched.forEach(function (m) {
      var ps = starts[a2Key(m.entry.name)];
      if (!inRange(ps)) return;
      items.push({ id: m.h.main.id, name: m.h.name, area: m.h.area, detail: "Início em " + dateBr(ps), pioneerStart: ps });
    });
    lk.unmatched.forEach(function (u) {
      var ps = starts[a2Key(u.entry.name)];
      if (!inRange(ps)) return;
      items.push({ id: "", name: u.entry.name, area: "rp", detail: "Início em " + dateBr(ps) + " · Sem cartão S-21", pioneerStart: ps, noCard: true });
    });
    items.sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    return { has: true, count: items.length, list: items };
  }
  function jwhubMarked(kind, h) {
    var p = h.main;
    return kind === "elder" ? p.appt === "Elder" : kind === "ms" ? p.appt === "MS" : !outOfTotals(p) && (h.area === "rp" || statusOf(p) === "Regular Pioneer");
  }
  var APPT_PT = { Elder: "Ancião", MS: "Servo ministerial", "": "sem designação" };
  /**
   * Diferenças entre as designações do JW Hub e o cartão da pessoa. dims: "appt" (ancião/servo) e/ou "rp" (pioneiro regular).
   * Sem designações lidas não há alerta. Devolve [{ text, fix? }]; fix só existe para ancião/servo e nunca é aplicado sozinho.
   */
  function jwRoleDiffs(h, roles, dims) {
    var rl = jwRoles(roles), p = h.main, out = []; if (!rl) return out;
    if (dims.indexOf("appt") >= 0) {
      var hub = rl.indexOf("elder") >= 0 ? "Elder" : rl.indexOf("ms") >= 0 ? "MS" : "", card = p.appt === "Elder" || p.appt === "MS" ? p.appt : "";
      if (hub !== card) out.push({ text: "JW Hub: " + APPT_PT[hub] + " · cartão: " + APPT_PT[card], fix: hub ? { kind: hub === "Elder" ? "elder" : "ms", on: true } : { kind: card === "Elder" ? "elder" : "ms", on: false } });
    }
    if (dims.indexOf("rp") >= 0 && !outOfTotals(p)) {
      var hubRp = rl.indexOf("rp") >= 0, cardRp = jwhubMarked("rp", h);
      if (hubRp !== cardRp) out.push({ text: hubRp ? "JW Hub: pioneiro regular · cartão: não está como pioneiro regular" : "Cartão: pioneiro regular · JW Hub: não é pioneiro regular" });
    }
    return out;
  }
  var JW_OTHER = { elder: ["rp"], ms: ["rp"], rp: ["appt"], a2: ["appt", "rp"] };
  /**
   * Compara cada lista do JW Hub com as marcações dos cartões, usando a mesma ligação de nomes da Petição A-2 (nunca adivinha, nunca cria cartão).
   * missing: está no JW Hub e o cartão não está marcado; extra: marcado no cartão e fora da lista; noCard: nome sem cartão S-21;
   * roleDiffs: as outras designações da pessoa no JW Hub diferem do cartão.
   */
  function jwhubCompare(cards, jwhub) {
    var jw = jwhubClean(jwhub), out = [];
    JW_KINDS.forEach(function (k) {
      var d = jw[k[0]]; if (!d) return;
      var lk = a2Link(cards, { list: d.list, links: {} }), inHub = {}, missing = [], roleDiffs = [];
      var item = function (h) { return { id: h.main.id, name: h.name, area: h.area }; };
      lk.matched.forEach(function (m) {
        inHub[m.h.main.id] = 1; if (!jwhubMarked(k[0], m.h)) missing.push(Object.assign(item(m.h), { entry: m.entry.name, how: m.how }));
        jwRoleDiffs(m.h, m.entry.roles, JW_OTHER[k[0]]).forEach(function (x) { roleDiffs.push(Object.assign(item(m.h), x)); });
      });
      var marked = people(cards).filter(function (h) { return jwhubMarked(k[0], h); });
      var extra = marked.filter(function (h) { return !inHub[h.main.id]; }).map(item);
      var byName = function (a, b) { return a.name.localeCompare(b.name, "pt"); };
      var noCard = lk.unmatched.map(function (u) { return { name: u.entry.name, why: u.why, roles: u.entry.roles ? jwRolesLabel(u.entry.roles) : "" }; });
      out.push({ kind: k[0], label: k[1], date: d.date, hub: d.list.length, marked: marked.length, missing: missing.sort(byName), extra: extra.sort(byName), roleDiffs: roleDiffs.sort(byName), noCard: noCard, ok: !missing.length && !extra.length && !noCard.length && !roleDiffs.length });
    });
    return out;
  }
  /** Prévia antes de guardar uma lista: quantos nomes ligam a cartões existentes e o que difere. Só lê; nunca cria cartão. */
  function jwhubPreview(cards, kind, list) {
    var lk = a2Link(cards, { list: list, links: {} }), diffs = [], own = { elder: "ancião", ms: "servo ministerial", rp: "pioneiro regular" }[kind];
    lk.matched.forEach(function (m) {
      if (own && !jwhubMarked(kind, m.h)) diffs.push({ name: m.h.name, text: "cartão não está marcado como " + own });
      jwRoleDiffs(m.h, m.entry.roles, JW_OTHER[kind] || []).forEach(function (x) { diffs.push({ name: m.h.name, text: x.text }); });
    });
    return { linked: lk.matched.length, noCard: lk.unmatched.length, diffs: diffs };
  }
  /** Meses fechados pelos documentos: S-1 ou S-21 de totais digitado/importado (totais somados do Hourglass não contam). */
  function docMonths(totals, s1) {
    var set = {}; Object.keys(s1 || {}).forEach(function (k) { set[k] = 1; });
    ["pub", "aux", "rp"].forEach(function (kd) { var t = (totals && totals[kd]) || {}; Object.keys(t).forEach(function (k) { if (t[k] && !t[k].calc) set[k] = 1; }); });
    return Object.keys(set).sort();
  }
  /** Pessoas sem cartão do ano de serviço do fim do período, quando a congregação já tem cartões desse ano. { idPrincipal: "2026/2027" } */
  function noYearCard(cards, month) {
    var y = month ? yearOfMonth(month) : null, out = {};
    if (!y || !cards.some(function (p) { return cardYear(p) === y; })) return out;
    people(cards).forEach(function (h) { if (!h.cards.some(function (p) { return cardYear(p) === y; })) out[h.main.id] = (y - 1) + "/" + y; });
    return out;
  }
  /** Cópia guardada a abrir: a mais recente (rev); cópias antigas sem rev seguem a regra anterior (a que tem mais cartões, empate = reserva). */
  function pickCopy(main, spare) {
    if (!spare) return main || null; if (!main) return spare;
    if (main.rev && spare.rev) return spare.rev >= main.rev ? spare : main;
    return (spare.cards || []).length >= (main.cards || []).length ? spare : main;
  }
  var api = { searchPeople: searchPeople, reviewKey: reviewKey, reviewSig: reviewSig, isReviewed: isReviewed, backupDue: backupDue, alertLine: alertLine, cardNav: cardNav, attendanceTone: attendanceTone, replaceWarning: replaceWarning, MES: MES, TILES: TILES, RP_TILES: RP_TILES, analyzeRp: analyzeRp, STUDY_RULES: STUDY_RULES, label: label, addMonths: addMonths, monthsBetween: monthsBetween, inPeriod: inPeriod, reportedMonths: reportedMonths, coveredMonths: coveredMonths, defaultPeriod: defaultPeriod, cardYear: cardYear, serviceYears: serviceYears, periodOf: periodOf, yearOfMonth: yearOfMonth, lastMonths: lastMonths, periodYears: periodYears, people: people, analyze: analyze, fullName: fullName, normName: normName, folderGroups: folderGroups, sortGroups: sortGroups, monthlyTotals: monthlyTotals, TOTAL_SECTIONS: TOTAL_SECTIONS, pioneerYear: pioneerYear, setToday: setToday, closedMonth: closedMonth, fromCircuitJson: fromCircuitJson, fromTswinXml: fromTswinXml, parseDateAny: parseDateAny, dateBr: dateBr, inactiveMap: inactiveMap, prCandidates: prCandidates, DESIG_TYPES: DESIG_TYPES, desigDefaults: desigDefaults, designations: designations, yearsAt: yearsAt, totalsKind: totalsKind, totalsFromCard: totalsFromCard, totalsCheck: totalsCheck, parseS88: parseS88, isS88: isS88, attendance: attendance, similarNames: similarNames, linkCandidates: linkCandidates, unifyCards: unifyCards, PROGRESS_METRICS: PROGRESS_METRICS, MAX_VISITS: MAX_VISITS, visitMetrics: visitMetrics, suggestVisits: suggestVisits, checkVisitPeriod: checkVisitPeriod, missingMonths: missingMonths, pctChange: pctChange, trendOf: trendOf, compareVisits: compareVisits, visitShort: visitShort, shiftYearKeys: shiftYearKeys };
  api.specialConsideration = specialConsideration; api.outOfTotals = outOfTotals; api.isDoc = isDoc; api.statusOf = statusOf; api.setStatus = setStatus; api.setConfirm = setConfirm; api.CONFIRM_KEYS = CONFIRM_KEYS; api.exportTiles = exportTiles;
  api.BUILD = 63; api.setClosedMonths = setClosedMonths; api.deadline = deadline; api.pendingState = pendingState; api.overdueLabel = overdueLabel; api.totalsNote = totalsNote; api.docMonths = docMonths; api.noYearCard = noYearCard; api.pickCopy = pickCopy; api.cardSame = cardSame; api.cardDiff = cardDiff; api.importPlan = importPlan; api.coverage = coverage; api.ROUTE_STATES = ROUTE_STATES; api.routeClean = routeClean; api.routeAdd = routeAdd; api.routeRemove = routeRemove; api.progressCoverage = progressCoverage;
  api.countFromObs = countFromObs; api.obsPending = obsPending; api.obsKey = obsKey; api.totalOf = totalOf; api.TOTAL_NOTE = TOTAL_NOTE; api.totalsSecs = totalsSecs; api.groupKey = groupKey; api.sameGroupName = sameGroupName; api.nextGroupName = nextGroupName; api.autoEmptyGroup = autoEmptyGroup; api.numIn = numIn; api.serviceMonths = serviceMonths; api.pruneTotals = pruneTotals; api.pruneS88 = pruneS88; api.pruneS1 = pruneS1; api.s88Sides = s88Sides; api.s88TitleSide = s88TitleSide;
  api.rpSummary = rpSummary; api.newRpInPeriod = newRpInPeriod; api.rpStarts = rpStarts; api.a2Key = a2Key; api.a2Clean = a2Clean; api.a2Link = a2Link; api.a2Summary = a2Summary; api.roleSub = roleSub; api.apptSub = apptSub; api.apptRole = apptRole; api.jwhubClean = jwhubClean; api.jwhubCompare = jwhubCompare; api.jwhubPreview = jwhubPreview; api.jwRolesLabel = jwRolesLabel; api.jwRoleDiffs = jwRoleDiffs;
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Analisador = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
