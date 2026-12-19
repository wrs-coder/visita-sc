/* S-88 e S-21 de totais Excel: exclusivo do Analisador. */
(function (root) {
  'use strict';
  var R = root.S21Reader, S = root.S21, A = root.Analisador;
  function attendance(book) {
    var out = {};
    book.wb.SheetNames.forEach(function (name) {
      var ws = book.wb.Sheets[name], range = root.XLSX.utils.decode_range(ws['!ref'] || 'A1'); if (range.e.r > 5000 || range.e.c > 100) throw new Error('Planilha fora do limite de leitura');
      for (var r = range.s.r; r <= range.e.r; r++) {
        for (var c = range.s.c; c <= range.e.c; c++) {
          if (!/ano de servi/.test(R.norm(R.val(ws, r, c)))) continue;
          var sy = R.val(ws, r + 1, c); if (!S.serviceYearEnd(sy)) continue;
          var title = ''; for (var t = Math.max(0, r - 4); t < r; t++) for (var tc = 0; tc <= c; tc++) if (/reuniao/.test(R.norm(R.val(ws, t, tc)))) title = R.norm(R.val(ws, t, tc));
          if (!/reuniao/.test(title)) continue; var side = /fim de semana/.test(title) ? 'we' : /(?:meio de semana|reuniao de semana)/.test(title) ? 'mw' : ''; if (!side) continue;
          var cols = {};
          for (var cc = c + 1; cc <= Math.min(c + 12, range.e.c); cc++) { var label = R.norm(R.val(ws, r, cc)); if (/numero.*reunio/.test(label)) cols.meetings = cc; if (/assistencia.*total/.test(label)) cols.total = cc; if (/assistencia.*media/.test(label)) cols.average = cc; }
          if (Object.keys(cols).length !== 3) continue;
          for (var row = r + 2; row <= Math.min(r + 13, range.e.r); row++) {
            var idx = S.MONTHS.map(R.norm).indexOf(R.norm(R.val(ws, row, c))); if (idx < 0) continue;
            var mt = R.num(R.val(ws, row, cols.meetings)), tot = R.num(R.val(ws, row, cols.total)), avgCell = R.cell(ws, row, cols.average), avg = R.num(avgCell && avgCell.v);
            if (mt == null && tot == null && (avg == null || (avg === 0 && avgCell && avgCell.f))) continue;
            var key = S.monthIso(sy, idx); (out[key] = out[key] || {})[side] = { meetings: mt, total: tot, average: avg };
          }
        }
      }
    }); return out;
  }
  function read(book, file) {
    var att = attendance(book); if (Object.keys(att).length) return [{ special: 's88', data: att, source: file }];
    var cards = R.excelCards(book, file, true); return cards.map(function (p) { var total = A.totalsFromCard(p); return total ? { special: 'totals', data: total, source: p.source } : p; });
  }
  root.AnalisadorExcel = { read: read, attendance: attendance };
})(typeof window !== 'undefined' ? window : globalThis);
