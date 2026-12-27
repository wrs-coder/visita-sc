(function () {
  window.ANALISADOR_BUILD = 46;
  var A = window.Analisador, S = window.S21;
  var sheetControls = {};
  ["sheetTools", "navPrev", "navNext", "navPos"].forEach(function (id) { sheetControls[id] = document.getElementById(id); });
  var $ = function (id) { return sheetControls[id] || document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var seq = 0;
  function uid(prefix) { seq++; return prefix + Date.now().toString(36) + seq; }

  var state = blank(), dirty = false, addTo = null, replaceId = null, openAreas = {}, openYear = {}, openPeople = {};
  function blank() { return { congregation: "", period: { from: "", to: "" }, studyRule: "last", year: null, preset: "6m", active: "all", groups: [], pioneersNote: "", notes: "", done: {}, prDecisions: {}, notInactive: {}, confirm: {}, desigFilters: A.desigDefaults(), desigDecisions: { ms: {}, el: {} }, totals: { pub: {}, aux: {}, rp: {} }, s88: {}, s1: {}, obsChoice: {}, a2: { list: [], links: {}, date: "" }, recs: {}, reviewed: {}, route: [], importIssues: null, progress: [], progressAuto: { periods: null }, cards: [] }; }
  var INFO = {}, view = [], pend = {}, DOCS_NAME = "S-21 Totais, S-1 e S-88";
  function touch() { dirty = true; noteChange(); scheduleSave(); }
  function effArea(p) { var i = INFO[p.id]; return i && i.inactive ? "in" : p.area; }
  /** Recalcula: situação (inativos) e cópia usada nos resumos, totais e meta. Só aqui os números mudam. */
  function recalc() {
    A.setConfirm(state.confirm || {});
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

  // ---------- leitura dos PDFs (mesma do Conversor S-21) ----------
  async function readPdf(file) {
    var rows = await window.S21Review.read(file, {
      specialPdf: async function (fields, ctx) {
        if (!A.isS88(fields)) return null;
        // A ordem das reuniões muda conforme o modelo do S-88: vale o título impresso acima de cada quadro.
        var sides = null; try { sides = ctx && ctx.layout ? A.s88Sides(await ctx.layout()) : null; } catch (e) { sides = null; }
        return { special: "s88", data: A.parseS88(fields, sides) };
      },
      excelSpecial: window.AnalisadorExcel.read,
      specialText: function (lines) { return window.AnalisadorA2.fromLines(lines) || window.AnalisadorS1.fromLines(lines); }
    });
    return rows.map(function (card) { if (A.isDoc(card)) return card; var total = A.totalsFromCard(card); return total ? { special: "totals", data: total } : card; });
  }
  /** Datas em qualquer formato (inclusive por extenso) → aaaa-mm-dd; o que não for entendido vira aviso. */
  function fixDates(p, fields) {
    p.dateIssues = [];
    [["birth", "900_2_Text_SanSerif", "Nascimento"], ["baptism", "900_5_Text_SanSerif", "Batismo"]].forEach(function (d) {
      var raw = String(fields[d[1]] == null ? "" : fields[d[1]]).trim();
      if (!raw) return;
      var v = A.parseDateAny(raw);
      if (v) p[d[0]] = v; else p.dateIssues.push(d[2] + " não entendido: “" + raw + "”. Corrija como dd/mm/aaaa.");
    });
    if (p.baptism && p.status === "Unbaptized Publisher") p.status = "Baptized Publisher";
    return p;
  }
  function cardKey(p) { return [A.fullName(p).toLowerCase(), p.birth || "", S.serviceYearEnd(p.serviceYear) || p.serviceYear].join("|"); }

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
  /** Escolha já feita para a mesma observação (mesmo tipo, mês e texto) vale de novo: reimportar não pergunta outra vez. */
  function applyChoices(rd) {
    if (!rd || rd.special !== "totals") return rd;
    Object.keys(rd.data.months).forEach(function (k) {
      var m = rd.data.months[k]; if (!A.obsPending(m)) return;
      var c = (state.obsChoice || {})[A.obsKey(rd.data.kind, k, m.note)];
      if (c !== undefined) { m.pick = c; m.count = c === "none" ? null : c; }
    });
    return rd;
  }
  function rememberChoice(kind, k, m) { state.obsChoice = state.obsChoice || {}; state.obsChoice[A.obsKey(kind, k, m.note)] = m.pick; }
  function pendingObs(totals) { var n = 0; ["pub", "aux", "rp"].forEach(function (kd) { Object.keys((totals && totals[kd]) || {}).forEach(function (k) { if (A.obsPending(totals[kd][k])) n++; }); }); return n; }
  var forceYear = null;
  /** Ano escolhido na conferência vale para S-21, S-21 de totais e S-88; sem escolha, fica o ano lido do arquivo. */
  function forceYearOn(rd) {
    if (!forceYear) return rd;
    if (rd.special === "s88") rd.data = A.shiftYearKeys(rd.data, forceYear);
    else if (rd.special === "a2") return rd;
    else if (rd.special === "s1") return rd; // o S-1 traz mês e ano por extenso: nunca é deslocado
    else if (rd.special === "totals") rd.data.months = A.shiftYearKeys(rd.data.months, forceYear);
    else S.setServiceYear(rd, (forceYear - 1) + "/" + forceYear);
    return rd;
  }
  // ---------- importação com conferência: tudo é lido para uma área temporária; a análise só muda ao confirmar ----------
  function badWhy(e) { return e && e.message ? String(e.message) : "Arquivo não reconhecido"; }
  var STALE_IMPORT = "Esta importação não está mais aberta. Importe o arquivo de novo.";
  var BAD_DATA = "não é .json do Circuit Manager/Hourglass nem .xml do TSWin";
  function newStage() { return { cards: [], specials: [], bad: [] }; }
  async function stageFiles(files, area, inactive, st) {
    for (var i = 0; i < files.length; i++) {
      try {
        var rows = await readPdf(files[i]);
        rows.forEach(function (item) { var rd = forceYearOn(item); if (A.isDoc(rd)) { st.specials.push(rd); return; } if (inactive) rd.inactiveFlag = true; st.cards.push({ p: rd, area: A.outOfTotals(rd) ? "rp" : area }); });
      } catch (e) { if (e.name === "AbortError") throw e; console.warn("[Analisador] Arquivo não lido:", e); st.bad.push({ name: files[i].name, why: badWhy(e) }); }
    }
  }
  function cleanIssues(x) {
    if (!x || typeof x !== "object" || !Array.isArray(x.items) || !x.items.length) return null;
    return { at: String(x.at || "").slice(0, 30), items: x.items.filter(Boolean).slice(0, 60).map(function (i) { return { name: String(i.name || "").slice(0, 200), why: String(i.why || "").slice(0, 200) }; }) };
  }
  function specialLabel(rd) { return rd.special === "a2" ? "Petição A-2 (lista do JW Hub)" : rd.special === "s88" ? "S-88 (assistência)" : rd.special === "s1" ? "S-1 (totais enviados à filial)" : "S-21 de totais: " + { pub: "Publicadores", aux: "Pioneiros auxiliares", rp: "Pioneiros regulares" }[rd.data.kind]; }
  var KIND_NAMES = { pub: "Publicadores", aux: "Pioneiros auxiliares", rp: "Pioneiros regulares" };
  /** Pergunta "Qual número conta?" para uma observação com vários números. attr identifica onde gravar a escolha. */
  function obsAsk(m, attr) {
    if (!m || !Array.isArray(m.options) || m.options.length < 2) return "";
    var chip = function (v, txt) { return '<button class="pill" type="button" ' + attr + '="' + v + '" aria-pressed="' + (m.pick === v || (v !== "none" && m.pick === undefined && m.count === v)) + '">' + txt + "</button>"; };
    return '<div class="obsask' + (A.obsPending(m) ? " todo" : "") + '"><b>⚠ Qual número conta?</b><div class="pillrow">' + m.options.map(function (v) { return chip(v, String(v)); }).join("") + chip("none", "Nenhum — deixar em branco") + "</div></div>";
  }
  function specialPreview(rd, idx) {
    if (rd.special === "a2") return '<details class="impcard" open><summary>' + esc(specialLabel(rd)) + " · " + rd.data.list.length + (rd.data.list.length === 1 ? " nome" : " nomes") + (rd.data.date ? " · " + esc(rd.data.date) : "") + '</summary><p class="muted small">Os nomes serão ligados aos cartões S-21. Nenhum relatório ou número muda.</p>' + rd.data.list.map(function (e) { return '<div class="item"><strong>' + esc(e.name) + "</strong>" + (e.role ? "<small>" + esc(e.role) + "</small>" : "") + "</div>"; }).join("") + "</details>";
    var rows = [], data = rd.special === "totals" ? rd.data.months : rd.data;
    Object.keys(data).sort().forEach(function (k) {
      if (rd.special === "s88") ["we", "mw"].forEach(function (side) { var v = data[k][side]; if (v) rows.push("<tr><th>" + esc(A.label(k)) + " · " + (side === "we" ? "Fim de semana" : "Meio de semana") + "</th><td>" + dash(v.meetings) + " reuniões</td><td>" + dash(v.total) + " assistência</td><td>" + dash(v.average) + " média</td></tr>"); });
      else if (rd.special === "s1") { var m = data[k], part = function (o, lbl) { return o ? lbl + " " + dash(o.count) + " rel. · " + dash(o.studies) + " est." + (o.hours != null ? " · " + dash(o.hours) + " h" : "") : lbl + " —"; };
        rows.push("<tr><th>" + esc(A.label(k)) + "</th><td>" + dash(m.active) + " ativos · assist. " + dash(m.weekend) + "</td><td>" + part(m.pub, "Publ.") + "</td><td>" + part(m.aux, "Aux.") + "</td><td>" + part(m.rp, "Reg.") + "</td></tr>"); }
      else { var v = data[k]; rows.push("<tr><th>" + esc(A.label(k)) + "</th><td>" + dash(v.count) + " relataram</td><td>" + dash(v.studies) + " estudos</td><td>" + dash(v.hours) + " horas</td></tr>");
        if (v.options && v.options.length > 1) rows.push('<tr class="obsline"><td colspan="4"><small>Obs.: “' + esc(v.note || "") + "”</small>" + obsAsk(v, 'data-stpick="' + idx + "|" + k + '" data-v') + "</td></tr>"); }
    });
    return '<details class="impcard" open><summary>' + esc(specialLabel(rd)) + '</summary><div class="tscroll"><table class="ttable"><tbody>' + rows.join("") + '</tbody></table></div></details>';
  }
  var staged = null, impTab = "new";
  var IMP_TABS = [["new", "Novos"], ["upd", "Atualizados"], ["same", "Iguais"], ["bad", "Não lidos"]];
  function stagedCount(k) { return k === "bad" ? staged.st.bad.length : staged.items.filter(function (it) { return it.kind === k; }).length; }
  /** Monta o plano (novos, atualizados, iguais, não lidos). Só abre a conferência quando há algo a decidir ou a avisar. */
  function reviewImport(st, always) {
    st.specials.forEach(applyChoices);
    var items = A.importPlan(state.cards, st.cards.map(function (x) { return x.p; }), cardKey);
    items.forEach(function (it) { it.area = st.cards[it.index].area; it.use = true; it.warn = it.old ? A.replaceWarning(it.old, it.card) : ""; });
    staged = { st: st, items: items };
    if (!items.length && !st.specials.length) { var bad = st.bad; staged = null; noteIssues(bad); say(bad.length ? "Nenhum arquivo foi lido. Veja o motivo de cada um em “Pendências › Arquivos não lidos”." : "Nenhum PDF, .json ou .xml encontrado."); render(); return; }
    if (!always && !st.bad.length && !items.some(function (it) { return it.kind === "upd"; })) { applyImport(); return; }
    impTab = IMP_TABS.filter(function (t) { return stagedCount(t[0]); }).map(function (t) { return t[0]; })[0] || "new";
    renderStaged(); showSheet();
  }
  function stagedPend() { return staged ? staged.st.specials.reduce(function (n, rd) { return n + (rd.special === "totals" ? pendingObs((function () { var o = {}; o[rd.data.kind] = rd.data.months; return o; })()) : 0); }, 0) : 0; }
  function looseName() { var g = A.sortGroups(state.groups)[0]; return g ? (g.name || "Grupo sem nome") : A.nextGroupName(state.groups) + " (nova pasta, cartões sem grupo)"; }
  function destName(a) { return String(a || "").indexOf("new:") === 0 ? a.slice(4) + " (novo grupo)" : areaName(a) || looseName(); }
  function renderStaged() {
    if (!staged) return;
    lastList = null; $("sheetTitle").textContent = "Conferir importação";
    var who = function (it) { return "<strong>" + esc(A.fullName(it.card)) + "</strong><small>Cartão " + esc(A.cardYear(it.card) || "?") + " · " + esc(it.kind === "new" ? "→ " + destName(it.area) : areaName(it.old.area) || "Sem grupo") + "</small>"; };
    var list = staged.items.filter(function (it) { return it.kind === impTab; }), body = "";
    if (impTab === "bad") body = staged.st.bad.map(function (b) { return '<div class="item"><strong>' + esc(b.name) + "</strong><small>Não lido: " + esc(b.why) + "</small></div>"; }).join("") + '<p class="muted small">Estes arquivos ficam de fora. Os demais podem ser importados normalmente.</p>';
    else if (impTab === "upd") body = '<p class="muted small">O grupo, as anotações e as decisões da pessoa são preservados nas duas opções.</p>' + list.map(function (it) {
      var n = staged.items.indexOf(it), rows = it.diff.slice(0, 12).map(function (d) { return '<li><span>' + esc(d.label) + "</span><b>" + esc(d.from) + " → " + esc(d.to) + "</b></li>"; }).join("");
      return '<section class="impcard">' + who(it) + (it.warn ? '<p class="pwarn">⚠ ' + esc(it.warn) + "</p>" : "") + '<ul class="impdiff">' + (rows || "<li><span>Outros detalhes do cartão mudaram (marcações internas)</span></li>") + (it.diff.length > 12 ? "<li><span>… e mais " + (it.diff.length - 12) + " diferenças</span></li>" : "") + "</ul>" +
        '<div class="impchoice" role="radiogroup" aria-label="' + esc("O que fazer com o cartão de " + A.fullName(it.card)) + '"><label><input type="radio" name="impuse' + n + '" data-impuse="' + n + '" value="1"' + (it.use ? " checked" : "") + '> Usar importado</label><label><input type="radio" name="impuse' + n + '" data-impuse="' + n + '" value="0"' + (it.use ? "" : " checked") + "> Manter atual</label></div></section>";
    }).join("");
    else body = list.map(function (it) { return '<div class="item">' + who(it) + "</div>"; }).join("") + (impTab === "same" && list.length ? '<p class="muted small">Já estão na análise exatamente assim: nada será duplicado nem alterado.</p>' : "");
    var sp = staged.st.specials.map(specialLabel).filter(function (x, i, a) { return a.indexOf(x) === i; });
    $("sheetBody").innerHTML = '<div class="pillrow imptabs" role="group" aria-label="O que foi lido">' + IMP_TABS.map(function (t) { var c = stagedCount(t[0]); return '<button class="pill" type="button" data-imptab="' + t[0] + '" aria-pressed="' + (impTab === t[0]) + '"' + (c ? "" : " disabled") + ">" + t[1] + "<small>" + c + "</small></button>"; }).join("") + "</div>" +
      '<div class="implist">' + (body || '<p class="muted small">Nada nesta lista.</p>') + "</div>" +
      (sp.length ? '<p class="sectlabel">ASSISTÊNCIA E TOTAIS (À PARTE)</p>' + (stagedPend() ? '<p class="pwarn">⚠ ' + stagedPend() + (stagedPend() === 1 ? " observação tem" : " observações têm") + " mais de um número. Escolha qual conta; sem escolha, o mês fica em branco.</p>" : "") + staged.st.specials.map(specialPreview).join("") : "") +
      '<div class="sheetbtns impfoot"><button class="ghost" type="button" data-stcancel>Cancelar</button><button class="primary" type="button" data-stgo>Confirmar</button></div>';
  }
  function noteIssues(bad) { var had = !!state.importIssues; state.importIssues = bad && bad.length ? cleanIssues({ at: today(), items: bad }) : null; if (had || state.importIssues) touch(); }
  /** Confirma a importação: só aqui a análise muda, depois da cópia de recuperação. */
  function applyImport() {
    var job = staged; if (!job) { if ($("sheet").open) $("sheet").close(); say(STALE_IMPORT); return; } staged = null;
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
    noteIssues(job.st.bad);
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
      if (importInfo.length) parts.push("lidos à parte: " + importInfo.filter(function (x, i) { return importInfo.indexOf(x) === i; }).join(", "));
      if (importWarns.length) parts.push("⚠ " + importWarns.join(" · "));
      say(parts.join(", ")); render();
    });
  }
  function cancelStaged() { if (!staged) return; staged = null; say("Importação cancelada. Nada foi alterado."); }
  function isData(name) { return /\.(json|xml)$/i.test(name || ""); }
  /** Lê .json (Circuit Manager) ou .xml (TSWin) → grupos com cartões prontos. */
  async function readData(file) {
    var text = await file.text();
    if (/\.xml$/i.test(file.name)) return A.fromTswinXml(text, file.name);
    return A.fromCircuitJson(JSON.parse(text), file.name);
  }
  async function addFiles(files, area) {
    var data = files.filter(function (f) { return isData(f.name); });
    if (data.length) { previewImport(files.map(function (f) { return { path: f.name, file: f }; }), area); return; }
    say("Lendo os arquivos…");
    var st = newStage(); try { await stageFiles(files, area, false, st); } catch (e) { say(e.message); return; } say("");
    reviewImport(st, true);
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
      unmarkedHtml(id) + desigHtml(id) + riskHtml(id) +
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
  function desigHtml(id) {
    if (id === "rp" || id === "in" || !state.cards.length) return "";
    var d = desigData(), mine = function (l) { return l.filter(function (x) { return id === "all" || x.area === id; }); };
    var lists = { pr: mine(d.pr), ms: mine(d.ms), el: mine(d.el) };
    var total = lists.pr.length + lists.ms.length + lists.el.length;
    var t = desigTab[id] || (lists.pr.length ? "pr" : lists.ms.length ? "ms" : lists.el.length ? "el" : "pr");
    var pills = A.DESIG_TYPES.map(function (x) { return '<button class="pill" data-dtab="' + x.key + '" aria-pressed="' + (x.key === t) + '">' + x.label + " " + lists[x.key].length + "</button>"; }).join("");
    var nf = activeFilters(t), other = ((state.desigFilters || {})[t] || {}).other || "";
    var body = lists[t].map(function (x) {
      var sub = esc(areaName(x.area)) + " · " + esc(x.why) + (x.months ? " (" + esc(x.months.map(function (m) { return A.label(m).split(" ")[0].slice(0, 3).toLowerCase(); }).join(", ")) + ")" : "") + (x.flags.length ? ' · <span class="dflag">' + esc(x.flags.join(", ")) + "</span>" : "");
      var acts = t === "pr" ? '<button class="primary" data-pr="mark">Marcar como Pioneiro Regular</button><button class="soft" data-pr="pot">Tem potencial para PR</button><button class="link" data-pr="ign">Ignorar</button>'
        : '<button class="soft" data-d="pot">Tem potencial para ' + (t === "ms" ? "servo" : "ancião") + '</button><button class="link" data-d="ign">Ignorar</button>';
      return '<div class="pritem" ' + (t === "pr" ? 'data-prkey="' : 'data-dtype="' + t + '" data-dkey="') + esc(x.key) + '"><button class="item tap" data-person="' + esc(x.id) + '"><strong>' + esc(x.name) + "</strong><small>" + sub + "</small></button>" +
        '<div class="practs">' + acts + "</div></div>";
    }).join("");
    var dOpen = true; try { dOpen = localStorage.getItem("analisador.desigOpen") !== "0"; } catch (e) {}
    return '<details class="risk prcand desig"' + (dOpen ? " open" : "") + ' ontoggle="try{localStorage.setItem(\'analisador.desigOpen\',this.open?\'1\':\'0\')}catch(e){}"><summary class="dsum"><strong>✦ Potenciais designações (' + total + ")</strong></summary>" +
      '<div class="pillrow dpills" role="group" aria-label="Tipo de designação">' + pills + "</div>" +
      '<button class="dfilter" data-dfilter="' + t + '"><span>Filtros · ' + esc(DESIG_NAMES[t]) + "</span><span>" + (nf ? nf + (nf === 1 ? " ativo" : " ativos") : "nenhum") + " ›</span></button>" +
      (other ? '<p class="muted small dother">Outro: ' + esc(other) + "</p>" : "") +
      (body || '<p class="muted small">Ninguém encontrado com essas regras.</p>') + decidedHtml(t, id) + (id === "all" ? recsHtml() : "") + "</details>";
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
    $("sheetBody").innerHTML = '<div class="filters" data-ftype="' + t + '">' + html + "</div>";
    lastList = null; showSheet();
  }
  $("sheetBody").addEventListener("click", function (e) {
    var box = e.target.closest(".filters"); if (!box) return;
    var t = box.dataset.ftype, ax = e.target.closest("[data-faux]");
    if (ax) { box.querySelectorAll("[data-faux]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === ax)); }); return; }
    if (e.target.closest("[data-fclear]")) { state.desigFilters = state.desigFilters || A.desigDefaults(); state.desigFilters[t] = A.desigDefaults()[t]; touch(); $("sheet").close(); render(); return; }
    if (e.target.closest("[data-fapply]")) {
      var f = A.desigDefaults()[t];
      box.querySelectorAll("[data-f]").forEach(function (el) { f[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value.trim(); });
      var on = box.querySelector('[data-faux][aria-pressed="true"]'); if (on) f.aux = on.dataset.faux;
      state.desigFilters = state.desigFilters || A.desigDefaults(); state.desigFilters[t] = f;
      touch(); $("sheet").close(); render();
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
    return '<div class="area" data-a="all">' + desigHtml("all") + riskHtml("all") + '<div class="arow"><button class="soft" data-view aria-expanded="' + open + '">' + (open ? "Ocultar cartões" : "Ver cartões") + "</button></div>" +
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
    var secs = A.TOTAL_SECTIONS.filter(function (s) { return state.active === "in" ? s.key !== "rp" : state.active === "rp" ? s.key === "rp" : state.active === "all" ? true : s.key !== "rp"; });
    var head = '<tr class="inp"><th></th>' + t.months.map(function (k) { return "<th>" + A.label(k).replace(/ \d\d(\d\d)$/, " $1") + "</th>"; }).join("") + "<th>Total</th></tr>";
    var body = secs.map(function (s) {
      return '<tr class="sec inp"><th colspan="' + (t.months.length + 2) + '">' + esc(s.label) + "</th></tr>" + s.rows.map(function (r) {
        var vals = t.months.map(function (k) { return t.rows[k][r[0]]; });
        var tot = String(A.totalOf(t, r[0]));
        return '<tr class="inp"><th>' + esc(r[1]) + "</th>" + vals.map(function (v) { return "<td>" + (Math.round(v * 10) / 10) + "</td>"; }).join("") + "<td><b>" + tot + "</b></td></tr>";
      }).join("");
    }).join("");
    $("totalsTable").innerHTML = "<thead>" + head + "</thead><tbody>" + body + "</tbody>";
    $("totalsNote").textContent = "Período avaliado: " + periodLabel() + ". " + A.TOTAL_NOTE;
    $("totalsTitle").textContent = "Totais mensais — " + (state.active === "all" ? "Geral" : areaName(state.active));
  }

  // ---------- S-88 e conferência dos S-21 de totais (só no Geral) ----------
  function shortM(k) { return A.label(k).split(" ")[0].toLowerCase() + " " + k.slice(2, 4); }
  function dash(v) { return v == null ? "—" : String(v).replace(".", ","); }
  function hasS1() { return Object.keys(state.s1 || {}).length > 0; }
  function noData() { return !state.cards.length && !hasTotals() && !hasS1() && !a2Has() && !Object.keys(state.s88 || {}).length; }
  function hasTotals() { var t = state.totals || {}; return ["pub", "aux", "rp"].some(function (k) { return t[k] && Object.keys(t[k]).length; }); }
  function renderExtras() {
    var geral = state.active === "all", per = { from: state.period.from, to: state.period.to };
    var att = geral && state.s88 && Object.keys(state.s88).length ? A.attendance(state.s88, view, per) : null;
    var hasS88 = !!(state.s88 && Object.keys(state.s88).length);
    $("attBox").hidden = state.active !== "all";
    if (!(att && att.has)) $("attTable").innerHTML = '<tbody><tr><td class="muted">' + (hasS88 ? "Sem dados neste período." : "Nenhum S-88 importado. Importe em 📁 Nova análise.") + "</td></tr></tbody>";
    if (att && att.has) {
      $("attTable").innerHTML = '<thead><tr><th></th><th>Fim sem.</th><th>Meio sem.</th><th>Publ.</th><th>Estudos</th></tr></thead><tbody>' +
        '<tr class="avg inp"><th>Média</th><td><b>' + dash(att.avg.we) + "</b></td><td><b>" + dash(att.avg.mw) + "</b></td><td><b>" + dash(att.avg.pubs) + "</b></td><td><b>" + dash(att.avg.studies) + "</b></td></tr>" +
        att.rows.map(function (r) { return '<tr class="inp"><th>' + shortM(r.month) + "</th><td>" + dash(r.we == null ? null : Math.round(r.we * 10) / 10) + "</td><td>" + dash(r.mw == null ? null : Math.round(r.mw * 10) / 10) + "</td><td>" + dash(r.pubs) + "</td><td>" + dash(r.studies) + "</td></tr>"; }).join("") + "</tbody>";      var pt = function (lbl, v, p) { return '<div class="atile ' + A.attendanceTone(p) + '"><small>' + lbl + "</small><b>" + dash(v) + " de " + dash(att.avg.potential) + "</b><span>" + (p == null ? "—" : p + "%") + "</span></div>"; };
            var box = $("attPot"); if (!box) { box = document.createElement("div"); box.id = "attPot"; $("attTable").parentNode.insertBefore(box, $("attTable")); }
      box.innerHTML = '<div class="apot">' + pt("Fim de semana", att.avg.we, att.avg.pctWe) + pt("Meio de semana", att.avg.mw, att.avg.pctMw) + '</div><p class="muted small">Potencial = publicadores (inclui pioneiros, anciãos e servos) + estudos bíblicos. 🟢 80% ou mais · 🟠 60–79% · 🔴 abaixo de 60%.</p>';
    } else if ($("attPot")) $("attPot").innerHTML = "";
    var chk = geral && (hasTotals() || hasS1()) ? checkNow() : null;
    $("checkBox").hidden = state.active !== "all";
    var any = hasTotals() || hasS1();
    if (!(chk && chk.rows.length)) { $("checkSum").textContent = pendingObs(state.totals) ? "⚠ " + pendingObs(state.totals) + " obs. para decidir" : ""; $("checkTable").innerHTML = '<tbody><tr><td class="muted">' + (any ? "Sem dados neste período." : "Nenhum S-21 de totais nem S-1 importado. Importe ou digite na pasta “" + DOCS_NAME + "”.") + "</td></tr></tbody>"; }
    if (chk && chk.rows.length) {
      var diffs = chk.rows.filter(function (r) { return r.bad; }).length, cmp = chk.rows.some(function (r) { return checkSources(r) > 1; }), po = pendingObs(state.totals);
      $("checkSum").textContent = (!cmp ? "Importe também os cartões das pessoas para comparar." : diffs ? "⚠ " + diffs + (diffs === 1 ? " diferença" : " diferenças") : "✓ tudo confere") + (po ? " · ⚠ " + po + " obs. para decidir" : "");
      var cols = chk.hasS1 ? 5 : 4;
      $("checkTable").innerHTML = "<thead><tr><th></th><th>S-21</th>" + (chk.hasS1 ? "<th>S-1</th>" : "") + "<th>Soma</th><th>Dif.</th></tr></thead><tbody>" + chk.months.map(function (k) {
        return '<tr class="sec inp"><th colspan="' + cols + '">' + esc(A.label(k)) + "</th></tr>" + chk.rows.filter(function (r) { return r.month === k; }).map(function (r) {
          return '<tr class="inp"><th>' + esc(r.label) + "</th><td>" + dash(r.card) + "</td>" + (chk.hasS1 ? "<td>" + dash(r.s1) + "</td>" : "") + "<td>" + dash(r.sum) + "</td><td>" + checkMark(r, true) + "</td></tr>";
        }).join("");
      }).join("") + "</tbody>";
    }
  }
  function checkNow() { return A.totalsCheck(view, state.totals, { from: state.period.from, to: state.period.to, s88: state.s88 }, state.s1); }
  function checkSources(r) { return [r.card, r.s1, r.sum].filter(function (x) { return x != null; }).length; }
  /** ✓ quando as fontes presentes conferem; ⚠ (com a diferença para a soma, se houver) quando não; — com uma só fonte. */
  function checkMark(r, html) {
    if (checkSources(r) < 2) return "—";
    var txt = r.bad ? "⚠" + (r.diff ? " " + (r.diff > 0 ? "+" : "") + dash(r.diff) : "") : "✓";
    return html ? '<span class="' + (r.bad ? "warnc" : "okc") + '">' + txt + "</span>" : txt;
  }

  // ---------- pioneiros regulares: meta anual ----------
  function rpYear() { return state.preset === "year" && state.year ? state.year : A.yearOfMonth(state.period.to); }
  function hrs(n) { return (Math.round(n * 10) / 10).toString().replace(".", ",") + " h"; }
  function rpRows(r) {
    return r.list.map(function (x) {
      var cls = x.consideration ? "" : x.diff < 0 ? "warn" : "ok", sign = x.consideration ? "Consideração especial" : x.diff < 0 ? "⚠ −" + hrs(-x.diff) : "✓ +" + hrs(x.diff);
      return '<div class="item tap goal" role="button" tabindex="0" data-person="' + esc(x.id) + '"><div class="gtop"><strong>' + esc(x.name) + (x.late ? ' <small>(iniciou em ' + esc(A.label(x.start)) + ")</small>" : "") + '</strong><span class="badge ' + cls + '">' + sign + "</span></div>" +
        "<p>Feitas " + hrs(x.done) + " · Meta até agora " + hrs(x.goalNow) + (x.late ? " · Meta do ano " + hrs(x.goalYear) + " (" + (x.goalYear / 50) + " meses × 50)" : "") + "</p>" +
        "<p>Média " + hrs(x.avg) + "/mês" + (x.left ? " · precisa " + hrs(x.need) + "/mês até agosto" : "") + "</p>" +
        (((!x.consideration && x.shortYear) || x.prevMissing) ? '<details class="lowm shortd" onclick="event.stopPropagation()"><summary><b>⚠ (Ano anterior faltou: ' + hrs(!x.consideration && x.shortYear ? x.missing : x.prevMissing) + ")</b></summary>" + (!x.consideration && x.shortYear ? x.low : x.prevLow).map(function (l) { return "<p><b>" + esc(A.label(l.month)) + "</b> " + (l.hours == null ? "sem horas" : hrs(l.hours)) + "</p>"; }).join("") + "</details>" : "") +
        (x.low && x.low.length && !x.shortYear ? '<div class="lowm"><small>Abaixo de 50 h:</small>' + x.low.map(function (l) { return "<p><b>" + esc(A.label(l.month)) + "</b> " + (l.hours == null ? "sem horas" : hrs(l.hours)) + (l.comments ? " · “" + esc(l.comments) + "”" : "") + "</p>"; }).join("") + "</div>" : "") + "</div>";
    }).join("");
  }
  function renderGoals() {
    var box = $("rpBox");
    var y = rpYear();
    if (state.active !== "rp" || !y) { box.hidden = true; return; }
    var r = A.pioneerYear(view, y);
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
  function tilesFor() { return state.active === "rp" ? A.RP_TILES : state.active === "in" ? IN_TILES : A.TILES; }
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
    if ((scope || "all") === "rp") return A.analyzeRp(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule }, rpYear());
    return A.analyze(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule, area: scope || "all" });
  }
  function renderSummary() {
    $("summaryBox").hidden = (!state.cards.length && !a2Has()) || state.active === "docs";
    var n = A.people(cardsOf(state.active)).length;
    $("sumTitle").textContent = "Resumo — " + (state.active === "all" ? "Geral (toda a congregação)" : areaName(state.active) + " · " + n + (n === 1 ? " pessoa" : " pessoas"));
    var oldRemove = $("summaryBox").querySelector("[data-removegroup]"); if (oldRemove) oldRemove.remove();
    if ($("area").querySelector("[data-delgroup]")) { var rm = document.createElement("button"); rm.type = "button"; rm.className = "link"; rm.dataset.removegroup = "1"; rm.textContent = "Remover grupo"; $("areaPdf").before(rm); }
    $("rule").innerHTML = A.STUDY_RULES.map(function (r) { return '<option value="' + r.key + '"' + (r.key === state.studyRule ? " selected" : "") + ">" + esc(r.label) + "</option>"; }).join("");
    $("rule").closest("label").hidden = state.active === "in";
    var ab = $("areaPdf"); ab.hidden = state.active === "in";
    ab.textContent = state.active === "all" ? "📄 PDF dos grupos" : state.active === "rp" ? "📄 PDF dos pioneiros" : "📄 PDF deste grupo";
    if (!state.cards.length && !a2Has()) return;
    var r = analysis(state.active);
    var tiles = tilesFor(), byKey = {}; tiles.forEach(function (t) { byKey[t.key] = t; });
    var cnt = {}, hints = {}; tiles.forEach(function (t) { cnt[t.key] = r.counts[t.key]; hints[t.key] = t.hint; });
    // Cards inteligentes: o subtítulo resume listas que já existem (nenhum cálculo novo).
    if (byKey.aux) hints.aux = A.apptSub(r.lists.apptAux || []);
    if (byKey.studies) { var ns = A.apptSub(r.lists.apptNoStudies || []); hints.studies = ns ? "Sem estudos: " + ns : ""; }
    if (state.active !== "in") {
      if (state.active === "all") { var rs = rpSum(); byKey.rpAll = { key: "rpAll", label: "Pioneiros regulares", list: true }; cnt.rpAll = rs.count; hints.rpAll = rs.sub; }
      byKey.inactive = { key: "inactive", label: "Inativos", list: true }; cnt.inactive = inactiveList(state.active).length;
    }
    var inner = function (n, label, hint) { return "<b>" + n + "</b><span>" + esc(label) + "</span>" + (hint ? "<small>" + esc(hint) + "</small>" : ""); };
    var aria = function (t) { return ' data-tile="' + t.key + '" aria-label="' + esc(t.label + ": " + cnt[t.key] + ". Ver lista") + '">' + inner(cnt[t.key], t.label, hints[t.key]); };
    var one = function (t) { return t.list ? '<button class="tile"' + aria(t) + "</button>" : '<div class="tile">' + inner(cnt[t.key], t.label, hints[t.key]) + "</div>"; };
    var half = function (t) { return '<button class="half" type="button"' + aria(t) + "</button>"; };
    // "Anciãos e servos como P.A." e "sem estudos" vivem dentro dos cards inteligentes (continuam no PDF e na Pauta).
    var used = { apptAux: 1, apptNoStudies: 1, rpAll: 1, inactive: 1 }, out = [];
    // Cards duplos: duas informações irmãs no mesmo card, cada metade com o seu próprio toque.
    DUO.forEach(function (d) { if (!byKey[d[0]] || !byKey[d[1]]) return; used[d[0]] = used[d[1]] = 1; out.push('<div class="tile duo">' + half(byKey[d[0]]) + half(byKey[d[1]]) + "</div>"); });
    tiles.forEach(function (t) { if (!used[t.key]) out.push(one(t)); });
    if (state.active !== "in") {
      var a = a2Has() ? a2Sum(state.active) : null, miss = a ? a.unmatched.length : 0;
      out.push('<button class="tile" data-tile="a2" aria-label="' + esc("Petição A-2: " + (a ? a.count : "lista não importada") + ". Ver lista") + '">' + inner(a ? a.count : "—", "Petição A-2", a ? [a.sub, miss ? miss + " sem cartão" : ""].filter(Boolean).join(" · ") : "Importe a lista do JW Hub") + "</button>");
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
  var listFilter = { elder: false, ms: false, noStudies: false };
  function lfPill(k, label, on) { return '<button class="pill" type="button" data-lf="' + k + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>"; }
  function a2Has() { return !!(state.a2 && Array.isArray(state.a2.list) && state.a2.list.length); }
  function a2Sum(scope) { return A.a2Summary(view, state.a2, scope || "all"); }
  function a2Ids() { if (!a2Cache) a2Cache = a2Has() ? a2Sum("all").ids : {}; return a2Cache; }
  function rpSum() { return A.rpSummary(view, { from: state.period.from, to: state.period.to, studyRule: state.studyRule }); }
  function scopeName() { return state.active === "all" ? "Geral" : areaName(state.active); }
  function listRow(i) { return '<button class="item tap" data-person="' + esc(i.id) + '"><strong>' + esc(i.name) + "</strong><small>" + esc(areaName(i.area)) + "</small><p>" + esc(i.detail) + "</p></button>"; }
  function openA2() {
    $("sheetTitle").textContent = "Petição A-2 · " + scopeName() + (state.a2 && state.a2.date ? " · lista de " + state.a2.date : "");
    if (!a2Has()) { $("sheetBody").innerHTML = '<p class="muted">Nenhuma lista importada ainda.</p><p class="muted small">No JW Hub, abra “Registros de pessoa”, filtre por “Petição para Fazer Mais no Serviço” e guarde em PDF. Depois traga esse PDF por “Importar S-21”: o Analisador liga cada nome ao cartão S-21 da pessoa, sem mudar relatórios nem números.</p>'; return; }
    var a = a2Sum(state.active), geral = state.active === "all";
    var free = geral && a.unmatched.length ? A.people(view).filter(function (h) { return !a.ids[h.main.id]; }).map(function (h) { return { k: A.reviewKey(h), name: h.name, area: areaName(h.area) }; }).sort(function (x, y) { return x.name.localeCompare(y.name, "pt"); }) : [];
    var opts = free.map(function (f) { return '<option value="' + esc(f.k) + '">' + esc(f.name + (f.area ? " · " + f.area : "")) + "</option>"; }).join("");
    $("sheetBody").innerHTML = '<p class="muted small">' + esc(a.count + (geral ? " de " + a.total + " nomes da lista ligados a cartões" : a.count === 1 ? " pessoa deste grupo na lista" : " pessoas deste grupo na lista") + (a.sub ? " · " + a.sub : "")) + "</p>" +
      (a.list.length ? a.list.map(function (i) { return i.how === "exact" ? listRow(i) : '<div class="a2row">' + listRow(i) + '<button class="back" type="button" data-a2un="' + esc(A.a2Key(i.entry)) + '">Desvincular</button></div>'; }).join("") : '<p class="muted">Ninguém ' + (geral ? "vinculado ainda." : "deste grupo na lista.") + "</p>") +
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
  function periodLabel() { return state.period.from ? A.label(state.period.from) + " a " + A.label(state.period.to) : ""; }
  function openList(key) {
    if (key === "a2") { openA2(); lastList = key; showSheet(); return; }
    if (key === "rpAll") {
      var rs = rpSum(); $("sheetTitle").textContent = "Pioneiros regulares · Geral" + (rs.sub ? " · " + rs.sub : "");
      $("sheetBody").innerHTML = rs.list.length ? rs.list.map(listRow).join("") : '<p class="muted">Nenhum cartão na pasta Pioneiros regulares.</p>';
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
    $("sheetTitle").textContent = label + " · " + (state.active === "all" ? "Geral" : areaName(state.active)) + " · " + periodLabel();
    $("sheetBody").innerHTML = head + (items.length ? items.map(listRow).join("") : '<p class="muted">Ninguém neste período.</p>');
    lastList = key; showSheet();
  }
  var lastList = null, pending = null, pendingLink = null, pendingExtras = [], pendingBad = [];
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
  function s21Of(name) {
    var h = A.people(state.cards).filter(function (x) { return recKey(x.name) === recKey(name); })[0]; if (!h) return null;
    var cards = state.cards.filter(function (p) { return Object.keys(h.months).some(function (k) { return h.months[k].p === p; }) || p === h.main; });
    cards.sort(function (a, b) { return (A.cardYear(b) || 0) - (A.cardYear(a) || 0); });
    var p = h.main;
    return { name: h.name, birth: p.birth || "", baptism: h.baptism || "", sex: p.sex === "Male" ? "M" : p.sex === "Female" ? "F" : "", group: areaName(h.area) || "", appt: p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "", status: ST[A.statusOf(p)] || "",
      cards: cards.map(function (q) {
        var tot = 0;
        return { year: A.cardYear(q) || null, rows: q.months.map(function (m, j) { if (m.hours != null) tot += Number(m.hours) || 0; return [S.MONTHS[j], !!m.participated, m.studies != null ? String(m.studies) : "", !!m.auxiliary, m.hours != null ? String(m.hours) : "", String(m.comments || "")]; }), total: tot ? String(tot) : "" };
      }) };
  }
  var LIST_KEYS = ["newUnbap", "newBap", "irregular", "apptAux", "apptNoStudies", "aux", "below", "short600", "inBap", "inUnbap", "elderRp", "msRp"];
  var S21_KEYS = ["irregular", "inBap", "inUnbap", "below", "short600", "apptNoStudies"];
  function num1(n) { return String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ","); }
  function pautaExport() {
    var per = { from: state.period.from, to: state.period.to }, secs = [];
    var ids = [{ id: "all", name: "Geral" }].concat(areas());
    var s21map = {}, s21n = 0, hideNoSt = !pdfPrefs().apptNoStudies;
    var refOf = function (name) { var k = recKey(name); if (!s21map[k] && s21n < 200) { var c = s21Of(name); if (c) { s21map[k] = c; s21n++; } } return s21map[k] ? k : ""; };
    secs.push({ key: "summary", title: "Resumo dos grupos", pages: ids.map(function (a) {
      var r = analysis(a.id), tiles = (a.id === "rp" ? A.RP_TILES : a.id === "in" ? IN_TILES : A.TILES).filter(function (t) { return !(hideNoSt && t.key === "apptNoStudies"); }), blocks = [];
      blocks.push({ t: "tiles", items: tiles.map(function (t) {
        var it = { key: t.key, label: t.label, value: String(r.counts[t.key] == null ? 0 : r.counts[t.key]) }, l = (r.lists || {})[t.key];
        if (S21_KEYS.indexOf(t.key) >= 0 && l && l.length) it.people = l.slice(0, 60).map(function (x) { return { name: x.name, detail: String(x.detail || (a.id === "all" ? areaName(x.area) : "")), ref: refOf(x.name) }; });
        return it;
      }) });
      tiles.forEach(function (t) { var l = (r.lists || {})[t.key]; if (LIST_KEYS.indexOf(t.key) >= 0 && l && l.length) blocks.push({ t: "list", title: t.label, items: l.map(function (x) { return { name: x.name, detail: String(x.detail || (a.id === "all" ? areaName(x.area) : "")) }; }) }); });
      var note = String(noteOf(a.id) || "").trim(); if (note) blocks.push({ t: "text", title: "Anotações", text: note });
      return { label: a.id === "rp" ? "Pioneiros" : a.name, blocks: blocks };
    }), s21: s21map });
    var mpages = ids.filter(function (a) { return a.id !== "in"; }).map(function (a) {
      var tt = A.monthlyTotals(view, { from: per.from, to: per.to, area: a.id }); if (!tt.months.length) return null;
      var rows = [];
      totalsSecs(a.id).forEach(function (sx) { rows.push([sx.label]); sx.rows.forEach(function (rw) { var tv = A.totalOf(tt, rw[0]); rows.push([rw[1]].concat(tt.months.map(function (k) { return num1(tt.rows[k][rw[0]]); })).concat([tv === "" ? "" : num1(tv)])); }); });
      return { label: a.id === "rp" ? "Pioneiros" : a.name, blocks: [{ t: "table", head: [""].concat(tt.months.map(function (k) { return A.label(k); })).concat(["Total"]), rows: rows }] };
    }).filter(Boolean);
    // Totais mensais de cada grupo também dentro do "Resumo do grupo" (o SC escolhe os subcards no Visita SC).
    mpages.forEach(function (mp) { secs[0].pages.forEach(function (sp) { if (sp.label === mp.label) sp.blocks.push({ t: "table", title: "Totais mensais", head: mp.blocks[0].head, rows: mp.blocks[0].rows }); }); });
    if (mpages.length) secs.push({ key: "monthly", title: "Totais mensais", pages: mpages });
    var y = rpYear();
    if (y) {
      var pr = A.pioneerYear(view, y).list.filter(function (x) { return x.area === "rp"; });
      if (pr.length) secs.push({ key: "pr", title: "Pioneiros regulares · meta 600 h", pages: [{ label: "Ano " + y, blocks: [{ t: "list", title: "Ano de serviço " + y, items: pr.map(function (x) { return { name: x.name, detail: "Feitas " + num1(x.done) + " h · meta até agora " + num1(x.goalNow) + " h · " + (x.consideration ? "Consideração especial · diferença " + num1(x.diff) : x.diff < 0 ? "⚠ faltam " + num1(-x.diff) : "✓ +" + num1(x.diff)) + " h" + ((!x.consideration && x.shortYear) || x.prevMissing ? " · ⚠ ano anterior faltou " + num1(!x.consideration && x.shortYear ? x.missing : x.prevMissing) + " h" : "") }; }) }] }] });
    }
    var d = desigData(), dp = A.DESIG_TYPES.map(function (t) { return { label: t.label, blocks: d[t.key].length ? [{ t: "list", title: DESIG_NAMES[t.key], items: d[t.key].map(function (x) { return { name: x.name, detail: areaName(x.area) + " · " + x.why + (x.flags.length ? " · " + x.flags.join(", ") : "") }; }) }] : [{ t: "text", text: "Ninguém encontrado com essas regras." }] }; });
    secs.push({ key: "desig", title: "Potenciais designações", pages: dp });
    if (hasTotals() || hasS1()) {
      var chk = checkNow();
      if (chk.rows.length) secs.push({ key: "totalsCheck", title: "Conferência dos totais", pages: [{ label: "Geral", blocks: [{ t: "table", head: chk.hasS1 ? ["", "S-21", "S-1", "Soma", "Dif."] : ["", "Cartão", "Soma", "Dif."], rows: chk.months.reduce(function (acc, k) { acc.push([A.label(k)]); chk.rows.filter(function (r) { return r.month === k; }).forEach(function (r) { acc.push([r.label, dash(r.card)].concat(chk.hasS1 ? [dash(r.s1)] : []).concat([dash(r.sum), checkMark(r, false)])); }); return acc; }, []) }] }] });
    }
    var att = state.s88 && Object.keys(state.s88).length ? A.attendance(state.s88, view, per) : null;
    if (att && att.has) secs.push({ key: "s88", title: "Assistência às reuniões (S-88)", pages: [{ label: "Geral", blocks: [{ t: "table", head: ["", "Fim sem.", "Meio sem.", "Publ.", "Estudos"], rows: [["Média", dash(att.avg.we), dash(att.avg.mw), dash(att.avg.pubs), dash(att.avg.studies)]].concat(att.rows.map(function (r) { return [A.label(r.month), dash(r.we), dash(r.mw), dash(r.pubs), dash(r.studies)]; })) }] }] });
    var recs = Object.keys(state.recs || {}).map(function (k) {
      var r = state.recs[k], main = s21Of(r.name); if (!main) return null;
      var h = A.people(state.cards).filter(function (x) { return recKey(x.name) === k; })[0];
      return { name: main.name, purpose: r.purpose, fieldGroup: h ? areaName(h.area) : "", family: r.family.slice(), s21: [main].concat(r.family.map(s21Of).filter(Boolean)) };
    }).filter(Boolean);
    var pc = progressVisits();
    if (pc.visits.length >= 2) {
      var sh = pc.visits.map(function (v) { return A.visitShort(v) + (v.current ? " (atual)" : ""); });
      secs.push({ key: "progress", title: "Progresso das visitas", pages: [
        { label: "Resumo", blocks: [
          { t: "tiles", items: pc.rows.map(function (r) { return { key: r.key, label: r.label, value: (P_ICON[r.trend] ? P_ICON[r.trend] + " " : "") + pFmt(r.first, r.dec) + "→" + pFmt(r.last, r.dec) }; }) },
          { t: "list", title: "Variação de " + sh[0] + " a " + sh[sh.length - 1], items: pc.rows.map(function (r) { return { name: r.label, detail: (P_ICON[r.trend] ? P_ICON[r.trend] + " " : "") + pPct(r.pct) + " · " + pFmt(r.first, r.dec) + " → " + pFmt(r.last, r.dec) }; }) },
          { t: "text", title: "Legenda", text: P_LEGEND }
        ] },
        { label: "Gráficos", blocks: pc.rows.map(function (r) { return { t: "list", title: r.label, items: pc.visits.map(function (v, i) { var y = r.values[i], n = y == null || !r.max ? 0 : Math.max(1, Math.round(y / r.max * 10)), st = r.steps[i]; return { name: sh[i], detail: "█".repeat(n) + "░".repeat(10 - n) + " " + pFmt(y, r.dec) + (st != null ? " (" + (P_ICON[stepTrend(r, st)] || "") + " " + pPct(st) + ")" : "") }; }) }; }) },
        { label: "Tabela", blocks: [{ t: "table", head: [""].concat(sh).concat(["%"]), rows: pc.rows.map(function (r) { return [r.label].concat(r.values.map(function (y) { return pFmt(y, r.dec); })).concat([(P_ICON[r.trend] || "") + " " + pPct(r.pct)]); }) }] }
      ] });
    }
    return { app: "visitasc-analise", version: 1, congregation: state.congregation, period: periodLabel(), createdAt: new Date().toISOString(), sections: secs, recs: recs };
  }
  // ---------- ⚖️ Progresso: compara a visita atual com até 5 visitas anteriores (.json do Back-up) ----------
  var P_ICON = { good: "🟢", bad: "🔴", same: "⚪" };
  var P_LEGEND = "🟢 melhorou · 🔴 piorou · ⚪ igual. Em Irregulares e Inativos, diminuir é bom (verde). A porcentagem compara a primeira com a última visita.";
  function pFmt(y, dec) { return y == null ? "—" : dec ? num1(y) : String(y); }
  function pDiff(d) { return (d > 0 ? "+" : d < 0 ? "−" : "") + num1(Math.abs(d)); }
  function pPct(p) { return p == null ? "—" : (p > 0 ? "+" : "") + num1(p) + "%"; }
  function stepTrend(r, st) { return st == null ? "" : st === 0 ? "same" : (st > 0) === r.up ? "good" : "bad"; }
  function cleanProgress(list) {
    return (Array.isArray(list) ? list : []).filter(function (v) { return v && typeof v === "object" && /^\d{4}-\d{2}$/.test(v.from) && /^\d{4}-\d{2}$/.test(v.to) && v.values && typeof v.values === "object"; }).slice(0, A.MAX_VISITS - 1).map(function (v) {
      var vals = {}; A.PROGRESS_METRICS.forEach(function (m) { var y = v.values[m.key]; vals[m.key] = typeof y === "number" && isFinite(y) ? y : null; });
      var o = { congregation: String(v.congregation || "").slice(0, 120), from: v.from, to: v.to, months: Number(v.months) || 0, values: vals };
      if (Number(v.span) > 0) o.span = Number(v.span); if (typeof v.people === "number" && isFinite(v.people)) o.people = v.people; // cobertura: só nos Back-ups novos
      return o;
    });
  }
  // Períodos sugeridos pelos próprios cartões. periods === null: sugestão automática; lista: ajustada pelo usuário.
  function cleanAuto(a) {
    var ok = function (x) { return x && /^\d{4}-\d{2}$/.test(x.from) && /^\d{4}-\d{2}$/.test(x.to) && x.from <= x.to; };
    return { periods: a && Array.isArray(a.periods) ? a.periods.filter(ok).slice(0, A.MAX_VISITS - 1).map(function (x) { return { from: x.from, to: x.to }; }) : null };
  }
  function overlaps(a, b) { return a.from <= b.to && a.to >= b.from; }
  /** Períodos sugeridos que valem agora: fora os que encostam na visita atual ou num Back-up (o Back-up vence). */
  function autoPeriods() {
    var per = state.period;
    if (!state.cards.length || !per || !per.from || !per.to) return [];
    var a = cleanAuto(state.progressAuto), backs = state.progress || [];
    var list = (a.periods || A.suggestVisits(state.cards, per)).filter(function (x) { return !overlaps(x, per) && !backs.some(function (b) { return overlaps(x, b); }); });
    list.sort(function (x, y) { return x.to < y.to ? 1 : -1; });
    return list.slice(0, Math.max(0, A.MAX_VISITS - 1 - backs.length));
  }
  function progressVisits() {
    var snap = state.cards.length ? snapshot() : null, cur = snap ? A.visitMetrics(snap) : null;
    if (cur) cur.current = true;
    var past = (state.progress || []).filter(function (x) { return !cur || x.from !== cur.from || x.to !== cur.to; });
    var auto = !cur ? [] : autoPeriods().map(function (x) {
      var m = A.visitMetrics(Object.assign({}, snap, { period: { from: x.from, to: x.to }, past: true }));
      if (m) { m.suggested = true; m.missing = A.missingMonths(state.cards, x.from, x.to); }
      return m;
    }).filter(Boolean);
    return A.compareVisits(past.concat(auto, cur ? [cur] : []));
  }
  var progMsg = "", progEdit = "";
  var P_NOTE = "Períodos sugeridos usam só os cartões carregados hoje: quem saiu da congregação não entra, e as confirmações manuais valem só para a visita atual. Anciãos, servos e pioneiros regulares seguem o cartão do ano de cada período (em arquivos .json/.xml, a situação de hoje). O Back-up (.json) de cada visita continua sendo a comparação mais fiel.";
  function progressHtml() {
    var c = progressVisits(), V = c.visits, h = "";
    if (progMsg) h += '<p class="msg pmsg" role="status">' + esc(progMsg) + "</p>";
    h += '<section class="pcard"><h4>Visitas comparadas <span class="muted">(' + V.length + " de " + A.MAX_VISITS + ")</span></h4>";
    var allM = A.coveredMonths(state.cards), hasAuto = false;
    h += V.slice().reverse().map(function (v) {
      var key = v.from + "|" + v.to, open = v.suggested && progEdit === key;
      if (v.suggested) hasAuto = true;
      var badge = v.current ? ' <span class="pbadge">Atual</span>' : v.suggested ? ' <span class="pbadge sug">Sugerida</span>' : ' <span class="pbadge bak">Back-up</span>';
      var row = '<div class="pvisit"><div><b>' + esc(A.visitShort(v)) + "</b>" + badge + "<small>" + esc(A.label(v.from) + " a " + A.label(v.to) + " · " + v.months + (v.months === 1 ? " mês" : " meses") + (v.congregation && !v.suggested ? " · " + v.congregation : "")) + "</small>" +
        (v.suggested && v.missing ? '<small class="pwarn">⚠ ' + v.missing + (v.missing === 1 ? " mês" : " meses") + " sem relatório</small>" : "") + '</div><span class="pacts">' +
        (v.suggested ? '<button class="x" type="button" data-autoedit="' + esc(key) + '" aria-expanded="' + (open ? "true" : "false") + '" aria-label="' + esc("Ajustar período de " + A.visitShort(v)) + '">' + (open ? "⌃" : "⌄") + "</button>" : "") +
        (v.current ? "" : '<button class="x" type="button" ' + (v.suggested ? "data-autodel" : "data-progdel") + '="' + esc(key) + '" aria-label="' + esc("Remover " + A.visitShort(v)) + '">✕</button>') + "</span></div>";
      if (open) {
        var opts = function (sel) { return allM.map(function (k) { return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(A.label(k)) + "</option>"; }).join(""); };
        row += '<div class="pedit2" data-autokey="' + esc(key) + '"><label>De<select data-autofrom>' + opts(v.from) + "</select></label><label>Até<select data-autoto>" + opts(v.to) + "</select></label></div>";
      }
      return row;
    }).join("");
    if (!state.cards.length) h += '<p class="muted small">A visita atual entra sozinha quando houver cartões abertos no Analisador.</p>';
    if ((state.progress || []).length < A.MAX_VISITS - 1) h += '<button class="soft padd" type="button" data-progadd>+ Adicionar visita anterior (.json)</button>';
    if (cleanAuto(state.progressAuto).periods && state.cards.length) h += '<button class="soft padd" type="button" data-autoreset>↺ Sugerir de novo</button>';
    if (hasAuto) h += '<p class="muted small">ⓘ ' + esc(P_NOTE) + "</p>";
    h += '<p class="muted small">Você também pode usar o arquivo de “Back-up › Salvar análise (.json)” de cada visita anterior. A comparação vai junto no arquivo “Enviar para a Pauta”.</p></section>';
    if (V.length < 2) return h + '<p class="muted pempty">Adicione pelo menos uma visita anterior para ver a comparação.</p>';
    h += '<section class="pcard"><h4>Indicadores principais</h4><div class="ptiles">' + c.rows.map(function (r) {
      return '<div class="ptile"><span>' + esc(r.label) + "</span><b>" + pFmt(r.first, r.dec) + " → " + pFmt(r.last, r.dec) + '</b><em class="ptrend ' + r.trend + '">' + (P_ICON[r.trend] || "") + " " + (r.diff == null ? "" : pDiff(r.diff) + " · ") + pPct(r.pct) + "</em></div>";
    }).join("") + "</div></section>";
    var pc = A.progressCoverage(V), warn = [];
    if (pc.differentSpan) warn.push("os períodos têm durações diferentes");
    if (pc.partial) warn.push("há período com meses sem relatório");
    h += '<section class="pcard"><h4>Cobertura de cada visita</h4>' + V.map(function (v, i) {
      var c = pc.rows[i], kind = v.current ? "Atual" : v.suggested ? "Sugerida" : "Back-up";
      return '<div class="pcov"><b>' + esc(A.visitShort(v)) + " · " + kind + "</b><span>" + (c.span ? c.months + " de " + c.span + (c.span === 1 ? " mês" : " meses") + " com relatório" : "Cobertura não disponível (Back-up antigo)") + " · " + (c.people == null ? "pessoas: não disponível" : c.people + (c.people === 1 ? " pessoa" : " pessoas") + " nos cartões") + (c.partial ? ' <em class="pwarn">⚠</em>' : "") + "</span></div>";
    }).join("") + (warn.length ? '<p class="pwarn small">⚠ Atenção: ' + warn.join(" e ") + ". A comparação continua, mas leia os números com esse cuidado.</p>" : "") +
      '<p class="muted small">Os números são totais: não mostram quem entrou ou saiu da congregação entre as visitas.</p></section>';
    h += '<section class="pcard"><h4>Gráficos de evolução</h4>' + c.rows.map(function (r) {
      return '<div class="pchart"><div class="pchead">' + esc(r.label) + "</div>" + V.map(function (v, i) {
        var y = r.values[i], w = y == null || !r.max ? 0 : Math.max(3, Math.round(y / r.max * 100)), st = r.steps[i], tr = stepTrend(r, st);
        return '<div class="pbar"><span class="pbl">' + esc(A.visitShort(v)) + '</span><span class="pbt"><i class="' + (tr || "base") + '" style="width:' + w + '%"></i></span><span class="pbv">' + pFmt(y, r.dec) + (st != null ? ' <small class="ptrend ' + tr + '">' + pPct(st) + "</small>" : "") + "</span></div>";
      }).join("") + "</div>";
    }).join("") + "</section>";
    h += '<section class="pcard"><h4>Tabela comparativa</h4><div class="tscroll"><table class="ttable"><thead><tr><th></th>' + V.map(function (v) { return "<th>" + esc(A.visitShort(v)) + "</th>"; }).join("") + "<th>%</th></tr></thead><tbody>" +
      c.rows.map(function (r) { return "<tr><th>" + esc(r.label) + "</th>" + r.values.map(function (y) { return "<td>" + pFmt(y, r.dec) + "</td>"; }).join("") + '<td class="ptrend ' + r.trend + '">' + pPct(r.pct) + "</td></tr>"; }).join("") + "</tbody></table></div></section>";
    h += '<section class="pcard"><h4>Legenda</h4><p class="small plegend">' + esc(P_LEGEND) + "</p></section>";
    return h;
  }
  function openProgress() { progMsg = ""; progEdit = ""; sheetOpen("⚖️ Progresso", progressHtml()); }
  function refreshProgress() { if ($("sheet").open && $("sheetTitle").textContent === "⚖️ Progresso") $("sheetBody").innerHTML = progressHtml(); }
  async function addProgressFiles(files) {
    var cur = state.cards.length ? A.visitMetrics(snapshot()) : null, list = (state.progress || []).slice(), added = 0, bad = 0, same = 0, full = 0;
    for (var i = 0; i < files.length; i++) {
      var m = null;
      try { var d = JSON.parse(await files[i].text()); if (d && d.app === "visitasc-analisador") m = A.visitMetrics(d); } catch (e) { m = null; }
      if (!m) { bad++; continue; }
      if (cur && m.from === cur.from && m.to === cur.to) { same++; continue; }
      list = list.filter(function (x) { return x.from !== m.from || x.to !== m.to; });
      if (list.length >= A.MAX_VISITS - 1) { full++; continue; }
      list.push(m); added++;
    }
    state.progress = cleanProgress(list); if (added) touch();
    var parts = [];
    if (added) parts.push(added + (added === 1 ? " visita adicionada" : " visitas adicionadas"));
    if (same) parts.push("o período da visita atual já entra sozinho");
    if (full) parts.push("limite de " + A.MAX_VISITS + " visitas atingido");
    if (bad) parts.push(bad + (bad === 1 ? " arquivo não é" : " arquivos não são") + " uma análise salva pelo Analisador");
    progMsg = parts.join(" · "); refreshProgress(); render();
  }
  $("menuProgress").addEventListener("click", openProgress);
  $("progIn").addEventListener("change", function (e) { var f = Array.from(e.target.files || []); e.target.value = ""; if (f.length) addProgressFiles(f); });
  // Ajuste manual dos períodos sugeridos: a lista vira "do usuário" e os números são refeitos na hora.
  function setAuto(list) { state.progressAuto = { periods: list }; touch(); refreshProgress(); render(); }
  $("sheetBody").addEventListener("change", function (e) {
    var box = e.target.closest("[data-autokey]"); if (!box) return;
    var k = box.dataset.autokey.split("|"), from = box.querySelector("[data-autofrom]").value, to = box.querySelector("[data-autoto]").value;
    var rest = autoPeriods().filter(function (x) { return x.from !== k[0] || x.to !== k[1]; });
    var err = A.checkVisitPeriod(rest.concat(state.progress || [], [state.period]), from, to);
    if (err) { progMsg = err === "order" ? "O mês “De” precisa vir antes do “Até”. Nada foi alterado." : "Esse período encosta em outra visita da lista. Nada foi alterado."; refreshProgress(); return; }
    progMsg = ""; progEdit = from + "|" + to; setAuto(rest.concat([{ from: from, to: to }]));
  });
  $("sheetBody").addEventListener("click", function (e) {
    if (e.target.closest("[data-progadd]")) { $("progIn").click(); return; }
    if (e.target.closest("[data-autoreset]")) { progMsg = ""; progEdit = ""; setAuto(null); return; }
    var ed = e.target.closest("[data-autoedit]");
    if (ed) { progEdit = progEdit === ed.dataset.autoedit ? "" : ed.dataset.autoedit; progMsg = ""; refreshProgress(); return; }
    var ad = e.target.closest("[data-autodel]");
    if (ad) { var q = ad.dataset.autodel.split("|"); progMsg = ""; progEdit = ""; setAuto(autoPeriods().filter(function (x) { return x.from !== q[0] || x.to !== q[1]; })); return; }
    var del = e.target.closest("[data-progdel]"); if (!del) return;
    var k = del.dataset.progdel.split("|");
    state.progress = (state.progress || []).filter(function (x) { return x.from !== k[0] || x.to !== k[1]; });
    progMsg = ""; touch(); refreshProgress(); render();
  });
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
        var miss = inP(m.month) && !sh && rep.indexOf(m.month) >= 0;
        if (m.hours != null) tot += Number(m.hours) || 0;
        var ck = function (k, lbl) { return '<input type="checkbox" data-sk="' + k + '"' + (m[k] ? " checked" : "") + ' aria-label="' + lbl + " — " + S.MONTHS[jx] + '">'; };
        var tx = function (k, lbl, mode) { return '<input data-sk="' + k + '"' + (mode ? ' inputmode="' + mode + '"' : "") + ' value="' + esc(m[k] != null ? m[k] : "") + '" aria-label="' + lbl + " — " + S.MONTHS[jx] + '">'; };
        var row = '<tr class="' + (inP(m.month) ? "inp" : "out") + '" data-cid="' + esc(q.id) + '" data-m="' + jx + '"><td>' + S.MONTHS[jx] + (miss ? ' <span class="warnc" title="Sem pregar">⚠</span>' : "") + "</td><td>" + ck("participated", "Participou") + "</td><td>" + tx("studies", "Estudos", "numeric") + "</td><td>" + ck("auxiliary", "Pioneiro auxiliar") + "</td><td>" + tx("hours", "Horas", "decimal") + "</td><td>" + tx("comments", "Observações") + "</td></tr>";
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
  $("sheetBody").addEventListener("input", function (e) { if (e.target.dataset.sk) editMonth(e.target); });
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
    var iu = e.target.closest && e.target.closest("[data-impuse]");
    if (iu && staged) { var si = staged.items[+iu.dataset.impuse]; if (si) si.use = iu.value === "1"; return; }
    var iy = e.target.closest && e.target.closest("[data-impyear]");
    if (iy) { forceYear = Number(iy.value) || null; return; }
    var inm = e.target.closest && e.target.closest("[data-impname]");
    if (inm && pending) { var nv = inm.value.trim(); if (nv) pending[+inm.dataset.impname].name = nv; renderImport(); return; }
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
    var irm = el.closest("[data-imprm]"); if (irm && pending) { pending.splice(+irm.dataset.imprm, 1); renderImport(); return; }
    if (el.closest("[data-impcancel]")) { pending = null; pendingExtras = []; pendingBad = []; $("sheet").close(); return; }
    if (el.closest("[data-impgo]")) { var g = pending; pending = null; $("sheet").close(); if (g) runImport(g, pendingExtras, pendingBad); pendingExtras = []; pendingBad = []; return; }
    var it = el.closest("[data-imptab]"); if (it && staged) { impTab = it.dataset.imptab; renderStaged(); return; }
    var sp = el.closest("[data-stpick]");
    if (sp && staged) { var q = sp.dataset.stpick.split("|"), srd = staged.st.specials[+q[0]], sm = srd && srd.data.months[q[1]]; if (sm) { sm.pick = sp.dataset.v === "none" ? "none" : +sp.dataset.v; sm.count = sm.pick === "none" ? null : sm.pick; renderStaged(); } return; }
    if (el.closest("[data-stcancel]")) { $("sheet").close(); return; }
    if (el.closest("[data-stgo]")) { applyImport(); return; }
  });

  // ---------- importar pastas ----------
  function groupByName(name) { var k = A.groupKey(name); return state.groups.filter(function (g) { return A.groupKey(g.name) === k; })[0]; }
  /** A pasta automática antiga ("Grupo 1" criada sozinha) some quando está vazia; com qualquer conteúdo, fica. */
  function dropAutoEmpty() { state.groups = state.groups.filter(function (g) { return !A.autoEmptyGroup(g, state.cards, state.done); }); }
  function defaultArea() { return state.active === "all" || state.active === "rp" || state.active === "docs" ? (A.sortGroups(state.groups)[0] && A.sortGroups(state.groups)[0].id) : state.active; }
  var importArea = null;
  /** Planilha solta chamada "g1.xlsx", "Grupo 02.xlsx"… já chega sugerindo a pasta "Grupo N" (editável na conferência). */
  function namedByFile(i) {
    var s = String(i.path || "").split("/").filter(Boolean), m = s.length === 1 ? /^(?:g|gr|grupo)[\s_.-]*0*(\d{1,2})\.xlsx$/i.exec(s[0]) : null;
    return m ? { path: "Grupo " + (+m[1]) + "/" + s[0], file: i.file } : i;
  }
  async function previewImport(items, area) {
    var groups = A.folderGroups(area ? items : items.map(namedByFile)), bad = [], extras = [];
    var data = items.filter(function (i) { return isData(i.path); });
    for (var d = 0; d < data.length; d++) {
      try {
        var r = await readData(data[d].file);
        r.groups.forEach(function (g) { var ex = groups.filter(function (x) { return x.key === g.key && x.cards; })[0]; if (ex) ex.cards = ex.cards.concat(g.cards); else groups.push({ key: g.key, name: g.name, rp: g.rp, cards: g.cards, items: [], src: r.file }); });
        if (r.s88 && Object.keys(r.s88).length) extras.push({ special: "s88", data: r.s88 });
        ["pub", "aux", "rp"].forEach(function (k) { if (r.totals && r.totals[k] && Object.keys(r.totals[k]).length) extras.push({ special: "totals", data: { kind: k, months: r.totals[k] } }); });
      } catch (e) { bad.push(data[d].file.name); }
    }
    pendingBad = bad.map(function (n) { return { name: n, why: BAD_DATA }; });
    if (bad.length) say("Arquivo não reconhecido (use .json do Circuit Manager ou .xml do TSWin): " + bad.join(", "));
    if (!groups.length) { if (!bad.length) say("Nenhum PDF, .json ou .xml encontrado."); else if (state.cards.length) { noteIssues(pendingBad); render(); } pendingBad = []; return; }
    importArea = area || null;
    var fallback = importArea || defaultArea();
    pending = groups; pendingExtras = extras; forceYear = null;
    renderImport();
    showSheet();
  }
  /** Resumo do que foi reconhecido nos arquivos de dados (.json): cartões, grupos, assistência e totais. */
  function recognized(groups) {
    if (!pendingExtras.length) return "";
    var n = groups.reduce(function (q, g) { return q + (g.cards ? g.cards.length : g.items.length); }, 0), ng = groups.filter(function (g) { return g.name !== null && !g.rp && !g.inactive; }).length;
    var rows = ["👥 " + n + (n === 1 ? " cartão de publicador" : " cartões de publicadores")];
    if (ng) rows.push("📅 " + ng + (ng === 1 ? " grupo de serviço de campo" : " grupos de serviço de campo"));
    if (pendingExtras.some(function (x) { return x.special === "s88"; })) rows.push("🏛️ Assistência às reuniões (S-88)");
    if (pendingExtras.some(function (x) { return x.special === "totals"; })) rows.push("📊 Totais gerais da congregação");
    return '<p class="sectlabel">DADOS RECONHECIDOS</p><div class="recog">' + rows.map(function (r) { return "<div>" + esc(r) + "</div>"; }).join("") + "</div>";
  }
  function renderImport() {
    var groups = pending || [], fallback = importArea || defaultArea(), now = new Date(), cy = now.getFullYear() + (now.getMonth() >= 8 ? 1 : 0), opts = '<option value="">🔄 Automático (ler de cada arquivo)</option>';
    for (var y = cy + 1; y >= cy - 4; y--) opts += '<option value="' + y + '"' + (forceYear === y ? " selected" : "") + ">" + (y - 1) + "/" + y + "</option>";
    $("sheetTitle").textContent = "Conferir antes de importar";
    lastList = null;
    $("sheetBody").innerHTML = '<p class="sectlabel">ANO DE SERVIÇO DOS ARQUIVOS</p><select data-impyear aria-label="Ano de serviço dos arquivos">' + opts + '</select><p class="muted small">Escolha um ano se os anciãos esqueceram de atualizar o ano nos cartões S-21, no S-21 de totais ou no S-88.</p>' + recognized(groups) + '<p class="sectlabel">PASTAS IDENTIFICADAS (' + groups.length + ")</p>" + groups.map(function (g, i) {
      var dest = g.rp ? "Pioneiros reg." : g.inactive ? "Inativos" : g.name === null ? (areaName(fallback) ? areaName(fallback) + " (grupo aberto)" : looseName()) : groupByName(g.name) ? g.name + " (já existe)" : g.name + " (novo grupo)";
      var n = g.cards ? g.cards.length : g.items.length, unit = g.cards ? (n === 1 ? " cartão" : " cartões") : (n === 1 ? " PDF" : " PDFs");
      var title = g.name === null || g.rp || g.inactive ? "<strong>" + esc(g.name === null ? (g.cards ? "Sem grupo no arquivo" : "PDFs soltos") : g.name) + "</strong>" : '<input data-impname="' + i + '" value="' + esc(g.name) + '" aria-label="Nome do grupo da pasta">';
      return '<div class="imp"><div>' + title + "<br><small>→ " + esc(dest) + '</small></div><span>' + n + unit + ' <button class="ghost" data-imprm="' + i + '" aria-label="Não importar esta pasta">🗑️</button></span></div>';
    }).join("") + '<div class="sheetbtns"><button class="ghost" data-impcancel>Cancelar</button><button class="primary" data-impgo' + (groups.length ? "" : " disabled") + ">Importar</button></div>";
  }
  async function runImport(groups, extras, bad) {
    var fallback = importArea || defaultArea(), st = newStage();
    st.specials = (extras || []).slice(); st.bad = (bad || []).slice();
    say("Lendo os arquivos…");
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i], area;
      if (g.rp) area = "rp";
      else if (g.name === null || g.inactive) area = fallback;
      else { var ex = groupByName(g.name); area = ex ? ex.id : "new:" + g.name; }
      if (g.cards) g.cards.forEach(function (c) { forceYearOn(c); st.cards.push({ p: c, area: A.outOfTotals(c) ? "rp" : area }); });
      else try { await stageFiles(g.items.map(function (x) { return x.file; }), area, g.inactive, st); } catch (e) { say(e.message); return; }
    }
    say("");
    reviewImport(st, st.specials.length > 0);
  }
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

  $("importFolder").addEventListener("click", function () { $("folderIn").click(); });
  $("folderIn").addEventListener("change", function (e) {
    var items = Array.from(e.target.files).map(function (f) { return { path: f.webkitRelativePath || f.name, file: f }; }); e.target.value = "";
    previewImport(items);
  });
  if (!("webkitdirectory" in document.createElement("input"))) {
    $("folderBox").querySelector("p").textContent = "Este aparelho não deixa escolher pastas inteiras. Use “⬆ Importar S-21” em cada grupo.";
    $("importFolder").disabled = true;
  }
  function readEntry(entry, path, out) {
    return new Promise(function (res) {
      if (entry.isFile) entry.file(function (f) { out.push({ path: path + f.name, file: f }); res(); }, function () { res(); });
      else if (entry.isDirectory) {
        var rd = entry.createReader(), all = [];
        (function more() { rd.readEntries(function (ents) { if (!ents.length) { Promise.all(all.map(function (en) { return readEntry(en, path + entry.name + "/", out); })).then(res); return; } all = all.concat(Array.from(ents)); more(); }, function () { res(); }); })();
      } else res();
    });
  }
  ["dragenter", "dragover"].forEach(function (t) { document.addEventListener(t, function (e) { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf("Files") >= 0) { e.preventDefault(); $("folderBox").classList.add("drag"); } }); });
  document.addEventListener("dragleave", function (e) { if (!e.relatedTarget) $("folderBox").classList.remove("drag"); });
  document.addEventListener("drop", async function (e) {
    if (!e.dataTransfer) return; e.preventDefault(); $("folderBox").classList.remove("drag");
    var entries = Array.from(e.dataTransfer.items || []).map(function (it) { return it.webkitGetAsEntry && it.webkitGetAsEntry(); }).filter(Boolean), out = [];
    if (entries.length) await Promise.all(entries.map(function (en) { return readEntry(en, "", out); }));
    else Array.from(e.dataTransfer.files).forEach(function (f) { out.push({ path: f.name, file: f }); });
    previewImport(out);
  });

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
    var source = $("area").querySelector("[data-view]"), ds = $("area").querySelector(".desig"), pd = $("pendBox").querySelector("details");
    var total = ds ? (ds.querySelector("summary").textContent.match(/\((\d+)\)/) || [0, 0])[1] : 0;
    var tool = function (key, text, on, disabled) { return '<button class="pill" type="button" data-tool="' + key + '" aria-expanded="' + !!on + '"' + (disabled ? " disabled" : "") + '>' + text + '</button>'; };
    var tools = (state.active === "all" && source ? tool("cards", source.textContent, !!openAreas.all, source.disabled) : "") + tool("potentials", "✦ Potenciais (" + total + ")", ds && ds.open, !ds) + tool("pending", "Pendências", pd && pd.open, false);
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
      var box = t.dataset.tool === "potentials" ? $("area").querySelector(".desig") : $("pendBox").querySelector("details");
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
    var data = [], follow = [], totals = [];
    A.people(state.cards).forEach(function (h) {
      var d = [], f = [];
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
    box.innerHTML = '<details class="box fold pendbox" data-fold="pend"' + (opened ? " open" : "") + "><summary><strong>Pendências · " + n + "</strong></summary>" +
      (iss ? sec("Arquivos não lidos (" + iss.items.length + ")", "Última importação" + (iss.at ? " em " + iss.at.slice(8, 10) + "/" + iss.at.slice(5, 7) : "") + '. Ficaram de fora da análise. <button class="link" type="button" data-issclear>Dispensar aviso</button>', iss.items.map(function (i) { return '<div class="item"><strong>' + esc(i.name) + "</strong><small>" + esc(i.why) + "</small></div>"; }).join("")) : "") +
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

  // ---------- pasta base "S-21 Totais, S-1 e S-88": ver, digitar e corrigir; nunca vira grupo nem pessoa ----------
  var CSH = [["count", "Relataram"], ["studies", "Estudos"], ["hours", "Horas"]], CS = CSH.slice(0, 2), ATT = [["meetings", "Reuniões"], ["total", "Total"], ["average", "Média"]];
  var DOCS = {
    totals: { icon: "📊", title: "S-21 de totais", tabs: [["pub", "Publicadores", CS], ["aux", "Auxiliares", CSH], ["rp", "Regulares", CSH]] },
    s1: { icon: "🌐", title: "S-1 (jwhub)", tabs: [["gen", "Geral", [["active", "Publ. ativos"], ["weekend", "Assist. fim sem."]]], ["pub", "Publicadores", CS], ["aux", "Auxiliares", CSH], ["rp", "Regulares", CSH]] },
    s88: { icon: "🏛️", title: "S-88 (assistência)", tabs: [["we", "Fim de semana", ATT], ["mw", "Meio de semana", ATT]] }
  };
  function docData(doc) { return doc === "totals" ? (state.totals || {}) : doc === "s1" ? (state.s1 || {}) : (state.s88 || {}); }
  function docMonths(doc, data) {
    data = data || docData(doc);
    var keys = doc === "totals" ? ["pub", "aux", "rp"].reduce(function (a, k) { return a.concat(Object.keys(data[k] || {})); }, []) : Object.keys(data);
    return keys.filter(function (k, i, a) { return a.indexOf(k) === i; }).sort();
  }
  /** Onde ficam os campos de um mês em cada documento; create = abrir espaço para digitar. */
  function docCell(doc, data, tab, k, create) {
    var blankM = function () { return { count: null, studies: null, hours: null }; };
    if (doc === "totals") { if (!data[tab]) data[tab] = {}; if (!data[tab][k] && create) data[tab][k] = blankM(); return data[tab][k] || null; }
    if (!data[k] && create) data[k] = {};
    var m = data[k]; if (!m) return null;
    if (doc === "s1") { if (tab === "gen") return m; if (!m[tab] && create) m[tab] = blankM(); return m[tab] || null; }
    if (!m[tab] && create) m[tab] = { meetings: null, total: null, average: null };
    return m[tab] || null;
  }
  function docInfo(doc) {
    var ms = docMonths(doc); if (!ms.length) return "Vazio — toque para digitar";
    var extra = doc === "totals" ? ["pub", "aux", "rp"].filter(function (k) { return Object.keys(state.totals[k] || {}).length; }).map(function (k) { return { pub: "Publicadores", aux: "Auxiliares", rp: "Regulares" }[k]; }).join(" · ") + " — " : "";
    var selected = ms.filter(function (k) { return A.inPeriod(k, state.period); }).length;
    return extra + ms.length + (ms.length === 1 ? " mês" : " meses") + " · " + shortM(ms[0]) + (ms.length > 1 ? " a " + shortM(ms[ms.length - 1]) : "") + (state.period.from ? " · " + selected + " no período" : "");
  }
  function docsHtml() {
    var po = pendingObs(state.totals);
    return '<section class="box docsbox"><h2 class="boxh">' + esc(DOCS_NAME) + '</h2><p class="muted small">Documentos da congregação inteira. Ficam à parte: não viram pessoas nem grupos. Toque para ver, digitar ou corrigir.</p>' + periodMark(true) +
      ["totals", "s1", "s88"].map(function (d) { return '<button class="item tap docrow" type="button" data-doc="' + d + '"><strong>' + DOCS[d].icon + " " + DOCS[d].title + "</strong><small>" + esc(docInfo(d)) + "</small></button>"; }).join("") +
      (po ? '<button class="pwarn docpend" type="button" data-doc="totals" data-pend="1">⚠ ' + po + (po === 1 ? " observação para decidir" : " observações para decidir") + " ›</button>" : "") +
      '<div class="sheetbtns"><button class="soft" type="button" data-docimport>＋ Importar arquivos</button></div>' +
      '<p class="muted small">Aceita o S-21 de totais e o S-88 em PDF ou Excel e o S-1 em PDF salvo do jwhub. A comparação aparece em Geral › Conferência dos totais.</p></section>';
  }
  var docEd = null;
  function curYear() { return A.yearOfMonth(A.closedMonth()); }
  function docYears(doc, data) {
    var ys = docMonths(doc, data).map(A.yearOfMonth); [curYear(), curYear() - 1].forEach(function (y) { ys.push(y); });
    return ys.filter(function (y, i, a) { return y && a.indexOf(y) === i; }).sort();
  }
  function openDoc(doc, pend) {
    var data = JSON.parse(JSON.stringify(docData(doc))), ys = docYears(doc, data), ms = docMonths(doc, data);
    var year = ms.length ? A.yearOfMonth(ms[ms.length - 1]) : curYear(), tab = DOCS[doc].tabs[0][0];
    if (state.period.to && ms.some(function (k) { return A.yearOfMonth(k) === A.yearOfMonth(state.period.to); })) year = A.yearOfMonth(state.period.to);
    if (pend) ["rp", "aux", "pub"].forEach(function (kd) { Object.keys(data[kd] || {}).sort().reverse().forEach(function (k) { if (A.obsPending(data[kd][k])) { tab = kd; year = A.yearOfMonth(k); } }); });
    if (ys.indexOf(year) < 0) year = ys[ys.length - 1];
    docEd = { doc: doc, data: data, tab: tab, year: year, dirty: false };
    lastList = null; renderDoc(); showSheet();
  }
  function renderDoc() {
    var e = docEd; if (!e) return;
    var D = DOCS[e.doc], tab = D.tabs.filter(function (t) { return t[0] === e.tab; })[0], cols = tab[2];
    $("sheetTitle").textContent = D.title + " · " + (e.year - 1) + "/" + e.year;
    var pills = function (attr, list, cur, lbl) { return '<div class="pillrow" role="group" aria-label="' + lbl + '">' + list.map(function (x) { return '<button class="pill" type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + esc(x[1]) + "</button>"; }).join("") + "</div>"; };
    var rows = A.serviceMonths(e.year).map(function (k) {
      var c = docCell(e.doc, e.data, e.tab, k, false) || {};
      var tr = '<tr class="' + periodClass(k) + '"><th>' + esc(shortM(k)) + "</th>" + cols.map(function (col) { return '<td><input type="text" inputmode="decimal" autocomplete="off" data-dk="' + col[0] + '" data-dm="' + k + '" value="' + esc(c[col[0]] == null ? "" : String(c[col[0]]).replace(".", ",")) + '" aria-label="' + esc(col[1] + " · " + A.label(k)) + '"></td>'; }).join("") + "</tr>";
      if (e.doc === "totals" && c.note && (e.obs || (c.options && c.options.length > 1))) tr += '<tr class="obsline ' + periodClass(k) + '"><td colspan="' + (cols.length + 1) + '"><small>Obs.: “' + esc(c.note) + "”</small>" + obsAsk(c, 'data-dpick="' + k + '" data-v') + "</td></tr>";
      return tr;
    }).join("");
    $("sheetBody").innerHTML = '<div class="doced">' + pills("data-dyear", docYears(e.doc, e.data).map(function (y) { return [y, (y - 1) + "/" + y]; }), e.year, "Ano de serviço") + pills("data-dtab", D.tabs, e.tab, "Parte do documento") + periodMark(true) +
      '<div class="tscroll"><table class="ttable dtable"><thead><tr><th>Mês</th>' + cols.map(function (c) { return "<th>" + esc(c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<p class="muted small">Campo vazio continua vazio; o zero só vale quando digitado.' + (e.doc === "s88" ? " A média é calculada quando Reuniões e Total estão preenchidos." : e.doc === "s1" ? " “Assist. fim sem.” é comparada com o S-88." : "") + '</p>' +
      (e.doc === "totals" ? '<label class="obstoggle"><input type="checkbox" data-dobs' + (e.obs ? " checked" : "") + '> Mostrar as observações originais do arquivo</label>' : "") +
      '<button class="link" type="button" data-dclear>Limpar este ano</button>' +
      '<div class="sheetbtns impfoot"><button class="ghost" type="button" data-dcancel>Cancelar</button><button class="primary" type="button" data-dsave>Salvar</button></div></div>';
  }
  function saveDoc() {
    var e = docEd; if (!e) return; docEd = null;
    if (e.doc === "totals") { state.totals = A.pruneTotals(e.data); ["pub", "aux", "rp"].forEach(function (kd) { Object.keys(state.totals[kd]).forEach(function (k) { var m = state.totals[kd][k]; if (m.options && m.pick !== undefined) rememberChoice(kd, k, m); }); }); }
    else if (e.doc === "s1") state.s1 = A.pruneS1(e.data);
    else state.s88 = A.pruneS88(e.data);
    $("sheet").close(); fixPeriod(); recalc(); touch(); render(); say(DOCS[e.doc].title + " salvo. A conferência foi recalculada.");
  }
  $("sheetBody").addEventListener("input", function (ev) {
    var el = ev.target; if (!docEd || !el.dataset || !el.dataset.dk) return;
    var c = docCell(docEd.doc, docEd.data, docEd.tab, el.dataset.dm, true); c[el.dataset.dk] = A.numIn(el.value); docEd.dirty = true;
    if (docEd.doc === "totals" && el.dataset.dk === "count" && c.options) { if (c.count == null) delete c.pick; else c.pick = c.count; }
    if (docEd.doc === "s88" && el.dataset.dk !== "average" && c.meetings && c.total != null) { c.average = Math.round(c.total / c.meetings); var av = $("sheetBody").querySelector('[data-dk="average"][data-dm="' + el.dataset.dm + '"]'); if (av) av.value = String(c.average); }
  });
  $("sheetBody").addEventListener("click", function (ev) {
    if (!docEd) return; var el = ev.target, b;
    if ((b = el.closest("[data-dyear]"))) { docEd.year = +b.dataset.dyear; renderDoc(); return; }
    if ((b = el.closest("[data-dtab]"))) { docEd.tab = b.dataset.dtab; renderDoc(); return; }
    if ((b = el.closest("[data-dpick]"))) { var c = docCell("totals", docEd.data, docEd.tab, b.dataset.dpick, false); if (c) { c.pick = b.dataset.v === "none" ? "none" : +b.dataset.v; c.count = c.pick === "none" ? null : c.pick; docEd.dirty = true; renderDoc(); } return; }
    if (el.closest("[data-dclear]")) { A.serviceMonths(docEd.year).forEach(function (k) { if (docEd.doc === "totals") ["pub", "aux", "rp"].forEach(function (kd) { if (docEd.data[kd]) delete docEd.data[kd][k]; }); else delete docEd.data[k]; }); docEd.dirty = true; renderDoc(); return; }
    if (el.closest("[data-dcancel]")) { docEd = null; $("sheet").close(); return; }
    if (el.closest("[data-dsave]")) saveDoc();
  });
  $("sheetBody").addEventListener("change", function (ev) { if (docEd && ev.target.matches && ev.target.matches("[data-dobs]")) { docEd.obs = ev.target.checked; renderDoc(); } });
  $("sheet").addEventListener("close", function () { docEd = null; });
  $("area").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-doc]"); if (b) { openDoc(b.dataset.doc, !!b.dataset.pend); return; }
    if (ev.target.closest("[data-docimport]")) { $("docsIn").click(); }
  });
  $("docsIn").addEventListener("change", function (ev) { var files = Array.from(ev.target.files); ev.target.value = ""; if (files.length) addFiles(files, null); });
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
      var dp = current.querySelector(".desig"); if (dp) { dp.classList.add("compactpanel"); $("pendBox").after(dp); }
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
  $("tiles").addEventListener("click", function (e) { var b = e.target.closest("[data-tile]"); if (b) { listFilter.elder = listFilter.ms = listFilter.noStudies = false; openList(b.dataset.tile); } });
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
    if (noData()) { say("Adicione cartões, assistência, totais ou a lista A-2 antes de salvar."); return; }
    var data = Object.assign(snapshot(), { savedAt: new Date().toISOString() });
    download(JSON.stringify(data), "analise-" + slug(state.congregation) + "-" + today() + ".json", "application/json;charset=utf-8");
    dirty = false; say("");
    try { localStorage.removeItem(CHG_KEY); localStorage.removeItem(SNOOZE_KEY); } catch (e) {}
    renderRemind();
  });
  $("open").addEventListener("click", function () {
    if (dirty && !noData()) { askConfirm("Abrir outra análise? O que não foi salvo nesta será perdido.", function () { $("openFile").click(); }, "Abrir outra"); return; }
    $("openFile").click();
  });
  $("openFile").addEventListener("change", async function (e) {
    var f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      var d = JSON.parse(await f.text());
      if (!d || d.app !== "visitasc-analisador" || !Array.isArray(d.cards)) throw new Error("formato");
      protect("abrir outra análise");
      loadData(d); dirty = false; say(""); render();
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
      state.a2 = A.a2Clean(d.a2);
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
  function snapshot() { return { app: "visitasc-analisador", version: 1, congregation: state.congregation, period: state.period, preset: state.preset, year: state.year, studyRule: state.studyRule, active: state.active, groups: state.groups, done: state.done, pioneersNote: state.pioneersNote, notes: state.notes, prDecisions: state.prDecisions, notInactive: state.notInactive, confirm: state.confirm || {}, reviewed: state.reviewed || {}, route: A.routeClean(state.route), importIssues: cleanIssues(state.importIssues), desigFilters: state.desigFilters, desigDecisions: state.desigDecisions, decMeta: state.decMeta || {}, totals: state.totals, s88: state.s88, s1: state.s1 || {}, obsChoice: state.obsChoice || {}, a2: A.a2Clean(state.a2), recs: state.recs, progress: state.progress || [], progressAuto: cleanAuto(state.progressAuto), cards: state.cards }; }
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
  /** Grava já o que estiver pendente (usado antes de recarregar para atualizar). Nunca apaga nada. */
  function flushSave() {
    if (!saveT) return Promise.resolve();
    clearTimeout(saveT); saveT = null;
    var d = JSON.parse(JSON.stringify(snapshot()));
    return store.put(d).then(function () { setSave("saved"); }, function () { try { localStorage.setItem(LS_KEY, JSON.stringify(d)); setSave("saved"); } catch (e) { setSave("failed"); } });
  }
  window.AnalisadorApp = { empty: function () { return noData(); }, flush: flushSave, say: function (t) { say(t); } };
  function scheduleSave() {
    clearTimeout(saveT); setSave("saving");
    saveT = setTimeout(function () {
      var d = JSON.parse(JSON.stringify(snapshot())), my = ++saveSeq;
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
        var had = state.cards.length;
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
  window.addEventListener("pagehide", function () { if (saveT) { clearTimeout(saveT); saveT = null; try { localStorage.setItem(LS_KEY, JSON.stringify(snapshot())); } catch (e) {} } });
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

  // ---------- relatório PDF (pdf-lib) ----------
  var PDF_PARTS = [
    ["sumAll", "Resumo geral", true], ["sumGroups", "Resumo por grupo", true], ["totals", "Totais mensais", true],
    ["goals", "Meta dos pioneiros regulares", true], ["inactive", "Inativos e em perigo", true], ["apptNoStudies", "Incluir card Anciãos e servos sem estudos", true], ["lists", "Listas com nomes", false],
    ["notes", "Anotações", true], ["legend", "Legenda (o que significa cada item)", true]
  ];
  function pdfPrefs() {
    var o = {}; PDF_PARTS.forEach(function (x) { o[x[0]] = x[2]; });
    try { var s = JSON.parse(localStorage.getItem("analisador.pdfParts") || "{}"); Object.keys(o).forEach(function (k) { if (typeof s[k] === "boolean") o[k] = s[k]; }); } catch (e) {}
    return o;
  }
  function pdfSafe(t) {
    return String(t == null ? "" : t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/›/g, ">").replace(/…/g, "...").replace(/●/g, "-").replace(/[^\n\x20-\x7E\u00A0-\u00FF]/g, "");
  }
  async function buildPdf(opt) {
    var doc = await PDFLib.PDFDocument.create();
    var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica), bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var W = 595.28, H = 841.89, M = 44, page, y;
    var grey = PDFLib.rgb(0.42, 0.42, 0.45), ink = PDFLib.rgb(0.1, 0.1, 0.12), line = PDFLib.rgb(0.86, 0.86, 0.89);
    var accent = PDFLib.rgb(0.16, 0.36, 0.62), soft = PDFLib.rgb(0.95, 0.96, 0.98), white = PDFLib.rgb(1, 1, 1), red = PDFLib.rgb(0.72, 0.16, 0.16);
    function newPage() { page = doc.addPage([W, H]); y = H - M; }
    function need(h) { if (y - h < M + 14) newPage(); }
    function wrap(text, f, size, width) {
      var out = [];
      pdfSafe(text).split("\n").forEach(function (para) {
        var words = para.split(/\s+/), cur = "";
        words.forEach(function (w) {
          var t = cur ? cur + " " + w : w;
          if (f.widthOfTextAtSize(t, size) <= width) cur = t;
          else { if (cur) out.push(cur); while (f.widthOfTextAtSize(w, size) > width && w.length > 1) { var k = w.length; while (k > 1 && f.widthOfTextAtSize(w.slice(0, k), size) > width) k--; out.push(w.slice(0, k)); w = w.slice(k); } cur = w; }
        });
        out.push(cur);
      });
      return out;
    }
    function text(t, o) {
      o = o || {}; var size = o.size || 10, f = o.bold ? bold : font, x = M + (o.indent || 0);
      wrap(t, f, size, W - M - x).forEach(function (l) { need(size + 3); page.drawText(l, { x: x, y: y - size, size: size, font: f, color: o.color || ink }); y -= size + (o.gap == null ? 4 : o.gap); });
    }
    function fit(t, f, size, width) { t = pdfSafe(t); while (t.length > 1 && f.widthOfTextAtSize(t, size) > width) t = t.slice(0, -1); return t; }
    function heading(t) {
      need(46); y -= 8;
      page.drawRectangle({ x: M, y: y - 16, width: 4, height: 16, color: accent });
      page.drawText(pdfSafe(t), { x: M + 10, y: y - 13, size: 13, font: bold, color: ink }); y -= 26;
    }
    function band(i, h) { if (i % 2 === 0) page.drawRectangle({ x: M, y: y - h + 3, width: W - 2 * M, height: h, color: soft }); }

    newPage();
    var rl = A.STUDY_RULES.filter(function (r) { return r.key === state.studyRule; })[0];
    var general = analysis("all");
    // capa
    page.drawRectangle({ x: 0, y: H - 120, width: W, height: 120, color: accent });
    page.drawText(pdfSafe("Análise da congregação"), { x: M, y: H - 58, size: 22, font: bold, color: white });
    page.drawText(fit(state.congregation || "Congregação", font, 15, W - 2 * M), { x: M, y: H - 84, size: 15, font: font, color: white });
    page.drawText(pdfSafe("Período: " + periodLabel() + " · " + general.months.length + " meses com relatório"), { x: M, y: H - 104, size: 10, font: font, color: white });
    y = H - 140;
    text("Quem conta como “Dirige estudos”: " + (rl ? rl.label.toLowerCase() : ""), { color: grey, gap: 8 });

    function summaryTable(scopes) {
      var results = {}; scopes.forEach(function (s) { results[s.id] = s.id === "all" ? general : analysis(s.id); });
      for (var i = 0; i < scopes.length; i += 5) {
        var cols = scopes.slice(i, i + 5), labW = 190, colW = (W - 2 * M - labW) / cols.length;
        var summaryTiles = A.exportTiles(A.TILES, opt);
        need(24 + summaryTiles.length * 16);
        page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 20, color: accent });
        cols.forEach(function (s, j) { page.drawText(fit(s.name, bold, 8.5, colW - 6), { x: M + labW + j * colW + 4, y: y - 14, size: 8.5, font: bold, color: white }); });
        page.drawText("Indicador", { x: M + 6, y: y - 14, size: 8.5, font: bold, color: white });
        y -= 22;
        summaryTiles.forEach(function (t, n) {
          band(n, 16);
          page.drawText(fit(t.label, font, 9.5, labW - 10), { x: M + 6, y: y - 9.5, size: 9.5, font: font, color: ink });
          cols.forEach(function (s, j) { page.drawText(String(results[s.id].counts[t.key]), { x: M + labW + j * colW + 4, y: y - 9.5, size: 9.5, font: bold, color: ink }); });
          y -= 16;
        });
        y -= 10;
      }
    }
    if (opt.sumAll) { heading("Resumo geral"); summaryTable([{ id: "all", name: "Geral" }]); }
    if (opt.sumGroups) { heading("Resumo por grupo"); summaryTable(areas()); }

    if (opt.totals) {
      var tt = A.monthlyTotals(view, { from: state.period.from, to: state.period.to, area: "all" });
      if (tt.months.length) {
        heading("Totais mensais (toda a congregação)");
        for (var a = 0; a < tt.months.length; a += 6) {
          var ms = tt.months.slice(a, a + 6), lw = 170, cw = (W - 2 * M - lw) / ms.length;
          need(40);
          page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 20, color: accent });
          ms.forEach(function (k, j) { page.drawText(pdfSafe(A.label(k)), { x: M + lw + j * cw + 4, y: y - 14, size: 8.5, font: bold, color: white }); });
          y -= 22;
          A.TOTAL_SECTIONS.forEach(function (sec) {
            need(16); page.drawText(pdfSafe(sec.label), { x: M + 4, y: y - 10, size: 9.5, font: bold, color: accent }); y -= 15;
            sec.rows.forEach(function (rw, n) {
              need(16); band(n, 15);
              page.drawText(fit(rw[1], font, 9.5, lw - 14), { x: M + 12, y: y - 9.5, size: 9.5, font: font, color: ink });
              ms.forEach(function (k, j) { page.drawText(String(Math.round(tt.rows[k][rw[0]] * 10) / 10), { x: M + lw + j * cw + 4, y: y - 9.5, size: 9.5, font: bold, color: ink }); });
              y -= 15;
            });
          });
          y -= 10;
        }
      }
    }

    var gy = rpYear(), goals = gy ? A.pioneerYear(view, gy) : null;
    if (opt.goals && goals && goals.list.length) {
      heading("Pioneiros regulares - meta anual " + gy + " (600 h)");
      goals.list.forEach(function (x) {
        need(40);
        text(x.name + (x.late ? " (iniciou em " + A.label(x.start) + ")" : "") + ": " + (x.consideration ? "Consideração especial" : x.diff < 0 ? "atrasado " + hrs(-x.diff) : "em dia +" + hrs(x.diff)), { bold: true, gap: 1, color: !x.consideration && x.diff < 0 ? red : ink });
        if ((!x.consideration && x.shortYear) || x.prevMissing) text("(Ano anterior faltou: " + hrs(!x.consideration && x.shortYear ? x.missing : x.prevMissing) + ")", { indent: 10, color: red, gap: 2 });
        text("Feitas " + hrs(x.done) + " - meta até agora " + hrs(x.goalNow) + " - meta do ano " + hrs(x.goalYear) + " - média " + hrs(x.avg) + "/mês" + (x.left ? " - precisa " + hrs(x.need) + "/mês" : ""), { indent: 10, color: grey, gap: 2 });
        (x.low || []).forEach(function (l) { text("Abaixo de 50 h em " + A.label(l.month) + ": " + (l.hours == null ? "sem horas" : hrs(l.hours)) + (l.comments ? ' - "' + l.comments + '"' : ""), { indent: 20, size: 9, color: grey, gap: 2 }); });
        y -= 6;
      });
    }

    if (opt.inactive) {
      var seen = {}, ina = [], risk = [];
      state.cards.forEach(function (p) { var i = INFO[p.id], k = A.fullName(p).toLowerCase(); if (!i || seen[k]) return; if (i.inactive) { ina.push([A.fullName(p), i.reason, areaName(p.area)]); seen[k] = 1; } else if (i.risk) { risk.push([A.fullName(p), i.streak + " meses seguidos sem pregar", areaName(p.area)]); seen[k] = 1; } });
      if (ina.length || risk.length) {
        heading("Inativos e em perigo de ficar inativo");
        [["Inativos (" + ina.length + ")", ina], ["Em perigo: 4 ou 5 meses sem pregar (" + risk.length + ")", risk]].forEach(function (b) {
          if (!b[1].length) return;
          text(b[0], { size: 11, bold: true, gap: 3 });
          b[1].sort(function (x, z) { return x[0].localeCompare(z[0], "pt"); }).forEach(function (r) { text(r[0] + " - " + r[2] + " - " + r[1], { indent: 10, gap: 3 }); });
          y -= 6;
        });
      }
    }

    if (opt.lists) {
      heading("Listas (toda a congregação)");
      A.exportTiles(A.TILES, opt).filter(function (t) { return t.list; }).forEach(function (t) {
        var items = general.lists[t.key];
        need(30); text(t.label + " (" + items.length + ")", { size: 11, bold: true, gap: 3 });
        if (!items.length) text("Ninguém neste período.", { indent: 10, color: grey, gap: 8 });
        items.forEach(function (it, n) { text(it.name + " - " + areaName(it.area), { indent: 10, bold: true, gap: 1 }); text(it.detail, { indent: 20, color: grey, gap: n === items.length - 1 ? 8 : 4 }); });
      });
    }

    if (opt.notes) {
      var notes = [["Geral", state.notes]].concat(state.groups.map(function (g) { return [g.name || "Grupo sem nome", g.note]; })).concat([["Pioneiros regulares", state.pioneersNote]]).filter(function (n) { return (n[1] || "").trim(); });
      if (notes.length) {
        heading("Anotações do superintendente");
        notes.forEach(function (n) { text(n[0], { size: 11, bold: true, gap: 3 }); text(n[1].trim(), { indent: 10, gap: 8 }); });
      }
    }

    if (opt.legend) {
      heading("Legenda");
      [["Irregular", "pessoa que ficou pelo menos um mês do período sem pregar."],
       ["Inativo", "6 meses seguidos ou mais sem pregar até o último mês do período analisado."],
       ["Em perigo", "4 ou 5 meses seguidos sem pregar."],
       ["Pioneiros auxiliares diferentes", "cada pessoa conta uma vez, mesmo servindo em vários meses."],
       ["Meta anual", "600 horas no ano de serviço (setembro a agosto) = 50 h por mês. Quem começou no meio do ano tem meta de 50 h por mês restante. Ano completo (12 meses com relatório) e pioneiro desde setembro com menos de 600 h: aviso “(Ano anterior faltou: X h)” com os meses abaixo de 50 h."],
       ["Dirigem estudos", rl ? rl.label + "." : ""]].forEach(function (l) { text(l[0] + ": " + l[1], { gap: 4 }); });
    }

    var pages = doc.getPages();
    pages.forEach(function (pg, k) {
      pg.drawLine({ start: { x: M, y: 34 }, end: { x: W - M, y: 34 }, thickness: 0.5, color: line });
      pg.drawText(fit(state.congregation || "Análise da congregação", font, 8, 300), { x: M, y: 22, size: 8, font: font, color: grey });
      pg.drawText(pdfSafe("Página " + (k + 1) + " de " + pages.length), { x: W - M - 70, y: 22, size: 8, font: font, color: grey });
    });
    return doc.save();
  }
  $("pdf").addEventListener("click", function () {
    if (!state.cards.length) { say("Adicione cartões antes de gerar o relatório."); return; }
    var o = pdfPrefs();
    lastList = null;
    $("sheetTitle").textContent = "Relatório PDF";
    $("sheetBody").innerHTML = '<p class="muted small">Escolha o que entra no documento:</p>' + PDF_PARTS.map(function (x) {
      return '<label class="chk"><input type="checkbox" data-part="' + x[0] + '"' + (o[x[0]] ? " checked" : "") + "> " + esc(x[1]) + "</label>";
    }).join("") + '<div class="sheetbtns"><button class="ghost" data-pdfcancel>Cancelar</button><button class="primary" data-pdfgo>⬇ Gerar PDF</button></div>';
    showSheet();
  });
  $("sheetBody").addEventListener("click", async function (e) {
    if (e.target.closest("[data-pdfcancel]")) { $("sheet").close(); return; }
    var go = e.target.closest("[data-pdfgo]"); if (!go) return;
    var o = {}; $("sheetBody").querySelectorAll("[data-part]").forEach(function (c) { o[c.dataset.part] = c.checked; });
    try { localStorage.setItem("analisador.pdfParts", JSON.stringify(o)); } catch (err) {}
    go.disabled = true;
    try { download(new Blob([await buildPdf(o)], { type: "application/pdf" }), "analise-" + slug(state.congregation) + "-" + today() + ".pdf"); $("sheet").close(); }
    catch (err) { say("Não foi possível gerar o PDF. Tente de novo."); }
    finally { go.disabled = false; }
  });

  // ---------- PDF por grupo / pioneiros (uma página por área, sem nome da ferramenta) ----------
  function totalsSecs(id) { return A.TOTAL_SECTIONS.filter(function (s) { return id === "rp" ? s.key === "rp" : s.key !== "rp"; }); }
  async function buildAreaPdf(ids, withNotes, withNoStudies) {
    var doc = await PDFLib.PDFDocument.create();
    var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica), bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var W = 595.28, H = 841.89, M = 40, page, y, cur = "";
    var grey = PDFLib.rgb(0.42, 0.42, 0.45), ink = PDFLib.rgb(0.1, 0.1, 0.12), line = PDFLib.rgb(0.86, 0.86, 0.89);
    var accent = PDFLib.rgb(0.16, 0.36, 0.62), soft = PDFLib.rgb(0.95, 0.96, 0.98), white = PDFLib.rgb(1, 1, 1);
    var labels = [];
    function fit(t, f, z, w) { t = pdfSafe(t); while (t.length > 1 && f.widthOfTextAtSize(t, z) > w) t = t.slice(0, -1); return t; }
    function wrap(t, f, z, w) {
      var out = [];
      pdfSafe(t).split("\n").forEach(function (para) { var c = ""; para.split(/\s+/).forEach(function (wd) { var x = c ? c + " " + wd : wd; if (f.widthOfTextAtSize(x, z) <= w) c = x; else { if (c) out.push(c); c = fit(wd, f, z, w); } }); out.push(c); });
      return out;
    }
    function header(title, cont) {
      page = doc.addPage([W, H]); labels.push(cur);
      page.drawRectangle({ x: 0, y: H - 78, width: W, height: 78, color: accent });
      page.drawText(fit(state.congregation || "Congregação", bold, 16, W - 2 * M), { x: M, y: H - 34, size: 16, font: bold, color: white });
      page.drawText(fit("Resumo — " + title + (cont ? " (continuação)" : "") + (periodLabel() ? " · Período: " + periodLabel() : ""), font, 10.5, W - 2 * M), { x: M, y: H - 56, size: 10.5, font: font, color: white });
      y = H - 100;
    }
    function need(h, title) { if (y - h < M + 20) header(title, true); }
    function sec(t, title) { need(30, title); page.drawText(pdfSafe(t.toUpperCase()), { x: M, y: y - 11, size: 10, font: bold, color: accent }); y -= 20; }
    ids.forEach(function (id) {
      var title = areaName(id); cur = title; header(title);
      var r = analysis(id), tiles = A.exportTiles(id === "rp" ? A.RP_TILES : A.TILES, { apptNoStudies: withNoStudies });
      sec("Resumo", title);
      var cols = 4, gap = 8, tw = (W - 2 * M - gap * (cols - 1)) / cols, th = 50;
      tiles.forEach(function (t, i) {
        var cx = i % cols; if (cx === 0) { if (i) y -= th + gap; need(th, title); }
        var x = M + cx * (tw + gap);
        page.drawRectangle({ x: x, y: y - th, width: tw, height: th, color: soft, borderColor: line, borderWidth: 0.6 });
        page.drawText(String(r.counts[t.key]), { x: x + 8, y: y - 20, size: 15, font: bold, color: ink });
        wrap(t.label, font, 8, tw - 14).slice(0, 2).forEach(function (l, k) { page.drawText(l, { x: x + 8, y: y - 32 - k * 9, size: 8, font: font, color: grey }); });
      });
      y -= th + 18;
      var tt = A.monthlyTotals(view, { from: state.period.from, to: state.period.to, area: id });
      if (tt.months.length) {
        sec("Totais mensais", title);
        for (var a = 0; a < tt.months.length; a += 6) {
          var ms = tt.months.slice(a, a + 6), last = a + 6 >= tt.months.length, lw = 160, nc = ms.length + (last ? 1 : 0), cw = (W - 2 * M - lw) / nc;
          need(40, title);
          page.drawRectangle({ x: M, y: y - 18, width: W - 2 * M, height: 18, color: accent });
          ms.forEach(function (k, j) { page.drawText(pdfSafe(A.label(k)), { x: M + lw + j * cw + 4, y: y - 12.5, size: 8.5, font: bold, color: white }); });
          if (last) page.drawText("Total", { x: M + lw + ms.length * cw + 4, y: y - 12.5, size: 8.5, font: bold, color: white });
          y -= 20;
          totalsSecs(id).forEach(function (s) {
            need(16, title); page.drawText(pdfSafe(s.label), { x: M + 4, y: y - 10, size: 9, font: bold, color: accent }); y -= 15;
            s.rows.forEach(function (rw, n) {
              need(16, title);
              if (n % 2 === 0) page.drawRectangle({ x: M, y: y - 12, width: W - 2 * M, height: 15, color: soft });
              page.drawText(fit(rw[1], font, 9, lw - 14), { x: M + 12, y: y - 9, size: 9, font: font, color: ink });
              ms.forEach(function (k, j) { page.drawText(String(Math.round(tt.rows[k][rw[0]] * 10) / 10), { x: M + lw + j * cw + 4, y: y - 9, size: 9, font: font, color: ink }); });
              var tv = A.totalOf(tt, rw[0]); if (last && tv !== "") { page.drawText(String(tv), { x: M + lw + ms.length * cw + 4, y: y - 9, size: 9, font: bold, color: ink }); }
              y -= 15;
            });
          });
          y -= 12;
        }
      }
      var note = (noteOf(id) || "").trim();
      if (withNotes && note) {
        sec("Anotações", title);
        wrap(note, font, 10, W - 2 * M - 16).forEach(function (l) { need(14, title); page.drawText(l, { x: M + 8, y: y - 10, size: 10, font: font, color: ink }); y -= 14; });
      }
    });
    var pages = doc.getPages();
    pages.forEach(function (pg, k) {
      pg.drawLine({ start: { x: M, y: 30 }, end: { x: W - M, y: 30 }, thickness: 0.5, color: line });
      pg.drawText(fit((state.congregation ? state.congregation + " · " : "") + labels[k], font, 8, 380), { x: M, y: 18, size: 8, font: font, color: grey });
      pg.drawText("Página " + (k + 1) + " de " + pages.length, { x: W - M - 70, y: 18, size: 8, font: font, color: grey });
    });
    return doc.save();
  }
  function openAreaPdf(id) {
    if (!state.cards.length) { say("Adicione cartões antes de gerar o PDF."); return; }
    lastList = null;
    var multi = id === "all", body;
    if (multi) {
      $("sheetTitle").textContent = "PDF dos grupos";
      body = '<p class="muted small">Cada item sai em uma página separada, no mesmo arquivo.</p>' +
        areas().filter(function (a) { return a.id !== "in"; }).map(function (a) { return '<label class="chk"><input type="checkbox" data-apdf="' + esc(a.id) + '" checked> ' + esc(a.name) + "</label>"; }).join("");
    } else {
      $("sheetTitle").textContent = "PDF — " + areaName(id);
      body = '<p class="muted small">Resumo e totais mensais ' + (id === "rp" ? "dos pioneiros regulares." : "deste grupo.") + '</p><input type="hidden" data-apdf="' + esc(id) + '">';
    }
    $("sheetBody").innerHTML = body + '<label class="chk"><input type="checkbox" data-apnotes checked> Incluir anotações</label>' +
      '<label class="chk"><input type="checkbox" data-apnostudies' + (pdfPrefs().apptNoStudies ? " checked" : "") + '> Incluir card Anciãos e servos sem estudos</label>' +
      '<div class="sheetbtns"><button class="ghost" data-pdfcancel>Cancelar</button><button class="primary" data-apgo>⬇ Gerar PDF</button></div>';
    showSheet();
  }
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
  $("areaPdf").addEventListener("click", function () { openAreaPdf(state.active); });
  $("groupsPdf").addEventListener("click", function () { openAreaPdf("all"); });
  $("pautaFile").addEventListener("click", function () {
    if (!state.cards.length) { say("Adicione cartões antes de enviar para a Pauta."); return; }
    download(JSON.stringify(pautaExport()), "pauta-" + slug(state.congregation) + "-" + today() + ".visitasc", "application/json");
    say("Arquivo gerado. No Visita SC, abra a Pauta › Preparar › Importar do Analisador.");
  });
  $("sheetBody").addEventListener("click", async function (e) {
    var go = e.target.closest("[data-apgo]"); if (!go) return;
    var ids = []; $("sheetBody").querySelectorAll("[data-apdf]").forEach(function (c) { if (c.type === "hidden" || c.checked) ids.push(c.dataset.apdf); });
    if (!ids.length) { say("Marque pelo menos um grupo."); return; }
    var notes = $("sheetBody").querySelector("[data-apnotes]").checked;
    var noStudies = $("sheetBody").querySelector("[data-apnostudies]").checked;
    var prefs = pdfPrefs(); prefs.apptNoStudies = noStudies;
    try { localStorage.setItem("analisador.pdfParts", JSON.stringify(prefs)); } catch (err) { console.warn("[Analisador] Preferências de PDF não salvas:", err); }
    go.disabled = true;
    try { download(new Blob([await buildAreaPdf(ids, notes, noStudies)], { type: "application/pdf" }), "resumo-" + slug(ids.length === 1 ? areaName(ids[0]) : "grupos") + "-" + slug(state.congregation) + "-" + today() + ".pdf"); $("sheet").close(); }
    catch (err) { say("Não foi possível gerar o PDF. Tente de novo."); }
    finally { go.disabled = false; }
  });

  // ---------- Ponte Rápida (enviar/receber sem fio) — mesmo formato de src/lib/transfer-drop.ts ----------
  var DROP_IT = 200000, dropTimer = null;
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function dropCode(raw) { var m = String(raw || "").match(/(\d{3})\D?(\d{3})(?!.*\d{3}\D?\d{3})/); return m ? m[1] + m[2] : null; }
  async function dropLookup(code) { var h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("visitasc-drop|" + code))); return Array.from(h, function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  async function dropKey(code, salt) { var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: DROP_IT, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
  function dropPayload(kind) { return kind === "visitasc" ? JSON.stringify(pautaExport()) : JSON.stringify(Object.assign(snapshot(), { savedAt: new Date().toISOString() })); }
  async function sendDrop(kind) {
    var text = dropPayload(kind);
    for (var tries = 0; tries < 3; tries++) {
      var n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000, code = String(n).padStart(6, "0");
      var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      var ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await dropKey(code, salt), new TextEncoder().encode(text)));
      var r = await fetch("/api/public/drop", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lookup: await dropLookup(code), kind: kind, salt: b64(salt), iv: b64(iv), data: b64(ct) }) });
      if (r.status === 409) continue;
      if (r.status === 413) throw new Error("A análise é grande demais para enviar sem fio. Use o arquivo.");
      if (r.status === 429) throw new Error("Muitos envios seguidos. Aguarde um pouco.");
      if (!r.ok) throw new Error("Não foi possível enviar agora.");
      return code;
    }
    throw new Error("Não foi possível gerar um código. Tente de novo.");
  }
  async function receiveDrop(raw) {
    var code = dropCode(raw); if (!code) throw new Error("Digite os 6 números do código.");
    var r; try { r = await fetch("/api/public/drop?l=" + (await dropLookup(code)), { cache: "no-store" }); } catch (e) { throw new Error("Sem conexão. A Ponte Rápida precisa de internet; use o arquivo."); }
    if (r.status === 429) throw new Error("Muitas tentativas erradas. Aguarde 10 minutos.");
    if (r.status === 404) throw new Error("Código não encontrado ou expirado. Gere um novo.");
    if (!r.ok) throw new Error("Não foi possível receber agora.");
    var box = await r.json();
    try { var pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, await dropKey(code, unb64(box.salt)), unb64(box.data)); return { kind: box.kind, text: new TextDecoder().decode(pt) }; }
    catch (e) { throw new Error("O pacote recebido está danificado."); }
  }
  function sheetOpen(title, html) { clearInterval(dropTimer); $("sheetTitle").textContent = title; $("sheetBody").innerHTML = html; showSheet(); }
  // O "close" do <dialog> chega atrasado: se a janela já reabriu para a etapa seguinte, a etapa nova não pode ser cancelada por ele.
  $("sheet").addEventListener("close", function () { if ($("sheet").open) return; clearInterval(dropTimer); dropStopCam(); finishClosedLink(); cancelStaged(); });
  function openDropSend(kind) {
    if (!state.cards.length) { say("Adicione cartões antes de enviar."); return; }
    sheetOpen(kind === "analise" ? "📡 Enviar cópia sem fio" : "📡 Enviar sem fio", '<p class="muted small">O pacote é criptografado neste aparelho; o servidor não consegue ler. Vale 10 minutos e uma única leitura.</p>' +
      (kind ? "" : '<div class="sheetlist"><button class="mitem" type="button" data-dropk="visitasc">Para a Pauta (Visita SC)<small>Seções e recomendações escolhidas em “Enviar para a Pauta”</small></button>' +
      '<button class="mitem" type="button" data-dropk="analise">Análise completa<small>Abrir no Analisador de outro aparelho</small></button></div>'));
    if (kind) startDropSend(kind);
  }
  $("dropOut").addEventListener("click", function () { openDropSend(); });
  $("backupDropOut").addEventListener("click", function () { openDropSend("analise"); });
  $("sheetBody").addEventListener("click", async function (e) {
    var b = e.target.closest("[data-dropk]"); if (!b) return;
    await startDropSend(b.dataset.dropk);
  });
  async function startDropSend(kind) {
    $("sheetBody").innerHTML = '<p class="muted">Criptografando e enviando…</p>';
    try {
      var code = await sendDrop(kind), shown = code.slice(0, 3) + " " + code.slice(3);
      var url = kind === "visitasc" ? "https://visitasc.com.br/pauta-ancioes?receber=" + code : location.origin + "/ferramentas/Analisador/?receber=" + code;
      var svg = await window.QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
      var end = Date.now() + 600000;
      $("sheetBody").innerHTML = '<div class="dropbox"><div class="dropqr">' + svg + '</div><p class="muted small">ou digite no ' + (kind === "visitasc" ? "Visita SC (Pauta › Preparar › Importar do Analisador)" : "Analisador (Nova análise › Receber sem fio)") + ':</p>' +
        '<p class="dropcode">' + shown + '</p><p class="muted small" id="dropLeft"></p></div>';
      var tick = function () { var s = Math.max(0, Math.round((end - Date.now()) / 1000)); var el = $("dropLeft"); if (!el) return clearInterval(dropTimer); el.textContent = s ? "Válido por " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " · uma única leitura" : "Expirado. Feche e gere outro."; if (!s) clearInterval(dropTimer); };
      tick(); dropTimer = setInterval(tick, 1000);
    } catch (err) { $("sheetBody").innerHTML = '<p class="muted">' + esc(err.message || "Não foi possível enviar.") + '</p>'; }
  }
  $("shareOut").addEventListener("click", function () {
    if (!state.cards.length) { say("Adicione cartões antes de compartilhar."); return; }
    sheetOpen("📲 Compartilhar neste aparelho", '<div class="sheetlist"><button class="mitem" type="button" data-sharek="visitasc">Para a Pauta (Visita SC)<small>Arquivo .visitasc</small></button><button class="mitem" type="button" data-sharek="analise">Análise completa<small>Arquivo .json</small></button></div>');
  });
  $("sheetBody").addEventListener("click", async function (e) {
    var b = e.target.closest("[data-sharek]"); if (!b) return;
    var kind = b.dataset.sharek, name = (kind === "visitasc" ? "pauta-" : "analise-") + slug(state.congregation) + "-" + today() + (kind === "visitasc" ? ".visitasc" : ".json");
    var file = new File([dropPayload(kind)], name, { type: "application/json" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); $("sheet").close(); return; }
    } catch (err) { if (err && err.name === "AbortError") return; }
    download(file, name, "application/json"); $("sheet").close(); say("Este aparelho não tem o menu de compartilhar; o arquivo foi baixado.");
  });
  var camStream = null, camStop = false;
  function dropStopCam() { camStop = true; if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; }
  function openReceive(pre) {
    var canScan = "BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    sheetOpen("📡 Receber sem fio", '<p class="muted small">No outro aparelho: Back-up › Enviar cópia sem fio. Precisa de internet.</p>' +
      '<video id="dropCam" playsinline muted hidden class="dropcam"></video>' +
      '<div class="droprow"><input id="dropInCode" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="Código de 6 números" value="' + esc(pre || "") + '"><button class="btn" id="dropGo" type="button">Receber</button></div>' +
      (canScan ? '<button class="btn ghost" id="dropScan" type="button">📷 Ler QR Code</button>' : "") + '<p class="muted small" id="dropErr" role="alert"></p>');
  }
  async function doReceive(raw) {
    var go = $("dropGo"); if (go) go.disabled = true; $("dropErr").textContent = "Recebendo…";
    try {
      var r = await receiveDrop(raw);
      if (r.kind !== "analise") throw new Error("Este código é para a Pauta do Visita SC, não para o Analisador.");
      var d = JSON.parse(r.text);
      var apply = function () { try { protect("análise recebida"); loadData(d); dirty = false; render(); $("sheet").close(); say("Análise recebida."); } catch (err) { $("dropErr").textContent = "O conteúdo recebido não é uma análise válida."; } };
      if (dirty && !noData()) { $("sheet").close(); askConfirm("Abrir a análise recebida? O que não foi salvo nesta será perdido.", function () { protect("análise recebida"); loadData(d); dirty = false; render(); say("Análise recebida."); }, "Abrir recebida"); }
      else apply();
    } catch (err) { if ($("dropErr")) $("dropErr").textContent = err.message || "Não foi possível receber."; }
    finally { if (go) go.disabled = false; }
  }
  $("dropIn").addEventListener("click", function () { openReceive(""); });
  $("sheetBody").addEventListener("click", async function (e) {
    if (e.target.closest("#dropGo")) { doReceive($("dropInCode").value); return; }
    if (!e.target.closest("#dropScan")) return;
    var v = $("dropCam"); if (!v.hidden) { dropStopCam(); v.hidden = true; return; }
    try {
      camStop = false; camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      v.srcObject = camStream; v.hidden = false; await v.play();
      var det = new window.BarcodeDetector({ formats: ["qr_code"] });
      while (!camStop) {
        var f = await det.detect(v).catch(function () { return []; });
        var c = f.map(function (x) { return dropCode(x.rawValue); }).filter(Boolean)[0];
        if (c) { dropStopCam(); v.hidden = true; $("dropInCode").value = c; doReceive(c); return; }
        await new Promise(function (res) { setTimeout(res, 250); });
      }
    } catch (err) { dropStopCam(); v.hidden = true; $("dropErr").textContent = "Não foi possível usar a câmera. Digite o código."; }
  });
  (function () { var m = /[?&]receber=(\d{6})/.exec(location.search); if (m) setTimeout(function () { openReceive(m[1]); }, 300); })();

  // ---------- topo fixo e menus ----------
  function openMenu(id) { var d = $(id); if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function closeMenu(d) { if (d.close) d.close(); else d.removeAttribute("open"); }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b && $(b.dataset.go)) $(b.dataset.go).click(); });
  [["menuNew", "menuNewDlg"], ["pautaOut", "menuPautaDlg"], ["menuBackup", "menuBackupDlg"], ["menuPdf", "menuPdfDlg"], ["toolsBtn", "toolsDlg"]].forEach(function (m) { $(m[0]).addEventListener("click", function () { openMenu(m[1]); }); });
  document.querySelectorAll("dialog.menu").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("button")) closeMenu(d); });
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
    try { var ls = localStorage.getItem(LS_KEY); if (ls) { var l = JSON.parse(ls); if (!d || (l.cards || []).length >= (d.cards || []).length) d = l; localStorage.removeItem(LS_KEY); } } catch (e) {}
    if (d) { try { loadData(d); } catch (e) { recalc(); } } else recalc();
    // Atualizar a página (F5) também recalcula, igual a "⟳ Recalcular dados".
    try { fixPeriod(); recalc(); } catch (e) { console.warn("[Analisador] Recalcular ao abrir falhou:", e); }
    render();
    readRecovery().then(function (r) { recMeta = recInfo(r); renderRecovery(); });
  })();
})();
