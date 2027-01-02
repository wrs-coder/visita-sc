// Analisador — importação: lê PDFs/Excel/.json/.xml e pastas para uma área temporária e mostra a conferência.
// Nunca muda a análise: ao confirmar, entrega o lote ao app.js (host.applyImport → takeStaged), que faz a cópia de recuperação e aplica.
(function (root) {
  root.AnalisadorImport = function (host) {
    var A = root.Analisador, S = root.S21, $ = host.$, esc = host.esc, say = host.say, showSheet = host.showSheet, dash = host.dash, areaName = host.areaName, S303 = root.AnalisadorS303;
    var pending = null, pendingExtras = [], pendingBad = [], pendingNotes = [];
    async function readPdf(file) {
      var rows = await root.S21Review.read(file, {
        specialPdf: async function (fields, ctx) {
          var visit = S303.fromFields(fields); if (visit) return visit;
          if (!A.isS88(fields)) return null;
          // A ordem das reuniões muda conforme o modelo do S-88: vale o título impresso acima de cada quadro.
          var sides = null; try { sides = ctx && ctx.layout ? A.s88Sides(await ctx.layout()) : null; } catch (e) { sides = null; }
          return { special: "s88", data: A.parseS88(fields, sides) };
        },
        excelSpecial: root.AnalisadorExcel.read,
        specialOcr: function (data) { return S303.fromOcr(data); },
        specialText: async function (lines, ctx) { if (S303.isTitle(lines.join(" "))) return S303.fromLayout(await ctx.layout(), ctx.fields); return root.AnalisadorA2.fromLines(lines) || root.AnalisadorS1.fromLines(lines); }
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

    /** Escolha já feita para a mesma observação (mesmo tipo, mês e texto) vale de novo: reimportar não pergunta outra vez. */
    function applyChoices(rd) {
      if (!rd || rd.special !== "totals") return rd;
      Object.keys(rd.data.months).forEach(function (k) {
        var m = rd.data.months[k]; if (!A.obsPending(m)) return;
        var c = (host.state.obsChoice || {})[A.obsKey(rd.data.kind, k, m.note)];
        if (c !== undefined) { m.pick = c; m.count = c === "none" ? null : c; }
      });
      return rd;
    }
    function pendingObs(totals) { var n = 0; ["pub", "aux", "rp"].forEach(function (kd) { Object.keys((totals && totals[kd]) || {}).forEach(function (k) { if (A.obsPending(totals[kd][k])) n++; }); }); return n; }
    var forceYear = null;
    /** Ano escolhido na conferência vale para S-21, S-21 de totais e S-88; sem escolha, fica o ano lido do arquivo. */
    function forceYearOn(rd) {
      if (!forceYear) return rd;
      if (rd.special === "s88") rd.data = A.shiftYearKeys(rd.data, forceYear);
      else if (rd.special === "a2" || rd.special === "s303") return rd;
      else if (rd.special === "s1") return rd; // o S-1 traz mês e ano por extenso: nunca é deslocado
      else if (rd.special === "totals") rd.data.months = A.shiftYearKeys(rd.data.months, forceYear);
      else S.setServiceYear(rd, (forceYear - 1) + "/" + forceYear);
      return rd;
    }
    function badWhy(e) { return e && e.message ? String(e.message) : "Arquivo não reconhecido"; }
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
      return { at: String(x.at || "").slice(0, 30), items: x.items.filter(Boolean).slice(0, 60).map(function (i) { var o = { name: String(i.name || "").slice(0, 200), why: String(i.why || "").slice(0, 200) }; if (i.note) o.note = true; return o; }) };
    }
    function specialLabel(rd) { return rd.special === "s303" ? "S-303 (relatório da visita)" : rd.special === "a2" ? "Petição A-2 (lista do JW Hub)" : rd.special === "s88" ? "S-88 (assistência)" : rd.special === "s1" ? "S-1 (totais enviados à filial)" : "S-21 de totais: " + { pub: "Publicadores", aux: "Pioneiros auxiliares", rp: "Pioneiros regulares" }[rd.data.kind]; }
    var KIND_NAMES = { pub: "Publicadores", aux: "Pioneiros auxiliares", rp: "Pioneiros regulares" };
    /** Pergunta "Qual número conta?" para uma observação com vários números. attr identifica onde gravar a escolha. */
    function obsAsk(m, attr) {
      if (!m || !Array.isArray(m.options) || m.options.length < 2) return "";
      var chip = function (v, txt) { return '<button class="pill" type="button" ' + attr + '="' + v + '" aria-pressed="' + (m.pick === v || (v !== "none" && m.pick === undefined && m.count === v)) + '">' + txt + "</button>"; };
      return '<div class="obsask' + (A.obsPending(m) ? " todo" : "") + '"><b>⚠ Qual número conta?</b><div class="pillrow">' + m.options.map(function (v) { return chip(v, String(v)); }).join("") + chip("none", "Nenhum — deixar em branco") + "</div></div>";
    }
    /** Campos do S-303 para conferir ou corrigir; idx identifica o documento dentro do lote. */
    function s303Form(d, idx) {
      var inp = function (k) { return '<label>' + esc(S303.LABELS[k]) + '<input maxlength="120" autocomplete="off" data-s303="' + idx + "|" + k + '" value="' + esc(d[k]) + '"></label>'; };
      return '<div class="s303form">' + S303.KEYS.map(inp).join("") + '<label class="wide">Espírito da congregação, encorajamento e conselhos<textarea rows="12" data-s303="' + idx + '|body">' + esc(d.body) + '</textarea></label></div><p class="pwarn s303err" role="alert"' + (s303Err(d) ? "" : " hidden") + ">" + esc(s303Err(d)) + "</p>";
    }
    function s303Err(d) { return !String(d.body || "").trim() ? "⚠ O texto do relatório está vazio." : d.body.length > S303.MAX_BODY ? "⚠ O texto tem " + d.body.length + " letras; o limite é " + S303.MAX_BODY + ". Encurte para não perder o final." : ""; }
    function s303Notes(rd) {
      var cur = host.state.s303, cong = host.state.congregation, out = "";
      if (rd.ocr) out += '<p class="pwarn">⚠ Este arquivo não tem texto: ele foi lido como imagem. Confira tudo com o original, principalmente números e datas.</p>';
      if (S303.otherCong(rd.data.name, cong)) out += '<p class="pwarn">⚠ Este S-303 é de “' + esc(rd.data.name) + "”, mas a análise aberta é de “" + esc(cong) + "”.</p>";
      if (cur) out += '<p class="pwarn">⚠ Ao importar, este S-303 substitui o que já estava guardado (' + esc([cur.name, cur.dates].filter(Boolean).join(" · ") || "sem nome") + ").</p>";
      return out;
    }
    function s303Staged() { return staged ? staged.st.specials.filter(function (rd) { return rd.special === "s303"; }) : []; }
    /** Com mais de um S-303 no lote, só o escolhido entra. */
    function s303Chosen() { var l = s303Staged(); return l.filter(function (rd) { return rd.use; })[0] || l[l.length - 1] || null; }
    function specialPreview(rd, idx) {
      if (rd.special === "s303") {
        var many = s303Staged().length > 1, on = s303Chosen() === rd;
        return '<section class="impcard">' + (many ? '<label class="s303pick"><input type="radio" name="s303use" data-s303use="' + idx + '"' + (on ? " checked" : "") + "> Usar este S-303<small>" + esc([rd.data.name, rd.data.dates].filter(Boolean).join(" · ")) + "</small></label>" : "") + (on ? s303Notes(rd) + s303Form(rd.data, idx) : "") + "</section>";
      }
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
      var items = A.importPlan(host.state.cards, st.cards.map(function (x) { return x.p; }), cardKey);
      items.forEach(function (it) { it.area = st.cards[it.index].area; it.use = true; it.warn = it.old ? A.replaceWarning(it.old, it.card) : ""; });
      staged = { st: st, items: items };
      if (!items.length && !st.specials.length) { var bad = st.bad; staged = null; host.noteIssues(bad); say(bad.length ? "Nenhum arquivo foi lido. Veja o motivo de cada um em “Pendências › Arquivos não lidos”." : "Nenhum PDF, .json ou .xml encontrado."); host.render(); return; }
      if (!always && !st.bad.length && !items.some(function (it) { return it.kind === "upd"; })) { host.applyImport(); return; }
      impTab = IMP_TABS.filter(function (t) { return stagedCount(t[0]); }).map(function (t) { return t[0]; })[0] || "new";
      renderStaged(); showSheet();
    }
    function stagedPend() { return staged ? staged.st.specials.reduce(function (n, rd) { return n + (rd.special === "totals" ? pendingObs((function () { var o = {}; o[rd.data.kind] = rd.data.months; return o; })()) : 0); }, 0) : 0; }
    function looseName() { var g = A.sortGroups(host.state.groups)[0]; return g ? (g.name || "Grupo sem nome") : A.nextGroupName(host.state.groups) + " (nova pasta, cartões sem grupo)"; }
    function destName(a) { return String(a || "").indexOf("new:") === 0 ? a.slice(4) + " (novo grupo)" : areaName(a) || looseName(); }
    function renderStaged() {
      if (!staged) return;
      host.clearList(); $("sheetTitle").textContent = "Conferir importação";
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
      var onlyVisit = !staged.items.length && !staged.st.bad.length && staged.st.specials.length > 0 && staged.st.specials.every(function (rd) { return rd.special === "s303"; });
      if (onlyVisit) {
        $("sheetTitle").textContent = "Conferir S-303";
        $("sheetBody").innerHTML = staged.st.specials.map(specialPreview).join("") + '<p class="muted small">Só o texto fica guardado, neste aparelho. Nenhum cartão ou número da análise muda.</p><div class="sheetbtns impfoot"><button class="ghost" type="button" data-stcancel>Cancelar</button><button class="primary" type="button" data-stgo>Importar</button></div>';
        return;
      }
      $("sheetBody").innerHTML = '<div class="pillrow imptabs" role="group" aria-label="O que foi lido">' + IMP_TABS.map(function (t) { var c = stagedCount(t[0]); return '<button class="pill" type="button" data-imptab="' + t[0] + '" aria-pressed="' + (impTab === t[0]) + '"' + (c ? "" : " disabled") + ">" + t[1] + "<small>" + c + "</small></button>"; }).join("") + "</div>" +
        '<div class="implist">' + (body || '<p class="muted small">Nada nesta lista.</p>') + "</div>" +
        (sp.length ? '<p class="sectlabel">DOCUMENTOS À PARTE</p>' + (stagedPend() ? '<p class="pwarn">⚠ ' + stagedPend() + (stagedPend() === 1 ? " observação tem" : " observações têm") + " mais de um número. Escolha qual conta; sem escolha, o mês fica em branco.</p>" : "") + staged.st.specials.map(specialPreview).join("") : "") +
        '<div class="sheetbtns impfoot"><button class="ghost" type="button" data-stcancel>Cancelar</button><button class="primary" type="button" data-stgo>Confirmar</button></div>';
    }
    function cancelStaged() { if (!staged) return; staged = null; say("Importação cancelada. Nada foi alterado."); }
    function isData(name) { return /\.(json|xml)$/i.test(name || ""); }
    /** Lê .json (Back-up do Analisador, extensão JW Hub, Hourglass/Circuit Manager) ou .xml (TSWin). */
    async function readData(file) {
      var text = await file.text();
      if (/\.xml$/i.test(file.name)) return A.fromTswinXml(text, file.name);
      var obj = JSON.parse(text);
      // Arquivo de Back-up salvo pelo próprio Analisador.
      if (obj && obj.app === "visitasc-analisador" && Array.isArray(obj.cards)) return { backup: obj };
      // Arquivo da extensão Visita SC · JW Hub: só nomes, tratado à parte (nunca vira cartão).
      if (root.AnalisadorJwhubList.isAny(obj)) return { jwhubList: root.AnalisadorJwhubList.parseAny(obj) };
      return A.fromCircuitJson(obj, file.name);
    }
    async function addFiles(files, area) {
      var data = files.filter(function (f) { return isData(f.name); });
      if (data.length) { previewImport(files.map(function (f) { return { path: f.name, file: f }; }), area); return; }
      say("Lendo os arquivos…");
      var st = newStage(); try { await stageFiles(files, area, false, st); } catch (e) { say(e.message); return; } say("");
      reviewImport(st, true);
    }

    // ---------- importar pastas ----------
    function defaultArea() { return host.state.active === "all" || host.state.active === "rp" || host.state.active === "docs" ? (A.sortGroups(host.state.groups)[0] && A.sortGroups(host.state.groups)[0].id) : host.state.active; }
    var importArea = null;
    /** Planilha solta chamada "g1.xlsx", "Grupo 02.xlsx"… já chega sugerindo a pasta "Grupo N" (editável na conferência). */
    function namedByFile(i) {
      var s = String(i.path || "").split("/").filter(Boolean), m = s.length === 1 ? /^(?:g|gr|grupo)[\s_.-]*0*(\d{1,2})\.xlsx$/i.exec(s[0]) : null;
      return m ? { path: "Grupo " + (+m[1]) + "/" + s[0], file: i.file } : i;
    }
    async function previewImport(items, area) {
      var groups = A.folderGroups(area ? items : items.map(namedByFile)), bad = [], extras = [];
      pendingNotes = [];
      var data = items.filter(function (i) { return isData(i.path); }), jw = [], jwBad = [], backup = null;
      for (var d = 0; d < data.length; d++) {
        try {
          var r = await readData(data[d].file);
          if (r.backup) { backup = r.backup; continue; }
          if (r.jwhubList) { jw = jw.concat(r.jwhubList); continue; }
          r.groups.forEach(function (g) { var ex = groups.filter(function (x) { return x.key === g.key && x.cards; })[0]; if (ex) ex.cards = ex.cards.concat(g.cards); else groups.push({ key: g.key, name: g.name, rp: g.rp, cards: g.cards, items: [], src: r.file }); });
          pendingNotes = pendingNotes.concat(r.issues || []);
          if (r.s88 && Object.keys(r.s88).length) extras.push({ special: "s88", data: r.s88 });
          ["pub", "aux", "rp"].forEach(function (k) { if (r.totals && r.totals[k] && Object.keys(r.totals[k]).length) extras.push({ special: "totals", data: { kind: k, months: r.totals[k] } }); });
        } catch (e) { if (/extensão/.test(String(e && e.message))) jwBad.push(data[d].file.name + ": " + e.message); else bad.push(data[d].file.name); }
      }
      if (jwBad.length) { say("Lista do JW Hub não lida — " + jwBad.join("; ") + ". Nada foi alterado."); if (!jw.length && !backup && !groups.length) return; }
      // Back-up do Analisador arrastado (sozinho ou junto com a lista da extensão JW Hub).
      if (backup) {
        host.openBackup(backup, function () { if (jw.length) host.jwhubStage(jw, 0); });
        return;
      }
      // Só arquivos da extensão JW Hub: abre direto a conferência. Com cartões juntos, enfileira para abrir logo após importar os cartões.
      if (jw.length && !groups.length) { pendingNotes = []; host.jwhubStage(jw, 0); return; }
      if (jw.length && groups.length) host.queueJwhub(jw);
      pendingBad = bad.map(function (n) { return { name: n, why: BAD_DATA }; });
      if (bad.length) say("Arquivo não reconhecido (use Back-up do Analisador, lista da extensão JW Hub, .json do Hourglass/Circuit Manager ou .xml do TSWin): " + bad.join(", "));
      if (!groups.length) { if (!bad.length) say("Nenhum PDF, .json ou .xml encontrado."); else if (host.state.cards.length) { host.noteIssues(pendingBad); host.render(); } pendingBad = []; return; }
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
      host.clearList();
      $("sheetBody").innerHTML = '<p class="sectlabel">ANO DE SERVIÇO DOS ARQUIVOS</p><select data-impyear aria-label="Ano de serviço dos arquivos">' + opts + '</select><p class="muted small">Escolha um ano se os anciãos esqueceram de atualizar o ano nos cartões S-21, no S-21 de totais ou no S-88.</p>' + recognized(groups) + '<p class="sectlabel">PASTAS IDENTIFICADAS (' + groups.length + ")</p>" + groups.map(function (g, i) {
        var dest = g.rp ? "Pioneiros reg." : g.inactive ? "Inativos" : g.name === null ? (areaName(fallback) ? areaName(fallback) + " (grupo aberto)" : looseName()) : host.groupByName(g.name) ? g.name + " (já existe)" : g.name + " (novo grupo)";
        var n = g.cards ? g.cards.length : g.items.length, unit = g.cards ? (n === 1 ? " cartão" : " cartões") : (n === 1 ? " PDF" : " PDFs");
        var title = g.name === null || g.rp || g.inactive ? "<strong>" + esc(g.name === null ? (g.cards ? "Sem grupo no arquivo" : "PDFs soltos") : g.name) + "</strong>" : '<input data-impname="' + i + '" value="' + esc(g.name) + '" aria-label="Nome do grupo da pasta">';
        return '<div class="imp"><div>' + title + "<br><small>→ " + esc(dest) + '</small></div><span>' + n + unit + ' <button class="ghost" data-imprm="' + i + '" aria-label="Não importar esta pasta">🗑️</button></span></div>';
      }).join("") + '<div class="sheetbtns"><button class="ghost" data-impcancel>Cancelar</button><button class="primary" data-impgo' + (groups.length ? "" : " disabled") + ">Importar</button></div>";
    }
    async function runImport(groups, extras, bad, notes) {
      var fallback = importArea || defaultArea(), st = newStage();
      st.specials = (extras || []).slice(); st.bad = (bad || []).slice(); st.notes = (notes || []).slice();
      say("Lendo os arquivos…");
      for (var i = 0; i < groups.length; i++) {
        var g = groups[i], area;
        if (g.rp) area = "rp";
        else if (g.name === null || g.inactive) area = fallback;
        else { var ex = host.groupByName(g.name); area = ex ? ex.id : "new:" + g.name; }
        if (g.cards) g.cards.forEach(function (c) { forceYearOn(c); st.cards.push({ p: c, area: A.outOfTotals(c) ? "rp" : area }); });
        else try { await stageFiles(g.items.map(function (x) { return x.file; }), area, g.inactive, st); } catch (e) { say(e.message); return; }
      }
      say("");
      reviewImport(st, st.specials.length > 0);
    }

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
    function setDrag(on) { ["folderBox", "welcome"].forEach(function (id) { var el = $(id); if (el) el.classList.toggle("drag", on); }); }
    ["dragenter", "dragover"].forEach(function (t) { document.addEventListener(t, function (e) { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf("Files") >= 0) { e.preventDefault(); setDrag(true); } }); });
    document.addEventListener("dragleave", function (e) { if (!e.relatedTarget) setDrag(false); });
    document.addEventListener("drop", async function (e) {
      if (!e.dataTransfer) return; e.preventDefault(); setDrag(false);
      var entries = Array.from(e.dataTransfer.items || []).map(function (it) { return it.webkitGetAsEntry && it.webkitGetAsEntry(); }).filter(Boolean), out = [];
      if (entries.length) await Promise.all(entries.map(function (en) { return readEntry(en, "", out); }));
      else Array.from(e.dataTransfer.files).forEach(function (f) { out.push({ path: f.name, file: f }); });
      previewImport(out);
    });
    /** Trocas dentro das janelas de conferência; devolve true quando o campo era daqui. */
    function onChange(t) {
      var vu = t.closest && t.closest("[data-s303use]");
      if (vu && staged) { var pick = staged.st.specials[+vu.dataset.s303use]; s303Staged().forEach(function (rd) { rd.use = rd === pick; }); renderStaged(); return true; }
      var iu = t.closest && t.closest("[data-impuse]");
      if (iu && staged) { var si = staged.items[+iu.dataset.impuse]; if (si) si.use = iu.value === "1"; return true; }
      var iy = t.closest && t.closest("[data-impyear]");
      if (iy) { forceYear = Number(iy.value) || null; return true; }
      var inm = t.closest && t.closest("[data-impname]");
      if (inm && pending) { var nv = inm.value.trim(); if (nv) pending[+inm.dataset.impname].name = nv; renderImport(); return true; }
      return false;
    }
    /** Toques dentro das janelas de conferência; devolve true quando o botão era daqui. */
    function onClick(el) {
      var irm = el.closest("[data-imprm]"); if (irm && pending) { pending.splice(+irm.dataset.imprm, 1); renderImport(); return true; }
      if (el.closest("[data-impcancel]")) { pending = null; pendingExtras = []; pendingBad = []; pendingNotes = []; $("sheet").close(); return true; }
      if (el.closest("[data-impgo]")) { var g = pending; pending = null; $("sheet").close(); if (g) runImport(g, pendingExtras, pendingBad, pendingNotes); pendingExtras = []; pendingBad = []; pendingNotes = []; return true; }
      var it = el.closest("[data-imptab]"); if (it && staged) { impTab = it.dataset.imptab; renderStaged(); return true; }
      var sp = el.closest("[data-stpick]");
      if (sp && staged) { var q = sp.dataset.stpick.split("|"), srd = staged.st.specials[+q[0]], sm = srd && srd.data.months[q[1]]; if (sm) { sm.pick = sp.dataset.v === "none" ? "none" : +sp.dataset.v; sm.count = sm.pick === "none" ? null : sm.pick; renderStaged(); } return true; }
      return false;
    }
    /** Digitação no S-303: durante a importação muda só o rascunho; fora dela, o rascunho de "Ver ou corrigir". */
    var s303Draft = null;
    function onInput(t) {
      if (!t.dataset || !t.dataset.s303) return false;
      var q = t.dataset.s303.split("|"), rd = q[0] === "e" ? null : staged && staged.st.specials[+q[0]], d = q[0] === "e" ? s303Draft : rd && rd.data; if (!d) return true;
      d[q[1]] = t.value;
      var err = t.closest(".s303form") && t.closest(".s303form").nextElementSibling; if (err) { err.textContent = s303Err(d); err.hidden = !s303Err(d); }
      return true;
    }
    function editS303() {
      if (!host.state.s303) return;
      s303Draft = JSON.parse(JSON.stringify(host.state.s303)); host.clearList();
      $("sheetTitle").textContent = "S-303 da última visita";
      $("sheetBody").innerHTML = s303Form(s303Draft, "e") + '<div class="sheetbtns impfoot"><button class="ghost" type="button" data-s303close>Cancelar</button><button class="primary" type="button" data-s303save>Salvar</button></div>';
      showSheet();
    }
    /** Motivo para não concluir (S-303 vazio ou longo demais); "" quando pode seguir. */
    function blocked() { var rd = s303Chosen(); return rd ? s303Err(rd.data) : ""; }
    function takeDraft() { if (!s303Draft || s303Err(s303Draft)) return null; var d = s303Draft; s303Draft = null; return d; }
    /** Entrega o lote conferido ao app.js (só ele aplica) e esvazia a área temporária. */
    function takeStaged() { var job = staged, visit = s303Chosen(); if (job && visit) job.st.specials = job.st.specials.filter(function (rd) { return rd.special !== "s303" || rd === visit; }); staged = null; return job; }
    return { readPdf: readPdf, fixDates: fixDates, cardKey: cardKey, applyChoices: applyChoices, pendingObs: pendingObs, cleanIssues: cleanIssues, obsAsk: obsAsk, newStage: newStage, stageFiles: stageFiles, reviewImport: reviewImport, addFiles: addFiles, previewImport: previewImport, runImport: runImport, cancelStaged: cancelStaged, takeStaged: takeStaged, onChange: onChange, onInput: onInput, onClick: onClick, editS303: editS303, blocked: blocked, takeDraft: takeDraft };
  };
})(typeof window !== "undefined" ? window : globalThis);
