# Ordem de entrega (dois pacotes)

- Pacote 1 (urgente, a visita de Rio Seco começa amanhã): Parte 3 (modelos atualizados não chegam à visita) e Parte 2 (Companhia e Reunião de campo nas telas de consulta).
- Pacote 2: Parte 1 (aprovação do superintendente para o acesso dos anciãos por código).

# Parte 1 — Aprovação do superintendente para o acesso dos anciãos por código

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
2. Campos vazios continuam sem aparecer, como hoje. Quando faltar algo que foi pedido aos anciãos, o cartão ganha uma linha discreta em cinza: "Algumas informações ainda não foram fornecidas pelos anciãos".
3. No cartão de Sincronização, avisar quando houver alterações deste aparelho ainda não enviadas, com o número delas.

```text
┌───────────────────────────────┐
│ 🚶 Companhia · Estudos        │
│ Qua 23/12 · Manhã · 10:15     │
│ Acompanhante para   Esposa    │
│ ⓘ Algumas informações ainda   │
│   não foram fornecidas pelos  │
│   anciãos                     │
└───────────────────────────────┘
┌───────────────────────────────┐
│ 📍 Reunião de campo · Casa    │
│ Qua 23/12 · Manhã · 09:00     │
│ Informações do superintendente ▸│
│ ⓘ Algumas informações ainda   │
│   não foram fornecidas…       │
└───────────────────────────────┘
```

- O aviso é uma linha pequena, sem cor de alerta e sem botão; some sozinho quando tudo o que foi pedido estiver preenchido.
- Não aparece no texto de Compartilhar, no PDF nem nas mensagens de WhatsApp.

## Detalhes técnicos

- `visit-details.ts`: função que diz se falta algum campo pedido (respeitando `requested_fields`; campo não pedido não conta); `InfoList` recebe só esse sinal e mostra a linha. As listas de campos não mudam.
- Sem mudança no banco para esta parte.

# Parte 3 — Modelos atualizados não chegam à visita (Rio Seco)

## O que encontrei (conferido no banco de dados e no código)

Sim, há uma falha, e ela explica também a Parte 2.

- A visita guarda uma cópia do modelo, feita quando ele foi aplicado. A cópia de Rio Seco é de 28/10. Você alterou os modelos "RioSeco" em 20/12 (Campo às 18:17, Programa às 18:30, Reuniões às 18:19) e a visita não recebeu nada.
- Exemplo real: no modelo, sexta à tarde agora é "Estudos e revisitas"; na visita continua "Telefone". Os "campos pedidos aos anciãos" do modelo novo também não chegaram às linhas da visita, por isso Programa da visita mostra os campos antigos.
- O aviso "há modelo alterado para esta visita" nunca foi criado: ele só funciona para modelos presos a uma congregação, e os seus modelos não são presos a nenhuma. Por isso você não viu aviso algum.
- Mesmo salvando a visita de novo no Itinerário, a reaplicação só acrescenta o que falta: um dia e turno que já existe fica com modalidade e horário antigos.
- Em 21/12 às 16:04 foi criada à mão uma segunda Reunião de campo para quarta 23/12 de manhã, sem horário, duplicando a que já existia.

O que não consegui confirmar: qual foi a falha que o ancião viu ao preencher. Não há erro registrado no servidor. Preciso saber o campo e a mensagem, ou reproduzo no passo 1.

## Como vai funcionar

A correção é do processo inteiro, para todas as visitas e todos os superintendentes, não só de Rio Seco.

Quando a atualização acontece:
- ao trocar a data da visita;
- ao trocar um modelo ou o pacote da visita;
- ao alterar um modelo que alguma visita não encerrada usa.

Regra única:
- A visita passa a seguir o modelo novo: dias, turnos, modalidade, horários, campos pedidos e informações do superintendente.
- Campo que existe nos dois modelos mantém o que já foi preenchido.
- Campo, dia ou turno que não faz parte do modelo novo é descartado, com o que estava preenchido nele.
- Na troca de data, tudo acompanha a nova semana (terça continua terça) e o preenchido é mantido.

Antes de aplicar, um alerta mostra o que será mantido e o que será descartado:

```text
┌───────────────────────────────┐
│ ⚠ Atualizar a visita          │
│ Rio Seco · 22–27/12           │
├───────────────────────────────┤
│ Muda                          │
│ • Sex tarde: Telefone →       │
│   Estudos e revisitas         │
│ • Campos pedidos aos anciãos  │
│                               │
│ Mantido (já preenchido)       │
│ • 3 almoços · 2 companhias    │
│                               │
│ Será descartado               │
│ • Qua manhã (2ª reunião)      │
│ • "Dirigentes" de Sex tarde:  │
│   João Silva                  │
│                               │
│ [ Cancelar ]   [ Atualizar ]  │
└───────────────────────────────┘
```

Depois de aplicar, a confirmação do que foi alterado:

```text
┌───────────────────────────────┐
│ ✓ Visita atualizada           │
│ Rio Seco · 22–27/12           │
├───────────────────────────────┤
│ 2 itens alterados             │
│ 5 itens mantidos              │
│ 2 itens descartados           │
│                               │
│ Ver detalhes ▸                │
│ [ Copiar resumo ]   [ OK ]    │
└───────────────────────────────┘
```

- Ao salvar um modelo usado por visitas agendadas, o aplicativo pergunta primeiro e só mostra os detalhes se a resposta for "Sim":

```text
┌───────────────────────────────┐
│ Modelo "RioSeco" salvo ✓      │
├───────────────────────────────┤
│ Aplicar este modelo nas       │
│ próximas visitas que o usam?  │
│                               │
│ ☑ Rio Seco · 22–27/12         │
│ ☑ Funda 01 · 26–31/01         │
│                               │
│ [ Não ]            [ Sim ]    │
└───────────────────────────────┘
        │ Sim
        ▼
┌───────────────────────────────┐
│ ⚠ Dados afetados              │
├───────────────────────────────┤
│ Rio Seco · 22–27/12           │
│  Muda: Sex tarde → Estudos    │
│  Descarta: "Dirigentes" de    │
│  Sex tarde (João Silva)       │
│ Funda 01 · 26–31/01           │
│  Nada preenchido é afetado    │
│                               │
│ [ ⬇ Exportar o que os anciãos │
│     já preencheram ]          │
│                               │
│ [ Cancelar ]   [ Aplicar ]    │
└───────────────────────────────┘
```

- "Não" não muda nenhuma visita; o modelo novo só vale para visitas criadas depois.
- "Exportar" gera um arquivo Word com tudo o que os anciãos já preencheram nas visitas marcadas, por visita e por aba, antes de qualquer descarte. Na troca de data ou de modelo de uma única visita o mesmo botão aparece no alerta.
- A exportação é opcional: "Aplicar" funciona com ou sem ela.
- Se você fechar sem atualizar, a visita mostra o aviso "Modelo alterado — Atualizar" em Programa da visita e no Itinerário. Nada é aplicado sem a sua confirmação.
- Vale para os cinco modelos: Programa, Campo, Reuniões e discursos, Checklist e Programa dos anciãos.
- Sem internet, a troca fica guardada e o alerta aparece quando a conexão voltar, antes de aplicar.

## Passos

1. Reproduzir na prévia, em Rio Seco, o preenchimento de um ancião em cada aba e ler o erro; corrigir a causa encontrada.
2. Fazer a lista de visitas afetadas olhar o modelo que cada visita usa, e não a congregação do modelo, incluindo a visita em andamento.
3. Regra única de atualização (manter o que é igual, descartar o que saiu do modelo) para os cinco modelos e para a troca de data.
4. Pergunta ao salvar o modelo, alerta com os dados afetados, exportação em Word do que os anciãos preencheram e confirmação depois, com o resumo do que mudou.
5. Aviso "Modelo alterado — Atualizar" em Programa da visita e no Itinerário.
6. Testes da regra: campo igual mantém o preenchido; campo fora do modelo novo é descartado; estrutura segue o modelo; troca de data mantém o preenchido no mesmo dia da semana; nada é aplicado sem confirmação.
7. Conferir no celular e no computador; Ajuda, novidades e texto da Play Store.

## Para a visita de amanhã, antes do pacote

Abra a visita de Rio Seco no Itinerário e salve de novo: os campos pedidos aos anciãos passam a seguir o modelo novo. A modalidade de sexta à tarde precisa ser trocada à mão em Programa da visita.

## Detalhes técnicos

- `template-propagation.server.ts`: `recordTemplateChanged` sai cedo quando o modelo não tem `congregation_id` e busca visitas por congregação; passa a buscar por `visits.template_id`, `field_meeting_template_id`, `meeting_talk_template_id`, `checklist_template_id` e `elder_program_template_id`, com `end_date >= hoje` (hoje usa `start_date > hoje`, o que exclui a visita em andamento).
- `applyFieldMeetingTemplateForVisit` e `applyTemplateToVisit` são só de inclusão por dia e turno; ganham um modo "atualizar" que casa as linhas por dia da semana e turno, copia as colunas do modelo, preserva as colunas preenchidas que o modelo novo ainda pede e apaga linhas e valores fora dele. O modo atual continua para a criação da visita.
- A troca de data em `_app.configuracoes.tsx` passa pelo mesmo caminho, deslocando as linhas pela diferença de dias.
- O resumo aplicado é devolvido pelo servidor (alterados, mantidos, descartados) e mostrado na confirmação; o descartado sai pelo caminho normal de exclusão, que já registra em `sync_tombstones` para os outros aparelhos.
- Nova função de prévia (somente leitura) que devolve as diferenças por visita; reutilizada pelo diálogo e pelo aviso.
- Exportação montada no aparelho com o gerador de Word que o aplicativo já usa (`docx-export.ts`), a partir dos dados da prévia; nenhum arquivo é guardado no servidor.
- Sem tabela nova: `visit_pending_updates` já existe.
