# Analisador — Passo 2: separar Progresso, Importação e Documentos

## Objetivo
Tirar do arquivo principal do Analisador as partes de **Progresso**, **Importação** e **Documentos (S-1, S-88 e Totais)**, para que os próximos ajustes nessas áreas leiam menos código e gastem menos créditos. Nada muda nas telas, nos números, nos back-ups nem no Visita SC.

## O que você vai ver
Nenhuma mudança de tela (por isso não há mockup). A única diferença visível é o número em **🛠 Ferramentas**, que passa de **47** para **48** e depois **49**.

## Situação atual (conferida no código)
```text
Arquivo principal hoje: 2.126 linhas
  Importação (leitura + conferência + pastas)  ~340 linhas
  Progresso (comparar visitas)                 ~250 linhas
  Documentos (S-88/Totais/S-1 + pasta base)    ~145 linhas
Já separados no passo 1: PDFs, arquivo da Pauta, envio sem fio
Testes das ferramentas: 284 (35 arquivos)
```
Depois dos dois pacotes o arquivo principal fica com cerca de **1.400 linhas**.

## Pacote A — Progresso e Documentos (menor risco)
1. Criar a parte **Progresso**: cálculo das visitas comparadas, períodos sugeridos, janela do Progresso e inclusão de back-ups anteriores.
2. Criar a parte **Documentos**: tela da pasta "S-21 Totais, S-1 e S-88" (ver, digitar, corrigir) e a conferência entre S-21 de totais, S-1 e S-88 do Geral.
3. Manter no arquivo principal tudo o que **grava** na análise (salvar a pasta base, guardar visitas do Progresso), como já foi feito no passo 1.
4. Atualizar a lista do modo sem internet e a versão para **48**.
5. Testes novos:
   - Progresso devolve os mesmos números antes e depois da separação (mesmo back-up de exemplo).
   - Pasta base: salvar não transforma campos vazios em zero e não cria pessoas nem grupos.
   - Lista do modo sem internet e versão incluem os dois arquivos novos.
6. Conferência no celular simulado (393×687), sem imagens: abrir Progresso, adicionar uma visita anterior, abrir e salvar a pasta base, gerar PDF e arquivo da Pauta.
7. Commit próprio "ferramentas: ...".

## Pacote B — Importação (mais sensível)
1. Criar a parte **Importação**: leitura dos PDFs/Excel, área temporária de conferência (novo / atualizado / igual / não lido), perguntas de observações dos Totais e importação de pastas.
2. Manter no arquivo principal o passo que **aplica** os cartões na análise e a cópia de recuperação feita antes — a importação separada só prepara e mostra; quem altera a análise continua num lugar só.
3. Atualizar a lista do modo sem internet e a versão para **49**.
4. Testes novos:
   - Cancelar a conferência deixa a análise idêntica.
   - Mesmo lote importado duas vezes não duplica cartões nem meses.
   - Cartão de pioneiro especial continua indo para pioneiros regulares e fora dos totais.
   - Lista do modo sem internet e versão incluem o arquivo novo.
5. Conferência no celular simulado: importar PDF S-21, Excel, S-88, S-1 e uma pasta; confirmar e cancelar; reabrir a página e ver a análise guardada.
6. Commit próprio "ferramentas: ...".

## O que não será tocado
- Visita SC (pasta do app), versão do app, Ajuda e Novidades.
- Conversor S-21 e os leitores compartilhados.
- Regras de cálculo, classificações, formato do back-up e do arquivo da Pauta.
- Aparência (a revisão visual iOS/One UI fica para depois, com mockups).

## O que não consigo testar daqui
- Atualização de um Analisador já instalado no seu celular, sem internet (precisa do seu aparelho).
- Seleção de pasta real pelo seletor do Android/iPhone.

## Ideia opcional (pequena, mesma área)
Hoje uma análise só com documentos (S-1/S-88/Totais, sem cartões) pode ser substituída sem o aviso e sem a cópia de recuperação que as análises com cartões recebem. Posso alinhar isso no Pacote B, já que é o mesmo trecho. Só faço se você pedir.

## Detalhes técnicos
- Novos arquivos em `public/ferramentas/Analisador/`: `progress.js`, `docs.js` (Pacote A) e `import.js` (Pacote B), no mesmo padrão de fábrica do passo 1: recebem `host` de `app.js` e leem `state`, `view` e `INFO` por getters vivos.
- Funções previstas: Progresso — `cleanProgress`, `cleanAuto`, `overlaps`, `autoPeriods`, `progressVisits`, `progressHtml`, `openProgress`, `refreshProgress`, `addProgressFiles`, `setAuto`, `pFmt`, `pDiff`, `pPct`, `stepTrend` (as quatro últimas voltam ao `host` porque PDF e Pauta as usam). Documentos — `docData`, `docMonths`, `docCell`, `docInfo`, `docsHtml`, `docYears`, `openDoc`, `renderDoc`, `renderExtras`, `checkNow`, `checkSources`, `checkMark`. Importação — `readPdf`, `fixDates`, `newStage`, `stageFiles`, `reviewImport`, `renderStaged`, `specialPreview`, `obsAsk`, `previewImport`, `renderImport`, `runImport`, `readEntry`, `offerLinks`.
- Ficam em `app.js`: `applyImport`, `replaceCard`, `placeCard`, `placeSpecial`, `saveDoc`, `protect`, `loadData`, autosave e recuperação; `openPerson`/`stepPerson` (hoje dentro do bloco do Progresso) também ficam, pois pertencem ao cartão.
- `index.html` (ordem dos `<script>`), `sw.js` (lista de precache), `version.json`, `style.css` (`--an-build`), `analyzer.js` e o guard inline sobem juntos de build; `analisador-versao-planilha-compacta.test.ts` e `analisador-partes-separadas.test.ts` ganham os novos arquivos.
- `AGENTS.md` do Analisador: uma regra por parte nova.
- Validação: `bunx vitest run ferramentas-testes` e `isolamento.test.ts` em cada pacote.
