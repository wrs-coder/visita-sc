# Plano — Leitura correta do arquivo do Hourglass no Analisador

## O que foi confirmado no arquivo enviado

Arquivo com 22 pessoas e 248 relatórios (set/2025 a dez/2026).

1. Auxiliar virando regular: 3 publicadores comuns têm 1 mês solto marcado "Regular" (15 a 30 h). Hoje um único mês assim leva a pessoa para Pioneiros regulares no ano inteiro.
2. Irregular não identificado: o Hourglass grava 1 minuto quando pregou e 0 quando não pregou. Hoje qualquer relatório conta como "pregou". Há 3 relatórios com 0 (2 pessoas).
3. Pessoas de fora: 1 publicadora batizada e 1 não batizada não têm nenhum relatório e são ignoradas. As outras 3 sem relatório não são publicadores e ficam fora corretamente.
4. Totais mensais: o arquivo soma pelo mês em que o relatório foi lançado (76 de 248 foram lançados em outro mês). Ex.: abril/2026 vem com 42 publicadores e novembro/2025 com 0, quando 8 relataram. O Analisador guarda esses números como se fossem o S-21 de totais.

## O que muda (somente no arquivo do Hourglass)

1. Pioneiro regular só pela situação da pessoa (regra só do Hourglass)
   - A forma mais segura é o campo "situação" do cadastro da pessoa no Hourglass: Pioneiro regular, Pioneiro especial ou Missionário em campo. No arquivo enviado, 8 pessoas têm essa situação e todas as outras marcas "Regular" são de publicadores comuns.
   - A marca "Regular" no relatório do mês deixa de decidir qualquer coisa. Em quem não tem situação de pioneiro, o mês marcado "Regular" ou "Auxiliar" conta como P.A. com as horas, e a pessoa continua no grupo dele.
   - Limite conhecido: quem foi pioneiro regular e deixou de ser antes da exportação aparece no Hourglass como publicador; os meses antigos dele entram como P.A. e o aviso da importação lista o nome para conferir.
2. Relatório com 0 minuto e sem estudos passa a contar como mês sem pregar. Meses antes da primeira participação continuam sem contar como irregular (regra que já existe).
3. Publicador batizado ou não batizado sem nenhum relatório entra com cartão em branco no período do arquivo; a regra dos 6 meses que já existe o mostra como inativo. Quem não é publicador continua de fora.
4. Totais mensais passam a ser calculados pelos próprios relatórios, pelo mês de serviço, já com as correções acima. O bloco de totais do arquivo só é usado se o arquivo não tiver relatórios individuais.

## Aviso na tela (já existe, só ganha linhas)

```text
+----------------------------------+
| Pendências                    ⌃  |
| ⚠ Avisos da importação           |
|  • 3 pessoas: mês marcado        |
|    "Regular" contado como P.A.   |
|    Confira no Hourglass:         |
|    Fulana — mar/2026             |
|  • 2 publicadores sem relatório  |
|    entraram como inativos        |
|                       [Limpar]   |
+----------------------------------+
```

Nenhuma tela nova; nenhum botão muda de lugar.

## O que não muda

- Leitores de PDF S-21, S-88, Excel e TSWin.
- Análises já salvas: nada é recalculado sozinho; a correção vale ao importar o arquivo de novo.
- Exportações, envio para a Pauta, Conversor, Visita SC e versão do app.

## Detalhes técnicos

- `public/ferramentas/Analisador/analyzer.js`: em `fromCircuitJson`, `any` passa a ser `minutes > 0 || studies > 0`; o cartão só é de pioneiro regular quando `status` é Regular Pioneer, Special Pioneer ou FieldMissionary; mês "Regular" de quem não tem essa situação vira `aux`. A regra fica dentro de `fromCircuitJson` (uma função própria do Hourglass), sem alterar `cardsFrom` para o TSWin; cartões em branco para publicadores sem relatórios; `circuitTotals` calculado a partir de `reports` (ano/mês de serviço), com o `monthlyTotals` como reserva; retorno ganha `issues`.
- `import.js`: repassa `issues` para os avisos de importação existentes (`noteIssues`).
- Versão 53 nos seis pontos (`index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js`, `version.json`).
- Testes novos em `ferramentas-testes/` (dados fictícios no formato do arquivo): mês "Regular" de publicador comum vira P.A. e a pessoa fica no grupo, mesmo com vários meses; situação de pioneiro continua regular; TSWin com o mesmo dado continua como antes; 0 minuto vira irregular; sem relatório vira inativo; totais por mês de serviço; arquivo exportado pelo próprio Analisador continua voltando igual.
- Conferência: `bunx vitest run ferramentas-testes` e importação do arquivo enviado numa cópia local, sem gravá-lo no projeto.
