# Visita SC — reinício sem perder a sincronização, falhas off-line restantes, apoio e semana da visita

Ordem de entrega: Parte 1 (defeito do reinício) → Parte 2 (falhas off-line que restam) → Parte 3 (Apoie o desenvolvedor) → Parte 4 (gravar sem a nuvem). Uma única versão ao final: 6.1.3 (código 55).

# Parte 1 — Reiniciar o aparelho não pode quebrar a sincronização

## O que encontrei no código

1. Depois de reiniciar, a entrada é pelo PIN. Se o servidor não confirma a conta em até 4 segundos (comum logo após ligar o aparelho), o app liga o "Modo Offline" e grava isso no aparelho.
2. Nesse modo o app bloqueia toda conversa com a nuvem: não envia, não recebe e não escuta mudanças de outros aparelhos.
3. Nada desliga esse modo sozinho quando a internet volta. Só o botão "Sair" desliga. Por isso sair e entrar de novo "conserta".
4. O cofre do PIN guarda uma chave de acesso que só é atualizada ao abrir o app. Depois de um reinício ela costuma estar velha, enquanto o aparelho tem outra cópia mais nova. Usar a velha é a causa provável da recusa do servidor; o primeiro passo confirma isso em teste.

Os dados do aparelho não são apagados nesse processo; o que para é a sincronização.

## Correção

- Ao entrar pelo PIN, usar primeiro a chave de acesso mais nova já guardada no aparelho; a do cofre só quando não houver outra.
- Atualizar a chave do cofre toda vez que o servidor renovar o acesso, não só ao abrir o app.
- O "Modo Offline" ligado pelo PIN passa a ser provisório: quando a internet volta, ao abrir o app ou ao tocar em Sincronizar, o app tenta retomar a conta em silêncio e, dando certo, volta ao normal e sincroniza. Sem consulta periódica.
- Se o servidor realmente não aceitar mais a conta (senha trocada, por exemplo), nada é apagado e a tela continua aberta; aparece só um aviso fino com o botão "Entrar de novo para sincronizar".

```text
┌──────────────────────────────────┐
│ ⚠︎ Sincronização parada        ⌃ │
│ Seus dados continuam aqui.       │
│                                  │
│ [ Entrar de novo p/ sincronizar ]│
└──────────────────────────────────┘
```

# Parte 2 — Falhas que ainda podem esconder informações

Conferi o código procurando o que ainda pode deixar uma tela incompleta:

1. Modo Offline preso depois do PIN (Parte 1): o aparelho para de receber novidades e mostra só o que tinha.
2. Telas nunca abertas neste aparelho: o download automático traz as tabelas, mas programa dos anciãos, resumo da semana, temas do fim de semana e recados montam a tela a partir de uma resposta do servidor que só é guardada quando a tela é aberta. Correção: o download automático passa a guardar também essas respostas para a visita ativa e a próxima.
3. Pauta: hoje ela pergunta primeiro ao servidor e só depois de esperar usa a cópia; e apaga a cópia quando o servidor responde "sem pauta". Correção: mostrar a cópia na hora e atualizar por trás; só apagar a cópia quando a visita for finalizada.
4. Modelos de pauta: não têm cópia no aparelho. Correção: guardar cópia.
5. Aparelho cheio: quando falta espaço, algumas cópias e a fila deixam de ser gravadas sem aviso. Correção: avisar "Pouco espaço neste aparelho" em vez de falhar calado.
6. Anexos da pauta nunca abertos neste aparelho: continuam precisando da nuvem (limite conhecido).

Cada item ganha um teste que reproduz a falha antes da correção.

# Parte 3 — "Apoie o desenvolvedor" com mais destaque

Texto novo (português; inglês e espanhol traduzidos com o mesmo sentido):

