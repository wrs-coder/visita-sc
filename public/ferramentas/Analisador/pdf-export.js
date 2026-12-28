// Analisador — relatório PDF e PDF dos grupos (pdf-lib), com as janelas de escolha.
// Só lê a análise já calculada (host.state / host.view / host.INFO): nunca muda cartões, relatórios nem classificações.
(function (root) {
  root.AnalisadorPdf = function (host) {
    var A = root.Analisador;
    var $ = host.$, esc = host.esc, say = host.say, showSheet = host.showSheet, download = host.download, slug = host.slug, today = host.today, analysis = host.analysis, periodLabel = host.periodLabel, areas = host.areas, areaName = host.areaName, noteOf = host.noteOf, rpYear = host.rpYear, hrs = host.hrs;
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
      var rl = A.STUDY_RULES.filter(function (r) { return r.key === host.state.studyRule; })[0];
      var general = analysis("all");
      // capa
      page.drawRectangle({ x: 0, y: H - 120, width: W, height: 120, color: accent });
      page.drawText(pdfSafe("Análise da congregação"), { x: M, y: H - 58, size: 22, font: bold, color: white });
      page.drawText(fit(host.state.congregation || "Congregação", font, 15, W - 2 * M), { x: M, y: H - 84, size: 15, font: font, color: white });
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
        var tt = A.monthlyTotals(host.view, { from: host.state.period.from, to: host.state.period.to, area: "all" });
        if (tt.months.length) {
          heading("Totais mensais (toda a congregação)");
          for (var a = 0; a < tt.months.length; a += 6) {
            var ms = tt.months.slice(a, a + 6), lw = 170, cw = (W - 2 * M - lw) / ms.length;
            need(40);
            page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 20, color: accent });
            ms.forEach(function (k, j) { page.drawText(pdfSafe(A.label(k)), { x: M + lw + j * cw + 4, y: y - 14, size: 8.5, font: bold, color: white }); });
            y -= 22;
            A.totalsSecs("all").forEach(function (sec) {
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

      var gy = rpYear(), goals = gy ? A.pioneerYear(host.view, gy) : null;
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
        host.state.cards.forEach(function (p) { var i = host.INFO[p.id], k = A.fullName(p).toLowerCase(); if (!i || seen[k]) return; if (i.inactive) { ina.push([A.fullName(p), i.reason, areaName(p.area)]); seen[k] = 1; } else if (i.risk) { risk.push([A.fullName(p), i.streak + " meses seguidos sem pregar", areaName(p.area)]); seen[k] = 1; } });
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
        var notes = [["Geral", host.state.notes]].concat(host.state.groups.map(function (g) { return [g.name || "Grupo sem nome", g.note]; })).concat([["Pioneiros regulares", host.state.pioneersNote]]).filter(function (n) { return (n[1] || "").trim(); });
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
        pg.drawText(fit(host.state.congregation || "Análise da congregação", font, 8, 300), { x: M, y: 22, size: 8, font: font, color: grey });
        pg.drawText(pdfSafe("Página " + (k + 1) + " de " + pages.length), { x: W - M - 70, y: 22, size: 8, font: font, color: grey });
      });
      return doc.save();
    }
    $("pdf").addEventListener("click", function () {
      if (!host.state.cards.length) { say("Adicione cartões antes de gerar o relatório."); return; }
      var o = pdfPrefs();
      host.clearList();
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
      try { download(new Blob([await buildPdf(o)], { type: "application/pdf" }), "analise-" + slug(host.state.congregation) + "-" + today() + ".pdf"); $("sheet").close(); }
      catch (err) { say("Não foi possível gerar o PDF. Tente de novo."); }
      finally { go.disabled = false; }
    });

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
        page.drawText(fit(host.state.congregation || "Congregação", bold, 16, W - 2 * M), { x: M, y: H - 34, size: 16, font: bold, color: white });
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
          (t.key === "irregular" && r.overdue ? [t.label, r.overdue.label] : wrap(t.label, font, 8, tw - 14).slice(0, 2)).forEach(function (l, k) { page.drawText(l, { x: x + 8, y: y - 32 - k * 9, size: 8, font: font, color: grey }); });
        });
        y -= th + 18;
        var tt = A.monthlyTotals(host.view, { from: host.state.period.from, to: host.state.period.to, area: id });
        if (tt.months.length) {
          sec("Totais mensais", title);
          for (var a = 0; a < tt.months.length; a += 6) {
            var ms = tt.months.slice(a, a + 6), last = a + 6 >= tt.months.length, lw = 160, nc = ms.length + (last ? 1 : 0), cw = (W - 2 * M - lw) / nc;
            need(40, title);
            page.drawRectangle({ x: M, y: y - 18, width: W - 2 * M, height: 18, color: accent });
            ms.forEach(function (k, j) { page.drawText(pdfSafe(A.label(k)), { x: M + lw + j * cw + 4, y: y - 12.5, size: 8.5, font: bold, color: white }); });
            if (last) page.drawText("Total", { x: M + lw + ms.length * cw + 4, y: y - 12.5, size: 8.5, font: bold, color: white });
            y -= 20;
            A.totalsSecs(id).forEach(function (s) {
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
        pg.drawText(fit((host.state.congregation ? host.state.congregation + " · " : "") + labels[k], font, 8, 380), { x: M, y: 18, size: 8, font: font, color: grey });
        pg.drawText("Página " + (k + 1) + " de " + pages.length, { x: W - M - 70, y: 18, size: 8, font: font, color: grey });
      });
      return doc.save();
    }
    function openAreaPdf(id) {
      if (!host.state.cards.length) { say("Adicione cartões antes de gerar o PDF."); return; }
      host.clearList();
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
    $("areaPdf").addEventListener("click", function () { openAreaPdf(host.state.active); });
    $("groupsPdf").addEventListener("click", function () { openAreaPdf("all"); });
    $("sheetBody").addEventListener("click", async function (e) {
      var go = e.target.closest("[data-apgo]"); if (!go) return;
      var ids = []; $("sheetBody").querySelectorAll("[data-apdf]").forEach(function (c) { if (c.type === "hidden" || c.checked) ids.push(c.dataset.apdf); });
      if (!ids.length) { say("Marque pelo menos um grupo."); return; }
      var notes = $("sheetBody").querySelector("[data-apnotes]").checked;
      var noStudies = $("sheetBody").querySelector("[data-apnostudies]").checked;
      var prefs = pdfPrefs(); prefs.apptNoStudies = noStudies;
      try { localStorage.setItem("analisador.pdfParts", JSON.stringify(prefs)); } catch (err) { console.warn("[Analisador] Preferências de PDF não salvas:", err); }
      go.disabled = true;
      try { download(new Blob([await buildAreaPdf(ids, notes, noStudies)], { type: "application/pdf" }), "resumo-" + slug(ids.length === 1 ? areaName(ids[0]) : "grupos") + "-" + slug(host.state.congregation) + "-" + today() + ".pdf"); $("sheet").close(); }
      catch (err) { say("Não foi possível gerar o PDF. Tente de novo."); }
      finally { go.disabled = false; }
    });
    return { PDF_PARTS: PDF_PARTS, pdfPrefs: pdfPrefs, pdfSafe: pdfSafe, buildPdf: buildPdf, buildAreaPdf: buildAreaPdf, openAreaPdf: openAreaPdf };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
