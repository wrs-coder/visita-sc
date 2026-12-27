# Pauta: encerrar o tempo total, tópico "Esboço da reunião" e lembretes do casal

## Minha opinião sobre a ideia do "Esboço da reunião"

É uma boa solução e é segura. Ela resolve o problema sem "mentir" no horário: a pauta continua começando às 19h para os anciãos, o esboço aparece como a primeira parte da reunião e o relógio só cobra o tempo do que é pauta de verdade. Como o tópico será um tópico comum com um cartão de anotação comum, os aparelhos que ainda não atualizaram continuam abrindo a pauta normalmente.

Um cuidado que proponho: o tema e as observações são **copiados** para o cartão no momento em que o tópico é criado (e por um botão "Puxar da aba Reunião" quando quiser atualizar). Assim, o que você editar na pauta nunca é sobrescrito sozinho, e os anciãos só veem o texto depois de "Enviar pauta para os anciãos", como todo o resto.

## Parte 1 — Pausar ou encerrar o tempo total

```text
┌───────────────────────────────────┐
│ Reunião  0:42:10 / 1:30     [⏸][■]│
│ Início 19:02 · Fim prev. 20:39    │
│ Atraso +7 min                     │
├───────────────────────────────────┤
│ 2. Cartas                         │
│ ‹  ▶ │ faltam 1:20 │ ↺ │ ›        │
│ Próximo: Recomendações            │
└───────────────────────────────────┘

Pausado:                Encerrado:
┌──────────────────────┐ ┌──────────────────────┐
│ Reunião  0:42:10 ⏸   │ │ Reunião encerrada    │
│ Pausada às 19:44     │ │ Durou 1:37 · +7 min  │
│          [▶ Retomar] │ │ 19:02 – 20:39 [Zerar]│
└──────────────────────┘ └──────────────────────┘
```

- **⏸ Pausar** (confirma: "Pausar a reunião?"): congela o tempo total e o tópico atual. **Retomar** continua de onde parou; o intervalo pausado não conta como atraso.
- **Fim previsto recalculado:** ao dar o play de novo, o fim previsto passa a ser a hora atual mais o que ainda falta nos tópicos marcados. O horário anterior fica riscado e o novo ao lado, até Zerar:

```text
│ Reunião  0:42:10 / 1:30     [⏸][■]│
│ Início 19:02 · Fim prev. 2̶0̶:̶3̶9̶ 20:50│
│ Pausa 11 min · Atraso +7 min      │
```

  O riscado guarda sempre o primeiro fim previsto (o da hora do início), mesmo com várias pausas; a linha mostra a soma das pausas. Os anciãos veem igual.
- **■ Encerrar** (confirma: "Encerrar a reunião? O tempo para de contar."): para tudo e deixa o resumo fixo (duração, início, fim e atraso final). **Zerar** (já existente, com confirmação) libera para uma nova contagem.
- Os anciãos que acompanham veem "Pausada" ou "Encerrada" no mesmo instante; continuam sem comandos.
- A tela acesa e o som deixam de atuar enquanto pausado ou encerrado.
- Vale no relógio fixo, no flutuante e na tela cheia. Os cronômetros das Reuniões, dos Esboços e dos Grandes Eventos não são tocados.

## Parte 2 — Tópico "Esboço da reunião"

```text
┌───────────────────────────────────┐
│ + Adicionar tópico                │
│  ○ Tópico em branco               │
│  ● Esboço da reunião              │
│    Puxa o tema e as observações   │
│    da aba Anciãos e Servos        │
└───────────────────────────────────┘

┌───────────────────────────────────┐
│ Esboço da reunião      60 min  ⌄  │
│ ⓘ Fora do tempo do relógio        │
│ Tema: "Pastoreiem o rebanho..."   │
│ Observações do superintendente... │
│ (editável)                        │
│ [↻ Puxar da aba Reunião]          │
└───────────────────────────────────┘
```

- Nova opção ao adicionar tópico (só o superintendente; no máximo um por pauta). Ele entra como primeiro tópico e pode ser movido.
- Preenchimento automático: o **Tema** vem da aba Reunião › Anciãos e Servos e a anotação recebe as **Observações** dessa mesma aba. Tudo continua editável; "↻ Puxar da aba Reunião" pede confirmação antes de trocar um texto já alterado. Sem cópia disponível no aparelho (sem sinal), o tópico é criado vazio e o botão fica para depois.
- **Relógio:** o tópico não entra no tempo total nem na fila do relógio por tópicos (aparece com o aviso "Fora do tempo do relógio"). A caixa de seleção dele fica desligada e travada.
- **PDF e horários da pauta:** ele consta normalmente e os minutos dele somam no total e nos horários de início dos tópicos seguintes (ex.: 19:00 Esboço · 20:00 Cartas).
- A aba Reunião não é alterada pela pauta.