> O Visita SC foi criado de irmão para irmão para simplificar a rotina da visita do superintendente, sendo 100% gratuito e sem anúncios.
>
> Embora não tenha custos para quem usa, manter um aplicativo ativo exige investimentos contínuos em servidores e ferramentas. Como o projeto é mantido individualmente por um irmão que serve no circuito, sustentar esses gastos sozinho é naturalmente um desafio financeiro.
>
> Caso o app lhe seja útil e você queira apoiar a sua continuidade, considere fazer uma contribuição financeira voluntária. Qualquer valor ajuda a aliviar esses custos e valoriza a dedicação investida neste trabalho.

Corrigi só um deslize de digitação: "é um naturalmente um desafio" → "é naturalmente um desafio".

Destaque em três lugares. Em todos, as informações completas (texto, PIX, Wise, WhatsApp) são as mesmas.

1. Perfil: o card sobe para o topo e fica recolhido, mostrando só "♥ Apoie o desenvolvedor". Um toque expande; outro recolhe. O aparelho lembra se ficou aberto ou fechado.

```text
┌──────────────────────────────────┐
│  Perfil                          │
│ ┌──────────────────────────────┐ │
│ │ ♥  Apoie o desenvolvedor   ⌄ │ │
│ └──────────────────────────────┘ │
│  Meus dados                      │
│  …                               │
└──────────────────────────────────┘
        toque  ↓
│ ┌──────────────────────────────┐ │
│ │ ♥  Apoie o desenvolvedor   ⌃ │ │
│ │ O Visita SC foi criado de…   │ │
│ │ [   Copiar chave PIX       ] │ │
│ │ [ Wise ]      [ WhatsApp ]   │ │
│ └──────────────────────────────┘ │
```

2. Painel lateral: um botão "♥ Apoie" na mesma linha de "Escuro" e "Preto", no mesmo formato. Ao tocar, abre o card flutuante com tudo.

```text
┌───────────────────────────┐
│  Visita SC                │
│ ┌───────┐┌───────┐┌─────┐ │
│ │  ☾    ││  ●    ││  ♥  │ │
│ │Escuro ││ Preto ││Apoie│ │
│ └───────┘└───────┘└─────┘ │
│  Painel                   │
│  Circuito                 │
│  …                        │
└───────────────────────────┘
```

3. Acesso do corpo de anciãos: ao lado do nome e da data da visita, um "♥ Apoie o desenvolvedor" discreto. Ao tocar, abre o mesmo card flutuante. Em tela estreita, fica só o coração com o texto na linha de baixo.

```text
┌──────────────────────────────────┐
│ Visita SC                    ☰   │
├──────────────────────────────────┤
│ Central · 08/12 — 13/12          │
│              ♥ Apoie o desenv.   │
│ ┌──────────────────────────────┐ │
│ │ Programa da semana           │ │
```

Card flutuante (o mesmo de hoje, com o texto novo em três parágrafos):

```text
      ┌────────────────────────┐
      │ ♥ Apoie o desenvolvedor│
      │ O Visita SC foi criado…│
      │ Embora não tenha…      │
      │ Caso o app lhe seja…   │
      │ [  Copiar chave PIX  ] │
      │ [ Abrir Wise ]         │
      │ [ Falar no WhatsApp ]  │
      │        [ Fechar ]      │
      └────────────────────────┘
```

Coração animado (nos três lugares):

- Sempre: o coração pisca suavemente a cada 1 segundo.
- A cada 30 dias, durante 2 dias: o coração fica um pouco maior e cada piscada muda: 1ª azul, 2ª vermelha, 3ª aparece uma mãozinha acenando, como que chamando; depois o ciclo recomeça.
- Ao tocar no coração (em qualquer um dos três lugares), o destaque especial para e só volta no próximo ciclo de 30 dias. A piscada suave de 1 segundo continua.
- Quem deixou "reduzir animações" ligado no aparelho vê o coração parado, só com a cor.

```text
 normal        destaque (2 dias a cada 30)
   ♥  ·  ♥       ♥      ♥      👋♥
  pisca 1s      azul  vermelho  mão
                 1ª     2ª      3ª
```

