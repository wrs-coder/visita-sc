/* Petição A-2 (lista "Registros de pessoa" do JW Hub, PDF de texto): exclusiva do Analisador. Só guarda nomes; nunca vira pessoa nem altera relatórios. */
(function (root) {
  'use strict';
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function isA2(lines) {
    var t = (lines || []).slice(0, 12).map(norm).join('\n');
    return /peticao para fazer mais|application to do more|\(a-2\)/.test(t) && /registros de pessoa|person records|filtros ativos|active filters/.test(t);
  }
  var CONG = /^.+\(\d{3,}\)$/, HEAD = /^(registros de pessoa|person records|filtros ativos|active filters|impressos|printed)\b/;
  /** Linhas do PDF → { list: [{ name: "Sobrenome, Nome", cong, role }], date: "dd/mm/aaaa", expected: N|null }. Cada pessoa = nome, congregação "(número)" e, às vezes, designações. */
  function parse(lines) {
    var L = (lines || []).map(function (l) { return String(l == null ? '' : l).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    var date = '', expected = null, list = [], seen = {};
    L.forEach(function (l) {
      var d = /(\d{2}\/\d{2}\/\d{4})\s*$/.exec(l); if (d && !date && !CONG.test(l)) date = d[1];
      var e = /^(?:impressos|printed)\s*:\s*(\d+)/i.exec(l); if (e) expected = Number(e[1]);
    });
    for (var i = 1; i < L.length; i++) {
      if (!CONG.test(L[i]) || CONG.test(L[i - 1]) || HEAD.test(norm(L[i - 1]))) continue;
      var name = L[i - 1], roles = [];
      for (var j = i + 1; j < L.length && !(j + 1 < L.length && CONG.test(L[j + 1])) && !CONG.test(L[j]); j++) roles.push(L[j]);
      var key = norm(name); if (!key || seen[key]) continue; seen[key] = 1;
      list.push({ name: name.slice(0, 160), cong: L[i].slice(0, 120), role: roles.join(' ').slice(0, 120) });
    }
    return { list: list, date: date, expected: expected };
  }
  /** Gancho do leitor de PDF: devolve a lista quando o texto é a Petição A-2; senão null (segue para os outros leitores). */
  function fromLines(lines) {
    if (!isA2(lines)) return null;
    var data = parse(lines); if (!data.list.length) throw new Error('Lista da Petição A-2 reconhecida, mas sem nomes legíveis');
    return { special: 'a2', data: data };
  }
  var api = { parse: parse, isA2: isA2, fromLines: fromLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AnalisadorA2 = api;
})(typeof window !== 'undefined' ? window : globalThis);
