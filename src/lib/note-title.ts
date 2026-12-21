// Título formatado das Anotações (esposa, anciãos e "Estudo e Anotações").
// `title` continua sendo o texto simples usado na lista, na busca, nas
// exportações e nos back-ups antigos; `titleHtml` guarda só a aparência.

export const TITLE_MAX = 300;
export const TITLE_HTML_MAX = 6000;

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** Texto simples de um HTML de título (sem DOM, para valer também nos testes e no servidor). */
export function titleHtmlToPlain(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Conteúdo inicial do editor de título. O HTML formatado só vale enquanto
 * disser o mesmo texto do título simples; se o título foi trocado por outro
 * caminho (importação, back-up antigo), vale o texto simples.
 */
export function titleEditorContent(title: string, titleHtml: string | undefined): string {
  const plain = title.trim();
  if (titleHtml && titleHtmlToPlain(titleHtml) === plain.replace(/\s+/g, " ")) return titleHtml;
  return plain ? `<p>${escapeHtml(plain)}</p>` : "";
}

/** O que gravar a partir do editor: texto simples limitado e o HTML (vazio quando não há título). */
export function titlePatch(text: string, html: string): { title: string; titleHtml: string } {
  const title = text.replace(/\s+/g, " ").trim().slice(0, TITLE_MAX);
  const keep = title && html.length <= TITLE_HTML_MAX && titleHtmlToPlain(html) === title;
  return { title, titleHtml: keep ? html : "" };
}
