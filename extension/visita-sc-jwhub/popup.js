/* A janela só executa a leitura quando o usuário toca em Conferir novamente. */
(function () {
  "use strict";
  const reader = globalThis.VisitaScJwHubReader;
  const state = document.getElementById("state");
  const counts = document.getElementById("counts");
  const message = document.getElementById("message");
  const details = document.getElementById("details");
  const again = document.getElementById("again");
  const exportButton = document.getElementById("export");
  let current = null;
  let busy = false;

  function textFor(result) {
    if (!result) return "Não foi possível ler esta página. Abra a lista de anciãos no JW Hub.";
    const loadMore = result.loadMoreLabel || "Carregar mais";
    const messages = {
      counter: "Não foi possível confirmar o total da lista. Confira se a página de pessoas do JW Hub está aberta.",
      incomplete: `A lista está incompleta. Use “${loadMore}” no JW Hub até carregar todos e toque em Conferir novamente.`,
      cards: "A quantidade de cartões não confere com o contador. Recarregue a lista e tente novamente.",
      nonElders: "A página contém pessoas que não são anciãos. Aplique o filtro de anciãos antes de gerar o arquivo.",
      records: "Há registros sem nome, usuário ou congregação. Confira a página; nenhum dado será inventado.",
      conflicts: "O mesmo usuário aparece em congregações diferentes. Revise o filtro antes de continuar.",
      limit: "Uma congregação passa de 60 anciãos, o limite atual do Visita SC. Nada foi truncado.",
      ready: "Lista completa. Gere o arquivo e confira tudo no Visita SC antes de salvar.",
    };
    return messages[result.reason] || "Confira a lista antes de continuar.";
  }

  function render(result) {
    current = result;
    const ready = Boolean(result?.canExport);
    state.textContent = ready ? "Lista completa" : "Confira a lista";
    counts.textContent = result ? `Carregados: ${result.loaded} de ${result.totalOnPage}` : "Nenhum dado é enviado agora.";
    message.textContent = textFor(result);
    details.textContent = result ? `${result.total} ancião(ões) · ${result.groups.length} congregação(ões)${result.duplicates ? `\n${result.duplicates} registro(s) repetido(s) ignorado(s)` : ""}` : "";
    exportButton.disabled = !ready || busy;
  }

  function setBusy(value) {
    busy = value;
    again.disabled = value;
    exportButton.disabled = value || !current?.canExport;
    again.textContent = value ? "Conferindo…" : "Conferir novamente";
  }

  async function scan() {
    setBusy(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !(tab.url || "").startsWith("https://hub.jw.org/congregation-persons/")) {
        render(null);
        message.textContent = "Abra a lista de pessoas da congregação no JW Hub e tente novamente.";
        return;
      }
      const injected = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["reader-core.js", "reader.js"],
      });
      render(injected[0]?.result ?? null);
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha na leitura:", error);
      render(null);
      message.textContent = "Não foi possível acessar esta página. Confira se ela está aberta no JW Hub e tente novamente.";
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!current?.canExport) return;
    try {
      const payload = reader.buildExport(current, new Date().toISOString());
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "visita-sc-anciao-jwhub.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      message.textContent = "Arquivo criado. Agora abra Congregações no Visita SC, toque em Importar arquivo e confira antes de salvar.";
    } catch (error) {
      console.error("[Visita SC JW Hub] Falha ao gerar arquivo:", error);
      message.textContent = "Não foi possível gerar o arquivo. Confira a lista e tente novamente.";
    }
  }

  again.addEventListener("click", () => { void scan(); });
  exportButton.addEventListener("click", download);
  render(null);
})();
