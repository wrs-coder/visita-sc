# Aprovação do superintendente para o acesso dos anciãos por código

## O que eu acho da ideia

É uma boa ideia e fecha a última brecha. Hoje quem tem o código e inventa um nome entra na hora; o superintendente só descobre depois e desconecta. Com a aprovação, ninguém vê a programação antes de o superintendente conferir quem é.

Seu raciocínio sobre a internet está certo: o pedido só pode ser enviado com internet, então quem pede e quem aprova estão na mesma situação.

Três pontos fracos reais, com a saída para cada um:

| Ponto fraco | Como o plano trata |
|---|---|
| O ancião fica parado até o superintendente abrir o aplicativo. O aplicativo não envia notificação ao superintendente; ele só vê o pedido ao abrir o Início ou Congregações com internet. | Aviso no Início e número em Congregações. O ancião avisa o superintendente pelo meio habitual e depois toca em "Verificar agora". |
| Na semana da visita chegam muitos pedidos de uma vez. | Botão "Aprovar todos" e aprovação em um toque. |
| Quem já foi aprovado não pode voltar a ser barrado sem motivo. | A aprovação é definitiva: vale até o superintendente desconectar. Sem internet, o aparelho aprovado continua abrindo a cópia guardada, como hoje. |

## Como vai funcionar

1. O ancião digita o código da congregação, preenche nome, último nome e usuário do JW Hub e confirma (como hoje).
2. Em vez de entrar, ele vê a tela "Aguardando aprovação". Nada da programação, das Anotações ou dos Esboços abre antes disso.
3. O superintendente vê o pedido em Congregações → Acessos por código, com "Aprovar" e "Recusar".
4. Aprovado: o ancião toca em "Verificar agora" e entra. A tela não consulta o servidor sozinha: só há consulta nesse toque, com um intervalo mínimo de 10 segundos entre toques.
5. Recusado: o pedido é apagado e o ancião vê "Pedido não aprovado", podendo corrigir os dados e pedir de novo.

O que não muda:
- Quem já está identificado hoje continua com acesso, sem novo pedido.
- Segundo aparelho por QR Code ou código temporário continua sem nova aprovação, porque parte de um aparelho já aprovado.
- "Desconectar", "Bloqueados" e "Liberar" continuam iguais.
- O acesso da esposa do superintendente não é tocado.

## Telas

Ancião, depois de confirmar os dados:

```text
┌───────────────────────────────┐
│  Aguardando aprovação         │
│  Congregação Rio Seco         │
├───────────────────────────────┤
│            ⏳                  │
│  Seu pedido foi enviado ao    │
│  superintendente de circuito. │
│                               │
│  Nome      João Silva         │
│  JW Hub    jsilva             │
│  Enviado   hoje, 19:40        │
│                               │
│  Depois que ele aprovar, toque│
│  em "Verificar agora".        │
│                               │
│ ┌───────────────────────────┐ │
│ │      Verificar agora      │ │
│ └───────────────────────────┘ │
│   Corrigir meus dados         │
│   ← Voltar                    │
└───────────────────────────────┘
```

Superintendente, em Congregações → Acessos por código:

```text
┌───────────────────────────────┐
│ 🛡 ACESSOS POR CÓDIGO (4)   ⟳ │
├───────────────────────────────┤
│ AGUARDANDO APROVAÇÃO (2)      │
│ ┌───────────────────────────┐ │
│ │ João Silva                │ │
│ │ JW Hub: jsilva · há 5 min │ │
│ │ [ Recusar ]  [ Aprovar ]  │ │
│ ├───────────────────────────┤ │
│ │ Pedro Costa               │ │
│ │ JW Hub: pcosta · há 1 h   │ │
│ │ [ Recusar ]  [ Aprovar ]  │ │
│ └───────────────────────────┘ │
│ [       Aprovar todos       ] │
├───────────────────────────────┤
│ Carlos Lima        [Desconec.]│
│ JW Hub: clima · 2 aparelhos   │
│  📱 Galaxy A54 · há 2 dias    │
└───────────────────────────────┘
```

Superintendente, no Início e na pílula Congregações:

```text
┌───────────────────────────────┐
│ 🛡 2 anciãos aguardam sua     │
│    aprovação            Ver › │
└───────────────────────────────┘
  Itinerário  Congregações ②  Cronograma
```

O aviso só aparece quando há pedido e leva direto à congregação certa.

Onde o aviso aparece e onde nunca aparece:
- Aparece só como cartão no Início e como número na pílula Congregações.
- Nunca aparece por cima de esboços ou anotações: nessas telas não há cartão, janela, faixa nem mensagem flutuante sobre pedidos de anciãos.
- A contagem de pedidos não gera consulta própria ao servidor: vem junto com a carga normal do Início e de Congregações e com o botão Sincronizar.

## Passos

1. Banco: marcar em cada aparelho quando foi aprovado; os aparelhos já existentes entram como aprovados.
2. Servidor: novo estado "aguardando" em todas as leituras do acesso por código; pedir, aprovar, recusar e contar pendentes.
3. Tela "Aguardando aprovação" e "Pedido não aprovado" para o ancião.
4. Bloco "Aguardando aprovação" na lista do superintendente, com "Aprovar todos".
5. Aviso no Início e número na pílula Congregações.
6. Textos em português, inglês e espanhol; Ajuda; novidades; texto da Play Store; memória do projeto.
7. Testes das regras (aguardando não lê nada; aprovado permanece; recusado pode pedir de novo; existentes continuam; a tela de espera não consulta sem toque) e conferência no celular a 393 px e no computador.

