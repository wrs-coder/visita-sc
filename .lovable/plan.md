# Pauta — um único cronômetro por tópicos, com tempo total e sincronia

## Parecer sobre a ideia

É realista e segura. Gostei por três motivos:

- Simplifica: hoje a Pauta tem dois relógios independentes (o do esboço, na tela cheia, e o dos tópicos), e isso confunde. Um só relógio, guiado pelos tópicos, combina com o jeito que a reunião acontece.
- Já existe base pronta: o relógio dos tópicos, os minutos de cada tópico, o controle de atraso dos esboços e o "espelho do relógio" dos Grandes Eventos (que já envia o tempo ao vivo para outros aparelhos sem gravar nada no banco).
- Não mexe no conteúdo da Pauta: nada muda no que é salvo, enviado aos anciãos ou importado do Analisador.

Pontos de atenção, já tratados no plano:

- Sem internet ou com sinal fraco, o relógio do superintendente continua funcionando normalmente; o dos anciãos continua contando sozinho a partir do último sinal recebido e mostra "sem sinal".
- Só o superintendente comanda. Os anciãos apenas acompanham.
- O som em iPhone só toca depois que a pessoa liga a opção com um toque naquele aparelho (regra do sistema).

## Como vai ficar

```text
 LEITURA / TELA CHEIA (superintendente)     ANCIÃO (acompanha)
┌────────────────────────────────────┐    ┌──────────────────────────────┐
│ REUNIÃO   00:27:40 / 60 min     ⚙  │    │ REUNIÃO  00:27:40 / 60 min ⚙ │
│ Início 19:30 · Fim previsto 20:33  │    │ Fim previsto 20:33           │
│ ▓▓▓▓▓▓▓▓▓░░░░░░░░░░   Atraso +3:10 │    │ ▓▓▓▓▓▓▓▓░░░░░   Atraso +3:10 │
├────────────────────────────────────┤    ├──────────────────────────────┤
│ ‹  ▶  2. Cartas          faltam 1:20│   │ 2. Cartas       faltam 1:20  │
│       Próximo: Recomendações  ↺  › │    │ Próximo: Recomendações       │
│ ▾ Tempos dos tópicos (6)           │    │ ● Ao vivo com o superintend. │
│  ☑ 1. Encorajamento   15:40 / 15:00│    │ ▾ Tempos dos tópicos (6)     │
│  ☑ 2. Cartas           3:40 /  5:00│    └──────────────────────────────┘
│  ☑ 3. Recomendações      -- / 20:00│
│  ☐ 4. Oração final       -- /  2:00│     ⚙ CONFIGURAÇÕES DO RELÓGIO
│  Zerar reunião                     │    ┌──────────────────────────────┐
└────────────────────────────────────┘    │ Cores    [Auto][Amarelo]...  │
                                          │ Tamanho  [ A− ] 100% [ A+ ]  │
 ☑ = tópico entra no tempo total          │ Som ao fim do tópico   ( ●)  │
                                          │ Enviar aos anciãos     ( ●)  │
                                          └──────────────────────────────┘
```

## O que muda

1. Um relógio só. O cronômetro "do esboço" sai da tela cheia da Pauta; fica apenas o dos tópicos, agora com uma faixa de "Reunião" em cima. Os cronômetros dos Esboços e dos Grandes Eventos não são tocados.
2. Tempo total. Soma dos minutos dos tópicos marcados com ☑ (todos marcados no início). A escolha fica guardada no aparelho, por visita.
3. Início automático. No primeiro play de um tópico, o relógio da reunião guarda a hora de início e começa a contar pelo horário real. Mostra início, fim previsto e atraso/adiantamento, no mesmo estilo do controle por tópico dos esboços.
   - O atraso compara o tempo real decorrido com o tempo planejado até o ponto em que a reunião está.
   - Tópico desmarcado não entra no total; o tempo gasto nele aparece como atraso (o relógio segue o horário real). Se preferir que o relógio geral "congele" nesses tópicos, me avise antes de aprovar.
   - "Zerar reunião" pede confirmação.
4. Configurações próprias (⚙), só no aparelho: cores (mesmas paletas já usadas no app), tamanho e som ao fim do tempo de cada tópico (bip curto + vibração, desligado por padrão).
5. Sincronia. Com "Enviar aos anciãos" ligado e internet, o aparelho do superintendente envia um retrato pequeno do relógio (tópico atual, tempos, início) a cada mudança e a cada poucos segundos. Quem está com a Pauta aberta — ancião com conta ou por código — vê o mesmo relógio, sem botões de comando.
   - Nada é gravado no banco; nenhum texto da Pauta trafega nesse canal.
   - Sem sinal: cada aparelho segue contando sozinho e se acerta quando o sinal volta.

## O que não muda

- Conteúdo, envio e respostas da Pauta; PDF; importação do Analisador; modos Montar/Preparar.
- Minutos de cada tópico continuam sendo definidos onde já são hoje.
- Analisador, Conversor e banco de dados: sem alteração.

## Detalhes técnicos

- `src/lib/elder-agenda/topic-clock.ts`: acrescentar `meetingStartedAt`, `counted` (ids excluídos) e funções puras `meetingTotals` (planejado, decorrido, fim previsto, atraso); leitura compatível com o formato atual do localStorage.
- Novo `src/lib/elder-agenda/topic-clock-sync.ts`: canal Realtime só de mensagens (mesmo padrão de `big-events/timer-mirror-link.ts`), nome derivado do id da visita; retrato com tempos decorridos (não horários absolutos, para não depender do relógio de cada aparelho); validação e limites no recebimento; envio apenas pelo superintendente; respeita o modo off-line e `navigator.onLine`.
- Novo `src/lib/elder-agenda/topic-clock-prefs.ts`: cor, tamanho, som e envio (localStorage), reutilizando as paletas de `timer-theme.ts`.
- `AgendaTopicPill.tsx`: faixa "Reunião", caixas ☑, modo somente acompanhar para anciãos, ⚙.
- `ElderAgendaFullscreen.tsx`: remover o `OutlineTimer` da Pauta e o interruptor `AgendaTopicSetting`; `ElderAgendaView.tsx`: mostrar a faixa também para os anciãos quando houver sinal.
- Textos novos em pt/en/es; Ajuda e Novidades atualizadas; regra registrada em `src/components/elder-agenda/AGENTS.md`.
- Testes: cálculo do total, atraso, tópicos desmarcados, leitura de dados antigos e validação do retrato recebido. Conferência em tela de celular com dois aparelhos simulados (superintendente e ancião), incluindo queda de sinal.
- Exige nova versão do aplicativo na Play Store (número conforme o `instructions.md`).
