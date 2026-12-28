// Analisador — ⚖️ Progresso: compara a visita atual com até 5 visitas anteriores (.json do Back-up) e com períodos sugeridos.
// Só calcula e mostra. Quem grava na análise é o app.js (host.setProgress / host.setProgressAuto).
(function (root) {
  root.AnalisadorProgress = function (host) {
    var A = root.Analisador, $ = host.$, esc = host.esc, num1 = host.num1, sheetOpen = host.sheetOpen, snapshot = host.snapshot;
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
      var per = host.state.period;
      if (!host.state.cards.length || !per || !per.from || !per.to) return [];
      var a = cleanAuto(host.state.progressAuto), backs = host.state.progress || [];
      var list = (a.periods || A.suggestVisits(host.state.cards, per)).filter(function (x) { return !overlaps(x, per) && !backs.some(function (b) { return overlaps(x, b); }); });
      list.sort(function (x, y) { return x.to < y.to ? 1 : -1; });
      return list.slice(0, Math.max(0, A.MAX_VISITS - 1 - backs.length));
    }
    function progressVisits() {
      var snap = host.state.cards.length ? snapshot() : null, cur = snap ? A.visitMetrics(snap) : null;
      if (cur) cur.current = true;
      var past = (host.state.progress || []).filter(function (x) { return !cur || x.from !== cur.from || x.to !== cur.to; });
      var auto = !cur ? [] : autoPeriods().map(function (x) {
        var m = A.visitMetrics(Object.assign({}, snap, { period: { from: x.from, to: x.to }, past: true }));
        if (m) { m.suggested = true; m.missing = A.missingMonths(host.state.cards, x.from, x.to); }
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
      var allM = A.coveredMonths(host.state.cards), hasAuto = false;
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
      if (!host.state.cards.length) h += '<p class="muted small">A visita atual entra sozinha quando houver cartões abertos no Analisador.</p>';
      if ((host.state.progress || []).length < A.MAX_VISITS - 1) h += '<button class="soft padd" type="button" data-progadd>+ Adicionar visita anterior (.json)</button>';
      if (cleanAuto(host.state.progressAuto).periods && host.state.cards.length) h += '<button class="soft padd" type="button" data-autoreset>↺ Sugerir de novo</button>';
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
      var cur = host.state.cards.length ? A.visitMetrics(snapshot()) : null, list = (host.state.progress || []).slice(), added = 0, bad = 0, same = 0, full = 0;
      for (var i = 0; i < files.length; i++) {
        var m = null;
        try { var d = JSON.parse(await files[i].text()); if (d && d.app === "visitasc-analisador") m = A.visitMetrics(d); } catch (e) { m = null; }
        if (!m) { bad++; continue; }
        if (cur && m.from === cur.from && m.to === cur.to) { same++; continue; }
        list = list.filter(function (x) { return x.from !== m.from || x.to !== m.to; });
        if (list.length >= A.MAX_VISITS - 1) { full++; continue; }
        list.push(m); added++;
      }
      host.setProgress(cleanProgress(list), added > 0);
      var parts = [];
      if (added) parts.push(added + (added === 1 ? " visita adicionada" : " visitas adicionadas"));
      if (same) parts.push("o período da visita atual já entra sozinho");
      if (full) parts.push("limite de " + A.MAX_VISITS + " visitas atingido");
      if (bad) parts.push(bad + (bad === 1 ? " arquivo não é" : " arquivos não são") + " uma análise salva pelo Analisador");
      progMsg = parts.join(" · "); refreshProgress(); host.render();
    }
    $("menuProgress").addEventListener("click", openProgress);
    $("progIn").addEventListener("change", function (e) { var f = Array.from(e.target.files || []); e.target.value = ""; if (f.length) addProgressFiles(f); });
    // Ajuste manual dos períodos sugeridos: a lista vira "do usuário" e os números são refeitos na hora.
    function setAuto(list) { host.setProgressAuto(list); refreshProgress(); host.render(); }
    $("sheetBody").addEventListener("change", function (e) {
      var box = e.target.closest("[data-autokey]"); if (!box) return;
      var k = box.dataset.autokey.split("|"), from = box.querySelector("[data-autofrom]").value, to = box.querySelector("[data-autoto]").value;
      var rest = autoPeriods().filter(function (x) { return x.from !== k[0] || x.to !== k[1]; });
      var err = A.checkVisitPeriod(rest.concat(host.state.progress || [], [host.state.period]), from, to);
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
      host.setProgress((host.state.progress || []).filter(function (x) { return x.from !== k[0] || x.to !== k[1]; }), true);
      progMsg = ""; refreshProgress(); host.render();
    });
    return { P_ICON: P_ICON, P_LEGEND: P_LEGEND, pFmt: pFmt, pPct: pPct, stepTrend: stepTrend, cleanProgress: cleanProgress, cleanAuto: cleanAuto, autoPeriods: autoPeriods, progressVisits: progressVisits, openProgress: openProgress, refreshProgress: refreshProgress, addProgressFiles: addProgressFiles };
  };
})(typeof window !== "undefined" ? window : globalThis);
