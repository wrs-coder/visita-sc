# Visita SC — semana da visita gravando sem a nuvem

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
