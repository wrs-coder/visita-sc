# Plano — Pioneiro novo no arquivo do Hourglass sem atrapalhar a "Meta anual · 600 h"

## Sua observação procede

Conferi a regra da meta no código. Ela funciona assim:

- A meta só olha os meses de cartões marcados como pioneiro regular.
- O início é o primeiro mês com horas que não seja de auxiliar.
- Se não achar nenhum mês assim no ano, ela assume que a pessoa começou em setembro.

O que acontece hoje com quem virou pioneiro há pouco tempo (situação "Pioneiro regular" no Hourglass):

| Ano | Hoje (versão 53) | Problema |
|---|---|---|
| Ano em que começou | Início calculado certo, porque os meses como publicador ou auxiliar não têm "horas de pioneiro" | Nenhum na meta |
| Anos anteriores | O cartão inteiro fica como pioneiro regular; a meta assume início em setembro e cobra 600 h | Alerta falso de "faltaram horas" no ano anterior, que também aparece no cartão do ano atual |
| Anos anteriores | Os meses contam em "Pioneiros regulares" nos totais | Contagem de pioneiros maior do que a real nos meses antigos |

## O que muda (somente no arquivo do Hourglass)

1. Quem tem a situação de pioneiro e **tem meses marcados** "Regular" ou "Especial": passa a ser pioneiro regular **a partir do ano de serviço do primeiro mês marcado**. Os anos anteriores ficam como publicador (meses "Auxiliar" continuam P.A.).
2. No ano em que começou, nada muda: a meta continua contando a partir do primeiro mês com horas de pioneiro (ex.: começou em janeiro, meta de 400 h).
3. Quem tem a situação de pioneiro e **nenhum mês marcado** no arquivo (congregação que não usa a marca): continua pioneiro em todos os anos, como hoje, porque não há como saber o início.
4. Os cartões dos anos anteriores vão para o grupo de campo da pessoa; como o cartão mais recente é de pioneiro, ela continua aparecendo em Pioneiros regulares.

Sem mudança de tela, portanto sem mockup.

## O que não muda

- A regra da Meta anual · 600 h em si.
- Ex-pioneiro com 3 ou mais meses seguidos, marca solta virando P.A., 0 minuto, publicador sem relatório e totais pelo mês trabalhado.
- PDFs S-21, S-88, Excel, TSWin, Conversor, Visita SC e a versão do app.
- Análises já salvas: a correção vale ao importar o arquivo de novo.

## Detalhes técnicos

- `public/ferramentas/Analisador/analyzer.js`, dentro de `fromCircuitJson`: com `rpStatus`, calcular `firstMarkYear` (ano de serviço do primeiro mês com `mark`); `r.rp = true` só quando `yearOfMonth(k) >= firstMarkYear`, ou em todos os anos quando não houver nenhuma marca. Meses marcados anteriores não existem por definição, então não geram aviso.
- Versão 54 nos seis pontos (`index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js`, `version.json`).
- Testes em `ferramentas-testes/analisador-hourglass-regras.test.ts`:
  - pioneiro com situação que começou em janeiro/2026 após um ano como publicador e auxiliar: cartão 2024/2025 como publicador, 2025/2026 como pioneiro, `pioneerYear` de 2026 com início em janeiro e meta de 400 h, e `pioneerYear` de 2025 sem essa pessoa;
  - situação de pioneiro sem nenhuma marca continua pioneiro em todos os anos.
- Atualizar `instructions-ferramentas.md`, `AGENTS.md` do Analisador, `roadmap.md` e a memória das regras do Hourglass.
- Conferência: `bunx vitest run ferramentas-testes` e nova importação dos dois arquivos enviados numa cópia local.
