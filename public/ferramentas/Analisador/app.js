(function () {
  window.ANALISADOR_BUILD = 63;
  var A = window.Analisador, S = window.S21, S303 = window.AnalisadorS303;
  var sheetControls = {};
  ["sheetTools", "navPrev", "navNext", "navPos"].forEach(function (id) { sheetControls[id] = document.getElementById(id); });
  var $ = function (id) { return sheetControls[id] || document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var seq = 0;
  function uid(prefix) { seq++; return prefix + Date.now().toString(36) + seq; }

  var state = blank(), dirty = false, addTo = null, replaceId = null, openAreas = {}, openYear = {}, openPeople = {};
  function blank() { return { congregation: "", period: { from: "", to: "" }, studyRule: "last", year: null, preset: "6m", active: "all", groups: [], pioneersNote: "", notes: "", done: {}, prDecisions: {}, notInactive: {}, confirm: {}, desigFilters: A.desigDefaults(), desigDecisions: { ms: {}, el: {} }, totals: { pub: {}, aux: {}, rp: {} }, s88: {}, s1: {}, obsChoice: {}, a2: { list: [], links: {}, date: "" }, s303: null, recs: {}, reviewed: {}, route: [], importIssues: null, progress: [], progressAuto: { periods: null }, cards: [] }; }
  var INFO = {}, view = [], pend = {}, DOCS_NAME = "S-21 Totais, S-1 e S-88";
  function touch() { dirty = true; noteChange(); scheduleSave(); }
  function effArea(p) { var i = INFO[p.id]; return i && i.inactive ? "in" : p.area; }
  /** Recalcula: situação (inativos) e cópia usada nos resumos, totais e meta. Só aqui os números mudam. */
  function recalc() {
    A.setConfirm(state.confirm || {});
    A.setClosedMonths(A.docMonths(state.totals, state.s1)); // mês já enviado a Betel não fica "no prazo"
    INFO = A.inactiveMap(state.cards, state.period && state.period.to, state.notInactive || {});
    view = JSON.parse(JSON.stringify(state.cards)).map(function (p) { p.area = effArea(p); return p; });
    pend = {}; a2Cache = null;
  }

  function areaName(id) {
    if (id === "rp") return "Pioneiros regulares";
    if (id === "in") return "Inativos";
    if (id === "docs") return DOCS_NAME;
    var g = state.groups.filter(function (x) { return x.id === id; })[0];
    return g ? (g.name || "Grupo sem nome") : "";
  }
  function areas() { return A.sortGroups(state.groups).map(function (g) { return { id: g.id, name: g.name || "Grupo sem nome" }; }).concat([{ id: "rp", name: "Pioneiros regulares" }]).concat(state.cards.some(function (p) { return effArea(p) === "in"; }) || state.active === "in" ? [{ id: "in", name: "Inativos" }] : []); }
  function homeAreas() { return areas().filter(function (a) { return a.id !== "in"; }); }
  function cardsOf(id) { return state.cards.filter(function (p) { return effArea(p) === id; }); }
  function say(text) { $("msg").textContent = text || ""; $("msg").hidden = !text; }

  // ---------- importação: leitura e conferência ficam em import.js; aqui só o que grava na análise ----------
  /** Coloca um cartão lido: se a mesma pessoa e o mesmo ano já existem, atualiza. */
  var importWarns = [], importInfo = [];
  function placeCard(p, area) {
    var old = state.cards.filter(function (q) { return cardKey(q) === cardKey(p); })[0];
    if (old) { var rw = A.replaceWarning(old, p); if (rw) importWarns.push(A.fullName(p) + ": " + rw); p.id = old.id; p.area = old.area; if (A.cardYear(old) === A.cardYear(p) && A.specialConsideration(old)) p.considerationYear = old.considerationYear; state.cards[state.cards.indexOf(old)] = p; return "upd"; }
    p.id = uid("c"); p.area = area; state.cards.push(p); return "ok";
  }
  /** S-88 e S-21 de totais não viram pessoas: ficam guardados à parte, mês a mês (reimportar atualiza). */
  function placeSpecial(rd) {
    if (rd.special === "s88") { state.s88 = state.s88 || {}; Object.keys(rd.data).forEach(function (k) { state.s88[k] = Object.assign({}, state.s88[k] || {}, rd.data[k]); }); importInfo.push("S-88 (assistência)"); return; }
    if (rd.special === "s303") { state.s303 = S303.clean(rd.data); s303Off = false; importInfo.push("S-303 da visita" + (state.s303 && state.s303.name ? " (" + state.s303.name + ")" : "")); return; }
    if (rd.special === "a2") {
      // Lista nova substitui a anterior; os vínculos feitos à mão continuam valendo para os mesmos nomes.
      state.a2 = A.a2Clean({ list: rd.data.list, links: A.a2Clean(state.a2).links, date: rd.data.date }); a2Cache = null;
      importInfo.push("Petição A-2: " + state.a2.list.length + (state.a2.list.length === 1 ? " nome" : " nomes") + (rd.data.expected != null && rd.data.expected !== state.a2.list.length ? " (o arquivo informa " + rd.data.expected + "; confira)" : "")); return;
    }
    if (rd.special === "s1") { state.s1 = state.s1 || {}; Object.keys(rd.data).forEach(function (k) { state.s1[k] = rd.data[k]; }); importInfo.push("S-1 (totais enviados à filial)"); return; }
    state.totals = state.totals || { pub: {}, aux: {}, rp: {} };
    var t = state.totals[rd.data.kind] = state.totals[rd.data.kind] || {};
    applyChoices(rd);
    Object.keys(rd.data.months).forEach(function (k) { var m = rd.data.months[k]; t[k] = m; if (m.options && m.pick !== undefined) rememberChoice(rd.data.kind, k, m); });
    importInfo.push("S-21 de totais: " + { pub: "Publicadores", aux: "Pioneiros auxiliares", rp: "Pioneiros regulares" }[rd.data.kind]);
  }
  function rememberChoice(kind, k, m) { state.obsChoice = state.obsChoice || {}; state.obsChoice[A.obsKey(kind, k, m.note)] = m.pick; }
  var STALE_IMPORT = "Esta importação não está mais aberta. Importe o arquivo de novo.";
  function noteIssues(bad) { var had = !!state.importIssues; state.importIssues = bad && bad.length ? cleanIssues({ at: today(), items: bad }) : null; if (had || state.importIssues) touch(); }
  /** Confirma a importação: só aqui a análise muda, depois da cópia de recuperação. */
  function applyImport() {
    if (Import.blocked()) { var bad303 = $("sheetBody").querySelector(".s303err:not([hidden])"); if (bad303) bad303.scrollIntoView({ block: "center" }); return; }
    var job = Import.takeStaged(); if (!job) { if ($("sheet").open) $("sheet").close(); say(STALE_IMPORT); return; }
    if ($("sheet").open) $("sheet").close();
    protect("importação"); importWarns = []; importInfo = [];
    job.st.specials.forEach(placeSpecial);
    var made = 0, ok = 0, upd = 0, kept = 0, same = 0, ids = [];
    job.items.forEach(function (it) {
      if (it.kind === "same") { same++; return; }
      if (it.kind === "upd" && !it.use) { kept++; return; }
      var area = it.area;
      if (it.kind === "new" && String(area).indexOf("new:") === 0) { var nm = area.slice(4), ex = groupByName(nm); if (!ex) { ex = { id: uid("g"), name: nm, overseer: "", note: "" }; state.groups.push(ex); made++; } area = ex.id; }
      // cartão sem grupo: usa a primeira pasta existente; só cria "Grupo N" quando não há nenhuma
      else if (it.kind === "new" && area !== "rp" && !state.groups.some(function (g) { return g.id === area; })) { var first = A.sortGroups(state.groups)[0]; if (!first) { first = { id: uid("g"), name: A.nextGroupName(state.groups), overseer: "", note: "" }; state.groups.push(first); made++; } area = first.id; }
      if (placeCard(it.card, area) === "upd") upd++; else ok++;
      ids.push(it.card.id);
    });
    dropAutoEmpty();
    noteIssues(job.st.bad.concat(job.st.notes || []));
    offerLinks(ids, function (merged) {
      fixPeriod(); recalc(); touch();
      var parts = [];
      if (made) parts.push(made + (made === 1 ? " grupo criado" : " grupos criados"));
      parts.push(ok + (ok === 1 ? " cartão novo" : " cartões novos"));
      if (upd) parts.push(upd + (upd === 1 ? " atualizado" : " atualizados"));
      if (kept) parts.push(kept + (kept === 1 ? " mantido como estava" : " mantidos como estavam"));
      if (same) parts.push(same + " sem mudanças");
      if (merged) parts.push(merged + (merged === 1 ? " par vinculado" : " pares vinculados"));
      if (job.st.bad.length) parts.push(job.st.bad.length + (job.st.bad.length === 1 ? " não lido" : " não lidos") + " (veja em Pendências)");
      if (job.st.notes && job.st.notes.length) parts.push("⚠ " + job.st.notes.length + (job.st.notes.length === 1 ? " aviso da importação" : " avisos da importação") + " (veja em Pendências)");
      if (importInfo.length) parts.push("lidos à parte: " + importInfo.filter(function (x, i) { return importInfo.indexOf(x) === i; }).join(", "));
      if (importWarns.length) parts.push("⚠ " + importWarns.join(" · "));
      var onlyVisit = !job.items.length && !job.st.bad.length && job.st.specials.length === 1 && job.st.specials[0].special === "s303";
      say(onlyVisit ? "S-303 guardado. Ele vai junto ao enviar para a Pauta." : parts.join(", ")); render();
      if (onlyVisit && s303Back) openMenu("menuPautaDlg"); s303Back = false;
      if (pendingJwAfterImport && pendingJwAfterImport.length) { var queued = pendingJwAfterImport; pendingJwAfterImport = null; Jwhub.stage(queued, 0); }
    });
  }
  async function replaceCard(id, file) {
    var old = state.cards.filter(function (q) { return q.id === id; })[0]; if (!old) return;
    protect("troca de cartão");
    try {
      var candidates = (await readPdf(file)).filter(function (p) { return !A.isDoc(p); });
      var matching = candidates.filter(function (p) { return S.serviceYearEnd(p.serviceYear) === S.serviceYearEnd(old.serviceYear); });
      if (candidates.length > 1 && matching.length !== 1) { say("O arquivo contém vários cartões. Importe com conferência e escolha qual atualizar."); return; }
      var p = matching.length === 1 ? matching[0] : candidates[0];
      if (!p || A.isDoc(p)) { say("Esse arquivo não é o S-21 de uma pessoa. Use “Importar S-21” para S-88 ou cartões de totais."); return; }
      p.id = old.id; p.area = old.area; if (A.cardYear(old) === A.cardYear(p) && A.specialConsideration(old)) p.considerationYear = old.considerationYear;
      state.cards[state.cards.indexOf(old)] = p; touch(); say("Cartão atualizado: " + A.fullName(p));
    } catch (e) { console.warn("[Analisador] Troca de cartão:", e); say(e.name === "AbortError" ? e.message : "Não lido: " + file.name + ": " + e.message); }
    fixPeriod(); recalc(); render();
  }

  // ---------- período ----------
  function extraMonths() { var keys = Object.keys(state.s88 || {}).concat(Object.keys(state.s1 || {})); ["pub", "aux", "rp"].forEach(function (k) { keys = keys.concat(Object.keys((state.totals || {})[k] || {})); }); return keys.filter(function (k, i, a) { return a.indexOf(k) === i; }).sort(); }
  function dataYears() { var ys = A.serviceYears(state.cards); extraMonths().forEach(function (k) { var y = A.yearOfMonth(k); if (ys.indexOf(y) < 0) ys.push(y); }); return ys.sort(); }
  function fixPeriod() {
    var ys = dataYears();
    if (!ys.length) { state.year = null; state.period = { from: "", to: "" }; return; }
    if (!state.preset) state.preset = "6m";
    if (state.preset === "custom" && state.period.from && state.period.to) return;
    if (state.preset === "6m") {
      state.period = A.lastMonths(state.cards, 6); if (state.period.from) return;
      // só há documentos da pasta base (sem cartões): os mesmos 6 meses fechados, sem trocar a escolha do usuário
      var cm = A.closedMonth(), six = { from: A.addMonths(cm, -5), to: cm };
      if (!state.cards.length && extraMonths().some(function (k) { return k >= six.from && k <= six.to; })) { state.period = six; return; }
      state.preset = "year";
    }
    if (ys.indexOf(state.year) < 0) state.year = ys[ys.length - 1];
    state.preset = "year";
    state.period = A.periodOf(state.year);
  }
  function renderPeriod() {
    var ys = dataYears();
    var pill = function (attr, on, txt) { return '<button class="pill" ' + attr + ' aria-pressed="' + on + '">' + txt + "</button>"; };
    $("years").innerHTML = pill('data-preset="6m"', state.preset === "6m", "6 meses") +
      ys.map(function (y) { return pill('data-year="' + y + '"', state.preset === "year" && y === state.year, "Ano " + y + "<small>" + (y - 1) + "/" + y + "</small>"); }).join("") +
      pill('data-preset="custom"', state.preset === "custom", state.preset === "custom" && state.period.from ? "Outro<small>" + shortM(state.period.from) + "–" + shortM(state.period.to) + "</small>" : "Outro");
    $("years").hidden = !ys.length; $("range").hidden = !ys.length || state.preset !== "custom";
    $("topMini").textContent = ys.length ? (state.congregation || "Analisador") + " · " + periodLabel() : "Analisador de congregações";
    if (!ys.length) { $("periodInfo").textContent = "Adicione os cartões. O ano de serviço vem do cartão: “2026/2027” = ano 2027."; return; }
    var all = A.coveredMonths(state.cards).concat(extraMonths()).filter(function (k, i, a) { return a.indexOf(k) === i; });
    [state.period.from, state.period.to].forEach(function (k) { if (k && all.indexOf(k) < 0) all.push(k); });
    all.sort();
    var opts = function (sel) { return all.map(function (k) { return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + A.label(k) + "</option>"; }).join(""); };
    $("pFrom").innerHTML = opts(state.period.from); $("pTo").innerHTML = opts(state.period.to);
    var n = A.monthsBetween(state.period.from, state.period.to).length;
    var live = A.analyze(view, { from: state.period.from, to: state.period.to }).months.length;
    var yrs = A.periodYears(state.period.from, state.period.to).map(function (y) { return (y - 1) + "/" + y; });
    $("periodInfo").textContent = periodLabel() + " · " + n + (n === 1 ? " mês" : " meses") + " (" + live + " com relatório) · Usa cartões " + yrs.join(" e ") + ".";
  }

  // ---------- cartões ----------
  function sel(key, val, opts) {
    return '<select data-k="' + key + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
  }
  function cardWarnings(p) {
    var w = S.warnings(p).slice().concat(p.dateIssues || []);
    var inf = INFO[p.id]; if (inf && inf.inactive) w.push("Inativo — motivo: " + inf.reason); if (inf && inf.flagNote) w.push(inf.flagNote);
    else if (inf && inf.risk) w.push("Perigo de ficar inativo: " + inf.streak + " meses seguidos sem pregar");
    if (p.area === "rp" && A.statusOf(p) !== "Regular Pioneer" && !p.special) w.push("Não está marcado como pioneiro regular");
    if (p.area !== "rp" && A.statusOf(p) === "Regular Pioneer") w.push("Pioneiro regular: mova para “Pioneiros regulares”");
    if (p.area !== "rp" && A.outOfTotals(p)) w.push(ST[A.statusOf(p)] + ": mova para “Pioneiros regulares”");
    return w;
  }
  var ST = { "Regular Pioneer": "Pioneiro regular", "Baptized Publisher": "Publicador batizado", "Unbaptized Publisher": "Publicador não batizado", "Continuous Auxiliary Pioneer": "Pioneiro auxiliar contínuo", "Special Pioneer": "Pioneiro especial", "FieldMissionary": "Missionário em campo" };
  function periodClass(month) { return A.inPeriod(month, state.period) ? "inp" : "out"; }
  function periodMark(note) {
    if (!state.period.from || !state.period.to) return "";
    return '<p class="periodmark"><span>Período avaliado</span><b>' + esc(periodLabel()) + '</b>' + (note ? '<small>Meses fora dele continuam visíveis, só ficam mais suaves.</small>' : "") + "</p>";
  }
  function cardHtml(p) {
    var w = cardWarnings(p);
    var role = p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "";
    var rows = p.months.map(function (m, j) {
      return '<tr class="' + periodClass(m.month) + '" data-m="' + j + '"><td>' + (m.month ? A.label(m.month).replace(/ \d\d(\d\d)$/, " $1") : S.MONTHS[j].slice(0, 3)) + "</td>" +
        '<td><input type="checkbox" data-mk="participated"' + (m.participated ? " checked" : "") + ' aria-label="Participou"></td>' +
        '<td><input inputmode="numeric" data-mk="studies" value="' + esc(m.studies) + '" aria-label="Estudos"></td>' +
        '<td><input type="checkbox" data-mk="auxiliary"' + (m.auxiliary ? " checked" : "") + ' aria-label="Pioneiro auxiliar"></td>' +
        '<td><input inputmode="decimal" data-mk="hours" value="' + esc(m.hours) + '" aria-label="Horas"></td>' +
        '<td><input data-mk="comments" value="' + esc(m.comments) + '" aria-label="Observações"></td></tr>';
    }).join("");
    var move = '<label class="full">Mover para' + sel("area", p.area, homeAreas().map(function (a) { return [a.id, a.name]; })) + "</label>";
    return '<details class="card" data-id="' + p.id + '"><summary><div><strong>' + esc(A.fullName(p)) + "</strong>" +
      '<div class="sub">' + esc([A.cardYear(p) ? "Ano " + A.cardYear(p) : "Ano não lido", role, ST[A.statusOf(p)], A.outOfTotals(p) ? "Não entra nos totais" : ""].filter(Boolean).join(" · ")) + "</div></div>" +
      '<span class="badge ' + (w.length ? "warn" : "ok") + '">' + (w.length ? "⚠ " + w.length : "✓") + '</span></summary><div class="body">' +
      (w.length ? '<ul class="warns">' + w.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
      (p.area === "rp" && p.status !== "Regular Pioneer" ? '<button class="soft markrp" data-markrp>Marcar como pioneiro regular</button>' : "") +
      '<div class="grid">' + move +
      '<label>Primeiro nome<input data-k="firstname" value="' + esc(p.firstname) + '"></label>' +
      '<label>Sobrenome<input data-k="lastname" value="' + esc(p.lastname) + '"></label>' +
      '<label class="full">Nome do meio<input data-k="middlename" value="' + esc(p.middlename) + '"></label>' +
      '<label>Sexo' + sel("sex", p.sex, [["", "—"], ["Male", "Masculino"], ["Female", "Feminino"]]) + "</label>" +
      '<label>Designação' + sel("appt", p.appt, [["", "Nenhuma"], ["Elder", "Ancião"], ["MS", "Servo ministerial"]]) + "</label>" +
      '<label>Nascimento<input data-date="birth" inputmode="numeric" placeholder="dd/mm/aaaa" value="' + esc(A.dateBr(p.birth)) + '"></label>' +
      '<label>Batismo<input data-date="baptism" inputmode="numeric" placeholder="dd/mm/aaaa" value="' + esc(A.dateBr(p.baptism)) + '"></label>' +
      '<label class="full">Ano de serviço<input data-k="serviceYear" value="' + esc(p.serviceYear) + '" placeholder="Ex.: 2026/2027"></label>' +
      '<label class="full">Situação' + sel("status", A.statusOf(p), Object.keys(ST).map(function (k) { return [k, ST[k]]; })) + "</label>" +
      '</div>' + periodMark(true) + '<table class="months"><thead><tr><th>Mês</th><th>Part.</th><th>Est.</th><th>P.A.</th><th>Horas</th><th>Obs.</th></tr></thead><tbody>' + rows + "</tbody></table>" +
      '<div class="pendbar"' + (pend[p.id] ? "" : " hidden") + '><span>● Há mudanças não aplicadas</span><button class="primary" data-apply>✓ Aplicar mudanças</button></div>' +
      '<div class="cardtools"><button class="soft" data-replace>⟳ Trocar por PDF novo</button><button class="rm" data-rm>Remover este cartão</button></div></div></details>';
  }

  function areaHtml(id, g) {
    var list = cardsOf(id).slice().sort(function (a, b) { return A.fullName(a).localeCompare(A.fullName(b), "pt") || String(a.serviceYear).localeCompare(String(b.serviceYear)); });
    var open = !!openAreas[id];
    return '<div class="area" data-a="' + id + '">' + periodMark(false) + '<div class="areahead">' +
      (g ? '<input data-g="name" value="' + esc(g.name) + '" aria-label="Nome do grupo" placeholder="Nome do grupo">' +
        '<input data-g="overseer" value="' + esc(g.overseer) + '" aria-label="Superintendente do grupo" placeholder="Superintendente do grupo">' : "") +
      "</div>" +
      unmarkedHtml(id) + riskHtml(id) +
      (id === "in" ? '<p class="muted small">Quem está 6 meses seguidos ou mais sem pregar até o último mês do período analisado. Não conta nos grupos de campo. Volta ao grupo de origem ao recalcular, se voltar a pregar.</p>' : "") +
      '<div class="arow actionstrip">' + '<button class="soft" data-view aria-expanded="' + open + '"' + (list.length ? "" : " disabled") + ">" + (open ? "Ocultar cartões" : "Ver cartões") + "</button>" + (id === "in" ? "" : '<button class="soft" data-add>⬆ Importar S-21</button>') + doneHtml(id) + "</div>" +
      '<div class="cards"' + (open && list.length ? "" : " hidden") + ">" + (open ? (function () { var ps = A.people(list).sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); }); return moveBar(id, ps) + ps.map(personRow).join(""); })() : "") + "</div>" +
      (g && state.groups.length > 1 ? '<button class="rmgroup" data-delgroup hidden>Remover grupo</button>' : "") + "</div>";
  }

  function unmarkedHtml(id) {
    if (id !== "rp") return "";
    var n = state.cards.filter(function (p) { return p.area === "rp" && p.status !== "Regular Pioneer"; }).length;
    return n ? '<div class="donebar warnbar"><span>⚠ ' + n + (n === 1 ? " sem marcação de pioneiro" : " sem marcação de pioneiro") + '</span><button class="link" data-markall>Marcar todos</button></div>' : "";
  }
  // Listas de alerta recolhíveis; aberto/fechado fica salvo neste aparelho.
  var FOLD_KEY = "analisador.fold";
  function foldState() { try { return JSON.parse(localStorage.getItem(FOLD_KEY) || "{}") || {}; } catch (e) { return {}; } }
  // O toggle é assíncrono: ao redesenhar, vale a seção atual, não o evento ainda pendente.
  function foldOpen(box, key) {
    var d = box.querySelector("details[data-fold]");
    return d ? d.open : foldState()[key] === 1;
  }
  function foldBox(key, cls, title, body) {
    var closed = foldState()[key] === 0;
    return '<details class="' + cls + ' fold" data-fold="' + esc(key) + '"' + (closed ? "" : " open") + '><summary><strong>' + esc(title) + "</strong></summary>" + body + "</details>";
  }
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (!d || !d.isConnected || !d.getAttribute || !d.getAttribute("data-fold")) return;
    var s = foldState(); s[d.getAttribute("data-fold")] = d.open ? 1 : 0; try { localStorage.setItem(FOLD_KEY, JSON.stringify(s)); } catch (x) { /* sem espaço */ }
  }, true);
  function riskHtml(id) {
    if (id === "rp" || id === "in") return "";
    var seen = {}, list = [];
    state.cards.forEach(function (p) {
      var i = INFO[p.id]; if (!i || !i.risk || (id !== "all" && effArea(p) !== id)) return;
      var k = A.fullName(p).toLowerCase(); if (seen[k]) return; seen[k] = 1; list.push({ id: p.id, name: A.fullName(p), n: i.streak });
    });
    if (!list.length) return "";
    list.sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, "pt"); });
    return foldBox("risk:" + id, "risk", "⚠ Perigo de ficar inativo (" + list.length + ")", list.map(function (x) { return '<button class="item tap" data-person="' + esc(x.id) + '"><strong>' + esc(x.name) + "</strong><small>" + x.n + " meses seguidos sem pregar</small></button>"; }).join(""));
  }
  function prList(id) {
    return A.prCandidates(state.cards, INFO, state.prDecisions || {}).filter(function (x) { return id === "all" || x.area === id; });
  }
  function prHtml(id) {
    if (id === "rp" || id === "in") return "";
    var list = prList(id); if (!list.length) return "";
    return foldBox("prc:" + id, "risk prcand", "⚠ Possíveis pioneiros regulares (" + list.length + ")", list.map(function (x) {
      var ms = x.months.map(function (m) { return A.label(m).split(" ")[0].slice(0, 3).toLowerCase(); }).join(", ");
      return '<div class="pritem" data-prkey="' + esc(x.key) + '"><button class="item tap" data-person="' + esc(x.id) + '"><strong>' + esc(x.name) + "</strong><small>" + esc(areaName(x.area)) + " · " + x.months.length + (x.months.length === 1 ? " mês" : " meses") + " entre 35 h e 50 h (" + esc(ms) + ")</small></button>" +
        '<div class="practs"><button class="primary" data-pr="mark">Marcar como Pioneiro Regular</button><button class="soft" data-pr="pot">Tem potencial para PR</button><button class="link" data-pr="ign">Ignorar</button></div></div>';
    }).join(""));
  }
  // ---------- Potenciais designações ----------
  var desigTab = {};
  var DESIG_NAMES = { pr: "Pioneiros regulares", ms: "Servos ministeriais", el: "Anciãos" };
  function desigData() {
    var dd = state.desigDecisions || {};
    return A.designations(view, INFO, state.desigFilters, { pr: state.prDecisions || {}, ms: dd.ms || {}, el: dd.el || {} }, { from: state.period.from, to: state.period.to, studyRule: state.studyRule });
  }
  function activeFilters(t) {
    var f = (state.desigFilters || {})[t] || {}, n = 0;
    Object.keys(f).forEach(function (k) { if (k !== "other" && f[k] !== "" && f[k] !== false && f[k] != null) n++; });
    return n;
  }
  function desigLists(id) {
    var d = desigData(), mine = function (l) { return l.filter(function (x) { return id === "all" || x.area === id; }); };
    return { pr: mine(d.pr), ms: mine(d.ms), el: mine(d.el) };
  }
  function desigTile(id) {
    if (id === "rp" || id === "in" || !state.cards.length) return null;
    var lists = desigLists(id), total = lists.pr.length + lists.ms.length + lists.el.length;
    return { key: "potentials", label: "✦ Potenciais designações", value: String(total), hint: lists.pr.length + " pioneiros · " + lists.ms.length + " servos · " + lists.el.length + " anciãos", tap: true };
  }
  function openDesig(id) {
    var lists = desigLists(id);
    var t = desigTab[id] || (lists.pr.length ? "pr" : lists.ms.length ? "ms" : lists.el.length ? "el" : "pr");
    var pills = A.DESIG_TYPES.map(function (x) { return '<button class="pill" type="button" data-dtab="' + x.key + '" aria-pressed="' + (x.key === t) + '">' + x.label + " " + lists[x.key].length + "</button>"; }).join("");
    var nf = activeFilters(t), other = ((state.desigFilters || {})[t] || {}).other || "";
    var body = lists[t].map(function (x) {
      var sub = esc(areaName(x.area)) + " · " + esc(x.why) + (x.months ? " (" + esc(x.months.map(function (m) { return A.label(m).split(" ")[0].slice(0, 3).toLowerCase(); }).join(", ")) + ")" : "") + (x.flags.length ? ' · <span class="dflag">' + esc(x.flags.join(", ")) + "</span>" : "");
      var acts = t === "pr" ? '<button class="primary" type="button" data-pr="mark">Marcar como Pioneiro Regular</button><button class="soft" type="button" data-pr="pot">Tem potencial para PR</button><button class="link" type="button" data-pr="ign">Ignorar</button>'
        : '<button class="soft" type="button" data-d="pot">Tem potencial para ' + (t === "ms" ? "servo" : "ancião") + '</button><button class="link" type="button" data-d="ign">Ignorar</button>';
      return '<div class="pritem" ' + (t === "pr" ? 'data-prkey="' : 'data-dtype="' + t + '" data-dkey="') + esc(x.key) + '"><button class="item tap" type="button" data-person="' + esc(x.id) + '"><strong>' + esc(x.name) + "</strong><small>" + sub + "</small></button>" +
        '<div class="practs">' + acts + "</div></div>";
    }).join("");
    $("sheetTitle").textContent = "✦ Potenciais designações · " + (id === "all" ? "Geral" : areaName(id));
    $("sheetBody").innerHTML = '<div class="desigsheet" data-da="' + esc(id) + '">' +
      '<div class="pillrow dpills" role="group" aria-label="Tipo de designação">' + pills + "</div>" +
      '<button class="dfilter" type="button" data-dfilter="' + t + '"><span>Filtros · ' + esc(DESIG_NAMES[t]) + "</span><span>" + (nf ? nf + (nf === 1 ? " ativo" : " ativos") : "nenhum") + " ›</span></button>" +
      (other ? '<p class="muted small dother">Outro: ' + esc(other) + "</p>" : "") +
      (body || '<p class="muted small">Ninguém encontrado com essas regras.</p>') + decidedHtml(t, id) + (id === "all" ? recsHtml() : "") + "</div>";
  }
  function desigDecide(type, key, act) {
    var d = desigData(), x = d[type].filter(function (c) { return c.key === key; })[0]; if (!x) return;
    state.desigDecisions = state.desigDecisions || { ms: {}, el: {} };
    (state.desigDecisions[type] = state.desigDecisions[type] || {})[key] = act;
    var meta = decMeta()[type + ":" + key] = { name: x.name, area: x.area }; lastNote = null;
    if (act === "pot") { addNote(x.area, x.name + " — tem potencial para " + (type === "ms" ? "servo ministerial" : "ancião") + " (" + x.why + ")"); say("Anotação registrada nas observações de " + areaName(x.area) + "."); }
    meta.note = lastNote; touch(); render();
  }
  function openFilters(t) {
    var f = Object.assign({}, A.desigDefaults()[t], (state.desigFilters || {})[t] || {});
    var fixed = { pr: ["Mês com 35 h a 50 h", "Não é pioneiro regular", "Não está inativo"], ms: ["Batizado", "18 anos ou mais", "Masculino", "Não é ancião nem servo"], el: ["É servo ministerial", "Masculino", "Não é ancião"] }[t];
    var num = function (k, ph) { return '<input type="number" inputmode="numeric" min="0" max="120" data-f="' + k + '" value="' + esc(f[k]) + '" placeholder="' + ph + '">'; };
    var row = function (lbl, inner) { return '<div class="frow"><span>' + lbl + '</span><div class="fval">' + inner + "</div></div>"; };
    var tog = function (k, lbl) { return '<label class="frow ftog"><span>' + lbl + '</span><input type="checkbox" data-f="' + k + '"' + (f[k] ? " checked" : "") + "></label>"; };
    var html = '<p class="flab">Regras fixas (sempre)</p><div class="fgroup">' + fixed.map(function (x) { return '<div class="frow"><span>✓ ' + esc(x) + "</span></div>"; }).join("") + "</div>" +
      '<p class="flab">Regras adicionais</p><div class="fgroup">' + row("Idade", num("ageMin", "mín") + "<i>a</i>" + num("ageMax", "máx")) +
      (t === "pr" ? row("Anos de batismo", num("bapMin", "mín") + "<i>a</i>" + num("bapMax", "máx")) + tog("aux", "Serviu como P.A. no período") : "") +
      (t === "ms" ? row("Serviu como P.A.", ["", "6", "12"].map(function (v) { return '<button class="pill" data-faux="' + v + '" aria-pressed="' + (String(f.aux || "") === v) + '">' + (v ? v + " m" : "—") + "</button>"; }).join("")) : "") +
      (t === "el" ? tog("aux", "Serviu como P.A. nos últimos 12 meses") : "") +
      tog("studies", "Dirige estudos bíblicos") + "</div>" +
      '<label class="flab" for="fOther">Outro (anotação, não filtra)</label><input id="fOther" class="fother" data-f="other" value="' + esc(f.other) + '" placeholder="Ex.: conferir disponibilidade">' +
      '<p class="muted small">Quem não tem data de nascimento ou batismo não é excluído: aparece com “sem data” para você conferir. “Dirige estudos” usa a regra escolhida no Resumo.</p>' +
      '<div class="factions"><button class="soft" data-fclear>Limpar</button><button class="primary" data-fapply>Aplicar</button></div>';
    $("sheetTitle").textContent = "Filtros · " + DESIG_NAMES[t];
    $("sheetBody").innerHTML = '<div class="filters" data-ftype="' + t + '"><button class="back" type="button" data-fback>‹ Voltar para Potenciais</button>' + html + "</div>";
    lastList = null; showSheet();
  }
  $("sheetBody").addEventListener("click", function (e) {
    var ds = e.target.closest(".desigsheet");
    if (ds) {
      var id = ds.dataset.da, el = e.target;
      var dt = el.closest("[data-dtab]"); if (dt) { desigTab[id] = dt.dataset.dtab; openDesig(id); return; }
      var dfl = el.closest("[data-dfilter]"); if (dfl) { openFilters(dfl.dataset.dfilter); return; }
      var db = el.closest("[data-d]"); if (db) { var it = db.closest("[data-dkey]"); desigDecide(it.dataset.dtype, it.dataset.dkey, db.dataset.d); openDesig(id); return; }
      var prb = el.closest("[data-pr]"); if (prb) { prDecide(prb.closest("[data-prkey]").dataset.prkey, prb.dataset.pr); openDesig(id); return; }
      var ub = el.closest("[data-undo]"); if (ub) { var ur = ub.closest("[data-undot]"); undoDecision(ur.dataset.undot, ur.dataset.undok); openDesig(id); return; }
      var rr = el.closest("[data-recrm]"); if (rr) { delete state.recs[rr.dataset.recrm]; say("Retirado da Pauta."); touch(); render(); openDesig(id); return; }
      return;
    }
    var box = e.target.closest(".filters"); if (!box) return;
    if (e.target.closest("[data-fback]")) { openList("potentials"); return; }
    var t = box.dataset.ftype, ax = e.target.closest("[data-faux]");
    if (ax) { box.querySelectorAll("[data-faux]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === ax)); }); return; }
    if (e.target.closest("[data-fclear]")) { state.desigFilters = state.desigFilters || A.desigDefaults(); state.desigFilters[t] = A.desigDefaults()[t]; touch(); render(); openList("potentials"); return; }
    if (e.target.closest("[data-fapply]")) {
      var f = A.desigDefaults()[t];
      box.querySelectorAll("[data-f]").forEach(function (el) { f[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value.trim(); });
      var on = box.querySelector('[data-faux][aria-pressed="true"]'); if (on) f.aux = on.dataset.faux;
      state.desigFilters = state.desigFilters || A.desigDefaults(); state.desigFilters[t] = f;
      touch(); render(); openList("potentials");
    }
  });
  function addNote(target, line) { lastNote = { target: target, line: line };
    function join(t) { t = (t || "").replace(/\s+$/, ""); return t ? t + "\n" + line : line; }
    if (target === "rp") state.pioneersNote = join(state.pioneersNote);
    else { var g = state.groups.filter(function (x) { return x.id === target; })[0]; if (g) g.note = join(g.note); else state.notes = join(state.notes); }
  }
  var lastNote = null;
  function decMeta() { return (state.decMeta = state.decMeta || {}); }
  function removeNote(n) {
    if (!n) return;
    function cut(t) { var ls = String(t || "").split("\n"), i = ls.lastIndexOf(n.line); if (i >= 0) ls.splice(i, 1); return ls.join("\n"); }
    if (n.target === "rp") state.pioneersNote = cut(state.pioneersNote);
    else { var g = state.groups.filter(function (x) { return x.id === n.target; })[0]; if (g) g.note = cut(g.note); else state.notes = cut(state.notes); }
  }
  var ACT_LABEL = { mark: "Marcado como PR", pot: "Tem potencial", ign: "Ignorado" };
  function undoDecision(type, key) {
    var mk = type + ":" + key, m = decMeta()[mk] || {};
    if (type === "pr") { if (state.prDecisions) delete state.prDecisions[key]; }
    else if (state.desigDecisions && state.desigDecisions[type]) delete state.desigDecisions[type][key];
    removeNote(m.note);
    (m.prev || []).forEach(function (pv) { state.cards.forEach(function (p) { if (p.id === pv.id) { p.status = pv.status; p.area = pv.area; } }); });
    delete decMeta()[mk];
    say("Decisão desfeita."); recalc(); touch(); render();
  }
  function decidedHtml(type, id) {
    var src = type === "pr" ? state.prDecisions || {} : (state.desigDecisions || {})[type] || {};
    var rows = Object.keys(src).filter(function (k) { var m = decMeta()[type + ":" + k]; return id === "all" || !m || !m.area || m.area === id; }).map(function (k) {
      var m = decMeta()[type + ":" + k] || {};
      return '<div class="decrow" data-undot="' + type + '" data-undok="' + esc(k) + '"><span><strong>' + esc(m.name || k) + "</strong><small>" + esc(ACT_LABEL[src[k]] || src[k]) + '</small></span><button class="soft" data-undo>Desfazer</button></div>';
    });
    if (!rows.length) return "";
    return '<details class="decided"><summary>Já decididos (' + rows.length + ")</summary>" + rows.join("") + "</details>";
  }
  function recsHtml() {
    var ks = Object.keys(state.recs || {}).filter(function (k) { return state.recs[k] && state.recs[k].purpose; }); if (!ks.length) return "";
    return '<details class="decided"><summary>Recomendados para a Pauta (' + ks.length + ")</summary>" + ks.map(function (k) { var r = state.recs[k];
      return '<div class="decrow"><span><strong>' + esc(r.name || k) + "</strong><small>" + (r.purpose === "elder" ? "Ancião" : "Servo") + '</small></span><button class="soft" data-recrm="' + esc(k) + '">Remover</button></div>'; }).join("") + "</details>";
  }
  function prDecide(key, act) {
    var x = A.prCandidates(state.cards, INFO, {}).filter(function (c) { return c.key === key; })[0]; if (!x) return;
    var why = " (" + x.months.length + (x.months.length === 1 ? " mês" : " meses") + " entre 35 h e 50 h)";
    state.prDecisions = state.prDecisions || {}; state.prDecisions[key] = act;
    var meta = decMeta()["pr:" + key] = { name: x.name, area: x.area, prev: [] }; lastNote = null;
    if (act === "mark") {
      state.cards.forEach(function (p) { if (A.fullName(p).toLowerCase() === key) meta.prev.push({ id: p.id, status: p.status, area: p.area }); });
      state.cards.forEach(function (p) { if (A.fullName(p).toLowerCase() === key) { p.status = "Regular Pioneer"; p.area = "rp"; } });
      addNote("rp", x.name + " — ajustado(a) como Pioneiro Regular" + why);
      say(x.name + " agora está em Pioneiros regulares. Anotação registrada.");
    } else if (act === "pot") {
      addNote(x.area, x.name + " — tem potencial para pioneiro regular" + why);
      say("Anotação registrada nas observações de " + areaName(x.area) + ".");
    }
    meta.note = lastNote;
    fixPeriod(); recalc(); touch(); render();
  }
  /** Geral: todas as pessoas, separadas por grupo, Pioneiros regulares e Inativos. */
  function allHtml() {
    if (!state.cards.length) return "";
    var open = !!openAreas.all;
    var body = open ? areas().map(function (a) {
      var list = cardsOf(a.id); if (!list.length) return "";
      var ppl = A.people(list).sort(function (x, y) { return x.name.localeCompare(y.name, "pt"); });
      return '<p class="divider">' + esc(a.name) + " (" + ppl.length + ")</p>" + ppl.map(personHtml).join("");
    }).join("") : "";
    return '<div class="area" data-a="all">' + riskHtml("all") + '<div class="arow"><button class="soft" data-view aria-expanded="' + open + '">' + (open ? "Ocultar cartões" : "Ver cartões") + "</button></div>" +
      '<div class="cards"' + (open ? "" : " hidden") + ">" + body + "</div></div>";
  }

  // Uma pessoa = um item; os cartões de anos diferentes viram pílulas dentro dele.
  var picked = {}, editCards = {};
  function personCards(h) {
    var c = state.cards.filter(function (p) { return p === h.main || Object.keys(h.months).some(function (k) { return h.months[k].p === p; }); });
    return c.filter(function (p, i) { return c.indexOf(p) === i; });
  }
  function personRow(h) {
    var key = h.main.id, cards = personCards(h).sort(function (a, b) { return (A.cardYear(a) || 0) - (A.cardYear(b) || 0); });
    var p = h.main, role = p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "";
    var warn = cards.reduce(function (n, q) { return n + cardWarnings(q).length; }, 0);
    var editing = cards.some(function (q) { return editCards[q.id]; });
    return '<div class="prow' + (picked[key] ? " on" : "") + '"><label class="pick"><input type="checkbox" data-pick="' + esc(key) + '"' + (picked[key] ? " checked" : "") + ' aria-label="Selecionar ' + esc(h.name) + '"></label>' +
      '<button class="item tap" data-person="' + esc(key) + '"><strong>' + esc(h.name) + (a2Ids()[key] ? ' <span class="a2tag">Petição A-2</span>' : "") + "</strong><small>" + esc(["Ano " + cards.map(function (q) { return A.cardYear(q) || "?"; }).join(" · "), role, ST[A.statusOf(cards[cards.length - 1] || p)]].filter(Boolean).join(" · ")) + "</small></button>" +
      '<span class="badge ' + (warn ? "warn" : "ok") + '">' + (warn ? "⚠ " + warn : "✓") + "</span></div>" +
      (editing ? '<div class="pedit">' + personHtml(h) + '<button class="soft" data-endedit="' + esc(key) + '">✓ Fechar edição</button></div>' : "");
  }
  function moveBar(id, people) {
    var n = people.filter(function (h) { return picked[h.main.id]; }).length, all = people.length && n === people.length;
    return '<div class="movebar"><label class="pick"><input type="checkbox" data-pickall' + (all ? " checked" : "") + '> Todos</label>' +
      '<span class="muted small">' + (n ? n + (n === 1 ? " selecionada" : " selecionadas") : "Marque para mover") + "</span>" +
      '<label class="moveto">Mover para<select data-moveto>' + homeAreas().filter(function (a) { return a.id !== id; }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + "</option>"; }).join("") + "</select></label>" +
      '<button class="primary" data-movego' + (n ? "" : " disabled") + ">Mover</button></div>";
  }
  function personHtml(h) {
    var key = h.main.id, list = state.cards;
    var cards = list.filter(function (p) { return p === h.main || Object.keys(h.months).some(function (k) { return h.months[k].p === p; }); });
    cards = cards.filter(function (p, i) { return cards.indexOf(p) === i; }).sort(function (a, b) { return (A.cardYear(a) || 0) - (A.cardYear(b) || 0); });
    if (cards.length < 2) return cardHtml(cards[0] || h.main);
    var both = !openYear[key] || openYear[key] === "both";
    var c = both ? null : cards.filter(function (p) { return p.id === openYear[key]; })[0];
    if (!both && !c) both = true;
    var warn = cards.reduce(function (n, p) { return n + cardWarnings(p).length; }, 0);
    var inner = function (p) { return '<div class="pcard"><p class="pyear">Cartão Ano ' + (A.cardYear(p) || "?") + "</p>" + cardHtml(p).replace('<details class="card"', '<details class="card inner" open') + "</div>"; };
    return '<details class="card pgroup" data-pk="' + esc(key) + '"' + (openPeople[key] ? " open" : "") + '><summary><div><strong>' + esc(h.name) + '</strong><div class="sub">' + esc(cards.map(function (p) { return A.cardYear(p) || "?"; }).join(" · ")) + "</div></div>" +
      '<span class="badge ' + (warn ? "warn" : "ok") + '">' + (warn ? "⚠ " + warn : "✓") + '</span></summary><div class="body">' +
      '<div class="pillrow">' + cards.map(function (p) { return '<button class="pill" data-cyear="' + esc(p.id) + '" aria-pressed="' + (p === c) + '">Ano ' + (A.cardYear(p) || "?") + "</button>"; }).join("") +
      '<button class="pill" data-cyear="both" aria-pressed="' + both + '">Ambos</button></div>' +
      '<div class="pboth">' + (both ? cards : [c]).map(inner).join("") + "</div></div></details>";
  }

  function doneHtml(id) {
    var d = state.done[id];
    if (id === "in") return "";
    if (d) return '<div class="donebar"><span>✓ Analisado em ' + esc(d.slice(8, 10) + "/" + d.slice(5, 7)) + '</span><button class="link" data-reopen>Reabrir</button></div>';
    return '<button class="primary finish" data-finish>✓ Encerrar análise ' + (id === "rp" ? "dos pioneiros" : "do grupo") + "</button>";
  }

  // ---------- totais mensais ----------
  function renderTotals() {
    var box = $("totalsBox");
    if (!state.cards.length || state.active === "in" || state.active === "docs") { box.hidden = true; return; }
    var t = A.monthlyTotals(view, { from: state.period.from, to: state.period.to, area: state.active });
    box.hidden = !t.months.length; if (!t.months.length) return;
    var secs = A.totalsSecs(state.active);
    var head = '<tr class="inp"><th></th>' + t.months.map(function (k) { return "<th>" + A.label(k).replace(/ \d\d(\d\d)$/, " $1") + "</th>"; }).join("") + "<th>Total</th></tr>";
    var body = secs.map(function (s) {
      return '<tr class="sec inp"><th colspan="' + (t.months.length + 2) + '">' + esc(s.label) + "</th></tr>" + s.rows.map(function (r) {
        var vals = t.months.map(function (k) { return t.rows[k][r[0]]; });
        var tot = String(A.totalOf(t, r[0]));
        return '<tr class="inp"><th>' + esc(r[1]) + "</th>" + vals.map(function (v) { return "<td>" + (Math.round(v * 10) / 10) + "</td>"; }).join("") + "<td><b>" + tot + "</b></td></tr>";
      }).join("");
    }).join("");
    $("totalsTable").innerHTML = "<thead>" + head + "</thead><tbody>" + body + "</tbody>";
    $("totalsNote").textContent = "Período avaliado: " + periodLabel() + ". " + A.totalsNote(t);
    $("totalsTitle").textContent = "Totais mensais — " + (state.active === "all" ? "Geral" : areaName(state.active));
  }

  // ---------- S-88 e conferência dos S-21 de totais (só no Geral) ----------
  function shortM(k) { return A.label(k).split(" ")[0].toLowerCase() + " " + k.slice(2, 4); }
  function dash(v) { return v == null ? "—" : String(v).replace(".", ","); }
  function hasS1() { return Object.keys(state.s1 || {}).length > 0; }
  function noData() { return !state.cards.length && !hasTotals() && !hasS1() && !a2Has() && !state.s303 && !Object.keys(state.s88 || {}).length; }
  function hasTotals() { var t = state.totals || {}; return ["pub", "aux", "rp"].some(function (k) { return t[k] && Object.keys(t[k]).length; }); }

  // ---------- pioneiros regulares: meta anual ----------
  function rpYear() { return state.preset === "year" && state.year ? state.year : A.yearOfMonth(state.period.to); }
  function hrs(n) { return (Math.round(n * 10) / 10).toString().replace(".", ",") + " h"; }
  function rpRows(r) {
    return r.list.map(function (x) {
      var cls = x.consideration ? "" : x.diff < 0 ? "warn" : "ok", sign = x.consideration ? "Consideração especial" : x.diff < 0 ? "⚠ −" + hrs(-x.diff) : "✓ +" + hrs(x.diff);
      return '<div class="item tap goal" role="button" tabindex="0" data-person="' + esc(x.id) + '"><div class="gtop"><strong>' + esc(x.name) + (x.late ? ' <small>(iniciou em ' + esc(A.label(x.start)) + ")</small>" : "") + '</strong><span class="badge ' + cls + '">' + sign + "</span></div>" +
        "<p>Feitas " + hrs(x.done) + (x.credit ? " (inclui " + hrs(x.credit) + " de crédito)" : "") + " · Meta até agora " + hrs(x.goalNow) + (x.late ? " · Meta do ano " + hrs(x.goalYear) + " (" + (x.goalYear / 50) + " meses × 50)" : "") + "</p>" +
        "<p>Média " + hrs(x.avg) + "/mês" + (x.left ? " · precisa " + hrs(x.need) + "/mês até agosto" : "") + "</p>" +
        (((!x.consideration && x.shortYear) || x.prevMissing) ? '<details class="lowm shortd" onclick="event.stopPropagation()"><summary><b>⚠ (Ano anterior faltou: ' + hrs(!x.consideration && x.shortYear ? x.missing : x.prevMissing) + ")</b></summary>" + (!x.consideration && x.shortYear ? x.low : x.prevLow).map(function (l) { return "<p><b>" + esc(A.label(l.month)) + "</b> " + (l.hours == null ? "sem horas" : hrs(l.hours)) + "</p>"; }).join("") + "</details>" : "") +
        (x.low && x.low.length && !x.shortYear ? '<div class="lowm"><small>Abaixo de 50 h:</small>' + x.low.map(function (l) { return "<p><b>" + esc(A.label(l.month)) + "</b> " + (l.hours == null ? "sem horas" : hrs(l.hours)) + (l.comments ? " · “" + esc(l.comments) + "”" : "") + "</p>"; }).join("") + "</div>" : "") + "</div>";
    }).join("");
  }
  /** Meta anual dos pioneiros, com o início informado pelo JW Hub quando houver: a mesma conta vale na tela, no PDF e na Pauta. */
  function pioneerGoals(y) { return A.pioneerYear(view, y, null, false, A.rpStarts(view, state.jwhub)); }
  function renderGoals() {
    var box = $("rpBox");
    var y = rpYear();
    if (state.active !== "rp" || !y) { box.hidden = true; return; }
    var r = pioneerGoals(y);
    r.list = r.list.filter(function (x) { return x.area === "rp"; });
    box.hidden = false;
    $("rpHead").textContent = "Ano de serviço " + y + " (set/" + (y - 1) + " a ago/" + y + ")" + (r.upTo ? " · até " + A.label(r.upTo) + ": meta " + hrs(50 * A.monthsBetween((y - 1) + "-09", r.upTo).length) : "");
    var low = r.list.filter(function (x) { return !x.consideration && x.diff < 0; }).length;
    var short = r.list.filter(function (x) { return (!x.consideration && x.shortYear) || x.prevMissing; }).length;
    $("rpLow").textContent = (low ? low + " ⚠" : "") + (short ? (low ? " · " : "") + "⚠ " + short + " não completaram as 600 h" : "");
    $("rpList").innerHTML = r.list.length ? rpRows(r) : '<p class="muted">Nenhum pioneiro regular com cartão deste ano.</p>';
  }

  // ---------- resumo ----------
  var IN_TILES = [{ key: "inBap", label: "Inativos Batizados", list: true }, { key: "inUnbap", label: "Inativos Não Batizados", list: true }];
  function tilesFor(scope) { var a = scope || state.active; return a === "rp" ? A.RP_TILES : a === "in" ? IN_TILES : A.TILES; }
  function inactiveAnalysis() {
    var seen = {}, lists = { inBap: [], inUnbap: [] };
    state.cards.forEach(function (p) {
      var i = INFO[p.id]; if (!i || !i.inactive) return;
      var k = A.fullName(p).toLowerCase(); if (seen[k]) return; seen[k] = 1;
      var unb = p.status === "Unbaptized Publisher" && !p.baptism;
      (unb ? lists.inUnbap : lists.inBap).push({ id: p.id, name: A.fullName(p), area: p.area, detail: i.reason });
    });
    Object.keys(lists).forEach(function (k) { lists[k].sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); }); });
    return { counts: { inBap: lists.inBap.length, inUnbap: lists.inUnbap.length }, lists: lists };
  }
  function analysis(scope) {
    if (scope === "in") return inactiveAnalysis();
    if ((scope || "all") === "rp") return A.analyzeRp(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule, starts: A.rpStarts(view, state.jwhub) }, rpYear());
    return A.analyze(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule, area: scope || "all" });
  }
  /** Modelo único dos cartões do resumo: a tela e o arquivo da Pauta leem a mesma montagem. */
  function summaryModel(scope) {
    var r = analysis(scope), tiles = tilesFor(scope), byKey = {}, cnt = {}, hints = {}, lists = Object.assign({}, r.lists || {});
    var nr = A.newRpInPeriod(view, state.jwhub, { from: state.period.from, to: state.period.to });
    if (scope === "rp" && nr.has) {
      tiles = tiles.slice();
      var idx = tiles.findIndex(function (t) { return t.key === "studies"; });
      var newTile = { key: "newRp", label: "Novos no período", hint: periodLabel() ? "início entre " + periodLabel() : "", list: true };
      tiles.splice(idx >= 0 ? idx + 1 : tiles.length, 0, newTile);
      r = Object.assign({}, r, { counts: Object.assign({}, r.counts, { newRp: nr.count }), lists: Object.assign({}, r.lists, { newRp: nr.list }) });
      lists.newRp = nr.list;
    }
    tiles.forEach(function (t) { byKey[t.key] = t; cnt[t.key] = r.counts[t.key]; hints[t.key] = t.hint; });
    if (byKey.aux) hints.aux = A.apptSub(lists.apptAux || []);
    if (byKey.studies) { var ns = A.apptSub(lists.apptNoStudies || []); hints.studies = ns ? "Sem estudos: " + ns : ""; }
    if (byKey.irregular && r.overdue) hints.irregular = r.overdue.label;
    if (scope !== "in") {
      if (scope === "all") { var rs = rpSum(); byKey.rpAll = { key: "rpAll", label: "Pioneiros regulares", list: true }; cnt.rpAll = rs.count; hints.rpAll = [rs.sub, nr.has && nr.count ? nr.count + (nr.count === 1 ? " novo no período" : " novos no período") : ""].filter(Boolean).join(" · "); lists.rpAll = rs.list; }
      if (scope !== "rp") { byKey.inactive = { key: "inactive", label: "Inativos", list: true }; cnt.inactive = inactiveList(scope).length; lists.inactive = inactiveList(scope); }
    }
    return { r: r, tiles: tiles, byKey: byKey, cnt: cnt, hints: hints, lists: lists };
  }
  function summaryTile(m, key) {
    var t = m.byKey[key];
    return { key: key, label: t.label, value: String(m.cnt[key] == null ? 0 : m.cnt[key]), hint: m.hints[key] || "", tap: !!t.list, list: m.lists[key] || [] };
  }
  function summaryEntries(scope, forPauta) {
    var m = summaryModel(scope), used = { apptAux: 1, apptNoStudies: 1, rpAll: 1, inactive: 1 }, entries = [];
    DUO.forEach(function (d) {
      if (forPauta && scope === "rp" && d.indexOf("irregular") >= 0) { used[d[0]] = used[d[1]] = 1; return; }
      if (!m.byKey[d[0]] || !m.byKey[d[1]]) return;
      used[d[0]] = used[d[1]] = 1; entries.push({ duo: [summaryTile(m, d[0]), summaryTile(m, d[1])] });
    });
    m.tiles.forEach(function (t) { if (!used[t.key]) entries.push({ tile: summaryTile(m, t.key) }); });
    return { entries: entries, model: m };
  }
  function a2Tile(scope) {
    var a = a2Has() ? a2Sum(scope) : null, miss = a ? a.unmatched.length : 0;
    return { key: "a2", label: "Petição A-2", value: a ? String(a.count) : "—", hint: a ? [a.sub, miss ? miss + " sem cartão" : ""].filter(Boolean).join(" · ") : "Importe a lista do JW Hub", tap: true, list: a ? a.list : [] };
  }

  function renderSummary() {
    $("summaryBox").hidden = (!state.cards.length && !a2Has()) || state.active === "docs";
    var n = A.people(cardsOf(state.active)).length;
    $("sumTitle").textContent = "Resumo — " + (state.active === "all" ? "Geral (toda a congregação)" : areaName(state.active) + " · " + n + (n === 1 ? " pessoa" : " pessoas"));
    var oldRemove = $("summaryBox").querySelector("[data-removegroup]"); if (oldRemove) oldRemove.remove();
    if ($("area").querySelector("[data-delgroup]")) { var rm = document.createElement("button"); rm.type = "button"; rm.className = "link"; rm.dataset.removegroup = "1"; rm.textContent = "Remover grupo"; $("areaPdf").before(rm); }
    $("rule").innerHTML = A.STUDY_RULES.map(function (r) { return '<option value="' + r.key + '"' + (state.studyRule === r.key ? " selected" : "") + ">" + esc(r.label) + "</option>"; }).join("");
    $("rule").closest("label").hidden = state.active === "in";
    var ab = $("areaPdf"); ab.hidden = state.active === "in";
    ab.textContent = state.active === "all" ? "📄 PDF dos grupos" : state.active === "rp" ? "📄 PDF dos pioneiros" : "📄 PDF deste grupo";
    if (!state.cards.length && !a2Has()) return;
    var sm = summaryEntries(state.active, false), out = [];
    var inner = function (t) { return "<b>" + t.value + "</b><span>" + esc(t.label) + "</span>" + (t.hint ? "<small>" + esc(t.hint) + "</small>" : ""); };
    var aria = function (t) { return ' data-tile="' + t.key + '" aria-label="' + esc(t.label + ": " + t.value + ". Ver lista") + '">' + inner(t); };
    var one = function (t) { return t.tap ? '<button class="tile"' + aria(t) + "</button>" : '<div class="tile">' + inner(t) + "</div>"; };
    var half = function (t) { return '<button class="half" type="button"' + aria(t) + "</button>"; };
    sm.entries.forEach(function (e) {
      if (e.duo) out.push('<div class="tile duo">' + half(e.duo[0]) + half(e.duo[1]) + "</div>");
      else out.push(one(e.tile));
    });
    if (state.active !== "in") {
      var smart = desigTile(state.active); if (smart) out.push(one(smart));
      out.push(one(a2Tile(state.active)));
      var jt = state.active === "all" ? Jwhub.tile() : null; if (jt) out.push(one(jt));
    }
    $("tiles").innerHTML = out.join("");
  }
  // ---------- Petição A-2 e pioneiros regulares no resumo (só leitura: nenhum cálculo muda) ----------
  var DUO = [["elder", "ms"], ["bap", "unbap"], ["newBap", "newUnbap"], ["aux", "rpAll"], ["irregular", "inactive"], ["elderRp", "msRp"]], a2Cache = null;
  /** Inativos de uma área (no Geral, todos; num grupo, os que pertenciam a ele). Lê a regra de inativos que já existe. */
  function inactiveList(scope) {
    var l = inactiveAnalysis().lists, all = l.inBap.concat(l.inUnbap).sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    return scope === "all" ? all : all.filter(function (i) { return i.area === scope; });
  }
  // Filtros das listas inteligentes (só o que se vê; valem enquanto a lista está aberta).
  var listFilter = { elder: false, ms: false, noStudies: false, overdue: false };
  function lfPill(k, label, on) { return '<button class="pill" type="button" data-lf="' + k + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>"; }
  function a2Has() { return !!(state.a2 && Array.isArray(state.a2.list) && state.a2.list.length); }
  function a2Sum(scope) { return A.a2Summary(view, state.a2, scope || "all"); }
  function a2Ids() { if (!a2Cache) a2Cache = a2Has() ? a2Sum("all").ids : {}; return a2Cache; }
  function rpSum() { return A.rpSummary(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule }); }
  function scopeName() { return state.active === "all" ? "Geral" : areaName(state.active); }
  function listRow(i) { return '<button class="item tap" data-person="' + esc(i.id) + '"><strong>' + esc(i.name) + "</strong><small>" + esc(areaName(i.area)) + "</small><p>" + esc(i.detail) + "</p></button>"; }
  function openA2() {
    $("sheetTitle").textContent = "Petição A-2 · " + scopeName() + (state.a2 && state.a2.date ? " · lista de " + state.a2.date : "");
    if (!a2Has()) { $("sheetBody").innerHTML = '<p class="muted">Nenhuma lista importada ainda.</p><p class="muted small">No JW Hub, abra “Registros de pessoa”, filtre por “Petição para Fazer Mais no Serviço” e guarde em PDF. Depois traga esse PDF por “Importar S-21” (ou o arquivo da extensão Visita SC por “Arquivo .json ou .xml”): o Analisador liga cada nome ao cartão S-21 da pessoa, sem mudar relatórios nem números.</p>'; return; }
    var a = a2Sum(state.active), geral = state.active === "all";
    var free = geral && a.unmatched.length ? A.people(view).filter(function (h) { return !a.ids[h.main.id]; }).map(function (h) { return { k: A.reviewKey(h), name: h.name, area: areaName(h.area) }; }).sort(function (x, y) { return x.name.localeCompare(y.name, "pt"); }) : [];
    var opts = free.map(function (f) { return '<option value="' + esc(f.k) + '">' + esc(f.name + (f.area ? " · " + f.area : "")) + "</option>"; }).join("");
    $("sheetBody").innerHTML = '<p class="muted small">' + esc(a.count + (geral ? " de " + a.total + " nomes da lista ligados a cartões" : a.count === 1 ? " pessoa deste grupo na lista" : " pessoas deste grupo na lista") + (a.sub ? " · " + a.sub : "")) + "</p>" +
      (a.list.length ? a.list.map(function (i) {
        // Designações vindas do JW Hub que diferem do cartão: só alerta; "Marcar/Desmarcar" pede confirmação.
        var df = i.diffs || [], fx = df.filter(function (d) { return d.fix; })[0], btn = (fx ? Jwhub.markBtn(fx.fix.kind, fx.fix.on, i.id) : "") + (i.how === "exact" ? "" : '<button class="back" type="button" data-a2un="' + esc(A.a2Key(i.entry)) + '">Desvincular</button>');
        var r = listRow(df.length ? Object.assign({}, i, { detail: i.detail + " · ⚠ " + df.map(function (d) { return d.text; }).join(" · ") }) : i);
        return btn ? '<div class="a2row">' + r + btn + "</div>" : r;
      }).join("") : '<p class="muted">Ninguém ' + (geral ? "vinculado ainda." : "deste grupo na lista.") + "</p>") +
      (a.unmatched.length ? '<p class="sectlabel">SEM CARTÃO VINCULADO (' + a.unmatched.length + ")</p>" + a.unmatched.map(function (u) {
        return '<div class="item"><strong>' + esc(u.entry.name) + "</strong><small>" + esc([u.why, u.entry.role].filter(Boolean).join(" · ")) + '</small><label class="a2link">Vincular a<select data-a2link="' + esc(A.a2Key(u.entry.name)) + '"><option value="">Escolher pessoa…</option>' + opts + "</select></label></div>";
      }).join("") : "") +
      (geral ? '<div class="sheetbtns"><button class="ghost" type="button" data-a2clear>Remover lista da Petição A-2</button></div>' : "");
  }
  function a2Changed() { a2Cache = null; touch(); render(); openA2(); }
  $("sheetBody").addEventListener("change", function (e) {
    var sel = e.target.closest && e.target.closest("[data-a2link]"); if (!sel || !sel.value) return;
    state.a2 = A.a2Clean(state.a2); state.a2.links[sel.dataset.a2link] = sel.value; a2Changed();
  });
  $("sheetBody").addEventListener("click", function (e) {
    var un = e.target.closest("[data-a2un]");
    if (un) { state.a2 = A.a2Clean(state.a2); state.a2.links[un.dataset.a2un] = ""; a2Changed(); return; }
    var lf = e.target.closest("[data-lf]");
    if (lf && lastList) { var k = lf.dataset.lf; if (k === "all") listFilter.elder = listFilter.ms = false; else listFilter[k] = !listFilter[k]; openList(lastList); var again = $("sheetBody").querySelector('[data-lf="' + k + '"]'); if (again) again.focus(); return; }
    if (e.target.closest("[data-a2clear]")) askConfirm("Remover a lista da Petição A-2 desta análise? Os cartões e os números não mudam.", function () { protect("remoção da lista A-2"); state.a2 = { list: [], links: {}, date: "" }; a2Cache = null; touch(); render(); if ($("sheet").open) $("sheet").close(); say("Lista da Petição A-2 removida."); }, "Remover");
  });
  // ---------- Conferência com o JW Hub: telas em jwhub-list.js; aqui só o que grava na análise ----------
  var jwHost = { $: $, esc: esc, say: say, showSheet: showSheet, listRow: listRow, personName: function (id) { var h = A.people(view).filter(function (x) { return x.main.id === id; })[0]; return h ? h.name : ""; }, askConfirm: function (text, fn, ok) { askConfirm(text, fn, ok); }, clearList: function () { lastList = null; },
    /** Guarda as listas conferidas. A Petição A-2 alimenta o mesmo cartão do PDF, preservando os vínculos feitos à mão. */
    apply: function (lists, cong) {
      protect("importação das listas do JW Hub");
      var jw = A.jwhubClean(state.jwhub), done = [], roles = 0;
      lists.forEach(function (l) {
        var list = l.people;
        if (l.kind === "a2") { if (!list.length) return; state.a2 = A.a2Clean({ list: list.map(function (e) { return { name: e.name, cong: cong, role: e.roles && e.roles.length ? A.jwRolesLabel(e.roles) : "", roles: e.roles }; }), links: A.a2Clean(state.a2).links, date: l.date }); a2Cache = null; }
        else { jw[l.kind] = { list: list, date: l.date }; roles++; }
        done.push(l.label + ": " + list.length);
      });
      if (roles) { jw.cong = cong; state.jwhub = A.jwhubClean(jw); }
      recalc(); touch(); render();
      say(done.length ? "Listas do JW Hub guardadas — " + done.join(" · ") + ". Nenhum cartão foi alterado." : "Nenhum nome desta congregação no arquivo. Nada foi alterado.");
      if (roles) openList("jwhub"); else if (done.length) openList("a2"); else if ($("sheet").open) $("sheet").close();
    },
    /** Marca ou desmarca ancião/servo em todos os cartões da pessoa, como o editor do cartão faz. Só depois do Sim. */
    mark: function (jobs) {
      protect("marcação pelo JW Hub");
      var hs = A.people(state.cards), n = 0;
      jobs.forEach(function (j) {
        var h = hs.filter(function (x) { return x.main.id === j.id; })[0], appt = j.kind === "elder" ? "Elder" : j.kind === "ms" ? "MS" : ""; if (!h || !appt) return;
        state.cards.filter(function (p) { return p === h.main || Object.keys(h.months).some(function (k) { return h.months[k].p === p; }); }).forEach(function (p) { if (j.on) p.appt = appt; else if (p.appt === appt) p.appt = ""; });
        n++;
      });
      var back = lastList === "a2" ? "a2" : "jwhub"; recalc(); touch(); render(); openList(back);
      say(n === 1 ? "1 cartão ajustado pela conferência com o JW Hub." : n + " pessoas ajustadas pela conferência com o JW Hub.");
    },
    clear: function () { protect("remoção das listas do JW Hub"); delete state.jwhub; recalc(); touch(); render(); if ($("sheet").open) $("sheet").close(); say("Listas do JW Hub removidas. Os cartões não mudaram."); } };
  Object.defineProperty(jwHost, "state", { get: function () { return state; } });
  Object.defineProperty(jwHost, "view", { get: function () { return view; } });
  var Jwhub = window.AnalisadorJwhub(jwHost);
  $("sheetBody").addEventListener("change", function (e) { Jwhub.onChange(e.target); });
  $("sheetBody").addEventListener("click", function (e) { Jwhub.onClick(e.target); });
  function periodLabel() { return state.period.from ? A.label(state.period.from) + " a " + A.label(state.period.to) : ""; }
  function openList(key) {
    if (key === "a2") { openA2(); lastList = key; showSheet(); return; }
    if (key === "jwhub") { Jwhub.open(); lastList = key; showSheet(); return; }
    if (key === "potentials") { openDesig(state.active); lastList = key; showSheet(); return; }
    if (key === "rpAll") {
      var rs = rpSum(); $("sheetTitle").textContent = "Pioneiros regulares · Geral" + (rs.sub ? " · " + rs.sub : "");
      $("sheetBody").innerHTML = rs.list.length ? rs.list.map(listRow).join("") : '<p class="muted">Nenhum cartão na pasta Pioneiros regulares.</p>';
      lastList = key; showSheet(); return;
    }
    if (key === "newRp") {
      var nr = A.newRpInPeriod(view, state.jwhub, { from: state.period.from, to: state.period.to });
      $("sheetTitle").textContent = "Novos pioneiros regulares · " + periodLabel();
      $("sheetBody").innerHTML = nr.list.length ? nr.list.map(function (i) { return i.id ? listRow(i) : '<div class="item"><strong>' + esc(i.name) + '</strong><small>' + esc(i.detail) + '</small></div>'; }).join("") : '<p class="muted">Nenhum pioneiro regular iniciou neste período.</p>';
      lastList = key; showSheet(); return;
    }
    if (key === "inactive") {
      var ina = inactiveList(state.active); $("sheetTitle").textContent = "Inativos · " + scopeName();
      $("sheetBody").innerHTML = ina.length ? ina.map(listRow).join("") : '<p class="muted">Nenhum inativo ' + (state.active === "all" ? "na congregação." : "que pertencia a este grupo.") + "</p>";
      lastList = key; showSheet(); return;
    }
    var t = tilesFor().filter(function (x) { return x.key === key; })[0], r = analysis(state.active), items = r.lists[key] || [], head = "", label = t.label;
    if (key === "aux" && state.active !== "rp") {
      // Função de cada pioneiro auxiliar, lida da lista "Anciãos e servos como P.A." que já existe.
      var role = {}; (r.lists.apptAux || []).forEach(function (i) { role[i.id] = A.apptRole(i); });
      var any = listFilter.elder || listFilter.ms;
      head = '<div class="pillrow lfrow" role="group" aria-label="Filtrar a lista">' + lfPill("all", "Todos", !any) + lfPill("elder", "Ancião", listFilter.elder) + lfPill("ms", "S. Ministerial", listFilter.ms) + "</div>";
      if (any) items = items.filter(function (i) { return (listFilter.elder && role[i.id] === "elder") || (listFilter.ms && role[i.id] === "ms"); });
      items = items.map(function (i) { return role[i.id] ? Object.assign({}, i, { detail: (role[i.id] === "elder" ? "Ancião" : "Servo ministerial") + " · " + i.detail }) : i; });
    }
    if (key === "studies") {
      var no = r.lists.apptNoStudies || [];
      head = '<div class="pillrow lfrow" role="group" aria-label="Filtrar a lista">' + lfPill("noStudies", "Anciãos e servos sem estudos (" + no.length + ")", listFilter.noStudies) + "</div>";
      if (listFilter.noStudies) { items = no; label = "Anciãos e servos sem estudos"; }
    }
    if (key === "irregular" && r.overdue) {
      // Mesma ideia de "Dirigem estudos": a pílula troca a lista para quem ainda está no prazo do relatório.
      var late = r.lists.overdue || [];
      head = '<div class="pillrow lfrow" role="group" aria-label="Filtrar a lista">' + lfPill("overdue", "Relatórios atrasados (" + late.length + ")", listFilter.overdue) + "</div>" +
        (listFilter.overdue ? '<p class="muted small">' + esc(A.label(r.overdue.month) + " · prazo até " + r.overdue.due + ". Depois do dia 20, quem continuar sem relatório passa para Irregulares.") + "</p>" : "");
      if (listFilter.overdue) { items = late; label = "Relatórios atrasados"; }
    }
    $("sheetTitle").textContent = label + " · " + (state.active === "all" ? "Geral" : areaName(state.active)) + " · " + periodLabel();
    $("sheetBody").innerHTML = head + (items.length ? items.map(listRow).join("") : '<p class="muted">Ninguém neste período.</p>');
    lastList = key; showSheet();
  }
  var lastList = null, pendingLink = null;
  function showSheet() { if ($("sheet").open) return; if ($("sheet").showModal) $("sheet").showModal(); else $("sheet").setAttribute("open", ""); }

  // ---------- cartão da pessoa (só leitura) ----------
  var ST_PT = ST;
  function inactBox(id) {
    var i = INFO[id]; if (!i || !(i.auto || i.manual)) return "";
    return '<div class="risk"><strong>' + (i.manual ? "Marcado como não inativo" : "⚠ Inativo: " + esc(i.reason)) + '</strong><label class="chk"><input type="checkbox" data-notinactive="' + esc(i.key) + '" data-pid="' + esc(id) + '"' + (i.manual ? " checked" : "") + '> Não está inativo <small>(volta ao grupo de origem)</small></label></div>';
  }
  // ---------- Recomendar para a Pauta do Visita SC ----------
  function recKey(name) { return A.normName(name); }
  function recBox(h) {
    var k = recKey(h.name), r = (state.recs || {})[k], p = h.main;
    if (p.sex === "Female") return "";
    var pills = [["elder", "Ancião"], ["ministerial_servant", "Servo"], ["", "Não"]].map(function (o) { return '<button class="pill" data-recp="' + o[0] + '" data-reck="' + esc(k) + '" data-recn="' + esc(h.name) + '" aria-pressed="' + ((r ? r.purpose : "") === o[0]) + '">' + o[1] + "</button>"; }).join("");
    var fam = "";
    if (r) {
      var others = A.people(state.cards).map(function (x) { return x.name; }).filter(function (n) { return recKey(n) !== k && r.family.indexOf(n) < 0; }).sort(function (a, b) { return a.localeCompare(b, "pt"); });
      fam = '<p class="muted small">Familiares (os cartões S-21 vão junto):</p>' + r.family.map(function (n) { return '<div class="recfam"><span>✓ ' + esc(n) + '</span><button class="link" data-recfamrm="' + esc(n) + '" data-reck="' + esc(k) + '" aria-label="Tirar ' + esc(n) + '">✕</button></div>'; }).join("") +
        '<select class="recadd" data-recfamadd="' + esc(k) + '"><option value="">+ escolher cartão de familiar</option>' + others.map(function (n) { return '<option>' + esc(n) + "</option>"; }).join("") + "</select>";
    }
    return '<div class="risk recbox"><strong>☆ Recomendar para a Pauta</strong><div class="pillrow">' + pills + "</div>" + fam + "</div>";
  }
  function recsCount() { return Object.keys(state.recs || {}).length; }
  function num1(n) { return String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ","); }
  // ---------- ⚖️ Progresso: cálculo e janela ficam em progress.js; aqui só o que grava na análise ----------
  var progHost = { $: $, esc: esc, num1: num1, sheetOpen: sheetOpen, snapshot: snapshot, render: function () { render(); },
    setProgress: function (list, changed) { state.progress = list; if (changed) touch(); },
    setProgressAuto: function (list) { state.progressAuto = { periods: list }; touch(); } };
  Object.defineProperty(progHost, "state", { get: function () { return state; } });
  var Progress = window.AnalisadorProgress(progHost);
  var P_ICON = Progress.P_ICON, P_LEGEND = Progress.P_LEGEND, pFmt = Progress.pFmt, pPct = Progress.pPct, stepTrend = Progress.stepTrend, cleanProgress = Progress.cleanProgress, cleanAuto = Progress.cleanAuto, autoPeriods = Progress.autoPeriods, progressVisits = Progress.progressVisits;
  var cardView = "page";
  try { if (localStorage.getItem("analisador.cardView") === "continuous") cardView = "continuous"; } catch (err) { console.warn("[Analisador] Visualização:", err); }
  function openPerson(id, year, scope) {
    var old = curPerson, confirmPanel = $("sheetBody").querySelector(".personconfirm");
    curPerson = { id: id, year: year, confirmOpen: !!(old && old.id === id && confirmPanel && confirmPanel.open), scope: scope || (old && old.id === id ? old.scope : "period") || "period" };
    var h = A.people(state.cards).filter(function (x) { return x.main.id === id || (x.months && Object.keys(x.months).some(function (k) { return x.months[k].p.id === id; })); })[0];
    if (!h) return;
    var cards = state.cards.filter(function (p) { return Object.keys(h.months).some(function (k) { return h.months[k].p === p; }) || p === h.main; });
    cards.sort(function (a, b) { return (A.cardYear(b) || 0) - (A.cardYear(a) || 0); });
    var c = cards.filter(function (p) { return A.cardYear(p) === year; })[0] || cards[0];
    var p = h.main, role = p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "";
    var dbr = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; };
    var inP = function (k) { return A.inPeriod(k, state.period); };
    var rep = A.reportedMonths(state.cards);
    var bx = function (on) { return '<span class="s21b">' + (on ? "☑" : "☐") + "</span>"; };
    var st = A.statusOf(c);
    var head = '<div class="s21head" data-pcard><p><b>Nome:</b> ' + esc(h.name) + "</p>" +
      "<p><b>Data de nascimento:</b> " + esc(dbr(p.birth) || p.birth || "") + " &nbsp; " + bx(p.sex === "Male") + " Masc. " + bx(p.sex === "Female") + " Fem.</p>" +
      "<p><b>Data de batismo:</b> " + esc(dbr(h.baptism)) + "</p>" +
      "<p>" + bx(p.appt === "Elder") + " Ancião " + bx(p.appt === "MS") + " Servo " + bx(st === "Regular Pioneer") + " P. regular " + bx(st === "Special Pioneer") + " P. especial " + bx(st === "FieldMissionary") + " Missionário</p>" +
      '<p class="pmeta">' + esc([areaName(c.area), role, ST_PT[st], A.outOfTotals(c) ? "Não entra nos totais" : "", a2Ids()[p.id] ? "Petição A-2 ativa" : ""].filter(Boolean).join(" · ")) + "</p></div>";
    var years = cards.map(function (q) { return A.cardYear(q); });
    var blocks = [], periodRows = [], periodTotal = 0;
    cards.forEach(function (q, idx) {
      var y = years[idx], prev = idx > 0 ? years[idx - 1] : null;
      if (prev && y && prev - y > 1) for (var g = prev - 1; g > y; g--) blocks.push('<div class="s21gap">Cartão ' + (g - 1) + "/" + g + " não importado</div>");
      var tot = 0, rows = q.months.map(function (m, jx) {
        var sh = m.participated || (m.hours || 0) > 0 || (m.studies || 0) > 0;
        var pend = A.pendingState(q, m), miss = inP(m.month) && !sh && rep.indexOf(m.month) >= 0 && !pend;
        if (m.hours != null) tot += Number(m.hours) || 0;
        var ck = function (k, lbl) { return '<input type="checkbox" data-sk="' + k + '"' + (m[k] ? " checked" : "") + ' aria-label="' + lbl + " — " + S.MONTHS[jx] + '">'; };
        var tx = function (k, lbl, mode) { return '<input data-sk="' + k + '"' + (mode ? ' inputmode="' + mode + '"' : "") + ' value="' + esc(m[k] != null ? m[k] : "") + '" aria-label="' + lbl + " — " + S.MONTHS[jx] + '">'; };
        var row = '<tr class="' + (inP(m.month) ? "inp" : "out") + '" data-cid="' + esc(q.id) + '" data-m="' + jx + '"><td>' + S.MONTHS[jx] + (miss ? ' <span class="warnc" title="Sem pregar">⚠</span>' : pend === "late" ? ' <span class="latec" title="Relatório atrasado: ainda no prazo até o dia 20">⏳ atrasado</span>' : "") + "</td><td>" + ck("participated", "Participou") + "</td><td>" + tx("studies", "Estudos", "numeric") + "</td><td>" + ck("auxiliary", "Pioneiro auxiliar") + "</td><td>" + tx("hours", "Horas", "decimal") + "</td><td>" + tx("comments", "Observações") + "</td></tr>";
        if (inP(m.month)) { periodRows.push({ month: m.month, row: row.replace(S.MONTHS[jx], esc(A.label(m.month))) }); periodTotal += Number(m.hours) || 0; }
        return row;
      }).join("");
      blocks.push('<details class="s21year"' + (cardView === "continuous" || q === c ? " open" : "") + (curPerson.scope === "period" || (cardView === "page" && q !== c) ? " hidden" : "") + "><summary>Ano de serviço " + (y || "?") + "</summary>" +
        '<div class="s21wrap"><table class="s21"><thead><tr><th>Ano ' + (y || "?") + "</th><th>Part.</th><th>Est.</th><th>P. aux.</th><th>Horas</th><th>Observações</th></tr></thead><tbody>" + rows +
        '<tr class="s21tot"><td colspan="4">Total</td><td data-tot>' + (tot || "") + "</td><td></td></tr></tbody></table></div>" +
        '</details>');
    });
    $("sheetTitle").textContent = h.name;
    curPerson.year = A.cardYear(c);
    curPerson.name = h.name; curPerson.area = cards[0].area;
    curPerson.mainId = h.main.id; curPerson.cid = c.id; curPerson.cardIds = cards.map(function (q) { return q.id; });
    $("saveBar").hidden = true;
    curPerson.nav = A.cardNav(navIds, h.main.id) || A.cardNav(navIds, id);
    $("navPos").textContent = curPerson.nav ? curPerson.nav.pos + " de " + curPerson.nav.total : "";
    $("navPrev").hidden = $("navNext").hidden = $("navPos").hidden = !curPerson.nav;
    $("navPrev").disabled = !curPerson.nav || !curPerson.nav.prev; $("navNext").disabled = !curPerson.nav || !curPerson.nav.next;
    var modes = '<div class="seg" role="group" aria-label="Visualização dos cartões">' + [["continuous", "Contínua"], ["page", "Por página"]].map(function (o) { return '<button type="button" data-cardview="' + o[0] + '" aria-pressed="' + (cardView === o[0]) + '"' + (cardView === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join("") + '</div>';
    var yearsNav = '<div class="s21years" role="group" aria-label="Ano do cartão"><button class="soft" type="button" data-periodview aria-pressed="' + (curPerson.scope === "period") + '" title="' + esc(periodLabel()) + '">' + A.monthsBetween(state.period.from, state.period.to).length + ' meses</button>' + cards.map(function (q) { var y = A.cardYear(q); return '<button class="soft" type="button" data-pyear="' + y + '" data-pid="' + esc(id) + '" aria-pressed="' + (curPerson.scope !== "period" && q === c) + '">' + y + '</button>'; }).join("") + '</div>';
    var special = considerationCards(cards).length ? '<button class="soft consideration" type="button" data-consideration aria-label="Consideração especial">' + considerationLabel(cards) + '</button>' : "";
    var range = '<details class="s21year" open' + (curPerson.scope !== "period" ? ' hidden' : '') + '><summary>Período avaliado · ' + esc(periodLabel()) + '</summary><div class="s21wrap"><table class="s21"><thead><tr><th>Mês / ano</th><th>Part.</th><th>Est.</th><th>P. aux.</th><th>Horas</th><th>Observações</th></tr></thead><tbody>' + periodRows.sort(function (a, b) { return a.month.localeCompare(b.month); }).map(function (r) { return r.row; }).join("") + '<tr class="s21tot"><td colspan="4">Total do período</td><td data-periodtotal>' + (periodTotal || "") + '</td><td></td></tr></tbody></table></div></details>';
    $("sheetModes").innerHTML = "";
    $("sheet").querySelector(".sheethead").appendChild($("sheetTools"));
    $("sheetBody").innerHTML = '<div class="s21top" data-pcard>' + modes + '</div>' + head + '<div class="s21navigation">' + yearsNav + '<span id="personNavSlot"></span></div><div class="personnotes"><b>Notas:</b><button class="back" type="button" data-eldernote>🗣 Para os anciãos</button><span>│</span><button class="back" type="button" data-personalnote>📝 Pessoal</button><span id="personReviewSlot"></span></div>' + range + blocks.join("") + '<div class="s21decisions"><div>' + recBox(h) + inactBox(id) + special + '</div><details class="edgesec personconfirm"' + (curPerson.confirmOpen ? ' open' : '') + '><summary>✅ Confirmar situação</summary><div>' + confirmHtml() + '</div></details></div>';
    $("sheetModes").appendChild($("sheetBody").querySelector(".s21top .seg"));
    $("sheet").classList.add("personsheet");
    $("sheetTools").hidden = false;
    $("personNavSlot").replaceWith($("sheetTools"));
    var oldReview = $("sheetTools").querySelector(".revbar"); if (oldReview) oldReview.remove();
    $("personReviewSlot").outerHTML = reviewBar(h);
    $("personBack").hidden = !lastList;
    showSheet();
  }
  var curPerson = null, navIds = [];
  // Lista de onde o cartão foi aberto: é a ordem usada pelas setas ‹ › do topo.
  function navFrom(el, root) {
    var box = el.parentElement;
    while (box && box !== root && box.querySelectorAll("[data-person]").length < 2) box = box.parentElement;
    var ids = []; Array.from((box || root).querySelectorAll("[data-person]")).forEach(function (b) { if (ids.indexOf(b.dataset.person) < 0) ids.push(b.dataset.person); });
    navIds = ids;
  }
  function stepPerson(to) { if (!to) return; flushEdits(); openPerson(to); $("sheet").scrollTop = 0; }
  $("personBack").addEventListener("click", function () { if (!lastList) return; var origin = lastList; flushEdits(); openList(origin); });
  $("navPrev").addEventListener("click", function () { if (curPerson && curPerson.nav) stepPerson(curPerson.nav.prev); });
  $("navNext").addEventListener("click", function () { if (curPerson && curPerson.nav) stepPerson(curPerson.nav.next); });
  // As setas e o Alerta só aparecem quando a janela mostra um cartão S-21.
  new MutationObserver(function () {
    var on = !!$("sheetBody").querySelector("[data-pcard]");
    if (!on) { $("sheetModes").innerHTML = ""; $("sheet").classList.remove("personsheet"); $("sheet").querySelector(".sheethead").appendChild($("sheetTools")); }
    $("sheetTools").hidden = !on; $("edgeBtn").hidden = !on;
    if (!on) { $("saveBar").hidden = true; flushEdits(); }
  }).observe($("sheetBody"), { childList: true });
  function alertTarget() { var a = curPerson && curPerson.area; return a === "rp" || state.groups.some(function (g) { return g.id === a; }) ? areaName(a) : "Geral"; }
  $("alertBtn").addEventListener("click", function () {
    if (!curPerson || !curPerson.name) return;
    $("alertWho").textContent = curPerson.name + " · " + alertTarget();
    $("alertSave").textContent = "Salvar em " + alertTarget();
    $("alertText").value = ""; $("alertDlg").showModal(); $("alertText").focus();
  });
  $("alertCancel").addEventListener("click", function () { $("alertDlg").close(); });
  $("alertDlg").addEventListener("click", function (e) { if (e.target === $("alertDlg")) $("alertDlg").close(); });
  var toastT = null;
  $("alertSave").addEventListener("click", function () {
    var line = A.alertLine(curPerson && curPerson.name, $("alertText").value);
    if (!line) { $("alertText").focus(); return; }
    var where = alertTarget();
    addNote(curPerson.area, line); touch(); render(); $("alertDlg").close();
    toast("✓ Nota para os anciãos salva nas anotações — " + where);
  });
  function openPersonal() {
    var h = personById(curPerson.mainId), it = A.routeClean(state.route).filter(function (x) { return x.key === A.reviewKey(h); })[0];
    $("personalText").value = it ? it.note : "";
    $("personalStatus").innerHTML = A.ROUTE_STATES.map(function (x) { return '<option value="' + x.key + '"' + (it && it.status === x.key ? ' selected' : '') + '>' + x.label + '</option>'; }).join("");
    $("personalDlg").showModal();
  }
  $("personalCancel").addEventListener("click", function () { $("personalDlg").close(); });
  $("personalSave").addEventListener("click", function () {
    var h = curPerson && personById(curPerson.mainId); if (!h) return;
    state.route = A.routeAdd(state.route, h);
    var it = state.route.filter(function (x) { return x.key === A.reviewKey(h); })[0];
    if (it) { it.note = $("personalText").value.trim(); it.status = $("personalStatus").value; }
    touch(); renderRoute(); $("personalDlg").close(); toast("✓ Nota pessoal salva no roteiro. Não vai para a Pauta.");
  });
  function toast(text) { var t = $("sheetToast"); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600); }

  // ---------- correção direta no cartão S-21 (tabela e gaveta lateral mexem nos mesmos dados) ----------
  var editDirty = false;
  function cardById(id) { return state.cards.filter(function (p) { return p.id === id; })[0]; }
  function personCardsNow() { return ((curPerson && curPerson.cardIds) || []).map(cardById).filter(Boolean); }
  function markDirty() { editDirty = true; touch(); $("saveBar").hidden = false; }
  /** Recalcula os números se houver correção ainda não aplicada (ao salvar, trocar de pessoa ou fechar). */
  function flushEdits() { if (!editDirty) return false; editDirty = false; fixPeriod(); recalc(); touch(); render(); return true; }
  function saveEdits() {
    var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
    $("saveBar").hidden = true;
    if (!flushEdits()) return;
    if (curPerson) { var st = $("sheet").scrollTop; openPerson(curPerson.id, curPerson.year); $("sheet").scrollTop = st; }
    toast("✓ Alterações salvas. Os números foram recalculados.");
  }
  function editMonth(el) {
    var tr = el.closest("[data-cid]"), c = tr && cardById(tr.dataset.cid); if (!c) return;
    var j = Number(tr.dataset.m), m = c.months[j], k = el.dataset.sk; if (!m) return;
    if (el.type === "checkbox") m[k] = el.checked;
    else if (k === "comments") m[k] = el.value.trim();
    else { var num = Number(el.value.replace(",", ".")); m[k] = el.value.trim() && isFinite(num) && num >= 0 ? num : null; if (m[k] == null) el.value = ""; }
    // o mesmo campo aparece na tabela e na gaveta: os dois ficam iguais na hora
    Array.from($("sheet").querySelectorAll('[data-cid="' + c.id + '"][data-m="' + j + '"] [data-sk="' + k + '"]')).forEach(function (o) { if (o === el) return; if (o.type === "checkbox") o.checked = !!m[k]; else o.value = m[k] != null ? m[k] : ""; });
    var tot = c.months.reduce(function (s, x) { return s + (x.hours != null ? Number(x.hours) || 0 : 0); }, 0);
    $("sheetBody").querySelectorAll("table.s21").forEach(function (table) {
      var t = table.querySelector("[data-tot]");
      if (t && table.querySelector('tr[data-cid="' + c.id + '"]')) t.textContent = tot || "";
    });
    var pt = $("sheetBody").querySelector("[data-periodtotal]");
    if (pt) pt.textContent = personCardsNow().reduce(function (sum, q) { return sum + q.months.reduce(function (n, m) { return n + (A.inPeriod(m.month, state.period) ? Number(m.hours) || 0 : 0); }, 0); }, 0) || "";
    markDirty();
  }
  $("sheetBody").addEventListener("input", function (e) { if (Import.onInput(e.target)) return; if (e.target.dataset.sk) editMonth(e.target); });
  $("edgeBody").addEventListener("input", function (e) { if (e.target.dataset.sk) editMonth(e.target); });
  $("saveEdits").addEventListener("click", saveEdits);
  $("sheet").addEventListener("close", function () { $("saveBar").hidden = true; if ($("edgeDlg").open) $("edgeDlg").close(); if (flushEdits()) say("Mudanças aplicadas. Os números foram recalculados."); });

  // Gaveta lateral "Raio-X e ajustes"
  var CF_LABEL = { irregular: "Irregular", newBap: "Novo publicador batizado", newUnbap: "Novo publicador não batizado", rpLow: "Pioneiro regular em atraso" };
  function autoFlags(ids) {
    A.setConfirm({});
    var r = A.analyze(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule }), out = {};
    A.setConfirm(state.confirm || {});
    A.CONFIRM_KEYS.forEach(function (k) { var it = r.lists[k].filter(function (x) { return ids.indexOf(x.id) >= 0; })[0]; out[k] = it ? it.detail || "Sim" : ""; });
    return out;
  }
  function confirmEntry() { var cf = state.confirm || {}, ids = (curPerson && curPerson.cardIds) || []; for (var i = 0; i < ids.length; i++) if (cf[ids[i]]) return cf[ids[i]]; return {}; }
  function confirmChoice(value, automatic) { return value === true ? "1" : value === false ? "0" : automatic ? "1" : "0"; }
  function considerationCards(cards) { return cards.filter(function (q) { return A.statusOf(q) === "Regular Pioneer" && A.cardYear(q); }); }
  function applyConsiderationSelection(cards, selected) {
    considerationCards(cards).forEach(function (q) { if (selected.indexOf(q.id) >= 0) q.considerationYear = A.cardYear(q); else delete q.considerationYear; });
  }
  function considerationLabel(cards) {
    var years = considerationCards(cards).filter(A.specialConsideration).map(A.cardYear).sort(function (a, b) { return a - b; });
    return (years.length ? "★" : "☆") + " Consideração especial" + (years.length ? " · " + years.join(" / ") : "") + " ▾";
  }
  var considerationIds = [];
  function openConsideration() {
    var cards = considerationCards(personCardsNow()).sort(function (a, b) { return A.cardYear(a) - A.cardYear(b); }); considerationIds = cards.map(function (q) { return q.id; });
    $("considerationYears").innerHTML = cards.map(function (q) { return '<label class="chk"><input type="checkbox" data-considerationyear="' + esc(q.id) + '"' + (A.specialConsideration(q) ? " checked" : "") + '> Ano de serviço ' + A.cardYear(q) + '</label>'; }).join("");
    $("considerationDlg").showModal();
  }
  $("considerationCancel").addEventListener("click", function () { $("considerationDlg").close(); });
  $("considerationApply").addEventListener("click", function () {
    var selected = Array.from($("considerationYears").querySelectorAll("[data-considerationyear]:checked")).map(function (input) { return input.dataset.considerationyear; });
    applyConsiderationSelection(personCardsNow().filter(function (c) { return considerationIds.indexOf(c.id) >= 0; }), selected);
    var button = $("sheetBody").querySelector("[data-consideration]"); if (button) button.textContent = considerationLabel(personCardsNow());
    markDirty(); $("considerationDlg").close();
  });
  function confirmHtml() {
    var auto = autoFlags(curPerson.cardIds), cf = confirmEntry();
    return A.CONFIRM_KEYS.map(function (k) {
      var v = confirmChoice(cf[k], !!auto[k]);
      return '<div class="cfrow"><div class="cfname"><b>' + CF_LABEL[k] + "</b>" + '</div><div class="seg" role="group" aria-label="' + CF_LABEL[k] + '">' +
        [["1", "Sim"], ["0", "Não"]].map(function (o) { return '<button type="button" data-cf="' + k + '" data-v="' + o[0] + '"' + (v === o[0] ? ' class="on"' : "") + ' aria-pressed="' + (v === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div></div>";
    }).join("");
  }
  function edgeHtml() {
    var cards = personCardsNow(), p = cardById(curPerson.mainId) || cards[0], c = cardById(curPerson.cid) || cards[0]; if (!p || !c) return "";
    var chip = function (attr, val, on, text) { return '<button type="button" class="chip' + (on ? " on" : "") + '" ' + attr + '="' + val + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "✓ " : "") + text + "</button>"; };
    var sec = function (title, body, open) { return '<details class="edgesec"' + (open ? " open" : "") + "><summary>" + title + "</summary><div>" + body + "</div></details>"; };
    var y = A.cardYear(c) || "";
    var obs = c.months.map(function (m, j) {
      return '<label class="obsline" data-cid="' + esc(c.id) + '" data-m="' + j + '"><span>' + S.MONTHS[j].slice(0, 3) + '</span><input data-sk="comments" value="' + esc(m.comments || "") + '" aria-label="Observações — ' + S.MONTHS[j] + '"></label>';
    }).join("");
    return sec("👤 Dados", '<div class="edgegrid">' + [["firstname", "Primeiro nome"], ["lastname", "Sobrenome"], ["middlename", "Nome do meio"]].map(function (f) { return '<label>' + f[1] + '<input data-ename="' + f[0] + '" value="' + esc(p[f[0]] || "") + '"></label>'; }).join("") + '</div><label class="edgefull">Grupo<select data-earea>' + homeAreas().map(function (a) { return '<option value="' + a.id + '"' + (a.id === c.area ? " selected" : "") + ">" + esc(a.name) + "</option>"; }).join("") + '</select></label><div class="chips edgechips">' + chip("data-esex", "Male", p.sex === "Male", "Masculino") + chip("data-esex", "Female", p.sex === "Female", "Feminino") + "</div>" +
        '<div class="edgegrid"><label>Nascimento<input data-edate="birth" inputmode="numeric" placeholder="dd/mm/aaaa" value="' + esc(A.dateBr(p.birth)) + '"></label>' +
        '<label>Batismo<input data-edate="baptism" inputmode="numeric" placeholder="dd/mm/aaaa" value="' + esc(A.dateBr(p.baptism)) + '"></label></div><p class="edgewarn" id="edgeWarn" hidden></p>', true) +
      sec("🏅 Privilégios", '<div class="chips">' + chip("data-eappt", "Elder", p.appt === "Elder", "Ancião") + chip("data-eappt", "MS", p.appt === "MS", "Servo ministerial") + "</div>" +
        '<label class="edgefull">Situação no cartão ' + y + '<select data-estatus>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === A.statusOf(c) ? " selected" : "") + ">" + esc(ST[k]) + "</option>"; }).join("") + "</select></label>", true) +
      sec("📄 PDF do cartão " + y, '<button class="soft" type="button" data-edgepdf="' + esc(c.id) + '">⟳ Trocar por PDF novo</button>', false) +
      sec("📝 Observações dos meses " + y, obs, false) +
      sec("📋 Relatórios dos meses " + y, '<div class="s21wrap">' + ($("sheetBody").querySelector('tr[data-cid="' + c.id + '"]') ? $("sheetBody").querySelector('tr[data-cid="' + c.id + '"]').closest("table").outerHTML : "") + "</div>", false);
  }
  function openEdge() { if (!curPerson || !curPerson.cardIds) return; $("edgeBody").innerHTML = edgeHtml(); $("edgeDlg").showModal(); }
  $("edgeBtn").addEventListener("click", openEdge);
  $("edgeClose").addEventListener("click", function () { $("edgeDlg").close(); });
  $("edgeDlg").addEventListener("click", function (e) { if (e.target === $("edgeDlg")) $("edgeDlg").close(); });
  $("edgeSave").addEventListener("click", function () { $("edgeDlg").close(); saveEdits(); });
  // Fechar a gaveta sem salvar mantém as correções à espera do "Salvar alterações" do cartão.
  $("edgeDlg").addEventListener("close", function () { if (editDirty && curPerson && $("sheet").open) { var st = $("sheet").scrollTop; openPerson(curPerson.id, curPerson.year); $("sheet").scrollTop = st; $("saveBar").hidden = false; } });
  $("edgeBody").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.edgepdf) { replaceId = b.dataset.edgepdf; $("pdfOne").click(); return; }
    var cards = personCardsNow();
    if (b.dataset.esex) { cards.forEach(function (q) { q.sex = b.dataset.esex; }); }
    else if (b.dataset.eappt) { var on = b.getAttribute("aria-pressed") === "true"; cards.forEach(function (q) { q.appt = on ? "" : b.dataset.eappt; }); }
    else if (b.dataset.cf) {
      state.confirm = state.confirm || {};
      var cur = Object.assign({}, confirmEntry());
      curPerson.cardIds.forEach(function (id) { delete state.confirm[id]; });
      if (b.dataset.v === "") delete cur[b.dataset.cf]; else cur[b.dataset.cf] = b.dataset.v === "1";
      if (Object.keys(cur).length) state.confirm[curPerson.mainId] = cur;
    } else return;
    markDirty(); var st = $("edgeBody").scrollTop; $("edgeBody").innerHTML = edgeHtml(); $("edgeBody").scrollTop = st;
  });
  $("edgeBody").addEventListener("change", function (e) {
    var el = e.target;
    if (el.dataset.sk) { editMonth(el); return; }
    if (el.dataset.ename) { personCardsNow().forEach(function (q) { q[el.dataset.ename] = el.value.trim(); }); markDirty(); return; }
    if (el.hasAttribute("data-earea")) { personCardsNow().forEach(function (q) { q.area = el.value; }); markDirty(); return; }
    if (el.hasAttribute("data-estatus")) { var c = cardById(curPerson.cid); if (c) { A.setStatus(c, el.value); markDirty(); } return; }
    if (el.dataset.edate) {
      var dv = A.parseDateAny(el.value), w = $("edgeWarn"), lbl = el.dataset.edate === "birth" ? "Nascimento" : "Batismo";
      if (el.value.trim() && !dv) { w.textContent = "⚠ " + lbl + " não entendido. Use dd/mm/aaaa."; w.hidden = false; return; }
      w.hidden = true;
      personCardsNow().forEach(function (q) { q[el.dataset.edate] = dv || ""; q.dateIssues = (q.dateIssues || []).filter(function (x) { return x.indexOf(lbl) !== 0; }); });
      el.value = A.dateBr(dv || ""); markDirty();
    }
  });
  function refreshPerson() { render(); if (curPerson) { var st = $("sheetBody").scrollTop; openPerson(curPerson.id, curPerson.year); $("sheetBody").scrollTop = st; } }
  $("sheetBody").addEventListener("change", function (e) {
    if (e.target.dataset && e.target.dataset.sk) { editMonth(e.target); return; }
    var fa = e.target.closest && e.target.closest("[data-recfamadd]");
    if (fa) { var rr = (state.recs || {})[fa.dataset.recfamadd]; if (rr && fa.value && rr.family.indexOf(fa.value) < 0) rr.family.push(fa.value); touch(); refreshPerson(); return; }
    if (Import.onChange(e.target)) return;
    var lc = e.target.closest && e.target.closest("[data-linkcheck]");
    if (lc) { var lp = lc.closest("[data-linkpair]"); if (lp) lp.classList.toggle("on", lc.checked); return; }
    var cb = e.target.closest && e.target.closest("[data-notinactive]"); if (!cb) return;
    state.notInactive = state.notInactive || {};
    if (cb.checked) state.notInactive[cb.dataset.notinactive] = true; else delete state.notInactive[cb.dataset.notinactive];
    recalc(); touch(); render(); openPerson(cb.dataset.pid);
  });
  $("sheet").addEventListener("click", function (e) {
    var el = e.target;
    if (el.closest("[data-eldernote]")) { $("alertBtn").click(); return; }
    if (el.closest("[data-personalnote]") && curPerson) { openPersonal(); return; }
    var cfbtn = el.closest("[data-cf]");
    if (cfbtn && curPerson) {
      state.confirm = state.confirm || {}; var entry = Object.assign({}, confirmEntry());
      curPerson.cardIds.forEach(function (id) { delete state.confirm[id]; });
      if (cfbtn.dataset.v === "") delete entry[cfbtn.dataset.cf]; else entry[cfbtn.dataset.cf] = cfbtn.dataset.v === "1";
      if (Object.keys(entry).length) state.confirm[curPerson.mainId] = entry;
      markDirty(); cfbtn.closest(".personconfirm").querySelector("div").innerHTML = confirmHtml(); return;
    }
    if (el.closest("[data-periodview]") && curPerson) { var changed = editDirty; openPerson(curPerson.id, curPerson.year, "period"); if (changed) $("saveBar").hidden = false; return; }
    var mode = el.closest("[data-cardview]");
    if (mode && curPerson) {
      cardView = mode.dataset.cardview === "continuous" ? "continuous" : "page";
      try { localStorage.setItem("analisador.cardView", cardView); } catch (err) { console.warn("[Analisador] Visualização não guardada:", err); toast("Visualização alterada; não foi possível lembrar neste aparelho."); }
      var changed = editDirty; openPerson(curPerson.id, curPerson.year, "years"); if (changed) $("saveBar").hidden = false; return;
    }
    var special = el.closest("[data-consideration]");
    if (special && curPerson) { openConsideration(); return; }
    var rp = el.closest("[data-recp]");
    if (rp) {
      state.recs = state.recs || {}; var rk = rp.dataset.reck;
      if (!rp.dataset.recp) delete state.recs[rk]; else state.recs[rk] = { name: rp.dataset.recn, purpose: rp.dataset.recp, family: (state.recs[rk] && state.recs[rk].family) || [] };
      touch(); refreshPerson(); return;
    }
    var fr = el.closest("[data-recfamrm]");
    if (fr) { var rr = (state.recs || {})[fr.dataset.reck]; if (rr) rr.family = rr.family.filter(function (n) { return n !== fr.dataset.recfamrm; }); touch(); refreshPerson(); return; }
    var per = el.closest("[data-person]"); if (per) { if (!$("sheetBody").querySelector("[data-pcard]")) navFrom(per, $("sheetBody")); openPerson(per.dataset.person); return; }
    if (el.closest("[data-back]") && lastList) { var origin = lastList; flushEdits(); openList(origin); return; }
    var ya = el.closest("[data-yall]"); if (ya) { $("sheetBody").querySelectorAll("details.s21year").forEach(function (d) { d.open = ya.dataset.yall === "1"; }); return; }
    var py = el.closest("[data-pyear]"); if (py) { var changed = editDirty; openPerson(py.dataset.pid, Number(py.dataset.pyear), "years"); if (changed) $("saveBar").hidden = false; return; }
    var ed = el.closest("[data-editcard]");
    if (ed) {
      var c = state.cards.filter(function (p) { return p.id === ed.dataset.editcard; })[0]; if (!c) return;
      $("sheet").close(); editCards[c.id] = true; state.active = effArea(c) || c.area; openAreas[state.active] = true; render();
      var d = document.querySelector('.card[data-id="' + c.id + '"]'); if (d) { d.open = true; d.scrollIntoView({ block: "start", behavior: "smooth" }); }
      return;
    }
    if (el.closest("[data-linkkeep]")) { concludeLink(false); return; }
    if (el.closest("[data-linkgo]")) { concludeLink(true); return; }
    if (Import.onClick(el)) return;
    if (el.closest("[data-s303close]")) { $("sheet").close(); return; }
    if (el.closest("[data-s303save]")) { var fix = Import.takeDraft(); if (!fix) return; state.s303 = S303.clean(fix); touch(); render(); $("sheet").close(); say("S-303 corrigido."); openMenu("menuPautaDlg"); return; }
    if (el.closest("[data-stcancel]")) { $("sheet").close(); return; }
    if (el.closest("[data-stgo]")) { applyImport(); return; }
  });

  // ---------- importar pastas e vincular cartões: a leitura das pastas fica em import.js ----------
  var pendingJwAfterImport = null;
  var impHost = { $: $, esc: esc, say: say, showSheet: showSheet, dash: dash, areaName: areaName, groupByName: groupByName, noteIssues: noteIssues,
    render: function () { render(); }, clearList: function () { lastList = null; }, applyImport: function () { applyImport(); },
    jwhubStage: function (files, skipped) { Jwhub.stage(files, skipped); }, queueJwhub: function (files) { pendingJwAfterImport = files; },
    openBackup: function (data, after) { openBackupData(data, after); } };
  Object.defineProperty(impHost, "state", { get: function () { return state; } });
  var Import = window.AnalisadorImport(impHost);
  var readPdf = Import.readPdf, cardKey = Import.cardKey, applyChoices = Import.applyChoices, pendingObs = Import.pendingObs, cleanIssues = Import.cleanIssues, obsAsk = Import.obsAsk, addFiles = Import.addFiles, previewImport = Import.previewImport, cancelStaged = Import.cancelStaged;
  function groupByName(name) { var k = A.groupKey(name); return state.groups.filter(function (g) { return A.groupKey(g.name) === k; })[0]; }
  /** A pasta automática antiga ("Grupo 1" criada sozinha) some quando está vazia; com qualquer conteúdo, fica. */
  function dropAutoEmpty() { state.groups = state.groups.filter(function (g) { return !A.autoEmptyGroup(g, state.cards, state.done); }); }
  function linkMeta(p) { return "Cartão " + (A.cardYear(p) || "?") + " · " + (areaName(p.area) || "Sem grupo"); }
  function offerLinks(ids, done, onEmpty) {
    var pairs = A.linkCandidates(state.cards, ids);
    if (!pairs.length) { if (onEmpty) onEmpty(); else done(0); return; }
    pendingLink = { pairs: pairs, done: done };
    lastList = null;
    $("sheetTitle").textContent = "Vincular cartões de anos diferentes?";
    $("sheetBody").innerHTML = '<p class="linkhint">Encontramos nomes parecidos com a <b>mesma data de nascimento</b>. Revise cada par antes de concluir. Nenhum grupo ou relatório será alterado.</p>' + pairs.map(function (pair, i) {
      var an = A.fullName(pair.a), bn = A.fullName(pair.b), keep = an.length >= bn.length ? "a" : "b";
      var nameOption = function (key, name) { return '<label><input type="radio" name="link-name-' + i + '" value="' + key + '"' + (keep === key ? " checked" : "") + '><span>' + esc(name) + "</span></label>"; };
      return '<section class="linkpair on" data-linkpair="' + i + '">' +
        '<label class="linkpick"><input type="checkbox" data-linkcheck="' + i + '" checked><span><strong>' + esc(an) + '</strong><small>' + esc(linkMeta(pair.a)) + " · Nasc. " + esc(A.dateBr(pair.a.birth)) + "</small></span></label>" +
        '<div class="linkarrow">↕ UNIR COM</div>' +
        '<div class="linkother"><strong>' + esc(bn) + '</strong><small>' + esc(linkMeta(pair.b)) + " · Nasc. " + esc(A.dateBr(pair.b.birth)) + "</small></div>" +
        '<div class="linknames"><span class="muted small">Nome a manter nos dois cartões:</span>' + nameOption("a", an) + nameOption("b", bn) + "</div></section>";
    }).join("") + '<div class="linkactions"><div class="sheetbtns"><button class="ghost" type="button" data-linkkeep>Manter separados</button><button class="primary" type="button" data-linkgo>Unir selecionados</button></div></div>';
    showSheet();
  }
  function concludeLink(merge) {
    var job = pendingLink; if (!job) { if ($("sheet").open) $("sheet").close(); say("Esta conferência não está mais aberta. Use Ferramentas › Unir publicadores."); return; }
    var picked = [];
    if (merge) $("sheetBody").querySelectorAll("[data-linkcheck]:checked").forEach(function (box) { picked.push(Number(box.dataset.linkcheck)); });
    pendingLink = null;
    if ($("sheet").open) $("sheet").close();
    var merged = 0;
    picked.forEach(function (i) {
      var pair = job.pairs[i]; if (!pair) return;
      var radio = $("sheetBody").querySelector('input[name="link-name-' + i + '"]:checked');
      A.unifyCards(pair.a, pair.b, radio && radio.value === "a" ? "a" : "b"); merged++;
    });
    job.done(merged);
  }
  function finishClosedLink() { var job = pendingLink; if (!job) return; pendingLink = null; job.done(0); }

  // ---------- busca geral e conferência por pessoa ----------
  var findFilter = "all", FIND_MAX = 60;
  function personWarnCount(h) { return (h.cards || [h.main]).reduce(function (n, q) { return n + cardWarnings(q).length; }, 0); }
  function personById(id) { return A.people(state.cards).filter(function (x) { return x.main.id === id || (x.cards || []).some(function (q) { return q.id === id; }); })[0]; }
  function reviewBar(h) {
    var ok = A.isReviewed(state.reviewed, h);
    return '<div class="revbar' + (ok ? ' on' : '') + '"><button class="back" type="button" data-review="' + (ok ? '0' : '1') + '" aria-pressed="' + ok + '" title="' + (ok ? 'Desfazer conferência' : 'Marcar como conferido') + '">' + (ok ? '✓ Verificado' : '○ Verificar') + '</button></div>';
  }
  function routeBar(h) {
    var on = A.routeClean(state.route).some(function (x) { return x.key === A.reviewKey(h); });
    return '<div class="revbar routebar' + (on ? " on" : "") + '">' + (on ? '<span>📋 No roteiro da visita</span><button class="link" type="button" data-route="0">Remover</button>' : '<span>Roteiro da visita</span><button class="soft" type="button" data-route="1">＋ Adicionar ao roteiro</button>') + "</div>";
  }
  $("sheetBody").addEventListener("click", function (e) {
    var b = e.target.closest("[data-route]"); if (!b || !curPerson) return;
    var h = personById(curPerson.mainId || curPerson.id); if (!h) return;
    state.route = b.dataset.route === "1" ? A.routeAdd(state.route, h) : A.routeRemove(state.route, A.reviewKey(h));
    touch(); b.closest(".routebar").outerHTML = routeBar(h); renderRoute();
  });
  $("sheetBody").addEventListener("click", function (e) {
    var b = e.target.closest("[data-review]"); if (!b || !curPerson) return;
    var h = personById(curPerson.mainId || curPerson.id); if (!h) return;
    state.reviewed = state.reviewed || {};
    if (b.dataset.review === "1") state.reviewed[A.reviewKey(h)] = { sig: A.reviewSig(h), at: today() }; else delete state.reviewed[A.reviewKey(h)];
    touch(); var rb = b.closest(".revbar"), nx = rb.nextElementSibling; if (nx && nx.classList.contains("routebar")) nx.remove(); rb.outerHTML = reviewBar(h); renderFind();
  });
  function renderFind() {
    var box = $("findBox"); box.hidden = !state.cards.length || state.active === "docs"; if (box.hidden) return;
    var ppl = A.people(state.cards), q = $("search").value;
    var warn = ppl.filter(personWarnCount), todo = ppl.filter(function (h) { return !A.isReviewed(state.reviewed, h); });
    var source = $("area").querySelector("[data-view]"), pd = $("pendBox").querySelector("details");
    var tool = function (key, text, on, disabled) { return '<button class="pill" type="button" data-tool="' + key + '" aria-expanded="' + !!on + '"' + (disabled ? " disabled" : "") + '>' + text + '</button>'; };
    var tools = (state.active === "all" && source ? tool("cards", source.textContent, !!openAreas.all, source.disabled) : "") + tool("pending", "Pendências", pd && pd.open, false);
    $("findPills").innerHTML = tools + [["all", "Todos", ppl.length], ["warn", "Com alertas", warn.length], ["todo", "Não conferidos", todo.length]].map(function (f) {
      return '<button class="pill" type="button" data-find="' + f[0] + '" aria-pressed="' + (findFilter === f[0]) + '">' + f[1] + "<small>" + f[2] + "</small></button>";
    }).join("");
    $("searchClear").hidden = !q;
    var out = $("searchOut");
    if (!A.normName(q) && findFilter === "all") { out.innerHTML = ""; return; }
    var list = A.searchPeople(findFilter === "warn" ? warn : findFilter === "todo" ? todo : ppl, q).sort(function (a, b) { return a.name.localeCompare(b.name, "pt"); });
    if (!list.length) { out.innerHTML = '<p class="muted small">Ninguém encontrado' + (A.normName(q) ? " com esse nome" : "") + ".</p>"; return; }
    out.innerHTML = '<p class="muted small">' + list.length + (list.length === 1 ? " pessoa" : " pessoas") + '</p><div class="findlist">' + list.slice(0, FIND_MAX).map(function (h) {
      var n = personWarnCount(h), ys = (h.cards || [h.main]).map(function (c) { return A.cardYear(c) || "?"; }).sort().join(" · ");
      return '<button class="item tap" type="button" data-person="' + esc(h.main.id) + '"><strong>' + esc(h.name) + "</strong><small>" + esc([areaName(effArea(h.main)) || "Sem grupo", "Ano " + ys].join(" · ")) +
        (n ? ' · <span class="warnc">⚠ ' + n + "</span>" : "") + (A.isReviewed(state.reviewed, h) ? ' · <span class="okc">✓ Conferido</span>' : "") + "</small></button>";
    }).join("") + "</div>" + (list.length > FIND_MAX ? '<p class="muted small">Mostrando ' + FIND_MAX + " de " + list.length + ". Digite mais letras do nome.</p>" : "");
  }
  $("search").addEventListener("input", renderFind);
  $("searchClear").addEventListener("click", function () { $("search").value = ""; renderFind(); $("search").focus(); });
  $("findPills").addEventListener("click", function (e) {
    var t = e.target.closest("[data-tool]");
    if (t) {
      if (t.dataset.tool === "cards") { var v = $("area").querySelector("[data-view]"); if (v) v.click(); return; }
      var box = $("pendBox").querySelector("details");
      if (box) { box.open = !box.open; t.setAttribute("aria-expanded", String(box.open)); }
      else if (t.dataset.tool === "pending") { $("pendBox").hidden = !$("pendBox").hidden; t.setAttribute("aria-expanded", String(!$("pendBox").hidden)); }
      return;
    }
    var b = e.target.closest("[data-find]"); if (!b) return; findFilter = b.dataset.find; renderFind(); });
  $("searchOut").addEventListener("click", function (e) { var b = e.target.closest("[data-person]"); if (b) { lastList = null; navFrom(b, $("searchOut")); openPerson(b.dataset.person); } });

  // ---------- central de pendências: reúne os avisos que já existem, sem mudar nenhuma regra ----------
  function followWarnings(p) {
    var w = [], inf = INFO[p.id]; if (inf && inf.inactive) w.push("Inativo — motivo: " + inf.reason); if (inf && inf.flagNote) w.push(inf.flagNote);
    else if (inf && inf.risk) w.push("Perigo de ficar inativo: " + inf.streak + " meses seguidos sem pregar");
    return w;
  }
  function pendItems() {
    var data = [], follow = [], totals = [], noYear = A.noYearCard(state.cards, state.period.to);
    A.people(state.cards).forEach(function (h) {
      var d = [], f = [];
      if (noYear[h.main.id]) d.push("Sem cartão do ano de serviço " + noYear[h.main.id]);
      (h.cards || [h.main]).forEach(function (q) {
        var fw = followWarnings(q);
        fw.forEach(function (x) { if (f.indexOf(x) < 0) f.push(x); });
        cardWarnings(q).forEach(function (x) { if (fw.indexOf(x) < 0 && d.indexOf(x) < 0) d.push(x); });
      });
      if (d.length) data.push({ id: h.main.id, name: h.name, text: d.join(" · ") });
      if (f.length) follow.push({ id: h.main.id, name: h.name, text: f.join(" · ") });
    });
    if ((hasTotals() || hasS1()) && state.period.from) {
      var chk = checkNow();
      chk.months.forEach(function (k) { var n = chk.rows.filter(function (r) { return r.month === k && r.bad; }).length; if (n) totals.push({ month: k, n: n }); });
    }
    var byName = function (a, b) { return a.name.localeCompare(b.name, "pt"); };
    return { data: data.sort(byName), follow: follow.sort(byName), totals: totals };
  }
  function renderPend() {
    var box = $("pendBox"); if (!state.cards.length) { box.innerHTML = ""; return; }
    var opened = foldOpen(box, "pend");
    var p = pendItems(), iss = cleanIssues(state.importIssues), cov = state.period.from ? A.coverage(state.cards, state.totals, state.s88, state.period.from, state.period.to).filter(function (c) { return !c.ok; }) : [];
    var n = p.data.length + p.totals.length + p.follow.length + (iss ? iss.items.length : 0) + cov.length;
    if (!n) { box.innerHTML = '<p class="pendok">✓ Nenhuma pendência encontrada nos dados</p>'; return; }
    var person = function (x) { return '<button class="item tap" type="button" data-person="' + esc(x.id) + '"><strong>' + esc(x.name) + "</strong><small>" + esc(x.text) + "</small></button>"; };
    var sec = function (title, hint, html) { return html ? '<div class="pendsec"><p class="divider">' + title + "</p>" + (hint ? '<p class="muted small pendhint">' + hint + "</p>" : "") + '<div class="findlist">' + html + "</div></div>" : ""; };
    var unread = iss ? iss.items.filter(function (i) { return !i.note; }) : [], notes = iss ? iss.items.filter(function (i) { return i.note; }) : [], issAt = iss && iss.at ? " em " + iss.at.slice(8, 10) + "/" + iss.at.slice(5, 7) : "";
    var issItem = function (i) { return '<div class="item"><strong>' + esc(i.name) + "</strong><small>" + esc(i.why) + "</small></div>"; };
    box.innerHTML = '<details class="box fold pendbox" data-fold="pend"' + (opened ? " open" : "") + "><summary><strong>Pendências · " + n + "</strong></summary>" +
      (unread.length ? sec("Arquivos não lidos (" + unread.length + ")", "Última importação" + issAt + '. Ficaram de fora da análise. <button class="link" type="button" data-issclear>Dispensar aviso</button>', unread.map(issItem).join("")) : "") +
      (notes.length ? sec("Avisos da importação (" + notes.length + ")", "Última importação" + issAt + ". Os dados entraram na análise; confira estes pontos no arquivo de origem." + (unread.length ? "" : ' <button class="link" type="button" data-issclear>Dispensar aviso</button>'), notes.map(issItem).join("")) : "") +
      sec("Cobertura (" + cov.length + ")", "Meses do período sem nenhum relatório nos cartões. Pelo arquivo não é possível confirmar se ninguém relatou ou se faltou lançar.", cov.map(function (c) { return '<button class="item tap" type="button" data-gocov="' + c.month + '"><strong>' + esc(A.label(c.month)) + "</strong><small>Nenhum cartão com relatório neste mês</small></button>"; }).join("")) +
      sec("Dados dos cartões (" + p.data.length + ")", "Datas, nomes ou marcações que merecem conferência.", p.data.map(person).join("")) +
      sec("Totais (" + p.totals.length + ")", "Meses em que o cartão de totais difere da soma dos cartões.", p.totals.map(function (t) { return '<button class="item tap" type="button" data-gocheck="1"><strong>' + esc(A.label(t.month)) + "</strong><small>" + t.n + (t.n === 1 ? " diferença" : " diferenças") + " na conferência dos totais</small></button>"; }).join("")) +
      sec("Acompanhamento (" + p.follow.length + ")", "Não é erro de arquivo: pessoas inativas ou em perigo de ficar inativas.", p.follow.map(person).join("")) + "</details>";
  }
  $("pendBox").addEventListener("click", function (e) {
    var b = e.target.closest("[data-person]"); if (b) { lastList = null; navFrom(b, b.closest(".pendsec") || $("pendBox")); openPerson(b.dataset.person); return; }
    if (e.target.closest("[data-issclear]")) { state.importIssues = null; touch(); renderPend(); return; }
    var gc = e.target.closest("[data-gocov]"); if (gc) { if (state.active !== "all") { state.active = "all"; render(); } covMonth = gc.dataset.gocov; renderCoverage(); var cb = $("covBox").querySelector("details"); if (cb) { cb.open = true; cb.scrollIntoView({ block: "center" }); } return; }
    if (e.target.closest("[data-gocheck]")) { if (state.active !== "all") { state.active = "all"; render(); } $("checkBox").open = true; $("checkBox").scrollIntoView({ block: "center" }); }
  });

  // ---------- cobertura do período: o que os arquivos permitem afirmar (não muda nenhum número) ----------
  var covMonth = "";
  function renderCoverage() {
    var box = $("covBox");
    if (!state.cards.length || !state.period.from || state.active !== "all") { box.innerHTML = ""; return; }
    var opened = foldOpen(box, "cov");
    var list = A.coverage(state.cards, state.totals, state.s88, state.period.from, state.period.to), ok = list.filter(function (c) { return c.ok; }).length;
    if (!list.some(function (c) { return c.month === covMonth; })) covMonth = (list.filter(function (c) { return !c.ok; })[0] || list[list.length - 1] || {}).month || "";
    var c = list.filter(function (x) { return x.month === covMonth; })[0], yn = function (v) { return v ? "✓ recebido" : "— não recebido"; };
    var det = !c ? "" : '<div class="covdet"><strong>' + esc(A.label(c.month)) + "</strong><ul>" +
      "<li><b>" + c.reported + "</b> com relatório de participação</li>" +
      (c.zero ? "<li><b>" + c.zero + "</b> com o mês preenchido sem participação (zero escrito no cartão)</li>" : "") +
      (c.blank ? "<li><b>" + c.blank + "</b> com o mês em branco — não é possível confirmar pelo arquivo se não participou ou se faltou lançar</li>" : "") +
      (c.noCard ? "<li><b>" + c.noCard + "</b> sem cartão do ano de serviço deste mês</li>" : "") +
      "<li>S-21 de totais: " + yn(c.totals) + "</li><li>Assistência (S-88): " + yn(c.s88) + "</li></ul></div>";
    box.innerHTML = '<details class="box fold covbox" data-fold="cov"' + (opened ? " open" : "") + "><summary><strong>Período avaliado · " + esc(periodLabel()) + " · Cobertura do período · " + ok + " de " + list.length + (list.length === 1 ? " mês" : " meses") + (ok < list.length ? " ⚠" : "") + "</strong></summary>" +
      '<p class="muted small">Mostra o que os arquivos trazem em cada mês. Ter dados no mês não prova que todos relataram.</p>' +
      '<div class="pillrow covpills" role="group" aria-label="Meses do período">' + list.map(function (x) { return '<button class="pill' + (x.ok ? "" : " covmiss") + '" type="button" data-cov="' + x.month + '" aria-pressed="' + (x.month === covMonth) + '">' + esc(shortM(x.month)) + " " + (x.ok ? "✓" : "?") + "</button>"; }).join("") + "</div>" + det + "</details>";
  }
  $("covBox").addEventListener("click", function (e) { var b = e.target.closest("[data-cov]"); if (!b) return; covMonth = b.dataset.cov; renderCoverage(); });

  // ---------- roteiro da visita: escolhido pelo superintendente; não muda relatórios, alertas nem anotações ----------
  var routeFilter = "all";
  function renderRoute() {
    var box = $("routeBox"); if (!state.cards.length) { box.innerHTML = ""; return; }
    var opened = foldOpen(box, "route");
    var list = A.routeClean(state.route), by = {}; A.people(state.cards).forEach(function (h) { by[A.reviewKey(h)] = h; });
    var cnt = function (k) { return list.filter(function (x) { return x.status === k; }).length; };
    if (routeFilter !== "all" && !cnt(routeFilter)) routeFilter = "all";
    var pills = [["all", "Todos", list.length]].concat(A.ROUTE_STATES.map(function (s) { return [s.key, s.label, cnt(s.key)]; }));
    var rows = list.filter(function (x) { return routeFilter === "all" || x.status === routeFilter; }).map(function (x) {
      var h = by[x.key];
      return '<div class="routeitem" data-rkey="' + esc(x.key) + '">' + (h ? '<button class="item tap" type="button" data-person="' + esc(h.main.id) + '"><strong>' + esc(h.name) + "</strong><small>" + esc(areaName(effArea(h.main)) || "Sem grupo") + "</small></button>" : '<div class="item"><strong>' + esc(x.name) + "</strong><small>Cartão não encontrado (nome ou nascimento mudou)</small></div>") +
        '<div class="routerow"><select data-rstatus aria-label="' + esc("Situação de " + x.name) + '">' + A.ROUTE_STATES.map(function (s) { return '<option value="' + s.key + '"' + (s.key === x.status ? " selected" : "") + ">" + s.label + "</option>"; }).join("") + '</select><button class="x" type="button" data-rdel aria-label="' + esc("Tirar " + x.name + " do roteiro") + '">✕</button></div>' +
        '<input data-rnote type="text" autocomplete="off" maxlength="500" placeholder="Observação (opcional)" aria-label="' + esc("Observação sobre " + x.name) + '" value="' + esc(x.note) + '"></div>';
    }).join("");
    box.innerHTML = '<details class="box fold routebox" data-fold="route"' + (opened ? " open" : "") + "><summary><strong>📋 Roteiro da visita · " + list.length + "</strong></summary>" +
      (list.length ? '<div class="pillrow" role="group" aria-label="Filtro do roteiro">' + pills.map(function (f) { return '<button class="pill" type="button" data-rfilter="' + f[0] + '" aria-pressed="' + (routeFilter === f[0]) + '">' + f[1] + "<small>" + f[2] + "</small></button>"; }).join("") + '</div><div class="routelist">' + rows + "</div>"
        : '<p class="muted small">Ainda vazio. Abra o cartão de uma pessoa e toque em “Pessoal”.</p>') +
      '<p class="muted small">O roteiro é só seu: não muda relatórios nem alertas e vai junto no Back-up.</p></details>';
  }
  function routeItem(el) { var r = el.closest("[data-rkey]"), k = r && r.dataset.rkey; return (state.route || []).filter(function (x) { return x.key === k; })[0]; }
  $("routeBox").addEventListener("click", function (e) {
    var f = e.target.closest("[data-rfilter]"); if (f) { routeFilter = f.dataset.rfilter; renderRoute(); return; }
    var d = e.target.closest("[data-rdel]"); if (d) { var it = routeItem(d); if (it) { state.route = A.routeRemove(state.route, it.key); touch(); renderRoute(); } return; }
    var b = e.target.closest("[data-person]"); if (b) { lastList = null; navFrom(b, $("routeBox")); openPerson(b.dataset.person); }
  });
  $("routeBox").addEventListener("change", function (e) { if (!e.target.matches("[data-rstatus]")) return; state.route = A.routeClean(state.route); var it = routeItem(e.target); if (it) { it.status = e.target.value; touch(); renderRoute(); } });
  $("routeBox").addEventListener("input", function (e) { if (!e.target.matches("[data-rnote]")) return; state.route = A.routeClean(state.route); var it = routeItem(e.target); if (it) { it.note = e.target.value; touch(); } });

  // ---------- pasta base "S-21 Totais, S-1 e S-88" e conferência dos totais: telas em docs.js; aqui só o que grava na análise ----------
  var docsHost = { $: $, esc: esc, shortM: shortM, dash: dash, hasTotals: hasTotals, hasS1: hasS1, pendingObs: pendingObs, obsAsk: obsAsk, periodMark: periodMark, periodClass: periodClass, showSheet: showSheet, DOCS_NAME: DOCS_NAME,
    clearList: function () { lastList = null; }, addFiles: function (files, to) { addFiles(files, to); }, saveDoc: saveDoc };
  Object.defineProperty(docsHost, "state", { get: function () { return state; } });
  Object.defineProperty(docsHost, "view", { get: function () { return view; } });
  var Docs = window.AnalisadorDocs(docsHost);
  var docMonths = Docs.docMonths, docsHtml = Docs.docsHtml, renderExtras = Docs.renderExtras, checkNow = Docs.checkNow, checkMark = Docs.checkMark;
  /** Grava o rascunho da pasta base (docs.js) na análise: campo vazio continua vazio. */
  function saveDoc(e, title) {
    if (!e) return;
    if (e.doc === "totals") { state.totals = A.pruneTotals(e.data); ["pub", "aux", "rp"].forEach(function (kd) { Object.keys(state.totals[kd]).forEach(function (k) { var m = state.totals[kd][k]; if (m.options && m.pick !== undefined) rememberChoice(kd, k, m); }); }); }
    else if (e.doc === "s1") state.s1 = A.pruneS1(e.data);
    else state.s88 = A.pruneS88(e.data);
    $("sheet").close(); fixPeriod(); recalc(); touch(); render(); say(title + " salvo. A conferência foi recalculada.");
  }
  document.addEventListener("click", function (ev) { if (!ev.target.closest("[data-opendocs]")) return; state.active = "docs"; render(); window.scrollTo({ top: 0 }); });

  // ---------- anotações (da pílula ativa) ----------
  function noteOf(id) { if (id === "all") return state.notes; if (id === "rp") return state.pioneersNote; var g = state.groups.filter(function (x) { return x.id === id; })[0]; return g ? g.note : ""; }
  function renderNotes() {
    if (state.active === "docs") return;
    $("noteTitle").textContent = state.active === "all" ? "Anotações gerais" : "Anotações — " + areaName(state.active);
    $("note").value = noteOf(state.active) || "";
  }
  function renderTabs() {
    var left = $("tabs").scrollLeft;
    var tabs = [{ id: "all", name: "Geral" }].concat(areas()).concat([{ id: "docs", name: DOCS_NAME }]);
    if (!tabs.some(function (t) { return t.id === state.active; })) state.active = "all";
    $("tabs").innerHTML = tabs.map(function (t) {
      var n = A.people(t.id === "all" ? state.cards : cardsOf(t.id)).length;
      if (t.id === "docs") return '<button class="pill docpill" role="tab" data-tab="docs" aria-selected="' + (state.active === "docs") + '">' + esc(DOCS_NAME) + "<small>" + ["totals", "s1", "s88"].filter(function (d) { return docMonths(d).length; }).length + "</small></button>";
      if (t.id === "in") return '<button class="pill inpill" role="tab" data-tab="in" aria-selected="' + (state.active === "in") + '">Inativos<small>' + n + "</small></button>";
      return '<button class="pill" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === state.active) + '">' + (state.done[t.id] ? '<i class="done" aria-label="analisado">✓</i>' : "") + esc(t.id === "rp" ? "Pioneiros reg." : t.name) + "<small>" + n + "</small></button>";
    }).join("") + '<button class="pill add" data-addgroup>+ Grupo</button>';
    $("tabs").scrollLeft = left; syncGroupScroll();
  }

  function centerGroup() {
    var row = $("tabs"), active = row.querySelector('[aria-selected="true"]');
    if (!active) return;
    var r = row.getBoundingClientRect(), b = active.getBoundingClientRect();
    row.scrollTo({ left: row.scrollLeft + b.left - r.left - (r.width - b.width) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function syncGroupScroll() {
    var row = $("tabs"), span = Math.max(0, row.scrollWidth - row.clientWidth);
    $("groupScroll").value = span ? Math.round(row.scrollLeft / span * 1000) : 0;
    $("groupScroll").disabled = !span;
  }
  $("tabs").addEventListener("scroll", syncGroupScroll);
  window.addEventListener("resize", syncGroupScroll);
  $("groupScroll").addEventListener("input", function () { var row = $("tabs"); row.scrollLeft = Number($("groupScroll").value) / 1000 * Math.max(0, row.scrollWidth - row.clientWidth); });
  function selectGroup(id) { state.active = id; render(); centerGroup(); }
  $("groupJump").addEventListener("click", function () {
    $("groupChoices").replaceChildren();
    $("tabs").querySelectorAll("[data-tab]").forEach(function (tab) {
      var b = tab.cloneNode(true);
      b.removeAttribute("role"); b.removeAttribute("aria-selected");
      b.setAttribute("aria-pressed", String(tab.dataset.tab === state.active));
      $("groupChoices").appendChild(b);
    });
    $("groupDlg").showModal();
  });
  $("groupClose").addEventListener("click", function () { $("groupDlg").close(); });
  $("groupDlg").addEventListener("click", function (e) { if (e.target === $("groupDlg")) $("groupDlg").close(); });
  $("groupChoices").addEventListener("click", function (e) {
    var b = e.target.closest("[data-tab]"); if (!b) return;
    $("groupDlg").close(); selectGroup(b.dataset.tab);
    var active = $("tabs").querySelector('[aria-selected="true"]'); if (active) active.focus({ preventScroll: true });
  });

  function render() {
    var ps = $("pautaSub"); if (ps) ps.textContent = "Arquivo .visitasc" + (recsCount() ? " · " + recsCount() + (recsCount() === 1 ? " recomendado incluído" : " recomendados incluídos") : "") + (((state.progress || []).length || autoPeriods().length) && state.cards.length ? " · com Progresso" : "");
    var openCards = Array.from(document.querySelectorAll(".card[open]")).map(function (d) { return d.dataset.id; });
    $("cong").value = state.congregation;
    renderPeriod();
    renderTabs();
    var g = state.groups.filter(function (x) { return x.id === state.active; })[0];
    var docs = state.active === "docs";
    $("area").before($("findBox"), $("pendBox"));
    $("area").innerHTML = docs ? docsHtml() : state.active === "all" ? allHtml() : areaHtml(state.active, g || null);
    $("noteBox").hidden = docs;
    openCards.forEach(function (id) { var d = document.querySelector('.card[data-id="' + id + '"]'); if (d) d.open = true; });
    renderSummary();
    renderTotals();
    renderExtras();
    renderGoals();
    renderNotes();
    renderPend(); renderCoverage(); renderRoute(); renderRemind();
    var current = $("area").querySelector(".area");
    if (current) {
      var at = current.querySelector(".areahead");
      if (at) at.after($("findBox"), $("pendBox")); else current.prepend($("findBox"), $("pendBox"));
      var viewButton = current.querySelector("[data-view]"); if (viewButton && state.active === "all") viewButton.closest(".arow").hidden = true;
    }
    var pd = $("pendBox").querySelector("details"); if (pd) pd.classList.add("compactpanel");
    $("pendBox").hidden = docs || !state.cards.length || (pd ? !pd.open : true);
    if (pd) $("pendBox").hidden = docs || !state.cards.length;
    $("covBox").hidden = docs;
    $("noteBox").after($("routeBox")); $("routeBox").hidden = docs;
    renderFind();
    var w = $("welcome"), empty = noData() && state.active !== "docs"; if (w) w.hidden = !empty; document.body.classList.toggle("anz-empty", empty);
  }

  // ---------- eventos ----------
  $("cong").addEventListener("input", function (e) { state.congregation = e.target.value; touch(); });
  $("years").addEventListener("click", function (e) {
    var b = e.target.closest("[data-year],[data-preset]"); if (!b) return;
    if (b.dataset.year) { state.preset = "year"; state.year = Number(b.dataset.year); } else state.preset = b.dataset.preset;
    fixPeriod(); recalc(); touch(); render();
  });
  $("range").addEventListener("change", function () {
    var f = $("pFrom").value, t = $("pTo").value; if (f > t) { var x = f; f = t; t = x; }
    state.preset = "custom"; state.period = { from: f, to: t }; recalc(); touch(); render();
  });
  $("tabs").addEventListener("click", function (e) {
    if (e.target.closest("[data-addgroup]")) {
      var g = { id: uid("g"), name: A.nextGroupName(state.groups), overseer: "", note: "" };
      state.groups.push(g); state.active = g.id; touch(); render(); centerGroup();
      var inp = document.querySelector('#area [data-g="name"]'); if (inp) inp.select();
      return;
    }
    var b = e.target.closest("[data-tab]"); if (b) selectGroup(b.dataset.tab);
  });
  $("summaryBox").addEventListener("click", function (e) { if (e.target.closest("[data-removegroup]")) { var b = $("area").querySelector("[data-delgroup]"); if (b) b.click(); } });
  $("rule").addEventListener("change", function (e) { state.studyRule = e.target.value; touch(); renderSummary(); });
  $("rpList").addEventListener("click", function (e) { var b = e.target.closest("[data-person]"); if (b) { lastList = null; navFrom(b, $("rpList")); openPerson(b.dataset.person); } });
  $("importData").addEventListener("click", function () { $("dataIn").click(); });
  $("dataIn").addEventListener("change", function (e) { var items = Array.from(e.target.files).map(function (f) { return { path: f.name, file: f }; }); e.target.value = ""; if (items.length) previewImport(items); });
  $("tiles").addEventListener("click", function (e) { var b = e.target.closest("[data-tile]"); if (b) { listFilter.elder = listFilter.ms = listFilter.noStudies = listFilter.overdue = false; openList(b.dataset.tile); } });
  $("sheetClose").addEventListener("click", function () { $("sheet").close(); });
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) $("sheet").close(); });
  $("note").addEventListener("input", function (e) {
    var k = state.active, v = e.target.value;
    if (k === "all") state.notes = v; else if (k === "rp") state.pioneersNote = v;
    else state.groups.forEach(function (g) { if (g.id === k) g.note = v; });
    touch();
  });

  try { $("rpBox").open = localStorage.getItem("analisador.rpOpen") !== "0"; } catch (e) { $("rpBox").open = true; }
  $("rpBox").addEventListener("toggle", function () { try { localStorage.setItem("analisador.rpOpen", $("rpBox").open ? "1" : "0"); } catch (e) {} });

  function areaOf(el) { var a = el.closest(".area"); return a && a.dataset.a; }
  function onAreas(e) {
    var el = e.target, id = areaOf(el); if (!id) return;
    if (e.type === "click") {
      var per = el.closest("[data-person]"); if (per) { lastList = null; navFrom(per, el.closest(".area") || document.body); openPerson(per.dataset.person); return; }
      if (el.closest("[data-apply]")) { applyNow(el.closest(".card")); return; }
      var dt = el.closest("[data-dtab]"); if (dt) { desigTab[id] = dt.dataset.dtab; render(); return; }
      var dfl = el.closest("[data-dfilter]"); if (dfl) { openFilters(dfl.dataset.dfilter); return; }
      var db = el.closest("[data-d]"); if (db) { var it = db.closest("[data-dkey]"); desigDecide(it.dataset.dtype, it.dataset.dkey, db.dataset.d); return; }
      var ub = el.closest("[data-undo]"); if (ub) { var ur = ub.closest("[data-undot]"); undoDecision(ur.dataset.undot, ur.dataset.undok); return; }
      var rr = el.closest("[data-recrm]"); if (rr) { delete state.recs[rr.dataset.recrm]; say("Retirado da Pauta."); touch(); render(); return; }
      var prb = el.closest("[data-pr]"); if (prb) { prDecide(prb.closest("[data-prkey]").dataset.prkey, prb.dataset.pr); return; }
      if (el.closest("[data-markrp]")) { var mc = state.cards.filter(function (x) { return x.id === el.closest(".card").dataset.id; })[0]; if (mc) { mc.status = "Regular Pioneer"; recalc(); touch(); render(); } return; }
      if (el.closest("[data-markall]")) { state.cards.forEach(function (x) { if (x.area === "rp" && !x.special) x.status = "Regular Pioneer"; }); recalc(); touch(); render(); return; }
      if (el.closest("[data-add]")) { addTo = id; $("pdfs").click(); return; }
      if (el.closest("[data-finish]")) { state.done[id] = today(); touch(); render(); return; }
      if (el.closest("[data-reopen]")) { delete state.done[id]; touch(); render(); return; }
      if (el.closest("[data-view]")) { openAreas[id] = !openAreas[id]; render(); return; }
      var ee = el.closest("[data-endedit]");
      if (ee) { A.people(state.cards).forEach(function (h) { if (h.main.id === ee.dataset.endedit) personCards(h).forEach(function (q) { delete editCards[q.id]; }); }); render(); return; }
      if (el.closest("[data-movego]")) {
        var to = el.closest(".area").querySelector("[data-moveto]"); to = to && to.value; if (!to) return;
        var moved = 0;
        A.people(cardsOf(id)).forEach(function (h) { if (!picked[h.main.id]) return; personCards(h).forEach(function (q) { q.area = to; }); delete picked[h.main.id]; moved++; });
        A.people(state.cards).forEach(function (h) { if (picked[h.main.id] && personCards(h).every(function (q) { return q.area === to; })) delete picked[h.main.id]; });
        if (!moved) return;
        openAreas[to] = true; recalc(); touch(); render(); return;
      }
      if (el.closest("[data-delgroup]")) {
        var n = cardsOf(id).length;
        askConfirm(n ? "Remover o grupo e os " + n + " cartões dele?" : "Remover este grupo?", function () {
          state.groups = state.groups.filter(function (g) { return g.id !== id; });
          state.cards = state.cards.filter(function (p) { return p.area !== id; });
          state.active = "all"; fixPeriod(); recalc(); touch(); render();
        }, "Remover"); return;
      }
      var cy = el.closest("[data-cyear]");
      if (cy) { var pk = el.closest("[data-pk]").dataset.pk; openYear[pk] = cy.dataset.cyear; openPeople[pk] = true; render(); return; }
      var sm = el.closest(".pgroup > summary");
      if (sm) { var pk2 = sm.parentNode.dataset.pk; openPeople[pk2] = !sm.parentNode.open; return; }
      if (el.closest("[data-replace]")) { replaceId = el.closest(".card").dataset.id; $("pdfOne").click(); return; }
      if (el.matches("[data-rm]")) {
        var c = el.closest(".card");
        askConfirm("Remover este cartão?", function () { state.cards = state.cards.filter(function (p) { return p.id !== c.dataset.id; }); fixPeriod(); recalc(); touch(); render(); }, "Remover");
      }
      return;
    }
    // change
    if (el.dataset.pick) { if (el.checked) picked[el.dataset.pick] = true; else delete picked[el.dataset.pick]; render(); return; }
    if (el.hasAttribute && el.hasAttribute("data-pickall")) { A.people(cardsOf(id)).forEach(function (h) { if (el.checked) picked[h.main.id] = true; else delete picked[h.main.id]; }); render(); return; }
    if (el.hasAttribute && el.hasAttribute("data-moveto")) return;
    if (el.dataset.g) { state.groups.forEach(function (g) { if (g.id === id) g[el.dataset.g] = el.value.trim(); }); touch(); render(); return; }
    var card = el.closest(".card"); if (!card) return;
    var p = state.cards.filter(function (x) { return x.id === card.dataset.id; })[0]; if (!p) return;
    touch();
    if (el.dataset.k === "area") { p.area = el.value; openAreas[el.value] = true; recalc(); render(); return; }
    if (el.dataset.k === "serviceYear") { S.setServiceYear(p, el.value); fixPeriod(); recalc(); render(); return; }
    pend[p.id] = true;
    if (el.dataset.date) {
      var dv = A.parseDateAny(el.value), lbl = el.dataset.date === "birth" ? "Nascimento" : "Batismo";
      p.dateIssues = (p.dateIssues || []).filter(function (x) { return x.indexOf(lbl) !== 0; });
      if (!el.value.trim()) p[el.dataset.date] = "";
      else if (dv) p[el.dataset.date] = dv;
      else p.dateIssues.push(lbl + " não entendido: “" + el.value.trim() + "”. Corrija como dd/mm/aaaa.");
      render(); return;
    }
    if (el.dataset.k) { if (el.dataset.k === "status") A.setStatus(p, el.value); else p[el.dataset.k] = el.value; render(); return; }
    if (el.dataset.mk) {
      var m = p.months[Number(el.closest("tr").dataset.m)], k = el.dataset.mk;
      if (el.type === "checkbox") m[k] = el.checked;
      else if (k === "comments") m[k] = el.value.trim();
      else { var num = Number(el.value.replace(",", ".")); m[k] = el.value.trim() && isFinite(num) ? num : null; }
      var bar = card.querySelector(".pendbar"); if (bar) bar.hidden = false;
    }
  }
  function applyNow(cardEl) {
    var cid = cardEl && cardEl.dataset.id, a = document.activeElement;
    if (a && a !== document.body && a.blur) a.blur();
    recalc(); touch(); render();
    say("Mudanças aplicadas. Os números foram recalculados.");
    var c = cid && document.querySelector('.card[data-id="' + cid + '"]');
    if (c) { c.open = true; var bar = c.querySelector(".pendbar"); if (bar) { bar.hidden = false; bar.classList.add("okbar"); bar.innerHTML = "<span>✓ Mudanças aplicadas</span>"; setTimeout(function () { bar.hidden = true; }, 2000); } }
  }
  // O toque no botão chega antes de o campo editado perder o foco (que redesenha a tela e "engolia" o clique).
  $("area").addEventListener("pointerdown", function (e) { var b = e.target.closest("[data-apply]"); if (b) { e.preventDefault(); applyNow(b.closest(".card")); } });
  $("area").addEventListener("click", onAreas); $("area").addEventListener("change", onAreas);
  $("pdfOne").addEventListener("change", async function (e) {
    var f = e.target.files[0], id = replaceId; e.target.value = ""; replaceId = null;
    if (!id || !f) return;
    flushEdits(); await replaceCard(id, f);
    if (curPerson && $("sheet").open) { openPerson(curPerson.id, curPerson.year); if ($("edgeDlg").open) $("edgeBody").innerHTML = edgeHtml(); }
  });
  $("pdfs").addEventListener("change", function (e) { var files = Array.from(e.target.files); e.target.value = ""; if (addTo && files.length) addFiles(files, addTo); });

  // ---------- salvar / abrir ----------
  function slug(s) { return (s || "congregacao").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "congregacao"; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function download(data, name, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  $("save").addEventListener("click", function () {
    if (noData()) { say("Adicione cartões, assistência, totais, S-303 ou a lista A-2 antes de salvar."); return; }
    var data = Object.assign(snapshot(), { savedAt: new Date().toISOString() });
    download(JSON.stringify(data), "analise-" + slug(state.congregation) + "-" + today() + ".json", "application/json;charset=utf-8");
    dirty = false; say("");
    try { localStorage.removeItem(CHG_KEY); localStorage.removeItem(SNOOZE_KEY); } catch (e) {}
    renderRemind();
  });
  function openBackupData(d, after) {
    if (!d || d.app !== "visitasc-analisador" || !Array.isArray(d.cards)) { say("Este arquivo não é uma análise salva pelo Analisador de congregações."); return; }
    var go = function () { protect("abrir outra análise"); loadData(d); dirty = false; say(""); render(); if (after) after(); };
    if (dirty && !noData()) { askConfirm("Abrir outra análise? O que não foi salvo nesta será perdido.", go, "Abrir outra"); return; }
    go();
  }
  $("open").addEventListener("click", function () {
    if (dirty && !noData()) { askConfirm("Abrir outra análise? O que não foi salvo nesta será perdido.", function () { $("openFile").click(); }, "Abrir outra"); return; }
    $("openFile").click();
  });
  $("openFile").addEventListener("change", async function (e) {
    var f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      var d = JSON.parse(await f.text());
      openBackupData(d);
    } catch (err) { say("Este arquivo não é uma análise salva pelo Analisador de congregações."); }
  });
  function loadData(d) {
      if (!d || d.app !== "visitasc-analisador" || !Array.isArray(d.cards) || !Array.isArray(d.groups)) throw new Error("formato");
      var groups = d.groups.filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), name: String(g.name || ""), overseer: String(g.overseer || ""), note: String(g.note || "") }; });
      var ids = groups.map(function (g) { return g.id; }).concat(["rp"]);
      var cards = d.cards.filter(function (p) { return p && Array.isArray(p.months) && p.months.length === 12; }).map(function (p) {
        if (!p.id) p.id = uid("c");
        if (ids.indexOf(p.area) < 0) { if (!groups.length) { groups.push({ id: "g" + Date.now().toString(36), name: "Grupo 1", overseer: "", note: "" }); ids.push(groups[0].id); } p.area = groups[0].id; }
        return p;
      });
      var yr = d.year ? Number(d.year) : A.yearOfMonth(d.period && d.period.to);
      state = { congregation: String(d.congregation || ""), period: d.period || { from: "", to: "" }, studyRule: d.studyRule || "last", year: yr, preset: d.preset || (d.period && d.period.from ? "custom" : "6m"), active: "all", groups: groups, pioneersNote: String(d.pioneersNote || ""), notes: String(d.notes || ""), done: d.done && typeof d.done === "object" ? d.done : {}, prDecisions: d.prDecisions && typeof d.prDecisions === "object" ? d.prDecisions : {}, notInactive: d.notInactive && typeof d.notInactive === "object" ? d.notInactive : {}, confirm: d.confirm && typeof d.confirm === "object" ? d.confirm : {}, desigFilters: Object.assign(A.desigDefaults(), d.desigFilters && typeof d.desigFilters === "object" ? d.desigFilters : {}), desigDecisions: Object.assign({ ms: {}, el: {} }, d.desigDecisions && typeof d.desigDecisions === "object" ? d.desigDecisions : {}), totals: Object.assign({ pub: {}, aux: {}, rp: {} }, d.totals && typeof d.totals === "object" ? d.totals : {}), s88: d.s88 && typeof d.s88 === "object" ? d.s88 : {}, decMeta: d.decMeta && typeof d.decMeta === "object" ? d.decMeta : {}, recs: d.recs && typeof d.recs === "object" ? d.recs : {}, progress: cleanProgress(d.progress), progressAuto: cleanAuto(d.progressAuto), cards: cards };
      state.reviewed = d.reviewed && typeof d.reviewed === "object" ? d.reviewed : {};
      state.s1 = A.pruneS1(d.s1 && typeof d.s1 === "object" ? d.s1 : {}); state.obsChoice = d.obsChoice && typeof d.obsChoice === "object" ? d.obsChoice : {};
      state.a2 = A.a2Clean(d.a2); state.s303 = S303.clean(d.s303); state.jwhub = A.jwhubClean(d.jwhub);
      dropAutoEmpty();
      state.route = A.routeClean(d.route); state.importIssues = cleanIssues(d.importIssues);
      if (d.active) state.active = String(d.active);
      openAreas = {}, openYear = {}, openPeople = {}; fixPeriod(); recalc(); scheduleSave();
  }
  $("clear").addEventListener("click", function () {
    askConfirm("Limpar grupos, cartões e anotações deste aparelho? A cópia de recuperação também será apagada.", doClear, "Limpar tudo");
  });
  function doClear() {
    state = blank(); openAreas = {}, openYear = {}, openPeople = {}; dirty = false; recalc(); say(""); render();
    store.del().catch(function () {}); try { localStorage.removeItem(LS_KEY); } catch (e) {}
    dropRecovery(); try { localStorage.removeItem(CHG_KEY); localStorage.removeItem(SNOOZE_KEY); } catch (e) {}
    clearTimeout(saveT); setSave("idle"); renderRemind();
  }

  // ---------- guardar no aparelho (atualizar a página não apaga; só "Limpar tudo") ----------
  var LS_KEY = "analisador.state", saveT = null;
  var store = (function () {
    function db() { return new Promise(function (res, rej) { if (!window.indexedDB) return rej(new Error("sem idb")); var r = indexedDB.open("analisador", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
    function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("kv", mode), st = t.objectStore("kv"), q = fn(st); t.oncomplete = function () { res(q && q.result); }; t.onerror = function () { rej(t.error); }; }); }); }
    return { get: function (k) { return tx("readonly", function (s) { return s.get(k || "state"); }); }, put: function (v, k) { return tx("readwrite", function (s) { s.put(v, k || "state"); }); }, del: function (k) { return tx("readwrite", function (s) { s.delete(k || "state"); }); } };
  })();
  function snapshot() { return { app: "visitasc-analisador", version: 1, congregation: state.congregation, period: state.period, preset: state.preset, year: state.year, studyRule: state.studyRule, active: state.active, groups: state.groups, done: state.done, pioneersNote: state.pioneersNote, notes: state.notes, prDecisions: state.prDecisions, notInactive: state.notInactive, confirm: state.confirm || {}, reviewed: state.reviewed || {}, route: A.routeClean(state.route), importIssues: cleanIssues(state.importIssues), desigFilters: state.desigFilters, desigDecisions: state.desigDecisions, decMeta: state.decMeta || {}, totals: state.totals, s88: state.s88, s1: state.s1 || {}, obsChoice: state.obsChoice || {}, a2: A.a2Clean(state.a2), s303: S303.clean(state.s303), jwhub: A.jwhubClean(state.jwhub), recs: state.recs, progress: state.progress || [], progressAuto: cleanAuto(state.progressAuto), cards: state.cards }; }
  /** Cópia guardada no aparelho leva a hora da gravação (rev), para abrir sempre a mais recente. Arquivos de back-up não levam. */
  function stamped() { return Object.assign(snapshot(), { rev: Date.now() }); }
  // Só mostra "Guardado" depois que a gravação terminou; se os dois meios falharem, avisa e oferece o Back-up.
  var saveSeq = 0, saveSt = "idle";
  function setSave(st) {
    saveSt = st;
    var chip = $("saveChip"), txt = st === "saving" ? "Guardando…" : st === "saved" ? "✓ Guardado" : st === "failed" ? "⚠ Não guardado" : "";
    chip.textContent = txt; chip.hidden = !txt; chip.classList.toggle("bad", st === "failed");
    $("saveState").textContent = st === "saving" ? "Guardando neste aparelho…" : st === "failed" ? "⚠ Não foi possível guardar neste aparelho. Salve a análise em arquivo agora." : st === "saved" ? "✓ Guardado neste aparelho" : "Tudo o que você faz fica guardado neste aparelho.";
    $("saveState").classList.toggle("bad", st === "failed");
    $("saveWarn").hidden = st !== "failed";
  }
  /** Grava já o que estiver pendente (usado antes de recarregar para atualizar). Nunca apaga nada. Devolve false se não conseguiu guardar. */
  function flushSave() {
    if (!saveT) return Promise.resolve(saveSt !== "failed");
    clearTimeout(saveT); saveT = null;
    var d = JSON.parse(JSON.stringify(stamped()));
    return store.put(d).then(function () { setSave("saved"); return true; }, function () { try { localStorage.setItem(LS_KEY, JSON.stringify(d)); setSave("saved"); return true; } catch (e) { setSave("failed"); return false; } });
  }
  window.AnalisadorApp = { empty: function () { return noData(); }, flush: flushSave, say: function (t) { say(t); } };
  function scheduleSave() {
    clearTimeout(saveT); setSave("saving");
    saveT = setTimeout(function () {
      var d = JSON.parse(JSON.stringify(stamped())), my = ++saveSeq;
      var end = function (st) { if (my === saveSeq) setSave(st); };
      store.put(d).then(function () { end("saved"); }, function () { try { localStorage.setItem(LS_KEY, JSON.stringify(d)); end("saved"); } catch (e) { end("failed"); } });
    }, 400);
  }

  // ---------- recuperação local: só a última cópia, feita antes de importar, trocar ou abrir outra análise ----------
  var REC_KEY = "analisador.recovery", CHG_KEY = "analisador.changedAt", SNOOZE_KEY = "analisador.backupSnooze", recMeta = null;
  function recInfo(r) { return r && r.data ? { at: r.at, reason: r.reason, congregation: r.data.congregation || "", period: r.data.period || {}, cards: (r.data.cards || []).length } : null; }
  function protect(reason) {
    try {
      if (noData()) return;
      var r = { at: new Date().toISOString(), reason: reason, data: JSON.parse(JSON.stringify(snapshot())) };
      recMeta = recInfo(r); renderRecovery();
      store.put(r, "recovery").catch(function () { try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) { recMeta = null; renderRecovery(); } });
    } catch (e) { console.warn("[Analisador] Cópia de recuperação não feita:", e); }
  }
  function readRecovery() { return store.get("recovery").catch(function () { return null; }).then(function (r) { if (r) return r; try { return JSON.parse(localStorage.getItem(REC_KEY) || "null"); } catch (e) { return null; } }); }
  function dropRecovery() { recMeta = null; store.del("recovery").catch(function () {}); try { localStorage.removeItem(REC_KEY); } catch (e) {} renderRecovery(); }
  function dayTime(iso) { var d = new Date(iso); return isNaN(d) ? "" : String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + " às " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function recLabel(m) { return [(m.congregation || "Sem nome"), m.period && m.period.from ? A.label(m.period.from) + " a " + A.label(m.period.to) : "", m.cards + (m.cards === 1 ? " cartão" : " cartões"), dayTime(m.at)].filter(Boolean).join(" · "); }
  function renderRecovery() {
    var b = $("recover"); b.hidden = !recMeta;
    $("recNote").textContent = recMeta ? "Só a última cópia fica guardada. Limpar os dados do navegador também apaga esta cópia; para segurança, use “Salvar análise”." : "Antes de importar, trocar cartão ou abrir outra análise, o Analisador guarda aqui uma cópia de recuperação.";
    if (recMeta) $("recoverSub").textContent = "Antes de: " + recMeta.reason + " — " + recLabel(recMeta);
  }
  $("recover").addEventListener("click", function () {
    if (!recMeta) return;
    askConfirm("Restaurar a análise guardada? " + recLabel(recMeta) + ". A análise aberta agora passa a ser a cópia de recuperação.", function () {
      readRecovery().then(function (r) {
        if (!r || !r.data) { say("A cópia de recuperação não está mais neste aparelho."); dropRecovery(); return; }
        var had = !noData();
        if (had) protect("restauração");
        try { loadData(r.data); dirty = false; render(); say("Análise restaurada" + (had ? ". A anterior ficou guardada em 📤 Back-up › Recuperação local." : ".")); if (!had) dropRecovery(); }
        catch (e) { say("Não foi possível restaurar esta cópia."); }
      });
    }, "Restaurar");
  });
  // Lembrete discreto de Back-up: alterações sem arquivo de Back-up há 3 dias ou mais.
  function noteChange() { try { if (!localStorage.getItem(CHG_KEY)) localStorage.setItem(CHG_KEY, new Date().toISOString()); } catch (e) {} }
  function renderRemind() {
    var n = 0; try { n = state.cards.length ? A.backupDue(Date.now(), localStorage.getItem(CHG_KEY), localStorage.getItem(SNOOZE_KEY)) : 0; } catch (e) {}
    $("backupRemind").hidden = !n; if (n) $("remindText").textContent = "💾 Há alterações sem Back-up há " + n + " dias.";
  }
  $("remindX").addEventListener("click", function () { try { localStorage.setItem(SNOOZE_KEY, new Date().toISOString()); } catch (e) {} renderRemind(); });
  window.addEventListener("pagehide", function () { if (saveT) { clearTimeout(saveT); saveT = null; try { localStorage.setItem(LS_KEY, JSON.stringify(stamped())); } catch (e) {} } });
  $("recalc").addEventListener("click", function () { fixPeriod(); recalc(); render(); say("Dados recalculados com as mudanças dos cartões."); });
  $("mergePeople").addEventListener("click", function () {
    var ids = state.cards.map(function (p) { return p.id; });
    offerLinks(ids, function (merged) {
      if (!merged) return;
      fixPeriod(); recalc(); touch(); render();
      say(merged + (merged === 1 ? " par de cartões vinculado." : " pares de cartões vinculados."));
    }, function () {
      sheetOpen("Unir publicadores", '<p class="linkhint">Nenhum par pendente com a mesma data de nascimento, anos diferentes e nomes parecidos. Se necessário, edite a data de nascimento nos cartões e tente de novo.</p>');
    });
  });

  // ---------- PDFs, arquivo da Pauta e envio sem fio: cada parte fica no seu arquivo (pdf-export.js, pauta-export.js, drop.js) ----------
  // "host" entrega só leitura do que já foi calculado; state, view e INFO são lidos na hora, porque mudam ao abrir outra análise.
  var host = { $: $, esc: esc, say: say, showSheet: showSheet, sheetOpen: sheetOpen, download: download, slug: slug, today: today, clearList: function () { lastList = null; },
    analysis: analysis, periodLabel: periodLabel, areas: areas, areaName: areaName, noteOf: noteOf, rpYear: rpYear, pioneerGoals: pioneerGoals, hrs: hrs, num1: num1, dash: dash, recKey: recKey,
    desigData: desigData, summaryEntries: summaryEntries, a2Tile: a2Tile, hasTotals: hasTotals, hasS1: hasS1, checkNow: checkNow, checkMark: checkMark, progressVisits: progressVisits, pFmt: pFmt, pPct: pPct, stepTrend: stepTrend,
    ST: ST, IN_TILES: IN_TILES, DESIG_NAMES: DESIG_NAMES, P_ICON: P_ICON, P_LEGEND: P_LEGEND, dropPayload: dropPayload, openReceived: openReceived };
  Object.defineProperty(host, "state", { get: function () { return state; } });
  Object.defineProperty(host, "view", { get: function () { return view; } });
  Object.defineProperty(host, "INFO", { get: function () { return INFO; } });
  var pautaExport = window.AnalisadorPauta(host).pautaExport;
  window.AnalisadorPdf(host);
  // ---------- arquivo para o Circuit Manager (mesmo formato do Conversor S-21 + grupos de campo) ----------
  var CONG_KEY = "s21.cong";
  function openCircuit() {
    if (!state.cards.length) { say("Adicione cartões antes de gerar o arquivo."); return; }
    lastList = null;
    var c = {}; try { c = JSON.parse(localStorage.getItem(CONG_KEY) || "{}"); } catch (e) {}
    if (!c.name && state.congregation) c.name = state.congregation;
    var opts = Object.keys(S.COUNTRIES).map(function (k) { return '<option value="' + k + '"' + (k === (c.country || "BR") ? " selected" : "") + ">" + esc(S.COUNTRIES[k].label) + "</option>"; }).join("");
    var people = S.groupPeople(state.cards).length;
    $("sheetTitle").textContent = "Arquivo Circuit Manager";
    $("sheetBody").innerHTML = '<p class="muted small">' + people + " publicadores, com o grupo de campo de cada um. E-mail, telefones, assistência e privilégios ficam em branco.</p>" +
      '<label class="full">Congregação<input data-cm="name" value="' + esc(c.name || "") + '"></label>' +
      '<label class="full">Número<input data-cm="number" inputmode="numeric" value="' + esc(c.number || "") + '"></label>' +
      '<label class="full">País<select data-cm="country">' + opts + "</select></label>" +
      '<div class="sheetbtns"><button class="ghost" data-pdfcancel>Cancelar</button><button class="primary" data-cmgo>⬇ Baixar</button></div>';
    showSheet();
  }
  $("circuitJson").addEventListener("click", openCircuit);
  $("sheetBody").addEventListener("click", function (e) {
    if (!e.target.closest("[data-cmgo]")) return;
    var v = function (k) { return $("sheetBody").querySelector('[data-cm="' + k + '"]').value; };
    var c = { name: v("name").trim(), number: v("number").replace(/\D/g, ""), country: v("country") };
    try { localStorage.setItem(CONG_KEY, JSON.stringify(c)); } catch (err) {}
    var groupOf = function (p) { return p.area && p.area !== "rp" && p.area !== "in" ? areaName(p.area) : ""; };
    download(JSON.stringify(S.toCircuit(state.cards, { name: c.name, number: c.number, country: c.country, today: new Date(), groupOf: groupOf })), "hourglass-export.json", "application/json;charset=utf-8");
    $("sheet").close(); say("Arquivo do Circuit Manager gerado.");
  });
  /** Escolhas da janela "Enviar para a Pauta"; iguais no arquivo, no envio sem fio e no compartilhar. */
  function pautaOpts() { return { includeDesig: $("pautaDesig").checked, includeS303: !!state.s303 && $("pautaS303").checked }; }
  var s303Back = false, s303Off = false;
  function renderPautaS303() {
    var d = state.s303, box = $("pautaS303"); box.disabled = !d; box.checked = !!d && !s303Off;
    $("s303Sub").textContent = d ? [d.name, d.dates].filter(Boolean).join(" · ") || "Importado" : "Nenhum S-303 importado ainda";
    $("s303Edit").hidden = !d; $("s303Pick").textContent = d ? "Trocar" : "＋ Importar S-303";
  }
  $("pautaS303").addEventListener("change", function () { s303Off = !this.checked; });
  $("s303Edit").addEventListener("click", function () { Import.editS303(); });
  $("s303Pick").addEventListener("click", function () { s303Back = true; $("s303In").click(); });
  $("s303In").addEventListener("change", function (e) { var f = Array.from(e.target.files); e.target.value = ""; if (f.length) addFiles(f, null); });
  $("pautaFile").addEventListener("click", function () {
    if (!state.cards.length) { say("Adicione cartões antes de enviar para a Pauta."); return; }
    download(JSON.stringify(pautaExport(pautaOpts())), "pauta-" + slug(state.congregation) + "-" + today() + ".visitasc", "application/json");
    say("Arquivo gerado. No Visita SC, abra a Pauta › Preparar › Importar do Analisador.");
  });

  // ---------- Ponte Rápida (enviar/receber sem fio) — mesmo formato de src/lib/transfer-drop.ts ----------
  var Drop = window.AnalisadorDrop(host);
  function dropPayload(kind) { return kind === "visitasc" ? JSON.stringify(pautaExport(pautaOpts())) : JSON.stringify(Object.assign(snapshot(), { savedAt: new Date().toISOString() })); }
  function sheetOpen(title, html) { Drop.stopTimer(); $("sheetTitle").textContent = title; $("sheetBody").innerHTML = html; showSheet(); }
  // O "close" do <dialog> chega atrasado: se a janela já reabriu para a etapa seguinte, a etapa nova não pode ser cancelada por ele.
  $("sheet").addEventListener("close", function () { if ($("sheet").open) return; Drop.stop(); finishClosedLink(); cancelStaged(); });
  /** Abre a análise que chegou sem fio (drop.js já conferiu e decifrou o pacote). */
  function openReceived(d) {
    var apply = function () { try { protect("análise recebida"); loadData(d); dirty = false; render(); $("sheet").close(); say("Análise recebida."); } catch (err) { $("dropErr").textContent = "O conteúdo recebido não é uma análise válida."; } };
    if (dirty && !noData()) { $("sheet").close(); askConfirm("Abrir a análise recebida? O que não foi salvo nesta será perdido.", function () { protect("análise recebida"); loadData(d); dirty = false; render(); say("Análise recebida."); }, "Abrir recebida"); }
    else apply();
  }

  // ---------- topo fixo e menus ----------
  function openMenu(id) { if (id === "menuPautaDlg") renderPautaS303(); var d = $(id); if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function closeMenu(d) { if (d.close) d.close(); else d.removeAttribute("open"); }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b && $(b.dataset.go)) $(b.dataset.go).click(); });
  [["menuNew", "menuNewDlg"], ["pautaOut", "menuPautaDlg"], ["menuBackup", "menuBackupDlg"], ["menuPdf", "menuPdfDlg"], ["toolsBtn", "toolsDlg"]].forEach(function (m) { $(m[0]).addEventListener("click", function () { openMenu(m[1]); }); });
  document.querySelectorAll("dialog.menu").forEach(function (d) {
    d.addEventListener("click", function (e) { var b = e.target.closest("button"); if (e.target === d || (b && !b.hasAttribute("data-keep"))) closeMenu(d); }); // data-keep: a resposta aparece no próprio botão
  });
  var confirmFn = null;
  function askConfirm(text, fn, ok) { $("confirmText").textContent = text; $("confirmYes").textContent = ok || "Confirmar"; confirmFn = fn; openMenu("confirmDlg"); }
  $("confirmYes").addEventListener("click", function () { var f = confirmFn; confirmFn = null; if (f) f(); });
  function setTop(open, save) {
    $("topFull").hidden = !open; $("topBar").classList.toggle("mini", !open);
    var t = $("topToggle"); t.textContent = open ? "⌃" : "⌄"; t.setAttribute("aria-expanded", String(open)); t.setAttribute("aria-label", open ? "Recolher topo" : "Expandir topo");
    if (save) try { localStorage.setItem("analisador.topOpen", open ? "1" : "0"); } catch (e) {}
  }
  setTop((function () { try { return localStorage.getItem("analisador.topOpen") !== "0"; } catch (e) { return true; } })(), false);
  $("topToggle").addEventListener("click", function () { setTop($("topFull").hidden, true); if (!$("topFull").hidden) window.scrollTo({ top: 0, behavior: "smooth" }); });
  var autoMini = false, lockUntil = 0;
  window.addEventListener("scroll", function () {
    if (Date.now() < lockUntil) return;
    var y = window.scrollY;
    if (y > 260 && !$("topFull").hidden && !autoMini) {
      var h0 = $("topBar").offsetHeight; autoMini = true; setTop(false, false);
      // keep content still: page got shorter by the collapsed part
      window.scrollTo(0, Math.max(261, y - (h0 - $("topBar").offsetHeight))); lockUntil = Date.now() + 450;
    } else if (y <= 0 && autoMini) { autoMini = false; setTop(true, false); lockUntil = Date.now() + 450; }
  }, { passive: true });

  (async function boot() {
    var d = null;
    try { d = await store.get(); } catch (e) {}
    try { var ls = localStorage.getItem(LS_KEY); if (ls) { d = A.pickCopy(d, JSON.parse(ls)); localStorage.removeItem(LS_KEY); } } catch (e) {}
    if (d) { try { loadData(d); } catch (e) { recalc(); } } else recalc();
    // Atualizar a página (F5) também recalcula, igual a "⟳ Recalcular dados".
    try { fixPeriod(); recalc(); } catch (e) { console.warn("[Analisador] Recalcular ao abrir falhou:", e); }
    render();
    readRecovery().then(function (r) { recMeta = recInfo(r); renderRecovery(); });
  })();
})();
