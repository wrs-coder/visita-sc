// Analisador — pasta base "S-21 Totais, S-1 e S-88" (ver, digitar, corrigir) e a Assistência/Conferência dos totais do Geral.
// Trabalha num rascunho; quem grava na análise é o app.js (host.saveDoc). Nunca vira grupo nem pessoa.
(function (root) {
  root.AnalisadorDocs = function (host) {
    var A = root.Analisador, $ = host.$, esc = host.esc, shortM = host.shortM, dash = host.dash, hasTotals = host.hasTotals, hasS1 = host.hasS1, pendingObs = host.pendingObs, obsAsk = host.obsAsk, periodMark = host.periodMark, periodClass = host.periodClass, showSheet = host.showSheet, DOCS_NAME = host.DOCS_NAME;
    function renderExtras() {
      var geral = host.state.active === "all", per = { from: host.state.period.from, to: host.state.period.to };
      var att = geral && host.state.s88 && Object.keys(host.state.s88).length ? A.attendance(host.state.s88, host.view, per) : null;
      var hasS88 = !!(host.state.s88 && Object.keys(host.state.s88).length);
      $("attBox").hidden = host.state.active !== "all";
      if (!(att && att.has)) $("attTable").innerHTML = '<tbody><tr><td class="muted">' + (hasS88 ? "Sem dados neste período." : "Nenhum S-88 importado. Importe em 📁 Nova análise.") + "</td></tr></tbody>";
      if (att && att.has) {
        $("attTable").innerHTML = '<thead><tr><th></th><th>Fim sem.</th><th>Meio sem.</th><th>Publ.</th><th>Estudos</th></tr></thead><tbody>' +
          '<tr class="avg inp"><th>Média</th><td><b>' + dash(att.avg.we) + "</b></td><td><b>" + dash(att.avg.mw) + "</b></td><td><b>" + dash(att.avg.pubs) + "</b></td><td><b>" + dash(att.avg.studies) + "</b></td></tr>" +
          att.rows.map(function (r) { return '<tr class="inp"><th>' + shortM(r.month) + "</th><td>" + dash(r.we == null ? null : Math.round(r.we * 10) / 10) + "</td><td>" + dash(r.mw == null ? null : Math.round(r.mw * 10) / 10) + "</td><td>" + dash(r.pubs) + "</td><td>" + dash(r.studies) + "</td></tr>"; }).join("") + "</tbody>";      var pt = function (lbl, v, p) { return '<div class="atile ' + A.attendanceTone(p) + '"><small>' + lbl + "</small><b>" + dash(v) + " de " + dash(att.avg.potential) + "</b><span>" + (p == null ? "—" : p + "%") + "</span></div>"; };
              var box = $("attPot"); if (!box) { box = document.createElement("div"); box.id = "attPot"; $("attTable").parentNode.insertBefore(box, $("attTable")); }
        box.innerHTML = '<div class="apot">' + pt("Fim de semana", att.avg.we, att.avg.pctWe) + pt("Meio de semana", att.avg.mw, att.avg.pctMw) + '</div><p class="muted small">Potencial = publicadores (inclui pioneiros, anciãos e servos) + estudos bíblicos. 🟢 80% ou mais · 🟠 60–79% · 🔴 abaixo de 60%.</p>';
      } else if ($("attPot")) $("attPot").innerHTML = "";
      var chk = geral && (hasTotals() || hasS1()) ? checkNow() : null;
      $("checkBox").hidden = host.state.active !== "all";
      var any = hasTotals() || hasS1();
      if (!(chk && chk.rows.length)) { $("checkSum").textContent = pendingObs(host.state.totals) ? "⚠ " + pendingObs(host.state.totals) + " obs. para decidir" : ""; $("checkTable").innerHTML = '<tbody><tr><td class="muted">' + (any ? "Sem dados neste período." : "Nenhum S-21 de totais nem S-1 importado. Importe ou digite na pasta “" + DOCS_NAME + "”.") + "</td></tr></tbody>"; }
      if (chk && chk.rows.length) {
        var diffs = chk.rows.filter(function (r) { return r.bad; }).length, cmp = chk.rows.some(function (r) { return checkSources(r) > 1; }), po = pendingObs(host.state.totals);
        $("checkSum").textContent = (!cmp ? "Importe também os cartões das pessoas para comparar." : diffs ? "⚠ " + diffs + (diffs === 1 ? " diferença" : " diferenças") : "✓ tudo confere") + (po ? " · ⚠ " + po + " obs. para decidir" : "");
        var cols = chk.hasS1 ? 5 : 4;
        $("checkTable").innerHTML = "<thead><tr><th></th><th>S-21</th>" + (chk.hasS1 ? "<th>S-1</th>" : "") + "<th>Soma</th><th>Dif.</th></tr></thead><tbody>" + chk.months.map(function (k) {
          return '<tr class="sec inp"><th colspan="' + cols + '">' + esc(A.label(k)) + "</th></tr>" + chk.rows.filter(function (r) { return r.month === k; }).map(function (r) {
            return '<tr class="inp"><th>' + esc(r.label) + "</th><td>" + dash(r.card) + "</td>" + (chk.hasS1 ? "<td>" + dash(r.s1) + "</td>" : "") + "<td>" + dash(r.sum) + "</td><td>" + checkMark(r, true) + "</td></tr>";
          }).join("");
        }).join("") + "</tbody>";
      }
    }
    function checkNow() { return A.totalsCheck(host.view, host.state.totals, { from: host.state.period.from, to: host.state.period.to, s88: host.state.s88 }, host.state.s1); }
    function checkSources(r) { return [r.card, r.s1, r.sum].filter(function (x) { return x != null; }).length; }
    /** ✓ quando as fontes presentes conferem; ⚠ (com a diferença para a soma, se houver) quando não; — com uma só fonte. */
    function checkMark(r, html) {
      if (checkSources(r) < 2) return "—";
      var txt = r.bad ? "⚠" + (r.diff ? " " + (r.diff > 0 ? "+" : "") + dash(r.diff) : "") : "✓";
      return html ? '<span class="' + (r.bad ? "warnc" : "okc") + '">' + txt + "</span>" : txt;
    }

    var CSH = [["count", "Relataram"], ["studies", "Estudos"], ["hours", "Horas"]], CS = CSH.slice(0, 2), ATT = [["meetings", "Reuniões"], ["total", "Total"], ["average", "Média"]];
    var DOCS = {
      totals: { icon: "📊", title: "S-21 de totais", tabs: [["pub", "Publicadores", CS], ["aux", "Auxiliares", CSH], ["rp", "Regulares", CSH]] },
      s1: { icon: "🌐", title: "S-1 (jwhub)", tabs: [["gen", "Geral", [["active", "Publ. ativos"], ["weekend", "Assist. fim sem."]]], ["pub", "Publicadores", CS], ["aux", "Auxiliares", CSH], ["rp", "Regulares", CSH]] },
      s88: { icon: "🏛️", title: "S-88 (assistência)", tabs: [["we", "Fim de semana", ATT], ["mw", "Meio de semana", ATT]] }
    };
    function docData(doc) { return doc === "totals" ? (host.state.totals || {}) : doc === "s1" ? (host.state.s1 || {}) : (host.state.s88 || {}); }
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
      var extra = doc === "totals" ? ["pub", "aux", "rp"].filter(function (k) { return Object.keys(host.state.totals[k] || {}).length; }).map(function (k) { return { pub: "Publicadores", aux: "Auxiliares", rp: "Regulares" }[k]; }).join(" · ") + " — " : "";
      var selected = ms.filter(function (k) { return A.inPeriod(k, host.state.period); }).length;
      return extra + ms.length + (ms.length === 1 ? " mês" : " meses") + " · " + shortM(ms[0]) + (ms.length > 1 ? " a " + shortM(ms[ms.length - 1]) : "") + (host.state.period.from ? " · " + selected + " no período" : "");
    }
    function docsHtml() {
      var po = pendingObs(host.state.totals);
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
      if (host.state.period.to && ms.some(function (k) { return A.yearOfMonth(k) === A.yearOfMonth(host.state.period.to); })) year = A.yearOfMonth(host.state.period.to);
      if (pend) ["rp", "aux", "pub"].forEach(function (kd) { Object.keys(data[kd] || {}).sort().reverse().forEach(function (k) { if (A.obsPending(data[kd][k])) { tab = kd; year = A.yearOfMonth(k); } }); });
      if (ys.indexOf(year) < 0) year = ys[ys.length - 1];
      docEd = { doc: doc, data: data, tab: tab, year: year, dirty: false };
      host.clearList(); renderDoc(); showSheet();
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
      if (el.closest("[data-dsave]")) { var done = docEd; docEd = null; host.saveDoc(done, DOCS[done.doc].title); }
    });
    $("sheetBody").addEventListener("change", function (ev) { if (docEd && ev.target.matches && ev.target.matches("[data-dobs]")) { docEd.obs = ev.target.checked; renderDoc(); } });
    $("sheet").addEventListener("close", function () { docEd = null; });
    $("area").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-doc]"); if (b) { openDoc(b.dataset.doc, !!b.dataset.pend); return; }
      if (ev.target.closest("[data-docimport]")) { $("docsIn").click(); }
    });
    $("docsIn").addEventListener("change", function (ev) { var files = Array.from(ev.target.files); ev.target.value = ""; if (files.length) host.addFiles(files, null); });
    return { DOCS: DOCS, docMonths: docMonths, docCell: docCell, docsHtml: docsHtml, openDoc: openDoc, renderExtras: renderExtras, checkNow: checkNow, checkSources: checkSources, checkMark: checkMark };
  };
})(typeof window !== "undefined" ? window : globalThis);
