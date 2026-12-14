/* S-1 (totais enviados à filial, PDF de texto do jwhub): exclusivo do Analisador. Nunca vira pessoa nem substitui o S-21 de totais. */
(function (root) {
  'use strict';
  var MONTHS = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function isS1(lines) {
    var t = (lines || []).map(norm).join('\n');
    return /\(s-1\)/.test(t) || (/(number of reports|numero de relatorios)/.test(t) && /(weekend meeting|fim de semana)/.test(t));
  }
  function number(t) { return /^\d{1,3}(?:[.,\s]\d{3})+$|^\d+$/.test(t) ? Number(t.replace(/[.,\s]/g, '')) : null; }
  /** Linhas de texto do PDF → { "aaaa-mm": { active, weekend, pub: {count, studies}, aux: {count, hours, studies}, rp: {...} } }. Rótulos em inglês ou português. */
  function parse(lines) {
    var out = {}, cur = null, sec = '', want = '';
    function put(v) {
      if (!cur || !want) return;
      if (want === 'active' || want === 'weekend') { if (cur[want] == null) cur[want] = v; }
      else if (sec) { var o = cur[sec] = cur[sec] || { count: null, studies: null, hours: null }; if (o[want] == null) o[want] = v; }
      want = '';
    }
    function label(t) {
      if (/active publishers|publicadores ativos/.test(t)) { sec = ''; want = 'active'; return; }
      if (/weekend meeting|fim de semana/.test(t)) { sec = ''; want = 'weekend'; return; }
      if (/^attendance$|^assistencia$/.test(t)) return;
      if (/^publishers$|^publicadores$/.test(t)) { sec = 'pub'; want = ''; return; }
      if (/auxiliary pioneers|pioneiros auxiliares/.test(t)) { sec = 'aux'; want = ''; return; }
      if (/regular pioneers|pioneiros regulares/.test(t)) { sec = 'rp'; want = ''; return; }
      if (/number of reports|numero de relatorios|^relatorios$/.test(t)) { want = 'count'; return; }
      if (/^hours$|^horas$/.test(t)) { want = 'hours'; return; }
      if (/bible studies|estudos biblicos/.test(t)) { want = 'studies'; return; }
      want = '';
    }
    (lines || []).forEach(function (raw) {
      var t = norm(raw); if (!t) return;
      var m = /^([a-z]+)(?: de)? (\d{4})$/.exec(t);
      if (m && MONTHS[m[1]]) { var key = m[2] + '-' + String(MONTHS[m[1]]).padStart(2, '0'); cur = out[key] = out[key] || {}; sec = ''; want = ''; return; }
      if (!cur) return;
      var n = number(t); if (n != null) { put(n); return; }
      var tail = /^(.*?)[\s:]+(\d[\d.,]*)$/.exec(t);
      if (tail && number(tail[2]) != null) { label(tail[1]); put(number(tail[2])); return; }
      label(t);
    });
    Object.keys(out).forEach(function (k) { var m = out[k]; if (m.active == null && m.weekend == null && !m.pub && !m.aux && !m.rp) delete out[k]; });
    return out;
  }
  /** Gancho do leitor de PDF: devolve o quadro especial quando o texto é um S-1; senão null. */
  function fromLines(lines) { if (!isS1(lines)) return null; var data = parse(lines); if (!Object.keys(data).length) throw new Error('S-1 reconhecido, mas sem meses legíveis'); return { special: 's1', data: data }; }
  var api = { parse: parse, isS1: isS1, fromLines: fromLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AnalisadorS1 = api;
})(typeof window !== 'undefined' ? window : globalThis);
