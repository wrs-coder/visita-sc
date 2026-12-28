# Plano — Inativos fora do cartão "Irregulares" no resumo Geral

## O que encontrei no arquivo enviado

Li o arquivo numa cópia local (44 pessoas, último mês novembro/2026, período de junho a novembro/2026).

- O Analisador reconheceu corretamente as 3 pessoas como inativas (8 meses seguidos sem pregar), entre elas o Bruno Santos Nascimento. Elas aparecem na aba Inativos e no cartão Inativos.
- O defeito está só no resumo Geral: o cartão Irregulares mostra 7 pessoas, e 3 delas são essas inativas. O correto é 4.
- Nos resumos dos grupos de campo isso não acontece: lá as inativas já ficam de fora dos Irregulares.
- Os "Totais mensais" do Geral têm o mesmo defeito: a linha Irregulares soma as inativas todo mês (por exemplo, novembro mostra 5 e o correto é 2).
- O Progresso já calcula sem as inativas, então hoje ele não bate com o resumo Geral.

A causa não é do arquivo do Hourglass. É uma regra antiga do resumo Geral, que vale também para cartões importados em PDF: o Geral olha todas as pessoas e não tirava as inativas da lista de irregulares.

## O que muda

```text
+----------------------------------+
| Resumo — Geral                   |
|  ...                             |
| +--------------+---------------+ |
| | 4 ›          | 3 ›           | |
| | Irregulares  | Inativos      | |
| +--------------+---------------+ |
|  (antes: 7 Irregulares, com as   |
|   3 inativas repetidas)          |
+----------------------------------+
```

1. Cartão Irregulares do resumo Geral: quem está inativo não entra mais. Fica só em Inativos.
2. Totais mensais do Geral (tela, PDF e arquivo da Pauta): a linha Irregulares deixa de contar os inativos.
3. Quem tem a marcação manual "Não está inativo" continua contando como irregular, como hoje.
4. Vale para qualquer origem dos cartões (Hourglass, PDF S-21, Excel, TSWin), porque a regra do inativo é uma só.

Nenhum botão ou tela muda de lugar; só os números dessas duas contagens.

## O que não muda

- A regra dos 6 meses para inativo e a de perigo de ficar inativo (4 ou 5 meses).
- Os outros cartões do resumo Geral (Batizados, Não batizados, Anciãos, Servos etc.) continuam contando os inativos como hoje.
- Resumos dos grupos, aba Inativos, Progresso, Meta anual · 600 h, Conferência dos totais e as regras do Hourglass.
- Conversor, Visita SC e a versão do app.

## Ideia opcional (não incluída)

Hoje o resumo Geral conta os inativos em "Publicadores batizados" (43 neste arquivo), enquanto os grupos e o Progresso não contam. Se quiser, posso deixar o Geral igual aos grupos também nesse cartão. Diga ao aprovar.

## Detalhes técnicos

- `public/ferramentas/Analisador/analyzer.js`:
  - `analyze`: não colocar em `irregular` a pessoa com `h.area === "in"` (a tela já entrega os cartões com a área "in" para os inativos).
  - `monthlyTotals`: não somar `pubIrregular`/`irregular` (nem os distintos) para `h.area === "in"`.
- Versão 55 nos seis pontos (`index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js`, `version.json`).
- Testes em `ferramentas-testes/analisador-inativos-regra.test.ts`: pessoa inativa (6+ meses) fica fora de Irregulares no Geral e da linha Irregulares dos Totais mensais; pessoa com 2 meses sem pregar continua irregular; "Não está inativo" volta a contar como irregular.
- Conferência: `bunx vitest run ferramentas-testes`; nova leitura do arquivo enviado numa cópia local (esperado: 4 irregulares e 3 inativos no Geral); tela no computador e no celular simulado com arquivo fictício.
- Atualizar `instructions-ferramentas.md`, `AGENTS.md` do Analisador e `roadmap.md`.
