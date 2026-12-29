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
  const exportVisita = document.getElementById("exportVisita");
  const exportAnalisador = document.getElementById("exportAnalisador");
  const radios = Array.from(document.querySelectorAll('input[name="kind"]'));
  const KIND_FILE = { elder: "anciaos", ms: "servos", rp: "pioneiros", a2: "peticao-a2" };
  let current = null;
  let busy = false;
  let failure = "";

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
        noUser: `${result.missingUser} pessoa(s) sem usuário do JW Hub: o arquivo do Visita SC não pode ser gerado. O do Analisador pode.`,
        conflicts: "O mesmo usuário aparece em congregações diferentes: o arquivo do Visita SC não pode ser gerado.",
        limit: "Uma congregação passa de 60 anciãos, o limite do Visita SC. Nada foi truncado.",
      };
      return elders[result.eldersReason] || "Confira a lista antes de continuar.";
    }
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
    again.disabled = busy;
    again.textContent = busy ? "Conferindo…" : "Conferir novamente";
    exportAnalisador.disabled = busy || !ready || !kind;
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
      const injected = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["reader-core.js", "reader.js"],
      });
      current = injected[0]?.result ?? null;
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
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message.textContent = target === "visitasc"
        ? "Arquivo criado. Agora abra Congregações no Visita SC, toque em Importar arquivo e confira antes de salvar."
        : "Arquivo criado. Agora abra o Analisador, importe este arquivo e veja a Conferência com o JW Hub.";
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao gerar arquivo:", error);
      message.textContent = "Não foi possível gerar o arquivo. Confira a lista e tente novamente.";
    }
  }

  radios.forEach((radio) => radio.addEventListener("change", () => { kindHint.textContent = ""; render(); }));
  again.addEventListener("click", () => { void scan(); });
  exportVisita.addEventListener("click", () => download("visitasc"));
  exportAnalisador.addEventListener("click", () => download("analisador"));
  void scan();
})();