## Detalhes técnicos

- `congregation_access_devices`: nova coluna `approved_at timestamptz` (nula = aguardando), preenchida com `created_at` nas linhas existentes; GRANT de SELECT dessa coluna a `authenticated` (a tabela usa GRANT por coluna); RLS atual mantida.
- `guest-access.server.ts`: `DeviceCheck` ganha `pending`; `checkGuestDevice` e `guardInvite` devolvem `reason: "pending"`, de modo que `getGuestSnapshot`, a pauta e os demais leitores já recusam sem mudança própria.
- `guest-access.functions.ts`: `registerGuestAccess` grava sem `approved_at` e devolve `pending`; `redeemGuestPairing` copia a aprovação do aparelho de origem e exige origem aprovada; `createGuestPairing` já exige `ok`. Novas `approveCodeAccess`, `refuseCodeAccess` (apaga só linhas pendentes do próprio superintendente), `checkGuestApproval` (chamada só pelo toque em "Verificar agora", sem temporizador nem verificação ao voltar para a tela). A contagem de pendentes vai dentro das cargas que o Início e Congregações já fazem, sem chamada nova. Limites: um pedido pendente por usuário e 20 por congregação; pendentes contam no limite de 90 aparelhos.
- `guest-access.ts`: `accessRefusal` aceita `pending`; estado local do pedido guardado junto da chave do aparelho.
- Rota nova `visitante.aguardando.tsx`; `visitante.identificar.tsx` e `visitante.painel.tsx` encaminham para ela.
- `CodeAccessList.tsx` separa pendentes de aprovados; só `_app.congregacoes.tsx` e `_app.dashboard.tsx` mostram o aviso, como cartão dentro da página (sem toast, diálogo ou faixa global); nenhum componente de esboços ou anotações é tocado.
- Versão: entra na 7.1.0 (61), ainda em preparação.

## Ideias opcionais

- Lista prévia: o superintendente digita antes os usuários do JW Hub dos anciãos de uma congregação, e quem estiver na lista entra aprovado na hora. Resolve o caso do superintendente sem internet.
- "Recusar e bloquear" em um toque, para pedidos repetidos de um mesmo usuário.

# Parte 2 — Companhia e Reunião de campo "sem aparecer" nas telas de consulta

## O que encontrei (conferido agora no banco de dados)

- As telas de consulta (Início, Agenda, Hoje, Resumo da Semana e painel por código) já leem e mostram todos os campos de Companhia e de Reunião de campo.
- Nas suas 8 próximas visitas (Rio Seco, Sequele 05, 02 Mayé-Mayé, Funda 01, Sequele 04, Kilunda, Sequele 06 e 07) esses campos estão vazios no servidor: nenhuma Companhia tem nome, telefone ou local de encontro, e nenhuma Reunião de campo tem local, território, dirigentes ou oração. Só existem horário, modalidade, "Acompanhante para: esposa" e, em dois dias de Rio Seco, as informações do superintendente (que agora começam recolhidas).
- A gravação funciona: em outros circuitos há 99 reuniões de campo e 80 companhias preenchidas, a última em 15/12.
- Como hoje uma linha vazia some da tela, o resultado parece defeito: sobra só "Acompanhante para: esposa".

O que não consegui confirmar daqui: se você digitou esses dados em algum aparelho e eles ficaram presos nele sem chegar ao servidor.

## Passos

1. Conferir a gravação de ponta a ponta na prévia: preencher uma Companhia e uma Reunião de campo de teste em Programa da visita, confirmar que chegam ao servidor e aparecem no Início, Agenda, Hoje, Resumo da Semana e painel por código, e apagar o teste. Se algo se perder no caminho, corrigir a causa antes de seguir.
2. Nas telas de consulta, mostrar também os campos pedidos que ainda estão vazios, com o texto "não preenchido" em cinza, para ficar claro que o campo existe e falta preencher (em vez de sumir).
3. No cartão de Sincronização, avisar quando houver alterações deste aparelho ainda não enviadas, com o número delas.

```text
┌───────────────────────────────┐
│ 🚶 Companhia · Estudos        │
│ Qua 23/12 · Manhã · 10:15     │
│ Acompanhante para   Esposa    │
│ Acompanhante     não preenchido│
│ Telefone         não preenchido│
│ Local de encontro não preenchido│
└───────────────────────────────┘
┌───────────────────────────────┐
│ 📍 Reunião de campo · Casa    │
│ Qua 23/12 · Manhã · 09:00     │
│ Local            não preenchido│
│ Território S-13  não preenchido│
│ Dirigentes       não preenchido│
│ Oração final     não preenchido│
│ Informações do superintendente ▸│
└───────────────────────────────┘
```

## Detalhes técnicos

- `visit-details.ts`: opção para manter linhas vazias (`keepEmpty`) nas listas de Companhia e Reunião de campo, respeitando `requested_fields` (campo não pedido continua oculto); `InfoList` mostra o marcador; texto de Compartilhar, PDF e mensagens de WhatsApp continuam sem linhas vazias.
- Sem mudança no banco para esta parte.