## Parte 3 — Lembretes de eventos: meus e do cônjuge

```text
┌───────────────────────────────────┐
│ 🔔 Lembretes de eventos        ⌄  │
│ Ativar lembretes            [ ON ]│
│ ...                               │
│ Companhia                         │
│  Minhas companhias       (sempre) │
│  Lembrar também as da             │
│  esposa                     [OFF] │
└───────────────────────────────────┘
No acesso da esposa:
│  Lembrar também as do             │
│  superintendente            [OFF] │
```

- Hoje as companhias da semana entram nos lembretes sem separar de quem são. Passo a identificar cada companhia pelo campo "Acompanhante para" que já existe (superintendente/esposa e os substitutos).
- Cada um recebe sempre as suas. Uma chave nova decide se recebe **também** as do cônjuge; começa desligada.
- Companhia sem essa indicação continua avisando os dois, para ninguém ficar sem a informação. Refeições, transporte, reuniões e cronograma não mudam.
- O "Resumo do dia" segue a mesma escolha. A preferência fica só no aparelho, como as demais.

## Detalhes técnicos

- `topic-clock.ts`: campos opcionais `pausedAt` e `endedAt` em `TopicClock` (ausentes = como hoje); funções puras `pauseMeeting`, `resumeMeeting` (desloca `meetingStartedAt` pelo tempo pausado) e `endMeeting`; `meetingTotals` congela em `pausedAt`/`endedAt`. Novos campos opcionais `pausedMs` (soma das pausas) e `firstEndAt` (fim previsto no primeiro play); `MeetingTotals` devolve `firstEndAt` quando difere do atual em 1 min ou mais por pausa. `topic-clock-sync.ts`: o retrato leva os dois campos, validados em `parseClockSnap`.
- `AgendaTopicPill.tsx` / `AgendaTopicFloat.tsx` / `AgendaClockHost.tsx`: botões ⏸ ■, estados pausado/encerrado, `appConfirm`, wake lock e som condicionados.
- Tópico do esboço: `AgendaBlock` comum com id reservado `esboco` e um cartão `notes` (sem tipo novo, sem campo novo no payload, sem migração). Helper `isOutlineBlock`. A lista do relógio (`TopicPlan[]`) exclui esse bloco; `numberedBlocks`, `totalMinutes` e `agenda-pdf.ts` ficam como estão, portanto somam.
- Conteúdo: tema de `AgendaAuto.theme`; observações lidas no aparelho do SC pela função já usada na aba Reunião (`elders_observations` dos extras da visita), com a cópia local primeiro.
- Lembretes: `TimelineSource` ganha `owner?: "sc" | "wife"` (preenchido só nas companhias, a partir de `acompanhante_for`, em `_app.dashboard.tsx` e `visitante.painel.tsx`); `ReminderPrefs.partner?: boolean`; filtro em `planReminders`; chave nova em `ReminderSettingsCard`.
- Textos em pt/en/es; Ajuda e Novidades da 7.1.0 atualizadas; nenhuma mudança no banco, no Analisador, no Conversor ou no Android.

## Testes

- Relógio: pausar 11 min com fim previsto 20:39 mostra 20:39 riscado e 20:50 ao retomar; duas pausas mantêm o primeiro horário riscado; pausar/retomar não gera atraso; encerrar congela total e atraso; retrato pausado/encerrado chega ao ancião; relógios antigos sem os campos carregam igual.
- Esboço: fora do total e da fila do relógio; somado em `totalMinutes` e nos horários; só um por pauta; puxar não sobrescreve sem confirmação.
- Lembretes: SC com chave desligada não recebe companhia da esposa e vice-versa; ligada recebe; sem indicação avisa os dois; demais tipos inalterados.
- Suíte completa e conferência em 393×770, sem gerar imagens.

## Ordem de execução (dois pacotes)

1. Relógio (pausar/encerrar) + tópico "Esboço da reunião".
2. Lembretes do casal + Ajuda/Novidades + testes finais.
