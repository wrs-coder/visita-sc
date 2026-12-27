# Pauta — relógio único por tópicos, prévia fiel e acesso guiado

## Parecer

A ideia é realista e segura. Gostei porque simplifica (hoje a Pauta tem dois relógios independentes, o que confunde), aproveita o que já existe (relógio dos tópicos, minutos por tópico e o envio ao vivo do relógio dos Grandes Eventos, que não grava nada no banco) e não mexe no conteúdo da Pauta.

Cuidados previstos: com sinal fraco ou sem internet cada aparelho segue contando sozinho; só o superintendente comanda; em iPhone o som só toca depois de ligado com um toque naquele aparelho.

## Como vai ficar

```text
 SUPERINTENDENTE                         ANCIÃO (só acompanha)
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
│  Zerar reunião                   │    │ Posição   [ Fixo ][Flutuante]│
└──────────────────────────────────┘    │ Cores     [Auto][Amarelo]... │
                                        │ Tamanho   [ A− ] 100% [ A+ ] │
 FLUTUANTE (modo leitura, arrastável)   │ Som ao fim do tópico    ( ●) │
┌──────────────────────────────────┐    │ Lembrar de iniciar      (● ) │
│ ...texto da pauta rolando...     │    │ Avançar ao marcar tratado(● )│
│        ┌───────────────────────┐ │    │ Manter a tela acesa     (● ) │
│        │ 2. Cartas   ⏱ 27:40   │ │    │ Enviar aos anciãos      ( ●) │
│        │ ▶  faltam 1:20  ›  ⌃  │ │    └──────────────────────────────┘
│        └───────────────────────┘ │
└──────────────────────────────────┘     ⌃ abre o relógio completo
```

## O que muda — relógio (pacote 1)

1. Um relógio só. O cronômetro "do esboço" sai da tela cheia da Pauta; fica o dos tópicos com a faixa "Reunião" em cima.
2. Tempo total: soma dos minutos dos tópicos marcados com ☑ (todos marcados no início); escolha guardada no aparelho, por visita.
3. No primeiro play de um tópico, o relógio da reunião guarda a hora de início e conta pelo horário real, mostrando início, fim previsto e atraso/adiantamento (tempo real decorrido comparado ao planejado até aquele ponto). Tópico desmarcado não entra no total e o tempo gasto nele aparece como atraso. "Zerar reunião" pede confirmação.
4. Linha do tópico em três linhas: título; comandos (‹, ▶, tempo, ↺, ›); "Próximo".
5. Do relógio do esboço, copiado sem mexer nele: tocar no tempo alterna regressiva ("faltam") e cronômetro; cor verde → âmbar no último minuto → vermelho ao passar; em tela cheia, aviso "Esqueceu de iniciar o tempo?" após 1 minuto parado.
6. Fixo ou flutuante. No modo leitura o usuário escolhe: fixo (como hoje, no topo) ou flutuante (cartão pequeno e arrastável que acompanha a rolagem, com tópico, tempo, play e próximo; ⌃ abre o relógio completo). Vale também para os anciãos.
7. Avançar ao marcar "tratado": ao marcar o tópico atual como tratado, o relógio passa para o próximo. Pode ser desligado no ⚙.
8. Tela acesa enquanto o relógio da reunião estiver contando; ao pausar ou zerar, volta ao normal.
9. Configurações próprias (⚙), só no aparelho: posição, cores, tamanho, som ao fim de cada tópico (bip + vibração, desligado por padrão) e as chaves acima.
10. Sincronia: com "Enviar aos anciãos" ligado e internet, o aparelho do superintendente envia um retrato pequeno do relógio a cada mudança e a cada poucos segundos. Ancião com conta ou por código, com a Pauta aberta, vê o mesmo relógio sem botões de comando. Nada é gravado no banco e nenhum texto da Pauta passa por esse canal.

