/* Conferência local compartilhada. Os resultados só saem após confirmação explícita. */
(function (root) {
  'use strict';
  var R = root.S21Reader, S = root.S21, active = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function createDialog() { var d = document.createElement('dialog'); d.className = 's21review'; document.body.appendChild(d); return d; }
  function abortError() { return new DOMException('Importação cancelada. Nada foi alterado.', 'AbortError'); }
  function input(p, i, key, label) { return '<label>' + label + '<input data-card="' + i + '" data-key="' + key + '" value="' + esc(p[key]) + '"></label>'; }
  function select(p, i, key, label, options) { return '<label>' + label + '<select data-card="' + i + '" data-key="' + key + '">' + options.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === p[key] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
  function card(p, i) {
    var rows = p.months.map(function (m, n) { return '<tr><th>' + S.MONTHS[n].slice(0, 3) + '</th>' + ['participated', 'studies', 'auxiliary', 'hours', 'comments'].map(function (k) { var box = k === 'participated' || k === 'auxiliary', label = { participated: 'Participou', studies: 'Estudos', auxiliary: 'Pioneiro auxiliar', hours: 'Horas', comments: 'Observações' }[k]; return '<td><input data-card="' + i + '" data-month="' + n + '" data-mkey="' + k + '" type="' + (box ? 'checkbox' : 'text') + '" aria-label="' + label + ' · ' + S.MONTHS[n] + ' · cartão ' + (i + 1) + '"' + (box ? (m[k] ? ' checked' : '') : ' value="' + esc(m[k]) + '"') + '></td>'; }).join('') + '</tr>'; }).join('');
    return '<details class="s21review-card"' + (i === 0 ? ' open' : '') + '><summary>' + esc([p.firstname, p.middlename, p.lastname].join(' ')) + ' · ' + esc(p.source) + '</summary><div class="s21review-grid">' + input(p, i, 'firstname', 'Primeiro nome') + input(p, i, 'middlename', 'Nome do meio') + input(p, i, 'lastname', 'Sobrenome') + input(p, i, 'serviceYear', 'Ano de serviço') + input(p, i, 'birth', 'Nascimento (aaaa-mm-dd)') + input(p, i, 'baptism', 'Batismo (aaaa-mm-dd)') + select(p, i, 'sex', 'Sexo', [['', 'Não marcado'], ['Male', 'Masculino'], ['Female', 'Feminino']]) + select(p, i, 'appt', 'Designação', [['', 'Nenhuma'], ['Elder', 'Ancião'], ['MS', 'Servo ministerial']]) + select(p, i, 'status', 'Situação', [['Unbaptized Publisher', 'Publicador não batizado'], ['Baptized Publisher', 'Publicador batizado'], ['Regular Pioneer', 'Pioneiro regular']]) + select(p, i, 'special', 'Designação especial', [['', 'Nenhuma'], ['sp', 'Pioneiro especial'], ['fm', 'Missionário em campo']]) + '</div><div class="s21review-table"><table><thead><tr><th>Mês</th><th>Part.</th><th>Est.</th><th>P.A.</th><th>Horas</th><th>Obs.</th></tr></thead><tbody>' + rows + '</tbody></table></div><label class="s21review-choice"><input type="checkbox" data-exclude="' + i + '"> Excluir este cartão da importação</label></details>';
  }
  /** Documento à parte (assistência, totais, S-1, A-2, S-303). Pioneiro especial/missionário ("sp"/"fm") é cartão de pessoa. */
  function isDoc(p) { return /^(s88|a2|s1|s303|totals)$/.test(String(p && p.special || '')); }
  async function review(results, file) {
    var cards = results.filter(function (p) { return !isDoc(p); }); if (!cards.some(function (p) { return p.readIssues && p.readIssues.length; })) return results;
    var d = createDialog(), url = URL.createObjectURL(file), excluded = {};
    return new Promise(function (resolve, reject) {
      d.innerHTML = '<header><h2>Conferir leitura do documento</h2><small>' + esc(file.name) + '</small></header><div class="s21review-scroll"><p>Confira os números e todas as caixas. Uma marca não reconhecida não é uma certeza de que esteja desmarcada.</p><details class="s21review-original"><summary>Ver documento original</summary>' + (/\.(png|jpe?g)$/i.test(file.name) ? '<img src="' + url + '" alt="Documento original para conferir" width="1024" height="768">' : '<a href="' + url + '" target="_blank" rel="noopener">Abrir documento original</a>') + '</details>' + cards.map(function(p,i){return (p.readIssues || []).map(function(s){return '<p>' + esc(s) + '</p>';}).join('') + card(p,i);}).join('') + '<p class="s21review-error" role="alert"></p></div><footer><label class="s21review-choice"><input type="checkbox" data-reviewed> Conferi os dados e as marcações</label><div><button type="button" data-cancel>Cancelar</button><button type="button" data-go disabled>Confirmar leitura</button></div></footer>';
      var finish = function (ok) { d.close(); d.remove(); URL.revokeObjectURL(url); if (ok) { cards.forEach(function (p) { delete p.readIssues; }); resolve(results.filter(function (p) { return isDoc(p) || !excluded[cards.indexOf(p)]; })); } else reject(abortError()); };
      d.addEventListener('cancel', function (e) { e.preventDefault(); finish(false); });
      d.addEventListener('input', function (e) {
        var el = e.target; if (el.hasAttribute('data-reviewed')) { d.querySelector('[data-go]').disabled = !el.checked; return; }
        if (el.hasAttribute('data-exclude')) { excluded[Number(el.dataset.exclude)] = el.checked; return; }
        var p = cards[Number(el.dataset.card)]; if (!p) return;
        if (el.dataset.mkey) { var m = p.months[Number(el.dataset.month)], key = el.dataset.mkey; m[key] = el.type === 'checkbox' ? el.checked : key === 'comments' ? el.value : R.num(el.value); }
        else if (el.dataset.key === 'serviceYear') S.setServiceYear(p, el.value);
        else if (el.dataset.key === 'birth' || el.dataset.key === 'baptism') S.setDate(p, el.dataset.key, el.value);
        else if (el.dataset.key) p[el.dataset.key] = el.value;
        d.querySelector('[data-reviewed]').checked = false; d.querySelector('[data-go]').disabled = true;
      });
      d.addEventListener('click', function (e) { if (e.target.closest('[data-cancel]')) finish(false); if (e.target.closest('[data-go]')) { var bad = cards.some(function (p, i) { return !excluded[i] && (!p.firstname.trim() || !S.serviceYearEnd(p.serviceYear)); }); if (bad) d.querySelector('[role="alert"]').textContent = 'Informe nome e ano de serviço para os cartões incluídos.'; else finish(true); } });
      d.showModal();
    });
  }
  async function read(file, options) {
    if (active) throw new Error('Já existe uma leitura em andamento'); active = true;
    var d = createDialog(), controller = new AbortController(), opts = Object.assign({}, options, { signal: controller.signal, progress: function (text) { d.querySelector('[role="status"]').textContent = text; } });
    d.innerHTML = '<header><h2>Lendo documento no aparelho</h2></header><div class="s21review-scroll"><p role="status">Preparando leitura…</p></div><footer><button type="button">Cancelar leitura</button></footer>';
    d.querySelector('button').onclick = function () { controller.abort(); }; d.oncancel = function (e) { e.preventDefault(); controller.abort(); }; d.showModal();
    try { var aborted = new Promise(function (_, reject) { controller.signal.addEventListener('abort', function () { reject(abortError()); }, { once: true }); }); var result = await Promise.race([R.read(file, opts), aborted]); d.close(); d.remove(); return await review(result, file); }
    finally { if (d.isConnected) { d.close(); d.remove(); } active = false; }
  }
  function attachPrep() { document.querySelectorAll('[data-prepare-ocr]').forEach(function (b) { b.addEventListener('click', async function () { b.disabled = true; try { await R.prepareOCR({ progress: function (s) { b.textContent = s; } }); } catch (e) { console.warn('[S-21] Recursos de reconhecimento:', e); b.textContent = 'Recursos não preparados. Tente com internet.'; } finally { b.disabled = false; } }); }); }
  root.S21Review = { read: read, review: review }; attachPrep();
})(window);
