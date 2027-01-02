// Analisador — arquivo para a Pauta do Visita SC (.visitasc).
// Só lê a análise já calculada (host.state / host.view): nunca muda cartões, relatórios nem classificações.
(function (root) {
  root.AnalisadorPauta = function (host) {
    var A = root.Analisador, S = root.S21;
    var recKey = host.recKey, areaName = host.areaName, areas = host.areas, analysis = host.analysis, noteOf = host.noteOf, num1 = host.num1, rpYear = host.rpYear, desigData = host.desigData, hasTotals = host.hasTotals, hasS1 = host.hasS1, checkNow = host.checkNow, dash = host.dash, checkMark = host.checkMark, progressVisits = host.progressVisits, pFmt = host.pFmt, pPct = host.pPct, stepTrend = host.stepTrend, periodLabel = host.periodLabel, ST = host.ST, IN_TILES = host.IN_TILES, DESIG_NAMES = host.DESIG_NAMES, P_ICON = host.P_ICON, P_LEGEND = host.P_LEGEND;
    var MAX_S21 = 300; // pessoas da congregação inteira; cada pessoa entra uma vez por seção
    function s21Of(name, hs) {
      var h = (Array.isArray(hs) ? hs : A.people(host.state.cards)).filter(function (x) { return recKey(x.name) === recKey(name); })[0]; if (!h) return null;
      var cards = host.state.cards.filter(function (p) { return Object.keys(h.months).some(function (k) { return h.months[k].p === p; }) || p === h.main; });
      cards.sort(function (a, b) { return (A.cardYear(b) || 0) - (A.cardYear(a) || 0); });
      var p = h.main;
      return { name: h.name, birth: p.birth || "", baptism: h.baptism || "", sex: p.sex === "Male" ? "M" : p.sex === "Female" ? "F" : "", group: areaName(h.area) || "", appt: p.appt === "Elder" ? "Ancião" : p.appt === "MS" ? "Servo ministerial" : "", status: ST[A.statusOf(p)] || "",
        cards: cards.map(function (q) {
          var tot = 0;
          return { year: A.cardYear(q) || null, rows: q.months.map(function (m, j) { if (m.hours != null) tot += Number(m.hours) || 0; return [S.MONTHS[j], !!m.participated, m.studies != null ? String(m.studies) : "", !!m.auxiliary, m.hours != null ? String(m.hours) : "", String(m.comments || "")]; }), total: tot ? String(tot) : "" };
        }) };
    }
    /** Monta o arquivo .visitasc. O card "Anciãos e servos sem estudos" vai sempre: a escolha feita no PDF não vale aqui. */
    function pautaExport(opts) {
      opts = opts || {};
      var includeDesig = opts.includeDesig === true;
      var per = { from: host.state.period.from, to: host.state.period.to }, secs = [];
      var ids = [{ id: "all", name: "Geral" }].concat(areas());
      var hs = A.people(host.state.cards);
      // Cada seção vira um cartão próprio na Pauta, por isso leva o seu mapa de cartões S-21.
      var refs = function () { var map = {}, n = 0; return { map: map, of: function (name) { var k = recKey(name); if (!map[k] && n < MAX_S21) { var c = s21Of(name, hs); if (c) { map[k] = c; n++; } } return map[k] ? k : ""; } }; };
      var withRef = function (it, ref) { if (ref) it.ref = ref; return it; };
      var sum = refs(), s21map = sum.map, refOf = sum.of;
      var d = includeDesig ? desigData() : null;
      secs.push({ key: "summary", title: "Resumo dos grupos", pages: ids.map(function (a) {
        var se = host.summaryEntries(a.id, true), blocks = [], items = [], duo = [];
        function outTile(t) {
          var it = { key: t.key, label: t.label, value: t.value };
          if (t.hint) it.hint = t.hint;
          var l = t.list || [];
          if (l.length) it.people = l.slice(0, MAX_S21).map(function (x) { return { name: x.name, detail: String(x.detail || (a.id === "all" ? areaName(x.area) : "")), ref: refOf(x.name) }; });
          if (t.key === "studies") {
            var no = (se.model.r.lists || {}).apptNoStudies || [];
            if (no.length) it.related = { label: "Anciãos e servos sem estudos", people: no.slice(0, MAX_S21).map(function (x) { return { name: x.name, detail: String(x.detail || ""), ref: refOf(x.name) }; }) };
          }
          if (t.key === "irregular") {
            var late = (se.model.r.lists || {}).overdue || [];
            if (se.model.r.overdue && late.length) it.related = { label: "Relatórios atrasados", people: late.slice(0, MAX_S21).map(function (x) { return { name: x.name, detail: String(x.detail || ""), ref: refOf(x.name) }; }) };
          }
          return it;
        }
        se.entries.forEach(function (e) {
          if (e.duo) { duo.push([e.duo[0].key, e.duo[1].key]); items.push(outTile(e.duo[0]), outTile(e.duo[1])); }
          else items.push(outTile(e.tile));
        });
        items.push(outTile(host.a2Tile(a.id)));
        blocks.push({ t: "tiles", items: items, duo: duo });
        if (includeDesig && a.id !== "rp" && a.id !== "in") {
          var pp = A.DESIG_TYPES.map(function (t) {
            var list = d[t.key].filter(function (x) { return a.id === "all" || x.area === a.id; });
            return { label: t.label, blocks: list.length ? [{ t: "list", title: DESIG_NAMES[t.key], items: list.map(function (x) { return withRef({ name: x.name, detail: areaName(x.area) + " · " + x.why + (x.flags.length ? " · " + x.flags.join(", ") : "") }, refOf(x.name)); }) }] : [{ t: "text", text: "Ninguém encontrado com essas regras." }] };
          });
          var counts = pp.map(function (pg) { var b = pg.blocks[0]; return String(b.t === "list" ? b.items.length : 0); });
          var total = counts.reduce(function (n, x) { return n + Number(x); }, 0);
          blocks.push({ t: "potentials", title: "Potenciais designações", data: { total: String(total), counts: counts, pages: pp } });
        }
        var note = String(noteOf(a.id) || "").trim(); if (note) blocks.push({ t: "text", title: "Anotações", text: note });
        return { label: a.id === "rp" ? "Pioneiros" : a.name, blocks: blocks };
      }), s21: s21map });
      var mpages = ids.filter(function (a) { return a.id !== "in"; }).map(function (a) {
        var tt = A.monthlyTotals(host.view, { from: per.from, to: per.to, area: a.id }); if (!tt.months.length) return null;
        var rows = [];
        A.totalsSecs(a.id).forEach(function (sx) { rows.push([sx.label]); sx.rows.forEach(function (rw) { var tv = A.totalOf(tt, rw[0]); rows.push([rw[1]].concat(tt.months.map(function (k) { return num1(tt.rows[k][rw[0]]); })).concat([tv === "" ? "" : num1(tv)])); }); });
        return { label: a.id === "rp" ? "Pioneiros" : a.name, blocks: [{ t: "table", head: [""].concat(tt.months.map(function (k) { return A.label(k); })).concat(["Total"]), rows: rows }] };
      }).filter(Boolean);
      // Totais mensais de cada grupo também dentro do "Resumo do grupo" (o SC escolhe os subcards no Visita SC).
      mpages.forEach(function (mp) { secs[0].pages.forEach(function (sp) { if (sp.label === mp.label) sp.blocks.push({ t: "table", title: "Totais mensais", head: mp.blocks[0].head, rows: mp.blocks[0].rows }); }); });
      if (mpages.length) secs.push({ key: "monthly", title: "Totais mensais", pages: mpages });
      var y = rpYear();
      if (y) {
        var pr = host.pioneerGoals(y).list.filter(function (x) { return x.area === "rp"; });
        var prRefs = refs();
        if (pr.length) secs.push({ key: "pr", title: "Pioneiros regulares · meta 600 h", pages: [{ label: "Ano " + y, blocks: [{ t: "list", title: "Ano de serviço " + y, items: pr.map(function (x) { return withRef({ name: x.name, detail: "Feitas " + num1(x.done) + " h" + (x.credit ? " (inclui " + num1(x.credit) + " h de crédito)" : "") + " · meta até agora " + num1(x.goalNow) + " h · " + (x.consideration ? "Consideração especial · diferença " + num1(x.diff) : x.diff < 0 ? "⚠ faltam " + num1(-x.diff) : "✓ +" + num1(x.diff)) + " h" + ((!x.consideration && x.shortYear) || x.prevMissing ? " · ⚠ ano anterior faltou " + num1(!x.consideration && x.shortYear ? x.missing : x.prevMissing) + " h" : "") }, prRefs.of(x.name)); }) }] }], s21: prRefs.map });
      }
      if (hasTotals() || hasS1()) {
        var chk = checkNow();
        if (chk.rows.length) secs.push({ key: "totalsCheck", title: "Conferência dos totais", pages: [{ label: "Geral", blocks: [{ t: "table", head: chk.hasS1 ? ["", "S-21", "S-1", "Soma", "Dif."] : ["", "Cartão", "Soma", "Dif."], rows: chk.months.reduce(function (acc, k) { acc.push([A.label(k)]); chk.rows.filter(function (r) { return r.month === k; }).forEach(function (r) { acc.push([r.label, dash(r.card)].concat(chk.hasS1 ? [dash(r.s1)] : []).concat([dash(r.sum), checkMark(r, false)])); }); return acc; }, []) }] }] });
      }
      var att = host.state.s88 && Object.keys(host.state.s88).length ? A.attendance(host.state.s88, host.view, per) : null;
      if (att && att.has) secs.push({ key: "s88", title: "Assistência às reuniões (S-88)", pages: [{ label: "Geral", blocks: [{ t: "table", head: ["", "Fim sem.", "Meio sem.", "Publ.", "Estudos"], rows: [["Média", dash(att.avg.we), dash(att.avg.mw), dash(att.avg.pubs), dash(att.avg.studies)]].concat(att.rows.map(function (r) { return [A.label(r.month), dash(r.we), dash(r.mw), dash(r.pubs), dash(r.studies)]; })) }] }] });
      var recs = Object.keys(host.state.recs || {}).map(function (k) {
        var r = host.state.recs[k], main = s21Of(r.name, hs); if (!main) return null;
        var h = hs.filter(function (x) { return recKey(x.name) === k; })[0];
        return { name: main.name, purpose: r.purpose, fieldGroup: h ? areaName(h.area) : "", family: r.family.slice(), s21: [main].concat(r.family.map(function (f) { return s21Of(f, hs); }).filter(Boolean)) };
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
      // S-303 da última visita: só texto, na mesma seção do Progresso. "text" serve às versões que ainda não desenham o formulário.
      var visit = opts.includeS303 === true ? root.AnalisadorS303.clean(host.state.s303) : null;
      if (visit) {
        var vp = { label: "S-303", blocks: [{ t: "text", title: "S-303 · Relatório da visita", text: root.AnalisadorS303.plainText(visit), s303: visit }] }, prog = secs.filter(function (s) { return s.key === "progress"; })[0];
        if (prog) prog.pages.push(vp); else secs.push({ key: "progress", title: "S-303 da última visita", pages: [vp] });
      }
      return { app: "visitasc-analise", version: 1, congregation: host.state.congregation, period: periodLabel(), createdAt: new Date().toISOString(), sections: secs, recs: recs };
    }
    return { pautaExport: pautaExport, s21Of: s21Of };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
