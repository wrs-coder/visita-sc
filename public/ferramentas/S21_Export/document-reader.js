/* Leitores locais de cartões individuais. Nunca importa assistência/totais como pessoas. */
(function (root) {
  'use strict';
  var BASE = '/ferramentas/S21_Export/', VERSION = '6', MAX = 25 * 1024 * 1024;
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function num(v) { if (v == null || String(v).trim() === '') return null; var n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; }
  function totalName(s) { return /^(?:total dos? )?(?:publicadores?|pioneiros? (?:regulares?(?: e especia(?:l|is))?|auxiliares?))$/.test(norm(s)); }
  function xml(text) { if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('XML não seguro'); var d = new DOMParser().parseFromString(text, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('XML inválido'); return d; }
  function elements(d, tag) { return Array.from(d.getElementsByTagNameNS('*', tag)); }
  function localText(d, tag) { var e = elements(d, tag)[0]; return e ? e.textContent.trim() : ''; }
  function script(path, globalName) {
    if (root[globalName]) return Promise.resolve(root[globalName]);
    return new Promise(function (resolve, reject) { var s = document.createElement('script'); s.src = path; s.onload = function () { resolve(root[globalName]); }; s.onerror = function () { s.remove(); reject(new Error('Recurso de leitura indisponível. Abra com internet para prepará-lo.')); }; document.head.appendChild(s); });
  }
  function cancelled(opts) { if (opts && opts.signal && opts.signal.aborted) throw new DOMException('Leitura cancelada', 'AbortError'); }
  function notify(opts, text) { cancelled(opts); if (opts && opts.progress) opts.progress(text); }
  function normalizeFields(f) {
    var out = {}; Object.keys(f).forEach(function (k) { var n = k.replace(/^(?:.*\.)?(9\d\d_\d+_(?:Text(?:_C)?_SanSerif|CheckBox|S21_Value))_\d+$/, '$1'); out[n] = f[k]; }); return out;
  }
  async function fieldPages(doc, L) {
    var all = root.S21.readFields(doc, L), pages = [];
    for (var i = 0; i < doc.getPageCount(); i++) {
      var one = await L.PDFDocument.create(); var copied = await one.copyPages(doc, [i]); one.addPage(copied[0]);
      var f = normalizeFields(root.S21.readFields(one, L)); if (String(f['900_1_Text_SanSerif'] || '').trim()) pages.push({ fields: f, page: i + 1 });
    }
    // Standard PDF uses its form index as before if annotations are unavailable.
    if (!pages.length && all['900_1_Text_SanSerif']) pages.push({ fields: all, page: 1 });
    return { all: all, pages: pages };
  }
  /** Textos e campos com posição (para quem precisa saber o que está impresso acima de cada quadro). Usa uma cópia do arquivo. */
  // ---------- PDFs protegidos ----------
  var NEED_PW = 'Este PDF exige senha para abrir. Sem a senha não é possível ler o arquivo.', lastPw;
  function isLocked(e) { return !!e && (e.name === 'EncryptedPDFError' || /encrypted/i.test(String(e.message || ''))); }
  /** Pede a senha na hora (nunca é guardada fora da memória da página). Resolve null ao desistir. */
  function askPassword(name, wrong) {
    return new Promise(function (resolve) {
      var d = document.createElement('dialog'); d.className = 's21review s21pw';
      d.innerHTML = '<form method="dialog"><header><h2>PDF protegido por senha</h2><small></small></header><div class="s21review-scroll"><p>' + (wrong ? 'Senha incorreta. Tente de novo.' : 'Digite a senha para abrir este arquivo. Ela é usada só neste aparelho.') + '</p><label>Senha<input type="password" autocomplete="off" aria-label="Senha do PDF"></label></div><footer><div><button type="button" data-skip>Pular arquivo</button><button type="submit">Abrir</button></div></footer></form>';
      d.querySelector('small').textContent = name; document.body.appendChild(d);
      var done = function (v) { if (d.open) d.close(); d.remove(); resolve(v); };
      d.querySelector('[data-skip]').onclick = function () { done(null); };
      d.addEventListener('cancel', function (e) { e.preventDefault(); done(null); });
      d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); done(d.querySelector('input').value || null); });
      d.showModal(); d.querySelector('input').focus();
    });
  }
  /** Abre com o pdf.js, que decifra PDFs protegidos; só pede senha quando o arquivo exige uma para abrir. */
  async function openPdf(buffer, name, opts) {
    var P = await import(BASE + 'vendor/pdf.min.mjs'); P.GlobalWorkerOptions.workerSrc = BASE + 'vendor/pdf.worker.min.mjs';
    var loading = P.getDocument({ data: new Uint8Array(buffer.slice(0)), isEvalSupported: false, useSystemFonts: true, password: lastPw }), gaveUp = false;
    loading.onPassword = function (update) {
      var again = !!loading._asked; loading._asked = true;
      Promise.resolve((opts && opts.askPassword ? opts.askPassword : askPassword)(name, again)).then(function (pw) {
        if (pw == null || pw === '') { gaveUp = true; loading.destroy(); } else { lastPw = pw; update(pw); }
      });
    };
    try { return { P: P, loading: loading, loaded: await loading.promise }; }
    catch (e) { if (gaveUp || (e && e.name === 'PasswordException')) throw new Error(NEED_PW); throw e; }
  }
  /** Campos do formulário vindos das anotações do pdf.js ({nome: texto | true/false}). */
  function annotationFields(list) {
    var out = {};
    (list || []).forEach(function (a) {
      if (!a || !a.fieldName) return;
      if (a.checkBox || a.radioButton) { var v = a.fieldValue; out[a.fieldName] = !!(out[a.fieldName] === true || (v != null && v !== '' && v !== 'Off' && (a.exportValue == null || v === a.exportValue))); }
      else if (a.fieldType === 'Tx' || typeof a.fieldValue === 'string') out[a.fieldName] = a.fieldValue == null ? '' : String(a.fieldValue);
    });
    return out;
  }
  /** PDF protegido: o pdf-lib não decifra, então os campos de cada folha são lidos pelo pdf.js. */
  async function lockedFieldPages(buffer, name, opts) {
    var o = await openPdf(buffer, name, opts), all = {}, pages = [];
    try {
      if (o.loaded.numPages > 60) throw new Error('Limite de 60 páginas por arquivo');
      for (var i = 1; i <= o.loaded.numPages; i++) {
        var raw = annotationFields(await (await o.loaded.getPage(i)).getAnnotations()), f = normalizeFields(raw);
        Object.keys(raw).forEach(function (k) { all[k] = raw[k]; });
        if (String(f['900_1_Text_SanSerif'] || '').trim()) pages.push({ fields: f, page: i });
      }
      return { all: all, pages: pages, count: o.loaded.numPages };
    } finally { await o.loading.destroy(); }
  }
  async function pdfLayout(buffer) {
    var o = await openPdf(buffer, 'documento'), loading = o.loading;
    var loaded = o.loaded, texts = [], flds = [], links = [];
    try {
      for (var i = 1; i <= Math.min(loaded.numPages, 4); i++) {
        var page = await loaded.getPage(i), tc = await page.getTextContent(), an = await page.getAnnotations();
        tc.items.forEach(function (it) { if (it.str && it.transform) texts.push({ page: i, str: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: it.height || Math.abs(it.transform[3]) || 0 }); });
        an.forEach(function (a) { if (a.fieldName && a.rect) flds.push({ page: i, name: a.fieldName, y: Math.max(a.rect[1], a.rect[3]) }); else if (a.subtype === 'Link' && a.url && a.rect) links.push({ page: i, url: a.url, rect: a.rect }); });
      }
    } finally { await loading.destroy(); }
    return { texts: texts, fields: flds, links: links };
  }
  function itemCard(fields, file, origin, review) {
    var p = root.S21.fromFields(fields, file); p.source = origin;
    if (review) p.readIssues = ['Leitura por posição: confira os dados e todas as marcações com o original.'];
    return p;
  }
  function positional(items, width, height, file, origin) {
    var S = root.S21, scale = width / 595, ms = S.MONTHS.map(function (m) { return norm(m); });
    var rows = ms.map(function (m) { return items.find(function (t) { return (norm(t.text).replace(/[^a-z]/g, '') === m || (m === 'marco' && norm(t.text).replace(/[^a-z]/g, '') === 'mar')) && t.x < width * .22; }); });
    if (rows.some(function (r) { return !r; })) throw new Error('Não foi possível localizar os 12 meses do S-21. Confira a nitidez e o modelo.');
    var top = rows[0].y, step = (rows[11].y - top) / 11;
    if (step <= 0 || rows.some(function (r, i) { return Math.abs(r.y - (top + step * i)) > step * .35; })) throw new Error('Grade do S-21 não reconhecida');
    var at = function (x1, x2, y, tolerance) { return items.filter(function (t) { return t.x >= x1 * scale && t.x < x2 * scale && Math.abs(t.y - y) < tolerance; }).sort(function (a, b) { return a.x - b.x; }); };
    var text = function (a) { return a.map(function (t) { return t.text; }).join(' ').replace(/\s+/g, ' ').trim(); };
    var marked = function (a) { return a.some(function (t) { return /[✔✓☑☒✕✗]/.test(t.text); }); };
    var label = function (re) { return items.find(function (t) { return re.test(norm(t.text)); }); };
    var nl = label(/^nome\s*:/), bl = label(/^data de nascimento/), dl = label(/^data de batismo/);
    if (!nl || !bl || !dl) throw new Error('Cabeçalho do S-21 não reconhecido');
    var f = { '900_1_Text_SanSerif': text(at(50, 590, nl.y, step * .3)), '900_2_Text_SanSerif': text(at(125, 375, bl.y, step * .3)), '900_5_Text_SanSerif': text(at(105, 375, dl.y, step * .3)) };
    var sy = items.filter(function (t) { return t.x < 95 * scale && t.y < top - step * .5 && t.y > top - step * 3 && /\d{4}/.test(t.text); });
    f['900_13_Text_C_SanSerif'] = text(sy);
    f['900_3_CheckBox'] = marked(at(375, 400, bl.y, step * .3)); f['900_4_CheckBox'] = marked(at(480, 500, bl.y, step * .3));
    var el = label(/anci/), roleY = el ? el.y : dl.y + step * .8;
    [[8, 10, 32], [9, 77, 96], [10, 195, 215], [11, 310, 332], [12, 432, 452]].forEach(function (r) { f['900_' + r[0] + '_CheckBox'] = marked(at(r[1], r[2], roleY, step * .3)); });
    rows.forEach(function (r, i) { var n = 20 + i;
      f['901_' + n + '_CheckBox'] = marked(at(100, 175, r.y, step * .3));
      f['902_' + n + '_Text_C_SanSerif'] = text(at(175, 240, r.y, step * .3));
      f['903_' + n + '_CheckBox'] = marked(at(240, 307, r.y, step * .3));
      f['904_' + n + '_S21_Value'] = text(at(307, 388, r.y, step * .3));
      f['905_' + n + '_Text_SanSerif'] = text(at(388, 595, r.y, step * .3));
    });
    if (!f['900_1_Text_SanSerif'] || !S.serviceYearEnd(f['900_13_Text_C_SanSerif'])) throw new Error('Nome ou ano de serviço não reconhecido');
    return itemCard(f, file, origin, true);
  }
  async function pdf(file, opts) {
    var buffer = await file.arrayBuffer(), L = root.PDFLib;
    var doc = null, fields, count;
    try { doc = await L.PDFDocument.load(buffer, { ignoreEncryption: false }); } catch (e) { if (!isLocked(e)) throw e; }
    if (doc) { count = doc.getPageCount(); if (count > 60) throw new Error('Limite de 60 páginas por arquivo'); fields = await fieldPages(doc, L); }
    else { notify(opts, 'PDF protegido: abrindo com o leitor seguro…'); fields = await lockedFieldPages(buffer, file.name, opts); count = fields.count; }
    cancelled(opts);
    if (opts && opts.specialPdf) { var special = await opts.specialPdf(fields.all, { layout: function () { return pdfLayout(buffer); } }); cancelled(opts); if (special) return [special]; }
    if (fields.pages.length === count) return fields.pages.map(function (p) { return itemCard(p.fields, file.name, 'Página ' + p.page, false); });
    var opened = await openPdf(buffer, file.name, opts), P = opened.P, loading = opened.loading, loaded = opened.loaded, out = [];
    try {
      if (!fields.pages.length) {
        // PDF de texto sem campos: o Analisador pode reconhecer quadros de totais (S-1); aqui nunca viram cartão individual.
        var lines = [];
        for (var t = 1; t <= loaded.numPages; t++) { var tc = await (await loaded.getPage(t)).getTextContent(), line = ''; tc.items.forEach(function (it) { line += it.str || ''; if (it.hasEOL) { lines.push(line); line = ''; } }); if (line) lines.push(line); }
        var sp = opts && opts.specialText ? await opts.specialText(lines, { fields: fields.all, layout: function () { return pdfLayout(buffer); } }) : null; cancelled(opts); if (sp) return [sp];
        if (/\(s-1\)/i.test(lines.join('\n'))) throw new Error('Este PDF é um S-1 de totais, não um cartão individual');
      }
      for (var i = 1; i <= loaded.numPages; i++) {
        notify(opts, 'Lendo página ' + i + ' de ' + loaded.numPages + '…');
        var fp = fields.pages.find(function (p) { return p.page === i; });
        if (fp) { out.push(itemCard(fp.fields, file.name, 'Página ' + i, false)); continue; }
        var page = await loaded.getPage(i), viewport = page.getViewport({ scale: 1 }), content = await page.getTextContent();
        var items = content.items.filter(function (t) { return t.str; }).map(function (t) { var tr = P.Util.transform(viewport.transform, t.transform); return { text: t.str, x: tr[4], y: tr[5] }; });
        if (items.some(function (t) { return /nome\s*:/i.test(t.text); })) out.push(positional(items, viewport.width, viewport.height, file.name, 'Página ' + i));
        else { var v = page.getViewport({ scale: Math.min(2, 1600 / viewport.width) }), canvas = document.createElement('canvas'); canvas.width = Math.ceil(v.width); canvas.height = Math.ceil(v.height); await page.render({ canvasContext: canvas.getContext('2d'), viewport: v }).promise; out.push(await imageCanvas(canvas, file.name, 'Página ' + i + ' · reconhecimento visual', opts)); }
      }
    } finally { await loading.destroy(); }
    return out;
  }
  async function workbook(file) {
    await script(BASE + 'vendor/jszip.min.js', 'JSZip'); await script(BASE + 'xlsx.full.min.js', 'XLSX');
    var bytes = await file.arrayBuffer(), zip = await root.JSZip.loadAsync(bytes), entries = Object.keys(zip.files);
    if (entries.length > 3000) throw new Error('Planilha com arquivos demais');
    var size = 0; entries.forEach(function (n) { var e = zip.files[n]; size += e._data && e._data.uncompressedSize || 0; if (/vbaProject|externalLinks/i.test(n)) throw new Error('Macros e vínculos externos não são aceitos'); });
    if (size > 80 * 1024 * 1024) throw new Error('Planilha descompactada muito grande');
    // Parse XML securely before SheetJS. Never execute formulas or embedded controls.
    for (var i = 0; i < entries.length; i++) if (/\.(xml|vml)$/i.test(entries[i])) { var txt = await zip.file(entries[i]).async('string'); if (txt.length > 15 * 1024 * 1024) throw new Error('XML muito grande'); xml(txt); }
    var wb = root.XLSX.read(bytes, { type: 'array', cellDates: true, cellFormula: true });
    var book = xml(await zip.file('xl/workbook.xml').async('string')), rel = xml(await zip.file('xl/_rels/workbook.xml.rels').async('string'));
    var relations = {}; elements(rel, 'Relationship').forEach(function (r) { relations[r.getAttribute('Id')] = r.getAttribute('Target'); });
    var sheets = elements(book, 'sheet'); var controls = {};
    for (var j = 0; j < sheets.length; j++) {
      var sh = sheets[j], id = sh.getAttribute('r:id'), target = relations[id] || '', path = target.charAt(0) === '/' ? target.slice(1) : 'xl/' + target;
      path = path.replace(/\/\./g, '/'); var sheetFile = zip.file(path); if (!sheetFile) continue;
      var sd = xml(await sheetFile.async('string')), legacy = elements(sd, 'legacyDrawing')[0]; controls[sh.getAttribute('name')] = [];
      if (!legacy) continue;
      var relPath = path.replace(/([^/]+)$/, '_rels/$1.rels'), rf = zip.file(relPath); if (!rf) continue;
      var rr = elements(xml(await rf.async('string')), 'Relationship').find(function (r) { return r.getAttribute('Id') === legacy.getAttribute('r:id'); }); if (!rr) continue;
      var dest = new URL(rr.getAttribute('Target'), 'https://local/' + path).pathname.slice(1), vf = zip.file(dest); if (!vf) continue;
      var vd = xml(await vf.async('string'));
      elements(vd, 'ClientData').filter(function (c) { return c.getAttribute('ObjectType') === 'Checkbox'; }).forEach(function (c) {
        var anchor = localText(c, 'Anchor').split(',').map(Number); if (anchor.length !== 8) return;
        controls[sh.getAttribute('name')].push({ c: anchor[0], r: anchor[2], co: anchor[1], ro: anchor[3], checked: localText(c, 'Checked') === '1' });
      });
    }
    return { wb: wb, controls: controls };
  }
  function cell(ws, r, c) { return ws[root.XLSX.utils.encode_cell({ r: r, c: c })]; }
  function val(ws, r, c) { var e = cell(ws, r, c); return e && e.v != null ? e.v : ''; }
  function dateValue(v) { if (v instanceof Date) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0'); return String(v || ''); }
  function excelCards(book, file, allowTotals) {
    var out = [], S = root.S21;
    book.wb.SheetNames.forEach(function (name) {
      var ws = book.wb.Sheets[name], range = root.XLSX.utils.decode_range(ws['!ref'] || 'A1'); if (range.e.r > 5000 || range.e.c > 100) throw new Error('Planilha fora do limite de leitura');
      var boxes = book.controls[name] || [];
      for (var h = range.s.r; h <= range.e.r; h++) {
        for (var c = range.s.c; c <= range.e.c; c++) {
          if (!/^nome\s*:/.test(norm(val(ws, h, c)))) continue;
          var blockEnd = Math.min(h + 22, range.e.r), header = -1;
          for (var r = h + 1; r <= Math.min(h + 8, blockEnd); r++) if (/ano de servi/.test(norm(val(ws, r, c)))) { header = r; break; }
          if (header < 0) continue;
          var cols = {};
          for (var cc = c; cc <= Math.min(c + 35, range.e.c); cc++) { var label = norm(val(ws, header, cc)); if (/participou/.test(label)) cols.part = cc; if (/estudos/.test(label)) cols.studies = cc; if (/pioneiro auxiliar/.test(label)) cols.aux = cc; if (/^horas/.test(label)) cols.hours = cc; if (/observa/.test(label)) cols.comments = cc; }
          if (Object.keys(cols).length !== 5) throw new Error('Colunas do cartão não reconhecidas na aba ' + name);
          var full = ''; for (var nc = c + 1; nc < c + 12; nc++) if (val(ws, h, nc)) { full = String(val(ws, h, nc)); break; }
          if (!full) continue;
          if (totalName(full) && !allowTotals) throw new Error('Esta planilha não contém cartões individuais');
          var sy = ''; for (var yr = header + 1; yr <= header + 3; yr++) if (S.serviceYearEnd(val(ws, yr, c))) { sy = String(val(ws, yr, c)); break; }
          if (!S.serviceYearEnd(sy)) throw new Error('Ano não reconhecido na aba ' + name + ', linha ' + (h + 1));
          var check = function (row, x1, x2) { var b = boxes.filter(function (b) { return b.r === row && b.c >= x1 && b.c < x2; }); return b.some(function (b) { return b.checked; }); };
          var f = { '900_1_Text_SanSerif': full, '900_13_Text_C_SanSerif': sy };
          f['900_2_Text_SanSerif'] = dateValue(val(ws, h + 1, c + 5)); f['900_5_Text_SanSerif'] = dateValue(val(ws, h + 2, c + 4));
          f['900_3_CheckBox'] = check(h + 1, c + 19, c + 24); f['900_4_CheckBox'] = check(h + 1, c + 24, c + 30);
          [[8, 0, 4], [9, 4, 10], [10, 10, 16], [11, 16, 22], [12, 22, 30]].forEach(function (role) { f['900_' + role[0] + '_CheckBox'] = check(h + 3, c + role[1], c + role[2]); });
          var found = 0;
          for (var row = header + 1; row <= blockEnd; row++) {
            var idx = S.MONTHS.map(norm).indexOf(norm(val(ws, row, c))); if (idx < 0) continue; found++; var k = 20 + idx;
            f['901_' + k + '_CheckBox'] = check(row, cols.part, cols.studies);
            f['902_' + k + '_Text_C_SanSerif'] = val(ws, row, cols.studies);
            f['903_' + k + '_CheckBox'] = check(row, cols.aux, cols.hours);
            f['904_' + k + '_S21_Value'] = val(ws, row, cols.hours);
            f['905_' + k + '_Text_SanSerif'] = val(ws, row, cols.comments);
          }
          if (found !== 12) throw new Error('Meses incompletos na aba ' + name);
          var p = itemCard(f, file, 'Aba ' + name + ' · linha ' + (h + 1), true);
          var span = /^(\d{4})\s*\/\s*(\d{4})$/.exec(sy); if (span && +span[2] - +span[1] !== 1) p.readIssues.push('Intervalo de anos incomum no original: ' + sy + '. Confira sem alterar por suposição.');
          if (!boxes.length && !totalName(full)) p.readIssues.push('Caixas de seleção não localizadas: confira as marcações.');
          out.push(p);
        }
      }
    }); return out;
  }
  async function read(file, opts) {
    opts = opts || {}; if (!file || !file.size || file.size > MAX) throw new Error('Arquivo vazio ou maior que 25 MB');
    notify(opts, 'Lendo ' + file.name + '…'); var result;
    if (/\.pdf$/i.test(file.name)) result = await pdf(file, opts);
    else if (/\.xlsx$/i.test(file.name)) { var book = await workbook(file); result = opts.excelSpecial ? opts.excelSpecial(book, file.name) : null; if (!result || !result.length) result = excelCards(book, file.name, !!opts.excelSpecial); }
    else if (/\.(png|jpe?g)$/i.test(file.name)) { var bitmap = await createImageBitmap(file); try { if (bitmap.width * bitmap.height > 24000000) throw new Error('Imagem muito grande (máximo 24 megapixels)'); var scale = Math.min(1.5, 1800 / bitmap.width), canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale); canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); result = [await imageCanvas(canvas, file.name, 'Imagem · reconhecimento visual', opts)]; } finally { bitmap.close(); } }
    else throw new Error('Formato não aceito: use PDF, PNG, JPG ou XLSX');
    cancelled(opts); if (!result.length) throw new Error('Nenhum cartão ou quadro reconhecido');
    if (result.some(function (p) { return !p.special && totalName([p.firstname, p.middlename, p.lastname].join(' ')); }) && !opts.excelSpecial) throw new Error('Arquivo sem cartões individuais');
    return result;
  }
  var api = { annotationFields: annotationFields, isLocked: isLocked, read: read, normalizeFields: normalizeFields, fieldPages: fieldPages, positional: positional, excelCards: excelCards, workbook: workbook, cell: cell, val: val, num: num, norm: norm, totalName: totalName, xml: xml, elements: elements, script: script };
  root.S21Reader = api;
  // Resources are downloaded once; personal images only enter the on-device worker.
  var CORE = '/__l5e/assets-v1/066d19f9-0827-4c12-b46d-95fb223e8a76/tesseract-core-lstm.wasm.js';
  var LANG = '/__l5e/assets-v1/5aebf18c-ccb6-4559-8a3f-169e1ff9cf8b';
  var OCR_CACHE = 's21-ocr-resources-v1';
  async function prepareOCR(opts) {
    var urls = [BASE + 'vendor/tesseract.min.js', BASE + 'vendor/ocr-worker.min.js', CORE, LANG + '/por.traineddata.gz'];
    var cache = await caches.open(OCR_CACHE);
    for (var i = 0; i < urls.length; i++) {
      notify(opts, 'Preparando reconhecimento local (' + (i + 1) + '/' + urls.length + ')…');
      if (await cache.match(urls[i])) continue;
      var timeout = AbortSignal.timeout(25000), signal = opts && opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout; var response = await fetch(urls[i], { signal: signal }); if (!response.ok) throw new Error('Abra com internet para baixar os recursos de reconhecimento.'); await cache.put(urls[i], response);
    }
    notify(opts, 'Reconhecimento local preparado para uso sem internet.');
  }
  function squares(canvas) {
    var ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, rgba = ctx.getImageData(0, 0, w, h).data, dark = new Uint8Array(w * h), seen = new Uint8Array(w * h), result = [];
    for (var i = 0; i < dark.length; i++) dark[i] = rgba[i * 4] + rgba[i * 4 + 1] + rgba[i * 4 + 2] < 450 ? 1 : 0;
    var queue = new Int32Array(w * h), min = w * .009, max = w * .033;
    for (var p = 0; p < dark.length; p++) {
      if (!dark[p] || seen[p]) continue; var start = 0, end = 1; queue[0] = p; seen[p] = 1; var x1 = p % w, x2 = x1, y1 = Math.floor(p / w), y2 = y1;
      while (start < end) { var v = queue[start++], x = v % w, y = Math.floor(v / w); x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y);
        var ns = [v - w, v + w]; if (x) ns.push(v - 1); if (x < w - 1) ns.push(v + 1);
        ns.forEach(function (n) { if (n >= 0 && n < dark.length && dark[n] && !seen[n]) { seen[n] = 1; queue[end++] = n; } });
      }
      var bw = x2 - x1 + 1, bh = y2 - y1 + 1; if (bw < min || bw > max || bh < min || bh > max || bw / bh < .65 || bw / bh > 1.4) continue;
      var edge = 0, inner = 0, total = 0, inset = Math.max(2, Math.round(bw * .2));
      for (var xx = x1; xx <= x2; xx++) edge += dark[y1 * w + xx] + dark[y2 * w + xx];
      for (var yy = y1; yy <= y2; yy++) edge += dark[yy * w + x1] + dark[yy * w + x2];
      if (edge / (2 * bw + 2 * bh) < .55) continue;
      for (var iy = y1 + inset; iy <= y2 - inset; iy++) for (var ix = x1 + inset; ix <= x2 - inset; ix++) { inner += dark[iy * w + ix]; total++; }
      result.push({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, width: bw, checked: inner / total > .1, confidence: inner / total });
    }
    return result;
  }
  async function imageCanvas(canvas, file, origin, opts) {
    await prepareOCR(opts); await script(BASE + 'vendor/tesseract.min.js', 'Tesseract');
    var worker = await root.Tesseract.createWorker('por', 1, { workerPath: BASE + 'vendor/ocr-worker.min.js', corePath: CORE, langPath: LANG, gzip: true, logger: function (m) { notify(opts, 'Reconhecendo no aparelho: ' + Math.round((m.progress || 0) * 100) + '%'); } });
    var abort = function () { worker.terminate(); }; if (opts && opts.signal) opts.signal.addEventListener('abort', abort, { once: true });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: '11' }); var data = (await worker.recognize(canvas)).data; cancelled(opts);
      // Documento à parte lido por imagem (S-303): só quem passa o gancho recebe; sem ele segue como cartão.
      var side = opts && opts.specialOcr ? opts.specialOcr(data) : null; if (side) return side;
      var lines = data.lines || [], words = data.words || [], boxes = squares(canvas), width = canvas.width, height = canvas.height;
      var items = words.map(function (t) { return { text: t.text, x: t.bbox.x0, y: (t.bbox.y0 + t.bbox.y1) / 2 }; });
      var months = root.S21.MONTHS.map(norm), rows = months.map(function (m) { return items.find(function (t) { return norm(t.text).replace(/[^a-z]/g, '') === m && t.x < width * .22; }); });
      if (rows.some(function (r) { return !r; })) throw new Error('Reconhecimento incompleto: os 12 meses não foram localizados. Use uma imagem mais nítida.');
      var step = (rows[11].y - rows[0].y) / 11, fullText = data.text || '', nm = /Nome\s*:\s*([^\n]+)/i.exec(fullText), dates = fullText.match(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}/g) || [];
      var years = items.filter(function (t) { return t.x < width * .17 && t.y < rows[0].y && t.y > rows[0].y - step * 3 && /^\d{4}$/.test(t.text); });
      if (!nm || !years.length) throw new Error('Nome ou ano não reconhecido na imagem. Use uma imagem mais nítida.');
      var f = { '900_1_Text_SanSerif': nm[1].trim(), '900_2_Text_SanSerif': dates[0] || '', '900_5_Text_SanSerif': dates[1] || '', '900_13_Text_C_SanSerif': years[0].text };
      var nearBox = function (x, y) { var bs = boxes.filter(function (b) { return Math.abs(b.x - x) < width * .035 && Math.abs(b.y - y) < step * .38; }).sort(function (a, b) { return Math.abs(a.x - x) - Math.abs(b.x - x); }); return bs[0]; };
      var labelBox = function (label) { var t = items.find(function (t) { return norm(t.text) === label; }); if (!t) return null; return boxes.filter(function (b) { return b.x < t.x && t.x - b.x < width * .045 && Math.abs(b.y - t.y) < step * .35; }).sort(function (a, b) { return b.x - a.x; })[0]; };
      var missing = [];
      [[3, 'masculino'], [4, 'feminino'], [8, 'anciao']].forEach(function (a) { var b = labelBox(a[1]); f['900_' + a[0] + '_CheckBox'] = b ? b.checked : false; if (!b) missing.push(a[1]); });
      // Standard S-21 role row: locate labels (not inferred from hours).
      var roleLines = lines.filter(function (l) { return /pioneiro regular/i.test(l.text); });
      var roleY = roleLines[0] ? (roleLines[0].bbox.y0 + roleLines[0].bbox.y1) / 2 : height * .21;
      [[9, .138], [10, .341], [11, .536], [12, .744]].forEach(function (a) { var b = nearBox(width * a[1], roleY); f['900_' + a[0] + '_CheckBox'] = b ? b.checked : false; if (!b) missing.push('designação ' + a[0]); });
      var partBoxes = boxes.filter(function (b) { return b.y >= rows[0].y - step * .3 && b.y <= rows[11].y + step * .3 && Math.abs(b.x - width * .222) < width * .025; });
      var boxWidth = partBoxes.length ? partBoxes.reduce(function (s, b) { return s + b.width; }, 0) / partBoxes.length : width * .019;
      var offsets = partBoxes.map(function (b) { var r = rows.reduce(function (a, r) { return Math.abs(r.y - b.y) < Math.abs(a.y - b.y) ? r : a; }); return b.y - r.y; }).sort(function (a,b) {return a-b;});
      var offset = offsets.length ? offsets[Math.floor(offsets.length / 2)] : 0;
      var boxAt = function (x, y) { var b = nearBox(x, y); if (b) return b; var inset = Math.round(boxWidth * .25), half = Math.round(boxWidth / 2), patch = canvas.getContext('2d').getImageData(Math.round(x - half + inset), Math.round(y - half + inset), 2 * (half - inset), 2 * (half - inset)), ink = 0; for(var z=0;z<patch.data.length;z+=4) if(patch.data[z]+patch.data[z+1]+patch.data[z+2]<450) ink++; return { checked: ink / (patch.width * patch.height) > .1 }; };
      await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789,.' });
      async function numericCell(x1, x2, y) {
        var left = Math.round(width * x1), top = Math.round(y - step * .33), cw = Math.round(width * (x2 - x1)), ch = Math.round(step * .66), crop = document.createElement('canvas'); crop.width = cw + 24; crop.height = ch + 24; var ctx = crop.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0,0,crop.width,crop.height); ctx.drawImage(canvas,left,top,cw,ch,12,12,cw,ch);
        var pixels = ctx.getImageData(12,12,cw,ch).data, ink = 0; for(var z=0;z<pixels.length;z+=4) if(pixels[z]+pixels[z+1]+pixels[z+2]<450) ink++; if(ink < 12) return '';
        cancelled(opts); var result = (await worker.recognize(crop)).data, value = result.text.trim(); if(!/^\d+(?:[,.]\d+)?$/.test(value)) { missing.push('número ilegível'); return ''; } return value;
      }
      for (var i = 0; i < rows.length; i++) {
        notify(opts, 'Conferindo caixas e números: ' + (i + 1) + '/12…');
        var r = rows[i], n = 20 + i, y = r.y + offset, part = boxAt(width * .222, y), aux = boxAt(width * .462, y);
        f['901_' + n + '_CheckBox'] = part.checked; f['903_' + n + '_CheckBox'] = aux.checked;
        f['902_' + n + '_Text_C_SanSerif'] = await numericCell(.288,.398,y);
        f['904_' + n + '_S21_Value'] = await numericCell(.53,.655,y);
        var row = items.filter(function (t) { return Math.abs(t.y - r.y) < step * .35; });
        f['905_' + n + '_Text_SanSerif'] = row.filter(function (t) { return t.x >= width * .666 && t.x < width * .975; }).map(function (t) { return t.text; }).join(' ');
      }
      var p = itemCard(f, file, origin, true); p.readIssues = ['Reconhecimento visual: confira TODOS os campos, números e caixas com o original.'];
      if (missing.length) p.readIssues.push('Caixas não reconhecidas, precisam de conferência: ' + missing.join(', '));
      return p;
    } finally { if (opts && opts.signal) opts.signal.removeEventListener('abort', abort); await worker.terminate(); }
  }
  api.prepareOCR = prepareOCR; api.squares = squares;
})(typeof window !== 'undefined' ? window : globalThis);