O controle dos 30 dias fica só no aparelho, sem nada no servidor: o primeiro destaque começa na primeira abertura depois da atualização.

O item que já existe no menu e o link da tela de entrada continuam abrindo o mesmo card.

## Detalhes técnicos das Partes 1 a 3

- `PinUnlockPanel.tsx`: preferir `readStoredSession()` / `readSessionBackup()` ao `payload.session` do cofre; `setMode("offline")` só marca modo provisório.
- `use-auth.tsx`: `touchVaultOnline` também em `TOKEN_REFRESHED`; nova rotina `resumeOnline()` (evento `online`, abertura do app, Sincronizar) que tenta `refreshSession()` com limite de tempo e, com sucesso, `setMode("online")`, `clearOfflineSession()` e `flushQueue()`; recusa real mostra o aviso sem limpar nada.
- `connection-mode.ts`, `offline-credentials.ts`, `offline-prefetch.ts`, `use-offline-warmup.ts`: arquivos protegidos; a aprovação do plano vale como o pedido explícito.
- `offline-prefetch.ts`: após as tabelas, chamar e guardar `listElderProgramForVisit`, `getSuperVisitSummary`, `getVisitWeekendThemes`, `getVisitTemplateExtras`, `listCoupleMessages`, `getElderAgenda` para a visita ativa e a próxima.
- `use-elder-agenda.ts` / `GuestElderAgenda.tsx`: cópia primeiro, rede por trás; `clearAgendaCache` só na finalização.
- `mirror-tables.ts`: incluir `elder_agenda_templates`.
- Gravações em localStorage com `catch { /* quota */ }` nas cópias e filas passam a emitir um evento de pouco espaço.
- `SupportDeveloper.tsx` (texto em três chaves, ícone de coração), `_app.perfil.tsx` (card no topo, recolhível via `collapsible-blocks.tsx`, estado em localStorage), `ThemeToggle.tsx`/menu lateral em `_app.tsx` (terceiro botão na linha de Escuro/Preto abrindo `SupportDeveloperDialog`), `visitante.painel.tsx` (botão ao lado de título e data da visita), `pt/en/es.json`; cores só por tokens de `src/styles.css`.
- Novo `src/lib/support-nudge.ts` (lógica pura: ciclo de 30 dias, janela de 2 dias, `dismiss()` no toque; estado em localStorage por aparelho) com teste das regras; componente `SupportHeart` com animação CSS em `src/styles.css` (tokens `--primary` para azul e `--destructive` para vermelho, `prefers-reduced-motion` respeitado), sem temporizador em JavaScript.
- Testes: `pin-resume.test.ts` (chave mais nova vence, modo provisório volta ao normal, recusa real não apaga dados), testes de cópia da pauta e do download das respostas.

# Parte 4 — Semana da visita gravando sem a nuvem

## Objetivo

Hoje, com a nuvem parada, tudo o que já foi enviado aparece normalmente, mas quem tenta gravar algo novo na semana da visita recebe o aviso "Precisa da nuvem". Com este plano, essas gravações passam a ser aceitas na hora, ficam guardadas no aparelho e sobem sozinhas quando a nuvem voltar.

Vale para o superintendente, para os anciãos e para a esposa.

## O que passa a funcionar sem a nuvem (15 ações)

Programa dos anciãos
- Preencher ou corrigir qualquer campo de pastoreio, encorajamento, recomendação e assunto local
- Criar recomendação, assunto local e pastoreio extra
- Acrescentar horário de pastoreio
- Excluir um card
- Enviar a análise do Analisador para as recomendações

Pauta com os anciãos
- Salvar a pauta (superintendente)
- Enviar a pauta aos anciãos (superintendente)
- Salvar as respostas dos anciãos (acesso por código)

Recados do casal
- Enviar recado e responder (superintendente e esposa)
- Marcar como lido
- Apagar uma conversa

Resumo da semana
- Remover um compromisso do cronograma

## O que continua precisando da nuvem (3 ações)

