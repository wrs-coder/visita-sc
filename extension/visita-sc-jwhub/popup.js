/* A leitura começa quando o usuário abre a janela da extensão e repete em "Conferir novamente". */
(function () {
  "use strict";
  const reader = globalThis.VisitaScJwHubReader;
  const state = document.getElementById("state");
  const counts = document.getElementById("counts");
  const message = document.getElementById("message");
  const details = document.getElementById("details");
  const again = document.getElementById("again");
  const kindHint = document.getElementById("kindHint");
  const filtersBox = document.getElementById("filters");
  const warn = document.getElementById("warn");
  const KIND_NAME = { elder: "Anciãos", ms: "Servos ministeriais", rp: "Pioneiros regulares", a2: "Petição A-2", school: "Escola de Pioneiros" };
  const KIND_SHORT = { elder: "Anciãos", ms: "Servos", rp: "Pioneiros", a2: "Petição A-2" };
  const KIND_FILE = { elder: "anciaos", ms: "servos", rp: "pioneiros", a2: "peticao-a2" };
  const tabAnalisador = document.getElementById("tabAnalisador");
  const tabVisita = document.getElementById("tabVisita");
  const panelAnalisador = document.getElementById("panelAnalisador");
  const panelVisita = document.getElementById("panelVisita");
  const anRadios = Array.from(document.querySelectorAll('input[name="anKind"]'));
  const vsRadios = Array.from(document.querySelectorAll('input[name="vsKind"]'));
  const bundleBox = document.getElementById("bundleBox");
  const bundleBadge = document.getElementById("bundleBadge");
  const bundleList = document.getElementById("bundleList");
  const bundleAdd = document.getElementById("bundleAdd");
  const bundleExport = document.getElementById("bundleExport");
  const bundleClear = document.getElementById("bundleClear");
  const exportVisita = document.getElementById("exportVisita");
  const exportAnalisador = document.getElementById("exportAnalisador");
  const school = globalThis.VisitaScPioneerSchool;
  const schoolBox = document.getElementById("school");
  const schoolDate = document.getElementById("schoolDate");
  const exportSchoolFile = document.getElementById("exportSchoolFile");
  const schoolCounts = document.getElementById("schoolCounts");
  const exportSchool = document.getElementById("exportSchool");
  const STORE_KEY = "analisadorBundleState";

  let dest = "analisador";
  let bundle = {};
  let current = null;
  let busy = false;
  let failure = "";
  let readAt = "";
  let schoolData = null;

  const sessionStore = () => chrome?.storage?.session ?? null;
  const selectedAnKind = () => anRadios.find((radio) => radio.checked)?.value ?? "";
  const selectedVsKind = () => vsRadios.find((radio) => radio.checked)?.value ?? "elder";
  const activeKind = () => (dest === "analisador" ? selectedAnKind() : selectedVsKind());
  const bundleCount = () => reader.KINDS.filter((kind) => Boolean(bundle[kind])).length;

  async function loadSession() {
    const store = sessionStore();
    if (!store) return;
    try {
      const saved = await store.get(STORE_KEY);
      const data = saved?.[STORE_KEY];
      if (!data || typeof data !== "object") return;
      if (data.dest === "analisador" || data.dest === "visitasc") dest = data.dest;
      if (data.bundle && typeof data.bundle === "object") {
        for (const kind of reader.KINDS) if (data.bundle[kind]?.format === reader.LIST_FORMAT) bundle[kind] = data.bundle[kind];
      }
      if (typeof data.bundleOpen === "boolean") bundleBox.open = data.bundleOpen;
    } catch (error) { console.warn("[Visita SC JW Hub] Sessão não lida:", error); }
  }

  async function saveSession() {
    const store = sessionStore();
    if (!store) return;
    try { await store.set({ [STORE_KEY]: { dest, bundle, bundleOpen: bundleBox.open } }); }
    catch (error) { console.warn("[Visita SC JW Hub] Sessão não salva:", error); }
  }

  function textFor(result, kind) {
    if (!result) return failure || "Não foi possível ler esta página. Abra a lista de pessoas da congregação no JW Hub.";
    const loadMore = result.loadMoreLabel || "Carregar mais";
    const messages = {
      counter: "Não foi possível confirmar o total da lista. Confira se a página de pessoas do JW Hub está aberta.",
      incomplete: `A lista está incompleta. Use “${loadMore}” no JW Hub até carregar todos e toque em Conferir novamente.`,
      cards: "A quantidade de cartões não confere com o contador. Recarregue a lista e tente novamente.",
      records: "Há registros sem nome ou congregação. Confira a página; nenhum dado será inventado.",
    };
    if (messages[result.reason]) return messages[result.reason];
    if (!result.total) return "Nenhuma pessoa encontrada nesta página.";
    if (dest === "analisador" && !kind) return "Lista completa. Escolha abaixo de que é esta lista para adicionar ao pacote ou baixar.";
    if (dest === "visitasc" && kind === "elder" && !result.canExportElders) {
      const elders = {
        noFilter: "Nenhum filtro ativo: a página mostra todas as pessoas. Aplique o filtro “Ancião” para gerar o arquivo do Visita SC.",
        notElderFilter: "O filtro “Ancião” não está ativo nesta página: o arquivo do Visita SC não pode ser gerado.",
        noUser: `${result.missingUser} pessoa(s) sem usuário do JW Hub: o arquivo do Visita SC não pode ser gerado. O do Analisador pode.`,
        conflicts: "O mesmo usuário aparece em congregações diferentes: o arquivo do Visita SC não pode ser gerado.",
        limit: "Uma congregação passa de 60 anciãos, o limite do Visita SC. Nada foi truncado.",
      };
      return elders[result.eldersReason] || "Confira a lista antes de continuar.";
    }
    if (dest === "visitasc" && kind === "school") return "Lista completa. Informe a data da escola. Os arquivos guardarão só Aptos e Conferir, com telefone e e-mail.";
    return dest === "visitasc"
      ? "Lista completa. Gere o arquivo e confira tudo antes de salvar."
      : "Lista completa. Adicione ao Pacote do Analisador ou baixe só esta lista.";
  }

  function renderBundle(ready, kind) {
    const count = bundleCount();
    bundleBadge.textContent = `${count} de 4`;
    bundleBadge.classList.toggle("has", count > 0);
    bundleList.innerHTML = "";
    for (const k of reader.KINDS) {
      const item = bundle[k];
      const li = document.createElement("li");
      if (item) li.className = "ok";
      const label = document.createElement("span");
      label.textContent = item ? `✓ ${KIND_SHORT[k]} (${item.source?.people ?? 0})` : `○ ${KIND_SHORT[k]}`;
      li.appendChild(label);
      if (item) {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "bundle__rm";
        rm.textContent = "✕";
        rm.setAttribute("aria-label", `Remover ${KIND_NAME[k]} do pacote`);
        rm.addEventListener("click", () => { delete bundle[k]; void saveSession(); render(); });
        li.appendChild(rm);
      }
      bundleList.appendChild(li);
    }
    bundleAdd.disabled = busy || !ready || !kind;
    bundleAdd.textContent = kind && bundle[kind] ? `Atualizar ${KIND_SHORT[kind]} no pacote` : "Adicionar esta lista ao pacote";
    bundleExport.disabled = busy || count < 1;
    bundleExport.textContent = count > 1 ? `Baixar pacote (${count} listas) .json` : count === 1 ? "Baixar pacote (1 lista) .json" : "Baixar pacote (.json)";
    bundleClear.disabled = busy || count < 1;
  }

  function render() {
    const result = current;
    const kind = activeKind();
    const ready = Boolean(result?.canExport);
    const isAn = dest === "analisador";
    tabAnalisador.setAttribute("aria-selected", String(isAn));
    tabVisita.setAttribute("aria-selected", String(!isAn));
    panelAnalisador.hidden = !isAn;
    panelVisita.hidden = isAn;
    state.textContent = busy ? "Conferindo a página…" : ready ? "Lista completa" : "Confira a lista";
    counts.textContent = result ? `Carregados: ${result.loaded} de ${result.totalOnPage}` : "Nenhum dado é enviado.";
    message.textContent = busy ? "Aguarde um instante." : textFor(result, kind);
    details.textContent = result ? `${result.total} pessoa(s) · ${result.groups.length} congregação(ões)${result.duplicates ? `\n${result.duplicates} registro(s) repetido(s) ignorado(s)` : ""}` : "";
    const f = result?.filters;
    filtersBox.textContent = !result || !f?.found ? "" : f.pills.length ? `Filtros ativos (${f.pills.length}): ${f.pills.join(" · ")}` : "Filtros ativos: nenhum";
    const notes = [];
    if (result && f?.found && !busy) {
      if (!f.consistent) notes.push("Não consegui conferir todos os filtros da página. Confira o tipo da lista antes de gerar.");
      else if (f.none) notes.push("Nenhum filtro ativo: a página mostra todas as pessoas. Aplique o filtro antes de gerar.");
      else if (f.kinds.length > 1) notes.push(`Filtros combinados (${f.kinds.map((k) => KIND_NAME[k]).join(" + ")}): a lista traz a combinação deles. Escolha o tipo que ela representa.`);
      else if (kind && f.kinds.length === 1 && f.kinds[0] !== (kind === "school" ? "rp" : kind)) notes.push(`O filtro ativo é “${KIND_NAME[f.kinds[0]]}”, mas está selecionado “${KIND_NAME[kind]}”. Confira antes de gerar.`);
      else if (kind && !f.kinds.length) notes.push("Nenhum filtro de tipo reconhecido na página. Confira se a lista é mesmo a que você escolheu.");
    }
    if (isAn && result?.rolesUnread && !busy) notes.push("Não reconheci os selos desta página (outro idioma?): o arquivo do Analisador sai sem as designações.");
    warn.textContent = notes.join(" ");
    anRadios.concat(vsRadios).forEach((radio) => { radio.disabled = busy; });
    again.disabled = busy;
    again.textContent = busy ? "Conferindo…" : "Conferir novamente";
    const isSchool = !isAn && kind === "school";
    schoolBox.hidden = !isSchool;
    exportSchool.hidden = !isSchool;
    exportSchoolFile.hidden = !isSchool;
    schoolData = null;
    const schoolFieldsRead = Array.isArray(result?.schoolPeople);
    if (isSchool && !busy && ready && schoolFieldsRead && schoolDate.value) {
      try {
        schoolData = school.buildSchoolData(result, { schoolDate: schoolDate.value, createdAt: readAt });
        schoolCounts.textContent = `Aptos: ${schoolData.eligible.length} · Conferir: ${schoolData.check.length}\n${schoolData.excludedCount} ficam fora do arquivo por não atenderem aos requisitos.`;
      } catch (error) {
        console.error("[Visita SC Escola] Data inválida:", error);
        schoolCounts.textContent = "Informe uma data válida para a próxima escola.";
      }
    } else {
      schoolCounts.textContent = busy ? "Conferindo os dados da escola…" : "Informe a data e confira a lista.";
    }
    const filterMismatch = f?.found && f.consistent && (f.none || !f.kinds.includes("rp"));
    if (isSchool && filterMismatch) {
      schoolCounts.textContent = "Aplique o filtro Pioneiro regular no JW Hub e toque em Conferir novamente.";
    }
    exportSchool.disabled = busy || !ready || !schoolFieldsRead || !schoolData || filterMismatch;
    exportSchoolFile.disabled = exportSchool.disabled;
    exportAnalisador.disabled = busy || !ready || !isAn || !kind;
    exportVisita.disabled = busy || !ready || isAn || kind !== "elder" || !result.canExportElders;
    exportVisita.hidden = isSchool;
    renderBundle(ready, isAn ? kind : "");
  }

  async function scan() {
    busy = true;
    failure = "";
    render();
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !(tab.url || "").startsWith("https://hub.jw.org/congregation-persons/")) {
        current = null;
        failure = "Abra a lista de pessoas da congregação no JW Hub e tente novamente.";
        return;
      }
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["reader-core.js"],
      });
      const includeSchool = dest === "visitasc" && selectedVsKind() === "school";
      const read = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (withSchool) => globalThis.VisitaScJwHubReader.readDocument(document, { includeSchool: withSchool }),
        args: [includeSchool],
      });
      current = read[0]?.result ?? null;
      readAt = new Date().toISOString();
      const suggested = current?.suggestedKind;
      if (suggested && !selectedAnKind()) {
        const radio = anRadios.find((item) => item.value === suggested);
        if (radio) {
          radio.checked = true;
          kindHint.textContent = "Sugerido pelo filtro ativo da página. Confira antes de gerar.";
        }
      }
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha na leitura:", error);
      current = null;
      failure = "Não foi possível acessar esta página. Confira se ela está aberta no JW Hub e tente novamente.";
    } finally {
      busy = false;
      render();
    }
  }

  function triggerJsonDownload(payload, filename, doneText) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    message.textContent = doneText;
  }

  function download(target) {
    const kind = target === "visitasc" ? "elder" : selectedAnKind();
    if (!current?.canExport || !kind) return;
    try {
      const payload = reader.buildExport(current, { kind, target, createdAt: new Date().toISOString() });
      triggerJsonDownload(
        payload,
        target === "visitasc" ? "visita-sc-anciao-jwhub.json" : `analisador-jwhub-${KIND_FILE[kind]}.json`,
        target === "visitasc"
          ? "Arquivo criado. Agora abra Congregações no Visita SC, toque em Importar arquivo e confira antes de salvar."
          : "Arquivo criado. Agora arraste ou importe no Analisador para ver a Conferência com o JW Hub.",
      );
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao gerar arquivo:", error);
      message.textContent = "Não foi possível gerar o arquivo. Confira a lista e tente novamente.";
    }
  }

  function addCurrentToBundle() {
    const kind = selectedAnKind();
    if (!current?.canExport || !kind) return;
    try {
      bundle[kind] = reader.buildExport(current, { kind, target: "analisador", createdAt: new Date().toISOString() });
      bundleBox.open = true;
      void saveSession();
      render();
      message.textContent = `${KIND_NAME[kind]} adicionado(s) ao pacote (${bundleCount()} de 4). Troque o filtro no JW Hub para juntar as outras listas ou baixe o pacote.`;
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao adicionar ao pacote:", error);
      message.textContent = "Não foi possível adicionar esta lista ao pacote.";
    }
  }

  function downloadBundle() {
    try {
      const payload = reader.buildBundle(bundle, { createdAt: new Date().toISOString() });
      triggerJsonDownload(payload, "analisador-jwhub-pacote.json", `Pacote criado com ${payload.lists.length} lista(s). Agora arraste ou importe no Analisador.`);
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao gerar pacote:", error);
      message.textContent = "Adicione pelo menos uma lista ao pacote antes de baixar.";
    }
  }

  function downloadSchoolFile() {
    if (exportSchoolFile.disabled || !schoolData) return;
    try {
      triggerJsonDownload(school.buildSchoolFile(schoolData), `escola-pioneiros-${schoolDate.value}.json`, "Arquivo criado. No Visita SC, abra Grandes Eventos, a Escola de Pioneiros e toque em Importar alunos. Guarde com cuidado: ele contém contatos pessoais.");
    } catch (error) {
      console.error("[Visita SC Escola] Falha ao gerar arquivo:", error);
      message.textContent = "Não foi possível gerar o arquivo. Confira a data e tente novamente.";
    }
  }

  async function downloadSchool() {
    if (exportSchool.disabled || !schoolData) return;
    busy = true;
    const data = schoolData;
    render();
    try {
      const bytes = school.writeXlsx(school.buildWorkbook(data));
      const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `escola-pioneiros-${schoolDate.value}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      busy = false;
      render();
      message.textContent = "Excel criado com Resumo, Aptos e Conferir. Guarde o arquivo com cuidado: ele contém contatos pessoais.";
    } catch (error) {
      console.error("[Visita SC Escola] Falha ao gerar Excel:", error);
      busy = false;
      render();
      message.textContent = "Não foi possível gerar o Excel. Confira a data e tente novamente.";
    }
  }

  function setDest(next) {
    if (dest === next) return;
    dest = next;
    void saveSession();
    if (dest === "visitasc" && selectedVsKind() === "school" && !current?.schoolPeople) void scan();
    else render();
  }

  tabAnalisador.addEventListener("click", () => setDest("analisador"));
  tabVisita.addEventListener("click", () => setDest("visitasc"));
  bundleBox.addEventListener("toggle", () => { void saveSession(); });
  bundleAdd.addEventListener("click", addCurrentToBundle);
  bundleExport.addEventListener("click", downloadBundle);
  bundleClear.addEventListener("click", () => { bundle = {}; void saveSession(); render(); message.textContent = "Pacote limpo."; });
  schoolDate.addEventListener("input", render);
  exportSchoolFile.addEventListener("click", downloadSchoolFile);
  exportSchool.addEventListener("click", () => { void downloadSchool(); });
  anRadios.forEach((radio) => radio.addEventListener("change", () => { kindHint.textContent = ""; render(); }));
  vsRadios.forEach((radio) => radio.addEventListener("change", () => { if (selectedVsKind() === "school" && !current?.schoolPeople) void scan(); else render(); }));
  again.addEventListener("click", () => { void scan(); });
  exportVisita.addEventListener("click", () => download("visitasc"));
  exportAnalisador.addEventListener("click", () => download("analisador"));
  void loadSession().then(scan);
})();
