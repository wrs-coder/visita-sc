# Pacote único do Analisador e novos pioneiros no período

## O que muda

### 1. Extensão JW Hub (versão 1.5.0) — 1 arquivo só para o Analisador
Como o JW Hub mostra um filtro por vez (e a Petição A-2 só aparece quando o filtro A-2 está ligado), a extensão passa a montar um **Pacote do Analisador** temporário enquanto você troca os filtros:

- Você filtra **Anciãos** no JW Hub, abre a extensão e toca em **Adicionar ao pacote**.
- Repete para **Servos ministeriais**, **Pioneiros regulares** e **Petição A-2** (pode montar com 2, 3 ou as 4 listas).
- No final, toca uma única vez em **Baixar pacote para o Analisador** e recebe **1 único arquivo** (`analisador-jwhub-pacote.json`).
- O pacote fica só na memória do navegador durante o uso: apaga sozinho ao fechar o navegador ou ao tocar em **Limpar pacote**.
- Os botões antigos (**Arquivo para o Visita SC**, arquivo individual do Analisador e **Excel da Escola de Pioneiros**) continuam funcionando normalmente.
- O arquivo baixado no site passa a vir como `VisitaSC_JwHub-v1.5.0.zip` (continuando fora do aplicativo Android).

### 2. Data de "Início como pioneiro regular" na lista de pioneiros
- Quando a lista lida for **Pioneiros regulares** (no pacote único ou no arquivo avulso), a extensão também lê a data de **Início como pioneiro regular** de cada cartão do JW Hub.
- O arquivo do Analisador continua levando **somente** nome, congregação, designações e (para pioneiros) a data de início — **sem telefone, sem e-mail e sem idade**.

### 3. Analisador (versão 60) — importar o pacote e contar novos pioneiros no período
- **Importação em um passo:** ao importar o arquivo do pacote no Analisador, você escolhe a congregação **uma só vez**, confere o resumo das 4 listas na mesma janela e toca em **Confirmar** (os arquivos individuais antigos continuam sendo aceitos).
- **Novos pioneiros regulares no período selecionado:**
  - Com base nas datas de início vindas da lista de Pioneiros regulares do JW Hub, o Analisador conta quantos pioneiros começaram dentro do **período selecionado** no topo (`De` até `Até`).
  - **Na aba Pioneiros regulares:** aparece um cartão clicável **Novos no período** com a quantidade; ao tocar, abre a lista com cada pioneiro e a data de início (ex.: `Início em 01/09/2026`), abrindo o cartão S-21 ao tocar no nome.
  - **Na aba Geral:** o cartão **Pioneiros regulares** também mostra na legenda quantos iniciaram no período (ex.: `2 Anciãos · 3 novos no período`).
  - **Ao mudar o período:** a quantidade e a lista se atualizam automaticamente.
  - **Na Pauta (.visitasc):** o cartão **Novos no período** e a legenda no Geral acompanham automaticamente o resumo exportado.
  - **Segurança dos dados:** nenhum cartão S-21 é criado e nenhum relatório ou hora muda. Se algum pioneiro da lista não tiver cartão S-21 na análise, ele aparece identificado como `Sem cartão S-21`.

## Prévia visual

### Janela da extensão JW Hub
```text
+--------------------------------------+
| SC  Visita SC · Listas do JW Hub     |
--------------------------------------+
| Lista completa                       |
| Carregados: 48 de 48                 |
| 48 pessoa(s) · 12 congregação(ões)   |
| Filtros ativos (1): Pioneiro regular |
--------------------------------------+
| Esta lista é de:                     |
| ( ) Anciãos                          |
| ( ) Servos ministeriais              |
| (•) Pioneiros regulares              |
| ( ) Petição A-2                      |
| ( ) Escola de Pioneiros              |
--------------------------------------+
| PACOTE DO ANALISADOR (3 de 4)        |
| ✓ Anciãos (60)   ✓ Servos (45)       |
| ✓ Pioneiros (48) ○ Petição A-2       |
| [ + Adicionar esta lista ao pacote ] |
| [ Baixar pacote (3 listas) .json   ] |
| [ Limpar pacote ]                    |
--------------------------------------+
| [ Arquivo avulso para o Analisador ] |
| [ Conferir novamente ]               |
--------------------------------------+
```

