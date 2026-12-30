/* Listas da extensão Visita SC · JW Hub (anciãos, servos, pioneiros regulares e Petição A-2): exclusivas do Analisador.
   Só guardam nomes da congregação escolhida; nunca viram pessoa, nunca alteram relatórios e nada é marcado sem confirmação. */
(function (root) {
  'use strict';
  var FORMAT = 'visita-sc-jwhub-list', VERSIONS = [1, 2], BUNDLE_FORMAT = 'visita-sc-jwhub-bundle', BUNDLE_VERSIONS = [1], ROLES = ['elder', 'ms', 'rp'], MAX_GROUPS = 200, MAX_PEOPLE = 6000;
  var KINDS = { elder: 'Anciãos', ms: 'Servos ministeriais', rp: 'Pioneiros regulares', a2: 'Petição A-2' };
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function norm(s) { return clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function isList(o) { return isObj(o) && o.format === FORMAT; }
  function isBundle(o) { return isObj(o) && o.format === BUNDLE_FORMAT; }
  function isAny(o) { return isList(o) || isBundle(o); }
  function isoDate(s) { var t = clean(s); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : ''; }
  function fail(msg) { throw new Error(msg); }
  /** "Mayé-Mayé 02 (21891)" e "Maye Maye 2" dão a mesma chave: sem acento, sem número entre parênteses, sem zeros à esquerda. */
  function congKey(name) {
    return norm(name).replace(/\(\d+\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(function (w) { return /^\d+$/.test(w) ? String(Number(w)) : w; }).join(' ');
  }
  /** Lê só o formato versionado da extensão; arquivo adulterado ou incompleto é recusado inteiro. */
  function parse(o) {
    if (!isList(o) || VERSIONS.indexOf(o.version) < 0) fail('Este não é um arquivo de lista da extensão Visita SC · JW Hub');
    if (!Object.prototype.hasOwnProperty.call(KINDS, o.kind)) fail('Tipo de lista desconhecido no arquivo da extensão');
    var src = isObj(o.source) ? o.source : {};
    if (!Number.isInteger(src.loaded) || !Number.isInteger(src.total) || !Number.isInteger(src.people) || src.loaded < 1 || src.loaded !== src.total || src.people < 1 || src.people > src.total || src.total > MAX_PEOPLE) fail('A lista da extensão está incompleta ou com a contagem divergente');
    if (!Array.isArray(o.groups) || !o.groups.length || o.groups.length > MAX_GROUPS) fail('O arquivo da extensão não tem congregações válidas');
    var people = 0, groups = o.groups.map(function (g) {
      if (!isObj(g)) fail('Há uma congregação inválida no arquivo da extensão');
      var name = clean(g.congregation), number = g.number == null ? null : clean(g.number);
      if (name.length < 2 || name.length > 120 || (number !== null && !/^\d{3,6}$/.test(number))) fail('Há uma congregação inválida no arquivo da extensão');
      // Versão 1 trazia só nomes; a versão 2 traz, por pessoa, as designações lidas no JW Hub (null = não lidas).
      var raw = o.version === 1 ? g.names : g.people;
      if (!Array.isArray(raw) || !raw.length) fail('A congregação ' + name + ' está sem nomes no arquivo da extensão');
      var list = raw.map(function (e) {
        var v = o.version === 1 ? (typeof e === 'string' ? clean(e) : '') : (isObj(e) && typeof e.name === 'string' ? clean(e.name) : '');
        if (v.length < 2 || v.length > 160) fail('Há um nome inválido em ' + name + ' no arquivo da extensão');
        var roles = null;
        if (o.version !== 1 && e.roles !== null && e.roles !== undefined) {
          if (!Array.isArray(e.roles) || e.roles.some(function (r) { return ROLES.indexOf(r) < 0; })) fail('Há uma designação inválida em ' + name + ' no arquivo da extensão');
          roles = ROLES.filter(function (r) { return e.roles.indexOf(r) >= 0; });
        }
        var item = roles ? { name: v, roles: roles } : { name: v };
        var ps = o.version !== 1 && o.kind === 'rp' && e.pioneerStart ? isoDate(e.pioneerStart) : '';
        if (ps) item.pioneerStart = ps;
        return item;
      });
      people += list.length;
      return { congregation: name, number: number, key: congKey(name) + '|' + (number || ''), people: list };
    });
    if (people !== src.people) fail('A quantidade de nomes não confere com o arquivo da extensão');
    var d = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean(o.createdAt));
    var filters = (Array.isArray(o.filters) ? o.filters : []).filter(function (f) { return typeof f === 'string'; }).map(function (f) { return clean(f).slice(0, 120); }).filter(Boolean).slice(0, 20);
    return { kind: o.kind, label: KINDS[o.kind], date: d ? d[3] + '/' + d[2] + '/' + d[1] : '', groups: groups, people: people, filters: filters };
  }
  /** Aceita tanto uma lista individual quanto um pacote único da extensão (até 4 listas). */
  function parseAny(o) {
    if (isList(o)) return [parse(o)];
    if (!isBundle(o) || BUNDLE_VERSIONS.indexOf(o.version) < 0) fail('Este não é um arquivo de lista da extensão Visita SC · JW Hub');
    if (!Array.isArray(o.lists) || !o.lists.length || o.lists.length > 4) fail('O pacote da extensão não tem listas válidas');
    var seen = {}, out = [];
    o.lists.forEach(function (item) {
      var parsed = parse(item);
      if (seen[parsed.kind]) fail('O pacote da extensão repete a lista de ' + parsed.label);
      seen[parsed.kind] = 1; out.push(parsed);
    });
    return out;
  }
  /** Congregações de todos os arquivos do lote, sem repetir, em ordem alfabética. */
  function congOptions(files) {
    var by = {};
    (files || []).forEach(function (f) { f.groups.forEach(function (g) { if (!by[g.key]) by[g.key] = { key: g.key, label: g.congregation + (g.number ? ' (' + g.number + ')' : ''), number: g.number, name: congKey(g.congregation) }; }); });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'pt'); });
  }
  /** Sugere a congregação da análise: única no arquivo, mesmo número ou mesmo nome. Sem certeza devolve "" e o usuário escolhe. */
  function suggest(options, congregation) {
    if (options.length === 1) return options[0].key;
    var raw = clean(congregation), key = congKey(raw); if (!key) return '';
    var num = /\((\d{3,6})\)/.exec(raw), hits = options.filter(function (o) { return num ? o.number === num[1] : o.name === key; });
    return hits.length === 1 ? hits[0].key : '';
  }
  /** Pessoas ({ name, roles?, pioneerStart? }) de um arquivo na congregação escolhida. Arquivo lido sem ninguém dela = lista vazia (0 no JW Hub). */
  function pick(file, key) {
    var g = file.groups.filter(function (x) { return x.key === key; })[0];
    return g ? g.people.map(function (e) {
      var it = e.roles ? { name: e.name, roles: e.roles.slice() } : { name: e.name };
      if (e.pioneerStart) it.pioneerStart = e.pioneerStart;
      return it;
    }) : [];
  }
  var pure = { FORMAT: FORMAT, BUNDLE_FORMAT: BUNDLE_FORMAT, KINDS: KINDS, isList: isList, isBundle: isBundle, isAny: isAny, parse: parse, parseAny: parseAny, congKey: congKey, congOptions: congOptions, suggest: suggest, pick: pick };
  if (typeof module !== 'undefined' && module.exports) { module.exports = pure; return; }
  root.AnalisadorJwhubList = pure;

  /** Telas: conferência antes de guardar a lista e "Conferência com o JW Hub". Quem grava na análise é o app.js (host.apply/mark). */
  root.AnalisadorJwhub = function (host) {
    var A = root.Analisador, $ = host.$, esc = host.esc, staged = null;
    function has() { var j = host.state.jwhub; return !!(j && (j.elder || j.ms || j.rp)); }
    function compare() { return has() ? A.jwhubCompare(host.view, host.state.jwhub) : []; }
    function diffs(c) { return c.reduce(function (n, k) { return n + k.missing.length + k.extra.length + k.noCard.length + k.roleDiffs.length; }, 0); }
    function tile() {
      if (!has()) return null;
      var c = compare(), n = diffs(c);
      return { key: 'jwhub', label: 'Conferência com o JW Hub', value: n ? String(n) : '✓', hint: n ? (n === 1 ? '1 diferença para conferir' : n + ' diferenças para conferir') : 'Tudo confere', tap: true, list: [] };
    }
    function stage(files, skipped) {
      var opts = congOptions(files);
      staged = { files: files, opts: opts, cong: suggest(opts, host.state.congregation), skipped: skipped || 0 };
      host.clearList(); renderStage(); host.showSheet();
    }
    function renderStage() {
      if (!staged) return;
      var s = staged, one = s.opts.length === 1;
      $('sheetTitle').textContent = 'Listas do JW Hub';
      $('sheetBody').innerHTML = '<p class="muted small">Arquivo da extensão Visita SC. Só os nomes da congregação escolhida são guardados e ligados aos cartões S-21 que já existem: nenhum cartão é criado, nenhum relatório ou número muda e nada é marcado sem a sua confirmação.</p>' +
        (s.skipped ? '<p class="pwarn">⚠ Os outros arquivos escolhidos junto não foram lidos agora. Importe-os em seguida.</p>' : '') +
        '<p class="sectlabel">CONGREGAÇÃO DESTA ANÁLISE</p>' +
        (one ? '<div class="item"><strong>' + esc(s.opts[0].label) + '</strong></div>' :
          '<select data-jwcong aria-label="Congregação desta análise"><option value="">Escolher congregação…</option>' + s.opts.map(function (o) { return '<option value="' + esc(o.key) + '"' + (o.key === s.cong ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select>' +
          '<p class="muted small">O arquivo traz ' + s.opts.length + ' congregações. ' + (s.cong ? 'Sugerida pelo nome da análise: confira.' : 'Escolha a desta análise.') + '</p>') +
        '<p class="sectlabel">LISTAS LIDAS (' + s.files.length + ')</p>' +
        s.files.map(function (f) {
          var ppl = s.cong ? pick(f, s.cong) : null, n = ppl ? ppl.length : null, pv = ppl && ppl.length ? A.jwhubPreview(host.view, f.kind, ppl) : null;
          var lines = n === null ? [] : [n + (n === 1 ? ' nome' : ' nomes') + ' nesta congregação' + (f.kind === 'a2' && !n ? ' · a lista atual da Petição A-2 será mantida' : '')];
          if (pv) lines.push(pv.linked + (pv.linked === 1 ? ' ligado a cartão' : ' ligados a cartões') + (pv.noCard ? ' · ' + pv.noCard + ' sem cartão' : ''));
          var withStart = f.kind === 'rp' && ppl ? ppl.filter(function (e) { return !!e.pioneerStart; }).length : 0;
          if (withStart) lines.push(withStart + (withStart === 1 ? ' com data de início como pioneiro' : ' com data de início como pioneiro'));
          return '<div class="item"><strong>' + esc(f.label) + '</strong><small>' + esc([f.people + (f.people === 1 ? ' nome no arquivo' : ' nomes no arquivo'), f.date ? 'lista de ' + f.date : ''].filter(Boolean).join(' · ')) + '</small>' +
            (f.filters.length ? '<small>' + esc('Filtros usados: ' + f.filters.join(' · ')) + '</small>' : '') +
            lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
            (pv && pv.diffs.length ? '<p class="pwarn">⚠ ' + esc(pv.diffs.length + (pv.diffs.length === 1 ? ' diferença' : ' diferenças') + ' com os cartões: ' + pv.diffs.slice(0, 4).map(function (d) { return d.name + ' (' + d.text + ')'; }).join('; ') + (pv.diffs.length > 4 ? '…' : '')) + '</p>' : '') + '</div>';
        }).join('') +
        '<div class="sheetbtns"><button class="ghost" type="button" data-jwcancel>Cancelar</button><button class="primary" type="button" data-jwgo' + (s.cong ? '' : ' disabled') + '>Confirmar</button></div>';
    }
    function markBtn(kind, on, id) { return '<button class="back" type="button" data-jwmark="' + kind + '|' + (on ? 1 : 0) + '|' + esc(id) + '">' + (on ? 'Marcar' : 'Desmarcar') + '</button>'; }
    function row(i, detail, btn) {
      var r = host.listRow({ id: i.id, name: i.name, area: i.area, detail: detail });
      return btn ? '<div class="a2row">' + r + btn + '</div>' : r;
    }
    function open() {
      var c = compare(), jw = host.state.jwhub || {}, fix = 0;
      $('sheetTitle').textContent = 'Conferência com o JW Hub';
      if (!c.length) { $('sheetBody').innerHTML = '<p class="muted">Nenhuma lista do JW Hub importada ainda.</p>'; return; }
      var body = c.map(function (k) {
        var can = k.kind !== 'rp', word = k.kind === 'elder' ? 'ancião' : k.kind === 'ms' ? 'servo ministerial' : 'pioneiro regular';
        if (can) fix += k.missing.length;
        return '<p class="sectlabel">' + esc(k.label.toUpperCase() + ' · ' + k.hub + ' no JW Hub · ' + k.marked + (k.marked === 1 ? ' marcado' : ' marcados') + ' nos cartões') + '</p>' +
          (k.ok ? '<p class="muted small">✓ Tudo confere' + (k.date ? ' com a lista de ' + esc(k.date) : '') + '.</p>' : '') +
          k.missing.map(function (i) { return row(i, 'Está no JW Hub; o cartão não está marcado como ' + word + (i.how === 'similar' ? ' · nome parecido na lista: ' + i.entry : '') + (can ? '' : ' · ajuste a situação no cartão S-21'), can ? markBtn(k.kind, true, i.id) : ''); }).join('') +
          k.extra.map(function (i) { return row(i, 'Marcado como ' + word + ' no cartão; não está na lista do JW Hub' + (can ? '' : ' · ajuste a situação no cartão S-21'), can ? markBtn(k.kind, false, i.id) : ''); }).join('') +
          k.roleDiffs.map(function (i) { return row(i, '⚠ ' + i.text, i.fix ? markBtn(i.fix.kind, i.fix.on, i.id) : ''); }).join('') +
          k.noCard.map(function (u) { return '<div class="item"><strong>' + esc(u.name) + '</strong><small>' + esc(['No JW Hub', u.roles, u.why].filter(Boolean).join(' · ')) + '</small></div>'; }).join('');
      }).join('');
      $('sheetBody').innerHTML = '<p class="muted small">' + esc((jw.cong ? jw.cong + ' · ' : '') + 'Compara as listas do JW Hub com as marcações dos cartões S-21. Nada muda sem a sua confirmação; relatórios e totais nunca mudam.') + '</p>' + body +
        '<div class="sheetbtns">' + (fix > 1 ? '<button class="primary" type="button" data-jwall>Marcar todos os que faltam (' + fix + ')</button>' : '') + '<button class="ghost" type="button" data-jwclear>Remover listas do JW Hub</button></div>';
    }
    function onChange(t) {
      var sel = t.closest && t.closest('[data-jwcong]'); if (!sel || !staged) return false;
      staged.cong = sel.value; renderStage(); return true;
    }
    function onClick(el) {
      if (el.closest('[data-jwcancel]')) { staged = null; $('sheet').close(); host.say('Importação cancelada. Nada foi alterado.'); return true; }
      if (el.closest('[data-jwgo]')) {
        if (!staged || !staged.cong) return true;
        var s = staged, label = s.opts.filter(function (o) { return o.key === s.cong; })[0].label; staged = null;
        host.apply(s.files.map(function (f) { return { kind: f.kind, label: f.label, date: f.date, people: pick(f, s.cong) }; }), label);
        return true;
      }
      var mk = el.closest('[data-jwmark]');
      if (mk) {
        var q = mk.getAttribute('data-jwmark').split('|'), kind = q[0], on = q[1] === '1', id = q.slice(2).join('|'), name = host.personName(id); if (!name || (kind !== 'elder' && kind !== 'ms')) return true;
        var role = kind === 'elder' ? 'ancião' : 'servo ministerial';
        host.askConfirm(on ? 'Marcar ' + name + ' como ' + role + ' nos cartões S-21? Relatórios e totais não mudam.' : 'Tirar a marcação de ' + role + ' de ' + name + ' nos cartões S-21? Relatórios e totais não mudam.', function () { host.mark([{ id: id, kind: kind, on: on }]); }, on ? 'Marcar' : 'Desmarcar');
        return true;
      }
      if (el.closest('[data-jwall]')) {
        var jobs = []; compare().forEach(function (k) { if (k.kind !== 'rp') k.missing.forEach(function (m) { jobs.push({ id: m.id, kind: k.kind, on: true }); }); });
        if (jobs.length) host.askConfirm('Marcar nos cartões S-21 as ' + jobs.length + ' pessoas que estão no JW Hub como ancião ou servo ministerial? Relatórios e totais não mudam.', function () { host.mark(jobs); }, 'Marcar todos');
        return true;
      }
      if (el.closest('[data-jwclear]')) { host.askConfirm('Remover as listas do JW Hub desta análise? Os cartões, as marcações e os números não mudam.', function () { host.clear(); }, 'Remover'); return true; }
      return false;
    }
    return { has: has, tile: tile, stage: stage, open: open, markBtn: markBtn, onChange: onChange, onClick: onClick };
  };
})(typeof window !== 'undefined' ? window : globalThis);
