# Analisador — relatórios atrasados, irregulares e meta dos pioneiros (versão 57)

Um único pacote, só no Analisador (`public/ferramentas/Analisador/`). O Visita SC, o Conversor e os outros formatos de arquivo não mudam de regra.

## 1. Relatórios atrasados (prazo até o dia 20)

Regra nova, pela data do aparelho, só para o mês anterior (exemplo: em dezembro, o mês de novembro):

| Dia do mês | Quem não tem relatório do mês anterior |
|---|---|
| 1 a 5 | Não conta como atrasado nem como irregular (ainda é cedo) |
| 6 a 20 | Conta como **relatório atrasado**, não como irregular |
| 21 em diante | Conta como **irregular**, como hoje |

- Enquanto o mês está no prazo (dias 1 a 20), esse mês em branco também não conta para: Inativos (6 meses seguidos), "em risco de inatividade", "abaixo de 50 h" e a meta de 600 h dos pioneiros.
- A partir do dia 21 tudo passa a valer sozinho, sem precisar importar de novo.
- **Totais já enviados encerram o prazo:** se o S-21 de totais ou o S-1 carregados na pasta de documentos já trazem os números desse mês, o mês conta como fechado em qualquer dia (inclusive de 1 a 5). Quem está sem relatório vira **irregular**, não atrasado, porque os dados já foram para Betel.
- Quando o arquivo diz claramente "não pregou" (Hourglass com 0 minuto), a pessoa continua irregular, porque ela já respondeu.
- Os meses anteriores seguem as regras de hoje.

Não há cartão novo. A informação fica dentro do cartão **Irregulares**, do mesmo jeito que "Dirigem estudos" mostra os anciãos e servos sem estudos:

```text
┌──────────────────────────────────────────────────────────┐
│ Resumo — Geral                     Período: jun – nov    │
│ ┌──────────────────────────┐                             │
│ │ Irregulares           4  │  ← cartão duplo, como hoje  │
│ │ 10 relatórios atrasados  │  ← linha nova               │
│ ├──────────────────────────┤                             │
│ │ Inativos              3  │                             │
│ └──────────────────────────┘                             │
└──────────────────────────────────────────────────────────┘
```

O cartão continua sendo o cartão duplo **Irregulares + Inativos**, no mesmo lugar e tamanho; a metade Inativos não muda. Só a metade Irregulares ganha a linha dos atrasados.

Ao abrir o cartão, aparecem os irregulares e uma pílula para ver os atrasados:

```text
┌───────────────────────────┐
│ Irregulares             × │
│ (Irregulares 4)(Atrasados 10)
│ ───────────────────────── │
│ Novembro · prazo até 20/12│
│ Ana Souza            ›    │
│ Bruno Lima           ›    │
│ ...                       │
└───────────────────────────┘

 S-21 · mês de novembro
 │ Nov │  —  │ ⏳ atrasado │
```

- O número grande do cartão continua sendo só os irregulares; a linha "10 relatórios atrasados" e a pílula só aparecem quando existe alguém atrasado (dias 6 a 20).
- Com 1 pessoa, o texto fica "1 relatório atrasado".
- Cada nome da lista abre o S-21, como nas outras listas.
- Nos Totais mensais, o mês no prazo não soma essas pessoas em Irregulares, e uma nota abaixo da tabela avisa: "Novembro: 10 relatórios atrasados (prazo até 20/12)".
- O subtítulo e a lista de atrasados vão iguais para a tela, o PDF e o arquivo da Pauta.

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

- Testes novos: mês no prazo com totais do S-21 de totais ou com S-1 do mês (irregular nos dias 3, 15 e 20, sem atrasados); dia 3 (nem atrasado nem irregular), dia 6 e dia 15 (atrasado, não irregular, não inativo), dia 20 (ainda atrasado), dia 21 (irregular); Hourglass com 0 minuto dentro do prazo continua irregular; cartão e Totais mensais com o mesmo número de irregulares; meta de 600 h com setembro em branco, com início real em outubro e com pioneiro vindo do ano anterior.
- Rodar todos os testes das ferramentas e reler os dois arquivos do Hourglass enviados para comparar antes e depois.
- Conferir na tela (computador e celular) o cartão Irregulares com o subtítulo, a pílula Atrasados, o S-21 e os Totais mensais.
- Conferir o PDF e o arquivo da Pauta abrindo no Visita SC (Importar do Analisador), incluindo um arquivo antigo, para garantir que o subtítulo e a lista de atrasados chegam e nada é cortado.
- Confirmar que a Conferência dos totais (S-1 e totais em Excel) não mostra diferenças novas.

## Detalhes técnicos

- `analyzer.js`: função `pendingMonth()` (mês de `closedMonth()` quando o dia de `TODAY` ≤ 20), `overdue(h, k)` (mês em prazo sem dado no cartão) e a lista `overdue` preenchida só nos dias 6 a 20. Usadas em `analyze` (lista nova `overdue`, fora de `irregular`, `rpLow` e do critério de estudos), `monthlyTotals` (campo `overdue` por mês; `irregular` do Geral com pioneiros), `inactiveMap` (mês em prazo fora da sequência) e `pioneerYear` (`prStart` novo; mês em prazo fora de `elapsed`).
- `app.js` informa ao `analyzer.js` os meses já fechados pelos documentos (meses presentes em `state.totals` ou `state.s1`); `pendingMonth()` devolve vazio quando o mês está nessa lista. Primeiro passo: confirmar o formato desses dois dados e que mês só com assistência (S-88) não fecha o prazo.
- `fromCircuitJson` não muda; o relatório de 0 minuto precisa continuar distinguível de mês em branco (primeiro passo: confirmar como ele chega ao cartão).
- Nenhum item novo em `A.TILES`: o cartão `irregular` ganha subtítulo e a pílula de filtro da janela, no mesmo mecanismo de `apptNoStudies` em "Dirigem estudos"; `app.js`, `pdf-export.js` e `pauta-export.js` leem a mesma lista. `analysis-import.ts` só é tocado se o subtítulo ou a lista não passarem pela normalização atual.
- Nada novo é gravado na análise: tudo é recalculado pela data, então backups antigos continuam abrindo.
- Versão 57 nos seis pontos (index.html, app.js, analyzer.js, style.css, sw.js, version.json).
- Atualizar `instructions-ferramentas.md`, `AGENTS.md` do Analisador, `roadmap.md` e a memória com a regra do dia 20.

## Ideias opcionais (não entram sem você pedir)

- Pessoa sem o cartão do ano atual: avisar em Pendências "sem cartão do ano de serviço atual".
- Horas de crédito do Hourglass: somar o crédito na meta dos pioneiros, mostrando separado.
- Cópia guardada: abrir sempre a cópia mais recente, em vez da que tem mais cartões.