### Analisador — Resumo de Pioneiros regulares (celular)
```text
+--------------------------------------+
| Resumo — Pioneiros regulares         |
--------------------------------------+
| +----------------+ +---------------+ |
| | 4  Anciãos PR  | | 3  Servos PR  | |
| +----------------+ +---------------+ |
| +----------------------------------+ |
| | 18  Dirigem estudos              | |
| +----------------------------------+ |
| +----------------------------------+ |
| | 3   Novos no período             | |
| |     início entre set/26 e fev/27 | |
| +----------------------------------+ |
| +----------------------------------+ |
| | 2   Abaixo da média              | |
| +----------------------------------+ |
--------------------------------------+
```

## Detalhes técnicos

- **Extensão (`extension/visita-sc-jwhub/`):**
  - `manifest.json`: sobe para `1.5.0` e inclui permissão `"storage"` para usar `chrome.storage.session` (memória temporária da sessão do navegador, sem gravar em disco).
  - `reader-core.js`: extrai e normaliza `pioneerStart` (`AAAA-MM-DD`, aceitando dd/mm/aaaa, ISO e meses por extenso em pt/en/es; ignora "Nenhum(a)") quando a lista é `rp` (sem incluir telefone, e-mail ou idade); adiciona `BUNDLE_FORMAT = "visita-sc-jwhub-bundle"` (`version: 1`) e `buildBundle(items, createdAt)` reunindo até 4 listas (`elder`, `ms`, `rp`, `a2`).
  - `popup.html`, `popup.css`, `popup.js`: bloco **Pacote do Analisador** com status das 4 listas, ações de adicionar/substituir, baixar pacote único e limpar; reempacota `public/extensoes/visita-sc-jwhub.zip`.
- **Analisador (`public/ferramentas/Analisador/`):**
  - `jwhub-list.js`: reconhece tanto lista individual (`visita-sc-jwhub-list` v1/v2) quanto pacote (`visita-sc-jwhub-bundle` v1), preservando `pioneerStart` opcional em cada pessoa de `rp` e desdobrando o pacote na mesma tela **Listas do JW Hub**.
  - `import.js`: passa listas individuais ou todas as listas do pacote direto para `host.jwhubStage(...)`.
  - `analyzer.js`: `jwhubClean` preserva `pioneerStart` (`YYYY-MM-DD`) na lista `rp`; nova função pura `newRpInPeriod(cards, jwhub, opts)` retorna contagem e lista de pioneiros cuja data de início cai entre `opts.from + "-01"` e `opts.to + "-31"`, ligando aos cartões existentes via `a2Link` (sem criar cartões).
  - `app.js`: exibe o cartão `newRp` ("Novos no período") em `summaryModel("rp")` quando há lista `rp` do JW Hub com datas, acrescenta a contagem à legenda de `rpAll` no Geral e garante o clique abrindo a lista com links para o S-21; `pauta-export.js` herda automaticamente via `summaryEntries`.
  - Atualiza `BUILD` de `59` para `60` em `index.html`, `sw.js`, `analyzer.js` e `app.js`, mantendo alinhamento de cache offline.
- **Testes:**
  - `src/lib/jwhub-extension.test.ts` e `src/lib/jwhub-pioneer-school.test.ts`: leitura de `pioneerStart` em `rp`, geração e validação do pacote com 4 listas, ausência de contatos no arquivo do Analisador, integridade do ZIP 1.5.0.
  - `ferramentas-testes/analisador-jwhub-conferencia.test.ts` e `ferramentas-testes/analisador-offline.test.ts`: importação de pacote único, cálculo de novos pioneiros dentro/fora do período selecionado, pioneiro sem cartão S-21, backup/restauração e alinhamento da versão 60.