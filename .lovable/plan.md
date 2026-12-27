# Pauta — relógio único por tópicos, prévia fiel e acesso guiado

## Parecer sobre a ideia

É realista e segura. Gostei por três motivos:

- Simplifica: hoje a Pauta tem dois relógios independentes (o do esboço, na tela cheia, e o dos tópicos), e isso confunde. Um só relógio, guiado pelos tópicos, combina com o jeito que a reunião acontece.
- Já existe base pronta: o relógio dos tópicos, os minutos de cada tópico, o controle de atraso dos esboços e o "espelho do relógio" dos Grandes Eventos (que já envia o tempo ao vivo para outros aparelhos sem gravar nada no banco).
- Não mexe no conteúdo da Pauta: nada muda no que é salvo, enviado aos anciãos ou importado do Analisador.

Cuidados já previstos: sem internet ou com sinal fraco cada aparelho segue contando sozinho; só o superintendente comanda; em iPhone o som só toca depois de ligado com um toque naquele aparelho.

## Como vai ficar

```text
 SUPERINTENDENTE (leitura / tela cheia)   ANCIÃO (só acompanha)
┌──────────────────────────────────┐    ┌──────────────────────────────┐
│ REUNIÃO  00:27:40 / 60 min    ⚙  │    │ REUNIÃO  00:27:40 / 60 min ⚙ │
│ Início 19:30 · Fim prev. 20:33   │    │ Fim previsto 20:33           │
│ ▓▓▓▓▓▓▓▓░░░░░░░░   Atraso +3:10  │    │ ▓▓▓▓▓▓▓░░░░░░   Atraso +3:10 │
├──────────────────────────────────┤    ├──────────────────────────────┤
│ 2. Cartas                        │    │ 2. Cartas                    │
│ ‹ │ ▶ │   faltam 1:20   │ ↺ │ ›  │    │        faltam 1:20           │
│ Próximo: Recomendações           │    │ Próximo: Recomendações       │
├──────────────────────────────────┤    │ ● Ao vivo com o superintend. │
│ ▾ Tempos dos tópicos (6)         │    └──────────────────────────────┘
│  ☑ 1. Encorajamento 15:40 / 15:00│
│  ☑ 2. Cartas         3:40 /  5:00│     ⚙ CONFIGURAÇÕES DO RELÓGIO
│  ☐ 4. Oração final     -- /  2:00│    ┌──────────────────────────────┐
│  Zerar reunião                   │    │ Cores    [Auto][Amarelo]...  │
└──────────────────────────────────┘    │ Tamanho  [ A− ] 100% [ A+ ]  │
                                        │ Som ao fim do tópico   ( ●)  │
 Toque no tempo: "faltam 1:20" ⇄ "3:40" │ Lembrar de iniciar     (● )  │
 Cor: verde → âmbar (perto do fim)      │ Enviar aos anciãos     ( ●)  │
      → vermelho (passou do tempo)      └──────────────────────────────┘

 TELA CHEIA SEM INICIAR (após 1 min)     RESUMO DA SEMANA › PAUTA
┌──────────────────────────────────┐    ┌──────────────────────────────┐
│ ⏱ Esqueceu de iniciar o tempo? ✕ │    │ 👁 Como os anciãos veem      │
│ [ Iniciar agora ] [ Descontar 1m]│    │ 3. Assunto local             │
└──────────────────────────────────┘    │ [+ Inserir informações sobre │
                                        │    o assunto]   (demonstração)│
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

6. Linha do tópico reorganizada em três linhas: título; comandos (‹, ▶, tempo, ↺, ›); "Próximo". O "‹" (tópico anterior) fica no início da linha de comandos — se preferir sem ele, é só dizer.
7. Recursos trazidos do relógio do esboço, sem mexer nele:
   - tocar no tempo alterna entre regressiva ("faltam") e cronômetro (tempo usado); a escolha fica no aparelho;
   - mudança de cor ao se aproximar do fim (âmbar no último minuto, vermelho ao passar), valendo também para a faixa da Reunião;
   - em tela cheia, aviso "Esqueceu de iniciar o tempo?" depois de 1 minuto parado, com "Iniciar agora" ou descontar o tempo já passado; pode ser desligado no ⚙.
8. Resumo da semana › Pauta. Hoje essa aba abre travada como "sem internet", por isso os botões dos anciãos (como "Inserir informações sobre o assunto") somem. Ela passará a mostrar a tela como o corpo de anciãos vê pelo código, com todos os botões e avisos de prazo visíveis. Ao tocar em um botão de preencher, aparece "Demonstração — só os anciãos preenchem aqui", porque o superintendente nunca grava como ancião.

9. Acesso guiado da Pauta. É possível, reutilizando o cartão de passos que já existe no primeiro acesso (fica no rodapé, não trava a tela). Sugiro dois roteiros curtos, cada um aparecendo uma vez por aparelho e podendo ser refeito pelo "?" da Pauta e pela Ajuda:
   - Anciãos (conta ou código), 3 passos: abrir um anexo; tocar nos dados vindos do Analisador para ver os detalhes; "Inserir informações sobre o assunto" (com o prazo).
   - Superintendente, 3 passos: anexar arquivo a um cartão; "Importar do Analisador"; "Enviar pauta para os anciãos".
   - O passo destaca o item real com um contorno e rola a tela até ele; se a pauta daquela semana não tiver anexo ou dados do Analisador, o passo é pulado. Nada é gravado na nuvem.

```text
┌──────────────────────────────────┐
│ 3. Assunto local                 │
│ ╔══════════════════════════════╗ │
│ ║ + Inserir informações sobre  ║ │ ← contorno de destaque
│ ║   o assunto                  ║ │
│ ╚══════════════════════════════╝ │
│ ┌──────────────────────────────┐ │
│ │ PASSO 3 DE 3                 │ │
│ │ Sua contribuição             │ │
│ │ Toque aqui para escrever o   │ │
│ │ que deseja tratar. Vale até  │ │
│ │ o prazo indicado no topo.    │ │
│ │ Pular       [Voltar][Concluir]│ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

