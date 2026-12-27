# Relógio compacto na tela cheia da Pauta + Acessos guiados do Circuito

Um único pacote, só de apresentação: nenhum dado salvo, sincronização, PDF, banco, Analisador ou Conversor é alterado. Cronômetros de reuniões, esboços e grandes eventos não são tocados.

## Parte 1 — Relógio da Pauta na tela cheia

A parte do tempo geral (REUNIÃO, início, fim previsto, barra, atraso, ⏸ ■ ⚙) não muda em nada e fica sempre visível. O botão `⌄` fica na parte dos tópicos e recolhe só ela.

### Recolhido (enquanto o tópico conta)

```text
┌────────────────────────────────────┐
│ REUNIÃO 0:18:42 / 60 min   ⏸ ■ ⚙  │
│ Início 19:30 · Fim prev. 20:39     │
│ ▓▓▓▓▓▓░░░░░░░░░░░░░        +1:00   │
│ ────────────────────────────────── │
│ ▶  2. Cartas · 3:12          ›  ⌄  │
└────────────────────────────────────┘
```

### Expandido (como hoje, com ⌃ na linha do título do tópico)

```text
┌────────────────────────────────────┐
│ REUNIÃO 0:18:42 / 60 min   ⏸ ■ ⚙  │
│ Início 19:30 · Fim prev. 20:39     │
│ ▓▓▓▓▓▓░░░░░░░░░░░░░        +1:00   │
│ ────────────────────────────────── │
│ 2. Cartas                       ⌃  │
│  ‹   ▶    faltam 3:12     ↺    ›   │
│ Próximo: Recomendações             │
│ ▸ Tópicos (8)                      │
└────────────────────────────────────┘
```

### Regras

1. Ao dar Play no tópico, o cartão recolhe sozinho.
2. Faltando 30 s para o fim do tópico, expande sozinho e fica aberto enquanto o tempo estiver estourado.
3. Se o usuário expandir à mão, recolhe sozinho depois de 30 s — exceto nos últimos 30 s, com tempo estourado, reunião pausada/encerrada, ou com ajustes, lista de tópicos ou o aviso "esqueceu de iniciar" abertos.
4. Se o usuário recolher à mão nos últimos 30 s, a escolha vale até o próximo tópico.
5. Parado e ainda não iniciado: aparece expandido, como hoje.
6. Linha recolhida dos tópicos: `▶/⏸` à esquerda, `nº. título · tempo` no meio (só o título encurta com "…"), `›` (próximo tópico) e `⌄` à direita. Sem botão de tópico anterior. Tocar no tempo continua alternando regressiva/cronômetro; tocar no título leva ao tópico.
7. ↺, ‹, "Próximo:" e a lista de tópicos ficam só na parte expandida; Pausar/Encerrar a reunião continuam na linha do tempo geral, sempre visíveis.
8. Anciãos acompanhando: mesma linha compacta e mesmas regras automáticas, sem botões de comando.
9. Tópico sem tempo definido: não expande sozinho nem muda de cor.

### Cores do tempo (também na faixa recolhida e no relógio flutuante)

- Verde: dentro do tempo.
- Âmbar: faltando 2 min nos tópicos de 4 min ou mais; faltando metade do tempo nos tópicos de até 3 min (ex.: 1:30 em 3 min, 1:00 em 2 min).
- Vermelho: só quando o tempo estoura.

Hoje o âmbar só aparece no último minuto; passa a seguir a regra acima.

## Parte 2 — Acessos guiados do Circuito

Mesmo cartão de rodapé já usado no Início e no Painel dos anciãos: aparece uma vez por aparelho na 7.2, pode ser pulado, espera diálogos fecharem e pode ser revisto pela Ajuda.

