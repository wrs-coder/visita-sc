/* Cartões individuais do modelo compacto: cópia isolada da leitura do Analisador. */
(function (root) {
  'use strict';
  var R = root.S21Reader, S = root.S21;
  var MN = S.MONTHS.map(function (m) { return monthKey(m); });
  /** "Marco ¸", "Janeiro " → só letras sem acento, para comparar com os meses. */
  function monthKey(v) { return R.norm(v).replace(/[^a-z]/g, ''); }
  /** Ano escrito na própria célula: "Ano de serviço 2026", "Ano de Serviço: 2027". */
  function yearIn(v) { var m = /^ano de servi\S*\s*:?\s*((?:19|20)\d{2})$/.exec(R.norm(v)); return m ? +m[1] : 0; }
  function text(ws, r, c) { var e = R.cell(ws, r, c); return !e || e.t === 'e' || e.v == null ? '' : String(e.v).replace(/\u00a0/g, ' ').trim(); }
  function dateOf(ws, r, c) { var e = R.cell(ws, r, c), v = e && e.t !== 'e' ? e.v : ''; if (v instanceof Date) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0'); return String(v == null ? '' : v).trim(); }
  /**
   * Modelo compacto (S-21-TPO em Excel): colunas sem título, lidas pela posição a partir da coluna do mês
   * (mês, participou, estudos, pioneiro auxiliar, horas, observações), ano na célula "Ano de serviço 2026" e vários anos por cartão.
   * Cada ano vira um cartão; totais são recusados; cartão sem nome é modelo em branco e é ignorado.
   */
  /** Linha de cabeçalho do modelo antigo (com títulos nas colunas): não pertence ao modelo compacto. */
  function labelled(ws, r, c, range) { for (var cc = c + 1; cc <= Math.min(c + 35, range.e.c); cc++) if (/participou|estudos|^horas/.test(R.norm(R.val(ws, r, cc)))) return true; return false; }
  function compact(book, file) {
    var cards = [];
    book.wb.SheetNames.forEach(function (name) {
      var ws = book.wb.Sheets[name], range = root.XLSX.utils.decode_range(ws['!ref'] || 'A1'); if (range.e.r > 5000 || range.e.c > 100) throw new Error('Planilha fora do limite de leitura');
      var boxes = book.controls[name] || [], heads = [];
      for (var r0 = range.s.r; r0 <= range.e.r; r0++) for (var c0 = range.s.c; c0 <= range.e.c; c0++) if (/^nome\s*:/.test(R.norm(R.val(ws, r0, c0)))) heads.push({ r: r0, c: c0 });
      var on = function (row, col, sameLine) { return boxes.some(function (b) { return b.r === row && b.c === col && b.checked && (!sameLine || !(b.ro >= 12)); }); };
      heads.forEach(function (hd, i) {
        var h = hd.r, c = hd.c, end = Math.min(range.e.r, h + 45);
        for (var n = i + 1; n < heads.length; n++) if (heads[n].c === c) { end = Math.min(end, heads[n].r - 1); break; }
        var years = [], typed = 0;
        for (var r = h + 1; r <= end; r++) {
          var raw = R.norm(R.val(ws, r, c)), y = yearIn(raw), next = MN.indexOf(monthKey(R.val(ws, r + 1, c))) >= 0;
          if (y) { years.push({ r: r, y: y }); typed++; continue; }
          if (!next) continue;
          // elder esqueceu o ano ("Ano de serviço" vazio) ou digitou só "2026": ainda é o começo de um ano deste modelo
          if (/^(?:19|20)\d{2}$/.test(raw)) { years.push({ r: r, y: +raw }); typed++; }
          else if (/^ano de servi\S*$/.test(raw) && !labelled(ws, r, c, range)) years.push({ r: r, y: 0 });
        }
        if (!years.length || !typed) return;
        // ano em branco: deduzido pelo vizinho; ano repetido ou fora de ordem: segue a sequência. Sempre com aviso para conferir.
        for (var a = 0; a < years.length; a++) if (years[a].y && a && years[a - 1].y && years[a].y <= years[a - 1].y) { years[a].warn = 'Ano de serviço repetido no original (' + years[a].y + '): lido como ' + (years[a - 1].y + 1) + ' pela ordem na folha. Confira.'; years[a].y = years[a - 1].y + 1; }
        for (var b = years.length - 1; b >= 0; b--) if (!years[b].y && years[b + 1] && years[b + 1].y) { years[b].y = years[b + 1].y - 1; years[b].warn = 'Ano de serviço em branco no original: lido como ' + years[b].y + ' pela ordem na folha. Confira.'; }
        for (var d = 1; d < years.length; d++) if (!years[d].y) { years[d].y = years[d - 1].y + 1; years[d].warn = 'Ano de serviço em branco no original: lido como ' + years[d].y + ' pela ordem na folha. Confira.'; }
        var full = ''; for (var nc = c + 1; nc <= c + 6; nc++) if (text(ws, h, nc)) { full = text(ws, h, nc); break; }
        if (!full) return;
        if (R.totalName(full) || /^total(?:\s|$)/.test(R.norm(full))) throw new Error('Esta planilha não contém apenas cartões individuais: totais não são aceitos no Conversor.');
        var base = { '900_1_Text_SanSerif': full };
        {
          base['900_2_Text_SanSerif'] = dateOf(ws, h + 1, c + 1); base['900_5_Text_SanSerif'] = dateOf(ws, h + 2, c + 1);
          for (var sr = h + 1; sr <= Math.min(h + 3, end); sr++) for (var sc = c + 1; sc <= Math.min(c + 10, range.e.c); sc++) {
            var lb = R.norm(text(ws, sr, sc)); if (lb === 'masculino') base['900_3_CheckBox'] = on(sr, sc, true); if (lb === 'feminino') base['900_4_CheckBox'] = on(sr, sc, true);
          }
          for (var rr = h + 1; rr < years[0].r; rr++) {
            if (!/anciao/.test(R.norm(text(ws, rr, c)))) continue;
            var row5 = boxes.filter(function (b) { return b.r === rr; }).sort(function (a, b) { return a.c - b.c || (a.co || 0) - (b.co || 0); }), pos = [];
            row5.forEach(function (b) { var last = pos[pos.length - 1]; if (last && last.c === b.c && last.co === b.co) last.checked = last.checked || b.checked; else pos.push({ c: b.c, co: b.co, checked: b.checked }); });
            if (pos.length === 5) [8, 9, 10, 11, 12].forEach(function (k, j) { base['900_' + k + '_CheckBox'] = pos[j].checked; });
          }
        }
        years.forEach(function (yy, k) {
          var stop = k + 1 < years.length ? years[k + 1].r - 1 : end, f = Object.assign({}, base), found = 0;
          f['900_13_Text_C_SanSerif'] = (yy.y - 1) + '/' + yy.y;
          for (var row = yy.r + 1; row <= stop; row++) {
            var idx = MN.indexOf(monthKey(R.val(ws, row, c))); if (idx < 0) continue; found++; var q = 20 + idx;
            f['901_' + q + '_CheckBox'] = on(row, c + 1); f['902_' + q + '_Text_C_SanSerif'] = text(ws, row, c + 2);
            f['903_' + q + '_CheckBox'] = on(row, c + 3); f['904_' + q + '_S21_Value'] = text(ws, row, c + 4); f['905_' + q + '_Text_SanSerif'] = text(ws, row, c + 5);
          }
          if (found !== 12) throw new Error('Meses incompletos na aba ' + name + ', linha ' + (yy.r + 1));
          var p = S.fromFields(f, file); p.source = 'Aba ' + name + ' · linha ' + (h + 1) + ' · ' + f['900_13_Text_C_SanSerif'];
          p.readIssues = ['Leitura por posição: confira os dados e todas as marcações com o original.'];
          if (yy.warn) p.readIssues.push(yy.warn);
          if (!boxes.length) p.readIssues.push('Caixas de seleção não localizadas: confira as marcações.');
          cards.push(p);
        });
      });
    });
    return cards;
  }
  function read(book, file) {
    var cards = compact(book, file);
    return cards.length ? cards : R.excelCards(book, file, false);
  }
  root.S21Excel = { read: read, compact: compact };
})(typeof window !== 'undefined' ? window : globalThis);
