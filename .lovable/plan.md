# Analisador: importação do Hourglass travada e proteção contra versão antiga

Nada muda no aplicativo Visita SC nem no pacote Android. Tudo fica em `public/ferramentas/`.

## O que encontrei

Reproduzi a falha com o seu arquivo (34 cartões, assistência e totais), em tela de celular:

1. "Importar arquivo" abre "Conferir antes de importar". Até aqui, tudo certo.
2. Ao tocar em **Importar**, abre "Conferir importação", mas aparece ao fundo a mensagem "Importação cancelada. Nada foi alterado."
3. O botão **Confirmar** fica na tela, porém não faz mais nada.

Causa confirmada: ao trocar de uma janela para a outra, o Analisador fecha a primeira e abre a segunda no mesmo instante. O aviso de "janela fechada" chega atrasado, encontra a segunda janela já aberta e cancela a importação que acabou de ser preparada. A janela continua visível, mas vazia por dentro.

- Acontece com arquivos `.json` (Hourglass / Circuit Manager) e `.xml` (TSWin), porque são lidos na hora.
- Não acontece com PDFs, porque a leitura deles demora um pouco e o aviso chega antes.
- Não é problema de versão antiga: ocorre na versão atual (40).
- Pelo código, a mesma troca de janelas existe logo depois, na pergunta "Vincular cartões de anos diferentes?". Não reproduzi esse segundo caso com o seu arquivo; ele entra na correção e no teste.

Sobre a versão antiga guardada: conferi a página do Analisador e a proteção que combinamos **ainda não existe**. Hoje não há nenhuma conferência de versão; o Analisador confia só na cópia guardada no navegador.

## Parte 1 — Corrigir a importação

1. O aviso de "janela fechada" passa a ser ignorado quando a janela já foi reaberta para a etapa seguinte. Vale para a importação e para a pergunta de vincular cartões.
2. Revisar os outros pontos que fecham e reabrem a janela na mesma hora e aplicar a mesma regra.
3. Rede de segurança: se algum botão de confirmar for tocado sem importação preparada, aparece uma mensagem clara ("Importação não está mais aberta. Importe o arquivo de novo."), em vez de silêncio.
4. Teste automático novo com um arquivo `.json` de exemplo (dados fictícios, não os do seu arquivo): Importar → Confirmar → cartões na análise.

## Parte 2 — Proteção contra versão antiga

```text
┌──────────────────────────────┐
│ Analisador de congregações 🛠│
├──────────────────────────────┤
│ ⟳ Nova versão disponível     │
│              [ Atualizar ]   │   ← faixa fina, só quando há novidade
├──────────────────────────────┤
│  Geral  Grupo 1  Grupo 2  ▾  │
│                              │
│  (análise aberta, intacta)   │
│                              │
└──────────────────────────────┘

Ferramentas 🛠
┌──────────────────────────────┐
│ …                            │
│ Versão 41                    │
│ [ Buscar atualização ]       │
└──────────────────────────────┘
```

1. **Conferência ao abrir.** A página e cada arquivo dela (aparência e funções) carregam o mesmo número de versão. Se a página abrir com algum arquivo de número diferente, o Analisador limpa sozinho a cópia antiga e recarrega, uma única vez, sem pergunta.
2. **Se a limpeza automática não resolver**, aparece uma faixa vermelha fixa: "Esta cópia está desatualizada — Atualizar agora". O botão apaga a cópia guardada do programa e recarrega. Essa faixa fica dentro da própria página, então aparece mesmo que o restante esteja quebrado.
3. **Aviso de nova versão.** Com internet, ao abrir e ao voltar para a aba, o Analisador consulta um arquivo minúsculo com o número da versão publicada (espera no máximo 3 segundos). Se houver versão nova: na tela inicial atualiza sozinho; com análise aberta, mostra a faixa fina do desenho e só atualiza no toque.
4. **Sem internet ou sinal fraco:** nenhuma consulta trava nada. O Analisador abre a cópia guardada e funciona como hoje.
5. **Análises nunca são apagadas.** A limpeza remove só os arquivos do programa. As análises guardadas no aparelho ficam, e o que estiver pendente é gravado antes de recarregar.
6. **Número da versão visível** em Ferramentas, com o botão "Buscar atualização". Assim você pode perguntar ao irmão qual versão ele vê.
7. **Cópia guardada mais rígida.** Cada arquivo passa a ser entregue pelo número exato da versão; cópia de outro número só é usada sem internet. Hoje qualquer cópia antiga do mesmo arquivo serve, e é isso que mistura página nova com funções antigas.
8. **Trava para mim mesmo.** Teste automático que falha se a página, a lista de arquivos guardados e o número da versão não estiverem iguais.

## O que não muda

- Leitura dos arquivos, cálculos, cartões, PDFs, back-up e "Enviar para a Pauta".
- O Conversor S-21: usa alguns arquivos em comum; confiro que ele abre e converte depois da mudança, sem alterar a tela dele.

## Limite honesto

Quem já está com uma cópia antiga só recebe esta proteção depois de carregar a versão nova uma vez. Para esse irmão, hoje, o caminho é fechar todas as abas do Analisador e abrir de novo com internet, ou limpar os dados do site no navegador. A partir da versão 41, isso deixa de ser necessário.

## Como vou conferir

- Seu arquivo: Importar → Confirmar → 34 cartões na análise, assistência e totais lidos.
- Par de cartões para vincular: os botões "Unir selecionados" e "Manter separados" respondem.
- Instalação existente na versão 40 → sobe para 41 sem perder a análise → funciona sem internet.
- Celular (393 px) e computador; Conversor S-21 abrindo e convertendo.

## Detalhes técnicos

- `app.js`: no ouvinte `close` do `#sheet` que chama `finishClosedLink()` e `cancelStaged()`, sair cedo quando `#sheet.open` já é verdadeiro (o evento `close` do `<dialog>` é assíncrono; `runImport` com `g.cards` e `applyImport → offerLinks` reabrem de forma síncrona). `applyImport`/`concludeLink` avisam quando não há trabalho pendente.
- Versão única: `index.html` (número no script inline), `window.ANALISADOR_BUILD` em `app.js`, `--build` em `style.css`, `CACHE`/sufixos em `sw.js` e novo `Analisador/version.json` (buscado com `cache: "no-store"`, fora da lista guardada). Subir tudo para `?v=41`.
- Script inline de guarda: compara os números; em divergência apaga caches `analisador-*`, chama `registration.update()`, recarrega uma vez (marca em `sessionStorage`); persistindo, mostra a faixa e oferece desregistrar o worker.
- `sw.js`: busca por URL exata (`pathname + search`) no cache próprio; rede quando a versão exata não está guardada; `ignoreSearch` só como reserva sem rede. Mantém página "rede primeiro, cópia após 3 s".
- Testes junto aos testes existentes das ferramentas; atualizar `Analisador/AGENTS.md` e a nota de cuidados do projeto.