```text
┌────────────────────────────────────┐
│ [Itinerário] [Circuito] [Cronogr.] │
│ ┌──────────────────────────────┐   │
│ │  item real com contorno      │   │
│ └──────────────────────────────┘   │
│ ┌────────────────────────────────┐ │
│ │ PASSO 1 DE 3                   │ │
│ │ Importar o itinerário          │ │
│ │ Toque em + e escolha "Importar │ │
│ │ de arquivo" (.ics ou .csv).    │ │
│ │ Pular        Voltar  [Próximo] │ │
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

### Itinerário (tela Itinerário)
1. Importar o itinerário — destaca o botão de adicionar/importar; explica o arquivo .ics/.csv e a revisão antes de gravar.
2. Código de acesso — destaca o código da congregação da visita; explica que é ele que os anciãos digitam e como copiar/compartilhar.
3. Atalhos do Circuito — destaca as pílulas do topo e o calendário; aponta que aparelhos e pedidos ficam em Congregações.

### Congregações
1. Congregações e código — onde criar/editar a congregação e gerar o código de acesso.
2. Pedidos aguardando — como aprovar ou recusar (recusar só descarta; a pessoa pode pedir de novo).
3. Aparelhos conectados — como desconectar um aparelho ou o ancião (o usuário fica bloqueado até ser liberado).

### Grandes Eventos
1. Importar a programação — novo evento e importação do arquivo da programação.
2. Tipo de link — "Link com senha (PIN)" para todos ou "Link individual" por orador, e quando usar cada um.
3. Controle de tempo — abrir o controle de tempo do evento e o espelho do relógio em outro aparelho.

Passos cujo item não está visível (ex.: nenhum pedido aguardando, item dentro de um painel fechado) viram só o cartão explicativo, sem contorno, ou são pulados.

### Ajuda
Em "Rever os guias das telas" entram três botões: Itinerário, Congregações e Grandes Eventos. Textos em português, inglês e espanhol.

## Novidades
As duas partes entram nas novidades da 7.2.0 (relógio compacto na seção do relógio; novos guias na seção de acessos guiados). Número da versão e código Android (62) não mudam, a menos que a 62 já tenha sido enviada à Play Store — nesse caso me avise para subir para 63.

## Detalhes técnicos

- `AgendaTopicPill.tsx`: `timeLevel` ganha o limiar novo (função pura `warnAtSec(planSec)`: plano ≥ 240 s → 120 s; senão plano/2). `AgendaTopicRow` recebe o estado `collapsed` só quando `fullscreen`, aplicado apenas ao bloco dos tópicos (o bloco do tempo geral não é alterado) (estado de componente, nada persistido), com efeitos para: recolher na borda de `running` falso→verdadeiro, expandir ao cruzar 30 s restantes, temporizador de 30 s após expansão manual, e marca "recolhido à mão" zerada na troca de tópico. Conteúdo expandido fica oculto (não desmontado) para manter estados do aviso e da lista.
- Com tema de cor personalizado (hoje sem cores de nível), o alerta âmbar/vermelho aparece como contorno do cartão, para não quebrar o tema escolhido.
- `AgendaTopicFloat.tsx` herda a cor nova por já usar `timeLevel`; layout inalterado. Relógio fixo do modo leitura inalterado.
- `topic-clock.ts`, `topic-clock-sync.ts`, `AgendaClockHost.tsx` (som, tela acesa, envio): sem mudança.
- `screen-guide.ts`: ids `itinerary`, `congregations`, `bigEvents` com alvos `data-guide` (`itin-add`, `itin-code`, `circuit-pills`, `cong-list`, `cong-waiting`, `cong-devices`, `big-new`, `big-link`, `big-timer`), todos opcionais ou sem alvo. Primeiro passo da execução: conferir em `_app.configuracoes.tsx`, `_app.congregacoes.tsx`, `CodeAccessList.tsx`, `CircuitHeader.tsx` e `BigEvents.tsx` onde cada item fica (tela ou painel) para decidir alvo real ou passo só explicativo.
- `<ScreenGuide>` montado em `_app.configuracoes.tsx`, `_app.congregacoes.tsx` e na área de Grandes Eventos; `_app.ajuda.tsx` e `help-content.ts` com os três botões; chaves `screenGuide.*` e `agendaClock.collapse/expand` em pt/en/es.
- Testes: `timeLevel`/`warnAtSec` (4 min → 2:00; 3 min → 1:30; 2 min → 1:00; estouro vermelho); `agenda-clock-ui.test.tsx` com relógio falso para recolher no Play, expandir aos 30 s, recolher 30 s após expansão manual e faixa sem comandos para ancião; `screen-guide-ui.test.tsx` para os três guias novos; `help-content.test.ts` e `release-notes.test.ts`. Suíte completa e conferência no navegador em 393 px, sem gerar imagens.
- Atualizar `src/components/elder-agenda/AGENTS.md` (regra do recolher só de apresentação) e a memória do relógio da Pauta.