- Enviar foto ou PDF como anexo da pauta (arquivo grande, não cabe na fila)
- Apagar anexo da pauta
- Abrir um anexo que nunca foi aberto neste aparelho

Nesses casos o aviso "Precisa da nuvem" continua aparecendo, sem travar a tela.

## Como fica na tela

Card gravado com a nuvem fora (programa dos anciãos):

```text
┌──────────────────────────────────┐
│ ☁︎ Nuvem indisponível          ⌄ │
├──────────────────────────────────┤
│  Recomendações                   │
│ ┌──────────────────────────────┐ │
│ │ João da Silva                │ │
│ │ Servo ministerial            │ │
│ │ Grupo 2                      │ │
│ │                              │ │
│ │ ⏳ Guardado neste aparelho   │ │
│ └──────────────────────────────┘ │
│                                  │
│        [ + Recomendação ]        │
└──────────────────────────────────┘
```

Faixa aberta, mostrando o que está esperando:

```text
┌──────────────────────────────────┐
│ ☁︎ Nuvem indisponível          ⌃ │
│ Usando os dados do aparelho      │
│                                  │
│ 4 mudanças guardadas aqui        │
│  • Programa dos anciãos (2)      │
│  • Pauta (1)                     │
│  • Recados (1)                   │
│                                  │
│         [ Tentar agora ]         │
└──────────────────────────────────┘
```

Quando a nuvem volta e o servidor recusa uma mudança (por exemplo, o prazo da pauta já fechou):

```text
┌──────────────────────────────────┐
│ ⚠︎ 1 mudança não foi aceita    ⌃ │
│                                  │
│  Pauta — Congregação Central     │
│  "O prazo para preencher a       │
│   pauta já terminou."            │
│                                  │
│  [ Ver o texto ]   [ Descartar ] │
└──────────────────────────────────┘
```

O aviso segue o padrão de faixa fina do iOS e da One UI: não ocupa a tela inteira e não bloqueia nada. A marca "⏳ Guardado neste aparelho" some sozinha depois do envio.

## Regras de comportamento

1. A tela nunca espera: a mudança aparece na hora e é gravada primeiro no aparelho.
2. Com a nuvem no ar, tudo continua exatamente como hoje (envio imediato).
3. Com a nuvem fora ou a rede fraca, a mudança entra na fila do aparelho e a tela mostra "⏳ Guardado neste aparelho".
4. A fila sobe na ordem em que foi feita, quando: a nuvem volta, a internet volta, o usuário toca em "Sincronizar" ou em "Tentar agora". Nenhuma consulta periódica ao servidor é criada.
5. Fechar o app ou reiniciar o aparelho não perde a fila.
6. Vários salvamentos seguidos da mesma pauta ou do mesmo campo viram um só envio (o mais recente).
7. Recusa real do servidor (sem permissão, prazo encerrado) não é repetida para sempre: vai para "não aceitas", com o motivo e com o texto preservado para copiar.
8. Só o botão "Sair" apaga a fila.

## Limites honestos

- Dois aparelhos mexendo no mesmo campo sem a nuvem: vale o que chegar por último ao servidor.
- Pauta: se o ancião preencher sem a nuvem e ela só voltar depois do prazo, o servidor recusa; o texto fica guardado no aparelho para ele mostrar na reunião.
- Um ancião só vê o que outro ancião gravou depois que os dois aparelhos falarem com a nuvem.
- "Enviar a pauta aos anciãos" feito sem a nuvem só chega a eles quando a nuvem voltar.

## Etapas

1. Reproduzir em teste: nuvem respondendo "pausada" e cada uma das 15 ações falhando como hoje.
2. Criar a fila de ações do aparelho (arquivo novo, sem tocar na fila atual).
3. Ligar o programa dos anciãos à fila, com a marca "⏳ Guardado neste aparelho".
4. Ligar a pauta (superintendente e acesso por código), liberando a edição quando a tela abre pela cópia do aparelho.
5. Ligar os recados do casal e a remoção de compromisso do resumo da semana.
6. Mostrar a contagem por área na faixa e a lista de "não aceitas".
7. Atualizar a Ajuda, o instructions.md e os textos em português, inglês e espanhol.
8. Conferir no celular simulado (393×800) com a nuvem parada: gravar, fechar, reabrir, religar a nuvem e ver tudo subir.
9. Subir a versão para 6.1.3 (código 55).

