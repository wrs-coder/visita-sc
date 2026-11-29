# Analisador — Potenciais designações, S-88 e S-21 de totais

Tudo fica só em `public/ferramentas/Analisador/` (regras do instructions-ferramentas.md). O app Visita SC não é tocado nas partes 1 a 3.

## O que os arquivos enviados contêm (conferido)

- **S-21 de totais** (Publicadores, P. Auxiliar, P. Regular, 2025-2026 e 2026-2027): mesmo formulário do S-21 comum, preenchido por mês com: quantos relataram (ex.: "18 PIONEIROS AUXILIAR" nas Observações), estudos bíblicos e horas (só pioneiros). O nome no cartão diz qual é o total.
- **S-88**: quatro quadros, dois anos por arquivo, cada mês com número de reuniões, assistência total e média por semana, separados em fim de semana e meio de semana.

## 1. Card "Potenciais designações" em cada grupo

Substitui o atual "Possíveis pioneiros regulares", que passa a ser a primeira pílula do card novo. Os botões atuais (Marcar como PR / Tem potencial / Ignorar) continuam iguais.

```text
┌──────────────────────────────┐
│ GRUPO 3                      │
│ ┌──────────────────────────┐ │
│ │ ✦ Potenciais designações │ │
│ │ (Pion. 2)(Servos 3)(Anc 1)│ │
│ │──────────────────────────│ │
│ │ Filtros  ⚙ (2 ativos)  ▸ │ │
│ │──────────────────────────│ │
│ │ Ana Souza              › │ │
│ │ 3 meses entre 35-50 h    │ │
│ │ [Marcar PR][Potencial]   │ │
│ │ Ignorar                  │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Ao tocar em "Filtros" abre uma folha no estilo iOS:

```text
┌──────────────────────────────┐
│ Filtros · Servos ministeriais│
│ Regras fixas (sempre)        │
│  ✓ Batizado  ✓ 18+ anos      │
│  ✓ Masculino ✓ Não é SM/Anc. │
│ Regras adicionais            │
│  Idade      [ 20 ] a [ 60 ]  │
│  Serviu P.A. ( 6m )( 12m )(—)│
│  Dirige estudos   [  ◯ ]     │
│  Outro: [texto livre     ]   │
│ [ Limpar ]       [ Aplicar ] │
└──────────────────────────────┘
```

Regras:
- **Pioneiro regular** — fixas: as atuais (35 h a 50 h, não é PR, não é inativo). Adicionais: idade mín/máx, tempo de batismo mín/máx (anos), serviu como P.A. no período, dirige estudos.
- **Servo ministerial** — fixas: batizado, 18 anos ou mais, masculino, não é ancião nem SM. Adicionais: idade mín/máx, serviu P.A. nos últimos 6 ou 12 meses, dirige estudos (usa a mesma regra de estudos já escolhida no app).
- **Ancião** — fixas: é SM, masculino, não é ancião. Adicionais: idade mín/máx, serviu P.A. nos últimos 12 meses, dirige estudos.
- **Outro**: anotação livre do SC que aparece ao lado da pessoa (não filtra automaticamente).
- Pessoa sem data de nascimento/batismo: não é excluída por idade; aparece com "sem data" para o SC conferir (evita informação falsa).
- Filtros guardados no aparelho, valem para todos os grupos.

## 2. Leitura do S-88 (assistência)

Importado como os outros cartões (arrastar/selecionar). Novo cartão no Resumo geral:

```text
┌──────────────────────────────┐
│ Assistência (S-88)         ▾ │
│ Período: mai–out 2026        │
│            Fim sem. Meio sem.│
│ Média          205      198  │
│ Publicadores   131  (relat.) │
│ Estudantes     189  (estudos)│
│──────────────────────────────│
│ Mês   F.sem  M.sem Pub  Est. │
│ set    210    195  117  131  │
│ out    182    191  129  116  │
└──────────────────────────────┘
```
- Média do semestre = média das médias semanais dos meses do mesmo período dos S-21.
- Comparativo mensal: assistência x total de publicadores que relataram x total de estudos bíblicos relatados.
- Mês sem dado aparece "—" e não entra na média.

## 3. S-21 de totais e conferência

Os três cartões de totais são reconhecidos pelo nome (Publicadores / Pioneiros Auxiliares / Pioneiros Regulares) e **não** viram pessoas. Novo cartão "Conferência dos totais":

```text
┌──────────────────────────────┐
│ Conferência dos totais     ▾ │
│ out 2026   Cartão  Soma   Δ  │
│ Pub. relat.  101    99   ⚠-2 │
│ P.A. relat.   10    10   ✓   │
│ P.A. horas   305   305   ✓   │
│ P.R. horas  1320  1298  ⚠-22 │
│ Estudos     ...              │
└──────────────────────────────┘
```
- Compara, mês a mês do período, o total do cartão com a soma dos cartões individuais importados. Diferença em destaque; igual = ✓.
- Entra no PDF geral (pode ocultar, como o card de anciãos sem estudos).

## 4. Ideia: levar dados ao Visita SC (resposta e sugestão)

A ideia é boa e evita o PDF anexo. Minha sugestão:
- **Arquivo, não QR Code.** Um semestre com grupos, listas e totais passa do limite prático de um QR (cerca de 2 mil caracteres). Um arquivo pequeno `.visitasc` enviado por WhatsApp, Bluetooth ou "Compartilhar" é mais confiável.
- No Visita SC, na visita da congregação, um card "Informações da congregação" com "Importar arquivo"; o SC marca o que quer (ex.: totais, irregulares, potenciais SM) e isso vira texto na Pauta.
- Isso mexe no app da Play Store, então faço como **etapa separada**, depois das partes 1–3, com plano e mockups próprios.

## Detalhes técnicos

- `analyzer.js`: `designationCandidates(cards, info, filters, decisions)` (mantém `prCandidates` como base do PR); `parseS88(fields)` lendo `N-Meeting_M`, `N-Attendance_M`, `N-Average_M`, `Service Year_N` (quadros 1/2 e 3/4 — confirmar qual lado é fim de semana na imagem do formulário antes de fixar); `isTotalsCard(p)` pelo nome "PUBLICADORES/PIONEIROS AUXILIAR/REGULAR", lendo quantidade do campo de observações (`905_*`).
- `app.js`: card com pílulas, folha de filtros, cartões Assistência e Conferência; estado salvo no IndexedDB já usado.
- Totais e S-88 excluídos de grupos, contagens e inativos.
- `sw.js` cache v10 e `?v=10` no index.
- Testes novos com os PDFs enviados como base dos valores esperados (ex.: P.A. set/2025 = 18 relataram, 423 h, 34 estudos; S-88 2026-2027 set fim de semana média 210).
