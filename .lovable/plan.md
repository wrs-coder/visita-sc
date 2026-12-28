# Analisador — relatório em atraso, irregulares e meta dos pioneiros (versão 57)

Um único pacote, só no Analisador (`public/ferramentas/Analisador/`). O Visita SC, o Conversor e os outros formatos de arquivo não mudam de regra.

## 1. Relatório em atraso (prazo até o dia 20)

Regra nova, pela data do aparelho:

- Até o dia 20 (inclusive), o mês anterior ainda está "dentro do prazo". Exemplo: em 15 de dezembro, novembro está dentro do prazo.
- Quem não tem relatório nesse mês **não entra em Irregulares**. Aparece em um cartão novo: **Relatórios em atraso**.
- Esse mês em branco também não conta para: Inativos (6 meses seguidos), "em risco de inatividade", "abaixo de 50 h" e a meta de 600 h dos pioneiros.
- A partir do dia 21, o mês passa a valer normalmente: quem continuar sem relatório vira irregular sozinho, sem precisar importar de novo.
- Quando o arquivo diz claramente "não pregou" (caso do Hourglass com 0 minuto), a pessoa continua irregular, porque ela já respondeu.
- Os meses anteriores ao mês em prazo seguem as regras de hoje.

Resumo (Geral e grupos), no computador:

```text
┌──────────────────────────────────────────────────────────┐
│ Resumo — Geral                     Período: jun – nov    │
│ ┌───────────────┐ ┌───────────────┐ ┌──────────────────┐ │
│ │ Irregulares   │ │ Inativos      │ │ Relatórios em    │ │
│ │      4        │ │      3        │ │ atraso      6    │ │
│ │               │ │               │ │ nov · até 20/dez │ │
│ └───────────────┘ └───────────────┘ └──────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

Ao tocar no cartão, abre a janela com a lista de nomes (como os outros cartões), e cada nome abre o S-21.

No celular e no cartão S-21:

```text
┌───────────────────────────┐
│ Relatórios em atraso  (6) │
│ Novembro · prazo até 20/12│
│ ───────────────────────── │
│ Ana Souza            ›    │
│ Bruno Lima           ›    │
│ ...                       │
└───────────────────────────┘

 S-21 · mês de novembro
 │ Nov │  —  │ ⏳ em atraso │
```

- O cartão só aparece quando existe alguém em atraso; depois do dia 20 ele some.
- Nos Totais mensais, o mês em prazo não soma essas pessoas em Irregulares, e uma nota abaixo da tabela avisa: "Novembro: 6 relatórios em atraso (prazo até 20/12)".
- O cartão e a nota vão iguais para a tela, o PDF e o arquivo da Pauta.

## 2. Pioneiro que não relatou um mês

Hoje o cartão **Irregulares** do Geral conta esse pioneiro, mas a linha **Irregulares** dos Totais mensais (parte Geral) não conta.

- A linha **Geral → Irregulares** passa a contar também o pioneiro que não relatou, igual ao cartão.
- A linha **Publicadores → Irregulares** continua só com publicadores.
- Pioneiro especial e missionário continuam fora dos totais.

## 3. Meta de 600 h sem horas em setembro

Hoje, se o pioneiro não relata horas em setembro, o Analisador entende que ele começou em outubro e baixa a meta para 550 h.

- Mês em branco ou sem pregar antes da primeira hora passa a contar como mês de pioneiro com 0 h. A meta fica em 600 h e ele aparece em "Não completaram 600 h" quando faltar.
- O início só fica mais tarde quando o próprio cartão mostra que a pessoa ainda era publicadora naquele mês (pregou sem horas, ou foi pioneiro auxiliar).
- Quem já era pioneiro regular no ano anterior começa sempre em setembro.
- No Hourglass continua valendo o primeiro mês marcado como pioneiro.
- A "Consideração especial" não muda.

## 4. Conferência

- Testes novos: dia 15 (em atraso, não irregular, não inativo), dia 20 (ainda em atraso), dia 21 (irregular); Hourglass com 0 minuto dentro do prazo continua irregular; cartão e Totais mensais com o mesmo número de irregulares; meta de 600 h com setembro em branco, com início real em outubro e com pioneiro vindo do ano anterior.
- Rodar todos os testes das ferramentas e reler os dois arquivos do Hourglass enviados para comparar antes e depois.
- Conferir na tela (computador e celular) o cartão novo, a janela da lista, o S-21 e os Totais mensais.
- Conferir o PDF e o arquivo da Pauta abrindo no Visita SC (Importar do Analisador), incluindo um arquivo antigo, para garantir que o cartão novo chega e nada é cortado.
- Confirmar que a Conferência dos totais (S-1 e totais em Excel) não mostra diferenças novas.

## Detalhes técnicos

- `analyzer.js`: função `pendingMonth()` (mês de `closedMonth()` quando o dia de `TODAY` ≤ 20) e `overdue(h, k)` (mês em prazo sem dado no cartão). Usadas em `analyze` (lista nova `overdue`, fora de `irregular`, `rpLow` e do critério de estudos), `monthlyTotals` (campo `overdue` por mês; `irregular` do Geral com pioneiros), `inactiveMap` (mês em prazo fora da sequência) e `pioneerYear` (`prStart` novo; mês em prazo fora de `elapsed`).
- `fromCircuitJson` não muda; o relatório de 0 minuto precisa continuar distinguível de mês em branco (primeiro passo: confirmar como ele chega ao cartão).
- `A.TILES` ganha `overdue`; `summaryModel`/`tilesFor` em `app.js`, `pdf-export.js` e `pauta-export.js` leem a mesma lista. `analysis-import.ts` só é tocado se o cartão novo não passar pela normalização atual.
- Nada novo é gravado na análise: tudo é recalculado pela data, então backups antigos continuam abrindo.
- Versão 57 nos seis pontos (index.html, app.js, analyzer.js, style.css, sw.js, version.json).
- Atualizar `instructions-ferramentas.md`, `AGENTS.md` do Analisador, `roadmap.md` e a memória com a regra do dia 20.

## Ideias opcionais (não entram sem você pedir)

- Pessoa sem o cartão do ano atual: avisar em Pendências "sem cartão do ano de serviço atual".
- Horas de crédito do Hourglass: somar o crédito na meta dos pioneiros, mostrando separado.
- Cópia guardada: abrir sempre a cópia mais recente, em vez da que tem mais cartões.