## O que não muda

- Leitura "celular primeiro", entrada sem servidor, PIN e cofre off-line
- Sincronização entre aparelhos só quando há mudança real
- Regra da terça-feira para visitas finalizadas
- Permissões: o servidor continua conferindo quem pode gravar o quê
- Banco de dados: nenhuma tabela nova nem alteração de estrutura
- Analisador e Conversor S-21

## Detalhes técnicos

Arquivos novos
- `src/lib/action-queue.ts`: fila persistida em localStorage (chave própria, por usuário ou código de convite) de chamadas a funções do servidor: `{ id, action, data, coalesceKey?, label, createdAt, attempts, nextAttemptAt }`. Registro `action → createServerFn`. `runOrQueue(action, data, opts)` tenta o servidor com limite de espera; falha de rede ou `isUnavailableStatus` → enfileira e devolve `{ ok: true, queued: true }`; `ok: false` do servidor → devolve o erro como hoje. `flushActions()` envia em ordem, para no primeiro erro de rede, usa o mesmo recuo (5s…15min) e move `ok: false` para a lista de recusadas.
- `src/lib/action-queue.test.ts`: uma regra por teste (enfileira com 540, não enfileira com recusa real, ordem, junção de salvamentos, recusa vai para "não aceitas", sobrevive a recarga, "Sair" limpa).

Funções do servidor (sem mudança de banco)
- `createElderRecommendation`, `createElderLocalMatter`, `createElderPastoralVisit` aceitam `id` opcional (uuid gerado no aparelho) e são idempotentes: se a linha já existe para a visita, devolvem a existente. Isso permite editar o card criado off-line antes de ele subir.
- `createCoupleMessage` e `wifeCreateCoupleMessage` aceitam `id` opcional com a mesma regra, evitando recado duplicado em reenvio.
- As demais já são idempotentes (update, delete, marcar lido, `addElderVisitSlot`, salvar pauta).

Cópia do aparelho
- Programa dos anciãos: aplicar a mudança na cópia `elder-program:<visitId>` (`__fn_cache__`) e nas linhas espelhadas (`patchMirrorRow`), generalizando o que `savePastoralSlot` já faz.
- Pauta: `use-elder-agenda.ts` e `GuestElderAgenda.tsx` gravam em `writeAgendaCache` antes de enviar; `coalesceKey = agenda:<visitId>`; a cópia deixa de ser somente leitura; `knownResponseIds` enviado é o do momento da edição, para o servidor preservar respostas que chegaram depois.
- Recados: aplicar na cópia `couple-messages:super` e na cópia do painel da esposa.

Disparo do envio
- `CloudStatusBanner.tsx` soma `queueSize()` + tamanho da fila de ações e chama `flushActions()` junto de `flushQueue()` quando a nuvem volta e em "Tentar agora".
- `_app.tsx` e `visitante.painel.tsx`: `flushActions()` no evento `online` e no botão Sincronizar. Sem temporizador.
- `use-auth.tsx` `signOut()`: limpa a fila de ações.

Arquivos protegidos
- `src/lib/offline-queue.ts` e `src/lib/offline-prefetch.ts` não são alterados.
- `src/lib/local-first-fn.ts` recebe só um ajuste: ações registradas na fila não disparam o aviso "Precisa da nuvem". A aprovação deste plano vale como o pedido explícito exigido pelo instructions.md.

Regra a registrar em `src/lib/AGENTS.md`
- Gravações da semana da visita feitas por função do servidor passam por `action-queue.ts`; criações recebem id gerado no aparelho.