## Entrega em dois pacotes

- Pacote 1: relógio único (itens 1 a 7).
- Pacote 2: prévia fiel no Resumo da semana e acesso guiado (itens 8 e 9).

## Sugestões opcionais — não incluídas

- Relatório do tempo ao encerrar: planejado × usado por tópico, para copiar ou gerar PDF.
- Passar para o próximo tópico ao marcar o atual como "tratado" (os dois já existem, hoje separados).
- Contador discreto "3 anciãos acompanhando" ao lado de "Enviar aos anciãos".
- Manter a tela acesa enquanto o relógio da reunião estiver contando.

## O que não muda

- Conteúdo, envio e respostas da Pauta; PDF; importação do Analisador; modos Montar/Preparar.
- Minutos de cada tópico continuam sendo definidos onde já são hoje.
- Analisador, Conversor e banco de dados: sem alteração.

## Detalhes técnicos

- `src/lib/elder-agenda/topic-clock.ts`: acrescentar `meetingStartedAt`, `counted` (ids excluídos) e funções puras `meetingTotals` (planejado, decorrido, fim previsto, atraso); leitura compatível com o formato atual do localStorage.
- Novo `src/lib/elder-agenda/topic-clock-sync.ts`: canal Realtime só de mensagens (mesmo padrão de `big-events/timer-mirror-link.ts`), nome derivado do id da visita; retrato com tempos decorridos (não horários absolutos, para não depender do relógio de cada aparelho); validação e limites no recebimento; envio apenas pelo superintendente; respeita o modo off-line e `navigator.onLine`.
- Novo `src/lib/elder-agenda/topic-clock-prefs.ts`: cor, tamanho, som e envio (localStorage), reutilizando as paletas de `timer-theme.ts`.
- `AgendaTopicPill.tsx`: faixa "Reunião", caixas ☑, modo somente acompanhar para anciãos, ⚙.
- `AgendaTopicPill.tsx` também recebe o modo regressiva/cronômetro, as cores `text-timer-ok/warn/over` e um aviso de inatividade próprio (não reutiliza a fila do `OutlineInactivitySensor`).
- `ElderAgendaView.tsx`: separar `preview` de `offline` — a prévia calcula permissões como o papel de ancião por código e troca as ações de escrita por um aviso; `ScElderAgendaPreview` continua com `noSave`.
- `ElderAgendaFullscreen.tsx`: remover o `OutlineTimer` da Pauta e o interruptor `AgendaTopicSetting`; `ElderAgendaView.tsx`: mostrar a faixa também para os anciãos quando houver sinal.
- Acesso guiado: novo `src/lib/elder-agenda/agenda-guide.ts` (passos por papel, estado em localStorage) reutilizando `GuideCard`/`GUIDE_RING`; alvos marcados por atributo nos cartões existentes; entrada na Ajuda coberta por `help-content.test.ts`.
- Textos novos em pt/en/es; Ajuda e Novidades atualizadas; regra registrada em `src/components/elder-agenda/AGENTS.md`.
- Testes: cálculo do total, atraso, tópicos desmarcados, leitura de dados antigos e validação do retrato recebido. Conferência em tela de celular com dois aparelhos simulados (superintendente e ancião), incluindo queda de sinal.
- Exige nova versão do aplicativo na Play Store (número conforme o `instructions.md`).