## O que muda — prévia e acesso guiado (pacote 2)

11. Resumo da semana › Pauta. Hoje a aba abre travada como "sem internet", por isso somem os botões dos anciãos (como "Inserir informações sobre o assunto"). Passará a mostrar a tela como o corpo de anciãos vê pelo código, com botões e avisos de prazo. Ao tocar num botão de preencher aparece "Demonstração — só os anciãos preenchem aqui": o superintendente nunca grava como ancião.
12. Acesso guiado da Pauta, com o mesmo cartão de passos do primeiro acesso (rodapé, sem travar a tela). Aparece uma vez por aparelho e pode ser refeito pelo "?" da Pauta e pela Ajuda:
    - Anciãos: abrir um anexo; tocar nos dados do Analisador para ver detalhes; "Inserir informações sobre o assunto" (com o prazo).
    - Superintendente: anexar arquivo; "Importar do Analisador"; "Enviar pauta para os anciãos".
    - O passo contorna o item real e rola até ele; se a pauta não tiver anexo ou dados do Analisador, o passo é pulado.

```text
│ ╔══════════════════════════════╗ │
│ ║ + Inserir informações sobre  ║ │ ← contorno de destaque
│ ║   o assunto                  ║ │
│ ╚══════════════════════════════╝ │
│ ┌──────────────────────────────┐ │
│ │ PASSO 3 DE 3 · Sua contribuição│
│ │ Toque aqui para escrever o   │ │
│ │ que deseja tratar, até o     │ │
│ │ prazo indicado no topo.      │ │
│ │ Pular      [Voltar][Concluir]│ │
│ └──────────────────────────────┘ │
```

## O que não muda

- Cronômetros das Reuniões, dos Esboços e dos Grandes Eventos: nenhum arquivo deles é alterado; a Pauta apenas deixa de usar o do esboço.
- Conteúdo, envio, respostas, PDF e importação da Pauta; Analisador, Conversor e banco de dados.

## Sugestões opcionais — não incluídas

- Relatório do tempo ao encerrar (planejado × usado por tópico).
- Contador "3 anciãos acompanhando".

## Detalhes técnicos

- `src/lib/elder-agenda/topic-clock.ts`: `meetingStartedAt`, ids desmarcados e função pura `meetingTotals`; leitura compatível com o localStorage atual.
- Novos em `src/lib/elder-agenda/`: `topic-clock-sync.ts` (canal Realtime só de mensagens, como `big-events/timer-mirror-link.ts`, nome derivado da visita, tempos decorridos em vez de horários, validação e limites, respeita modo off-line), `topic-clock-prefs.ts` (posição, cor, tamanho, som, chaves; paletas lidas de `timer-theme.ts`) e `agenda-guide.ts` (passos por papel, estado local).
- `AgendaTopicPill.tsx`: faixa Reunião, ☑, três linhas, modos, cores `text-timer-*`, aviso de inatividade próprio, modo acompanhar; novo `AgendaTopicFloat.tsx` (cartão arrastável, posição guardada, respeita áreas seguras); tela acesa via `wake-lock.ts` existente.
- `AgendaRoadmap.tsx`: ao marcar "tratado" no tópico atual, chama o avanço do relógio.
- `ElderAgendaFullscreen.tsx`: remove o uso de `OutlineTimer` e `AgendaTopicSetting`. `ElderAgendaView.tsx`: separa `preview` de `offline` (permissões como ancião por código, escrita trocada por aviso; `noSave` mantido) e marca os alvos do guia.
- Textos pt/en/es, Ajuda, Novidades e regras em `src/components/elder-agenda/AGENTS.md`.
- Testes: total, atraso, tópicos desmarcados, dados antigos, validação do retrato, avanço por "tratado", passos do guia. Conferência em tela de celular com dois aparelhos simulados, incluindo queda de sinal.
- Exige nova versão na Play Store (número conforme o `instructions.md`).
