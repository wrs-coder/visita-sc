/* S-303 (relatório da visita do superintendente de circuito): exclusivo do Analisador. Guarda só texto; nunca vira pessoa nem altera relatórios. */
(function (root) {
  'use strict';
  var MAX_BODY = 4500, KEYS = ['number', 'dates', 'name', 'city', 'state', 'sc', 'circuit'];
  var LABELS = { number: 'Número da congregação', dates: 'Datas em que visitou', name: 'Nome da congregação', city: 'Cidade', state: 'Província ou estado', sc: 'Sup. de circuito', circuit: 'Número do circuito' };
  var PATTERNS = { number: ['numero', 'da', 'congregacao'], dates: ['datas', 'em', 'que', 'visitou'], name: ['nome', 'da', 'congregacao'], city: ['cidade'], state: ['provincia', 'ou', 'estado'], circuit: ['numero', 'do', 'circuito'] };
  var TITLE = /relatorio sobre a visita do superintendente de circuito/, ASK = /^descreva brevemente/, FOOT = /^\(?\s*antes de terminar a visita/, FORM = /S-?303-[A-Z]{1,3}\s+\d{1,2}\/\d{2}/;
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function bare(s) { return norm(s).replace(/[^a-z0-9]/g, ''); }
  function one(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 120); }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b.length ? b[Math.floor(b.length / 2)] : 0; }
  function isTitle(text) { return TITLE.test(norm(text)); }
  /** Só endereços oficiais continuam como link. */
  function okUrl(u) { try { var x = new URL(String(u)); return x.protocol === 'https:' && !x.username && !x.password && /(^|\.)jw\.org$/.test(x.hostname) ? x.href.slice(0, 500) : ''; } catch (e) { return ''; } }

  /** Deixa o registro guardado sempre no mesmo formato (texto puro com limites). null = sem S-303. */
  function clean(d) {
    if (!d || typeof d !== 'object') return null;
    var o = {}; KEYS.forEach(function (k) { o[k] = one(d[k], 120); });
    o.body = String(d.body == null ? '' : d.body).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').split('\n').map(function (l) { return l.replace(/ +/g, ' ').trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    o.form = one(d.form, 24);
    o.links = (Array.isArray(d.links) ? d.links : []).slice(0, 20).map(function (l) { return { text: one(l && l.text, 200), url: okUrl(l && l.url) }; }).filter(function (l) { return l.text && l.url; });
    if (!o.body && !KEYS.some(function (k) { return o[k]; })) return null;
    return o;
  }

  /** Texto digitado no formulário: quebra simples só dobra a linha; linha em branco, "*" ou linha curta separam parágrafos. */
  function fromTyped(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); });
    var width = Math.max.apply(null, lines.map(function (l) { return l.length; }).concat([0])), out = '';
    lines.forEach(function (l, i) {
      if (!l) { if (out && !/\n\n$/.test(out)) out = out.trimEnd() + '\n\n'; return; }
      var prev = lines[i - 1];
      if (prev) out += /^[*•]/.test(l) || prev.length < width * 0.55 ? '\n' : ' ';
      out += l;
    });
    return out.trim();
  }

  /** Formulário oficial preenchido (campos 900_1 a 900_8). */
  function fromFields(f) {
    var body = f && Object.keys(f).filter(function (k) { return /(^|\.)900_8_Text_MultiLine_SanSerif$/.test(k); })[0];
    if (!body) return null;
    var v = function (n) { return f['900_' + n + '_Text_SanSerif']; }, d = { body: fromTyped(f[body]) };
    KEYS.forEach(function (k, i) { d[k] = v(i + 1); });
    d = clean(d); if (!d) throw new Error('S-303 reconhecido, mas sem nada preenchido');
    return { special: 's303', data: d };
  }

  /** Junta pedaços de texto em linhas, de cima para baixo. item: {text,x,y,w,h,word?} com y crescendo para baixo. */
  function toLines(items) {
    var h = median(items.map(function (t) { return t.h || 10; })), lines = [];
    items.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; }).forEach(function (t) {
      var l = lines.filter(function (x) { return Math.abs(x.y - t.y) < h * 0.5; })[0];
      if (!l) { l = { y: t.y, items: [] }; lines.push(l); }
      l.items.push(t); l.y = median(l.items.map(function (x) { return x.y; }));
    });
    lines.sort(function (a, b) { return a.y - b.y; });
    lines.forEach(function (l) {
      l.items.sort(function (a, b) { return a.x - b.x; }); var s = '', end = null;
      l.items.forEach(function (t) { if (s && !/\s$/.test(s) && !/^\s/.test(t.text) && (t.word || t.x - end > h * 0.15)) s += ' '; s += t.text; end = t.x + t.w; });
      var ink = l.items.filter(function (t) { return t.text.trim(); });
      l.text = s.replace(/\s+/g, ' ').trim(); l.x = ink.length ? ink[0].x : 0; l.end = ink.length ? Math.max.apply(null, ink.map(function (t) { return t.x + t.w; })) : 0;
      // espaços no começo do primeiro pedaço também são recuo de parágrafo
      if (ink.length) { var lead = /^\s*/.exec(ink[0].text)[0].length; if (lead) l.x += ink[0].w * lead / ink[0].text.length; }
    });
    return lines.filter(function (l) { return l.text; });
  }
  function toWords(items) {
    var out = [];
    items.forEach(function (t) { var re = /\S+/g, m, n = t.text.length || 1; while ((m = re.exec(t.text))) out.push({ text: m[0], x: t.x + t.w * m.index / n, w: t.w * m[0].length / n, y: t.y, h: t.h, word: t.word }); });
    return out;
  }
  /** Parágrafos do relatório: espaço maior, recuo, "*" no começo ou linha anterior curta. */
  function paragraphs(lines) {
    if (!lines.length) return '';
    var left = Math.min.apply(null, lines.map(function (l) { return l.x; })), right = Math.max.apply(null, lines.map(function (l) { return l.end; })), h = median(lines.map(function (l) { return median(l.items.map(function (t) { return t.h; })); }));
    var gaps = lines.slice(1).map(function (l, i) { return l.y - lines[i].y; }), pitch = gaps.length ? Math.min.apply(null, gaps.filter(function (g) { return g > h * 0.6; }).concat([h * 2])) : h, out = lines[0].text;
    lines.slice(1).forEach(function (l, i) {
      var p = lines[i], gap = l.y - p.y;
      if (gap > pitch * 1.3) out += '\n\n'; else if (l.x - left > h * 0.35 && p.x - left <= h * 0.35) out += '\n\n'; else if (/^[*•]/.test(l.text) || p.end - left < (right - left) * 0.6) out += '\n'; else out += ' ';
      out += l.text;
    });
    return out;
  }
  /** Cabeçalho lido pela posição: o valor fica à direita do rótulo, até o rótulo seguinte. */
  function header(items, d) {
    var words = toWords(items).sort(function (a, b) { return a.y - b.y || a.x - b.x; }), h = median(words.map(function (w) { return w.h || 10; })), found = [];
    Object.keys(PATTERNS).concat(['sc']).forEach(function (k) {
      var hit = null;
      words.some(function (w) {
        var row = words.filter(function (x) { return Math.abs(x.y - w.y) < h * 0.5 && x.x >= w.x; }).sort(function (a, b) { return a.x - b.x; }), need = k === 'sc' ? [/^sup(erintendente)?$/.test(bare(w.text)) ? bare(w.text) : '-', 'de', 'circuito'] : PATTERNS[k];
        if (!need.every(function (n, i) { return row[i] && bare(row[i].text) === n; })) return false;
        if (k === 'city' && !/:/.test(row[0].text)) return false; // "Cidade" também aparece em nomes de congregação
        hit = { key: k, x: w.x, end: row[need.length - 1].x + row[need.length - 1].w, y: w.y, words: row.slice(0, need.length) }; return true;
      });
      if (hit) found.push(hit);
    });
    var used = found.reduce(function (a, f) { return a.concat(f.words); }, []), ys = found.map(function (f) { return f.y; }).sort(function (a, b) { return a - b; });
    var steps = ys.slice(1).map(function (y, i) { return y - ys[i]; }).filter(function (g) { return g > h; }), step = steps.length ? Math.min.apply(null, steps) : h * 2;
    found.forEach(function (f) {
      var next = found.filter(function (g) { return g !== f && Math.abs(g.y - f.y) < h * 0.6 && g.x > f.x; }).sort(function (a, b) { return a.x - b.x; })[0];
      d[f.key] = words.filter(function (w) { return used.indexOf(w) < 0 && w.y > f.y - step * 0.6 && w.y < f.y + step * 0.4 && w.x >= f.end - h * 0.4 && (!next || w.x < next.x - h * 0.2) && !/^[_:|]+$/.test(w.text); }).sort(function (a, b) { return a.x - b.x; }).reduce(function (a, w) { return { end: w.x + w.w, s: a.s + (a.s && (w.word || w.x - a.end > h * 0.15) ? ' ' : '') + w.text }; }, { s: '', end: 0 }).s.replace(/^_+|_+$/g, '').replace(/,\s*$/, '');
    });
  }
  /** PDF de texto ou folha reconhecida por imagem. page: {items, links?, fields?, issues?}. null quando não é um S-303. */
  function fromPage(page) {
    var items = (page.items || []).filter(function (t) { return t.text; }), lines = toLines(items);
    var title = lines.findIndex(function (l, i) { return isTitle(l.text) || isTitle(l.text + ' ' + (lines[i + 1] ? lines[i + 1].text : '')); }); if (title < 0) return null;
    var ask = lines.findIndex(function (l, i) { return i > title && ASK.test(norm(l.text)); }); if (ask < 0) throw new Error('S-303 reconhecido, mas o texto do relatório não foi localizado. Confira a nitidez.');
    var foot = lines.findIndex(function (l, i) { return i > ask && FOOT.test(norm(l.text)); }), form = lines.findIndex(function (l, i) { return i > ask && FORM.test(l.text); });
    var end = foot > 0 ? foot : form > 0 ? form : lines.length, d = {}, body = lines.slice(ask + 1, end);
    header(items.filter(function (t) { return t.y > lines[title].y + 1 && t.y < lines[ask].y - 1; }), d);
    var f = page.fields || {}; if ('AcroformField_0' in f || 'AcroFormField_0' in f) KEYS.forEach(function (k, i) { var v = f['AcroFormField_' + i]; if (v != null) d[k] = v; });
    d.body = paragraphs(body);
    var m = FORM.exec(lines.map(function (l) { return l.text.replace(/^[S$]+-/, 'S-'); }).join('\n')); d.form = m ? m[0] : '';
    d.links = (page.links || []).map(function (l) {
      var inside = toWords(items).filter(function (w) { var c = w.x + w.w / 2; return c > l.x1 && c < l.x2 && w.y > l.y1 - 1 && w.y < l.y2 + 1; }).sort(function (a, b) { return a.x - b.x; });
      return { text: inside.map(function (w) { return w.text; }).join(' ').replace(/^[|*•\s]+/, ''), url: l.url };
    });
    d = clean(d); if (!d) throw new Error('S-303 reconhecido, mas sem nada preenchido');
    var out = { special: 's303', data: d }; if (page.ocr) out.ocr = true; return out;
  }
  /** Posições do pdf.js (y cresce para cima) → itens com y para baixo. Folhas seguintes vêm abaixo da primeira. */
  function fromLayout(layout, fields) {
    var top = function (p) { return p * 2000; };
    return fromPage({ fields: fields, items: (layout.texts || []).map(function (t) { return { text: t.str, x: t.x, y: top(t.page) - t.y, w: t.w || 0, h: t.h || 10 }; }),
      links: (layout.links || []).map(function (l) { return { x1: l.rect[0], x2: l.rect[2], y1: top(l.page) - l.rect[3], y2: top(l.page) - l.rect[1], url: l.url }; }) });
  }
  function fromOcr(data) {
    if (!isTitle(data && data.text)) return null;
    return fromPage({ ocr: true, items: (data.words || []).filter(function (w) { return w.text && w.text.trim(); }).map(function (w) { var lb = w.line && w.line.bbox || null, b = w.bbox; return { text: w.text, x: b.x0, w: b.x1 - b.x0, y: lb ? (lb.y0 + lb.y1) / 2 : (b.y0 + b.y1) / 2, h: lb ? lb.y1 - lb.y0 : b.y1 - b.y0, word: true }; }) });
  }
  /** Texto corrido para quem abre a Pauta numa versão que ainda não desenha o formulário. */
  function plainText(d) { return KEYS.filter(function (k) { return d[k]; }).map(function (k) { return LABELS[k] + ': ' + d[k]; }).join('\n') + '\n\n' + d.body; }
  /** true quando os dois nomes de congregação parecem ser de lugares diferentes. */
  function otherCong(a, b) { var x = bare(a), y = bare(b); return !!x && !!y && x.indexOf(y) < 0 && y.indexOf(x) < 0; }
  var api = { MAX_BODY: MAX_BODY, KEYS: KEYS, LABELS: LABELS, clean: clean, isTitle: isTitle, fromFields: fromFields, fromTyped: fromTyped, fromPage: fromPage, fromLayout: fromLayout, fromOcr: fromOcr, plainText: plainText, otherCong: otherCong };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AnalisadorS303 = api;
})(typeof window !== 'undefined' ? window : globalThis);
