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
  const exportVisita = document.getElementById("exportVisita");
  const exportAnalisador = document.getElementById("exportAnalisador");
  const radios = Array.from(document.querySelectorAll('input[name="kind"]'));
  const KIND_FILE = { elder: "anciaos", ms: "servos", rp: "pioneiros", a2: "peticao-a2" };
  let current = null;
  let busy = false;
  let failure = "";
  let readAt = "";
  let schoolData = null;
  const school = globalThis.VisitaScPioneerSchool;
  const schoolBox = document.getElementById("school");
  const schoolDate = document.getElementById("schoolDate");
  const schoolCounts = document.getElementById("schoolCounts");
  const exportSchool = document.getElementById("exportSchool");

  const selectedKind = () => radios.find((radio) => radio.checked)?.value ?? "";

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
    if (!kind) return "Lista completa. Escolha abaixo de que é esta lista para gerar o arquivo.";
    if (kind === "elder" && !result.canExportElders) {
      const elders = {
        noFilter: "Nenhum filtro ativo: a página mostra todas as pessoas. Aplique o filtro “Ancião” para gerar o arquivo do Visita SC.",
        notElderFilter: "O filtro “Ancião” não está ativo nesta página: o arquivo do Visita SC não pode ser gerado.",
        noUser: `${result.missingUser} pessoa(s) sem usuário do JW Hub: o arquivo do Visita SC não pode ser gerado. O do Analisador pode.`,
        conflicts: "O mesmo usuário aparece em congregações diferentes: o arquivo do Visita SC não pode ser gerado.",
        limit: "Uma congregação passa de 60 anciãos, o limite do Visita SC. Nada foi truncado.",
      };
      return elders[result.eldersReason] || "Confira a lista antes de continuar.";
    }
    if (kind === "school") return "Lista completa. Informe a data da escola. O Excel guardará só Aptos e Conferir, com telefone e e-mail.";
    return kind === "elder"
      ? "Lista completa. Gere o arquivo e confira tudo antes de salvar."
      : "Lista completa. Gere o arquivo para o Analisador e confira lá antes de aplicar.";
  }

  function render() {
    const result = current;
    const kind = selectedKind();
    const ready = Boolean(result?.canExport);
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
      else if (kind && f.kinds.length === 1 && f.kinds[0] !== (kind === "school" ? "rp" : kind)) notes.push(`O filtro ativo é “${KIND_NAME[f.kinds[0]]}”, mas você escolheu “${KIND_NAME[kind]}”. Confira antes de gerar.`);
      else if (kind && !f.kinds.length) notes.push("Nenhum filtro de tipo reconhecido na página. Confira se a lista é mesmo a que você escolheu.");
    }
    if (result?.rolesUnread && !busy) notes.push("Não reconheci os selos desta página (outro idioma?): o arquivo do Analisador sai sem as designações.");
    warn.textContent = notes.join(" ");
    radios.forEach((radio) => { radio.disabled = busy; });
    again.disabled = busy;
    again.textContent = busy ? "Conferindo…" : "Conferir novamente";
    const isSchool = kind === "school";
    schoolBox.hidden = !isSchool;
    exportSchool.hidden = !isSchool;
    exportAnalisador.hidden = isSchool;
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
    exportAnalisador.disabled = busy || !ready || !kind || isSchool;
    exportVisita.disabled = busy || !ready || kind !== "elder" || !result.canExportElders;
    exportVisita.hidden = Boolean(kind) && kind !== "elder";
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
      const includeSchool = selectedKind() === "school";
      const read = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (withSchool) => globalThis.VisitaScJwHubReader.readDocument(document, { includeSchool: withSchool }),
        args: [includeSchool],
      });
      current = read[0]?.result ?? null;
      readAt = new Date().toISOString();
      const suggested = current?.suggestedKind;
      if (suggested && !selectedKind()) {
        const radio = radios.find((item) => item.value === suggested);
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

  function download(target) {
    const kind = selectedKind();
    if (!current?.canExport || !kind) return;
    try {
      const payload = reader.buildExport(current, { kind, target, createdAt: new Date().toISOString() });
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = target === "visitasc" ? "visita-sc-anciao-jwhub.json" : `analisador-jwhub-${KIND_FILE[kind]}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      message.textContent = target === "visitasc"
        ? "Arquivo criado. Agora abra Congregações no Visita SC, toque em Importar arquivo e confira antes de salvar."
        : "Arquivo criado. Agora abra o Analisador, importe este arquivo e veja a Conferência com o JW Hub.";
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao gerar arquivo:", error);
      message.textContent = "Não foi possível gerar o arquivo. Confira a lista e tente novamente.";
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

  schoolDate.addEventListener("input", render);
  exportSchool.addEventListener("click", () => { void downloadSchool(); });
  radios.forEach((radio) => radio.addEventListener("change", () => {
    kindHint.textContent = "";
    if (selectedKind() === "school" || current?.schoolPeople) void scan();
    else render();
  }));
  again.addEventListener("click", () => { void scan(); });
  exportVisita.addEventListener("click", () => download("visitasc"));
  exportAnalisador.addEventListener("click", () => download("analisador"));
  void scan();
})();
