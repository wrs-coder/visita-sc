# Recursos da semana da visita à escolha do superintendente

## Resposta direta

É possível, realista e viável. Não deixa o aplicativo vulnerável **se for feito com uma regra única e em etapas** — e o caminho já existe: é o mesmo que usamos no modelo "Campo" (itens pedidos aos anciãos), que está funcionando.

O que torna seguro:

- **Uma regra só, num único lugar.** Todas as telas perguntam à mesma regra "isto aparece?". Nada de condição espalhada tela por tela.
- **Sem escolha = tudo aparece.** Quem nunca mexer na opção continua vendo o aplicativo exatamente como hoje. Visitas e modelos antigos não mudam.
- **Ocultar nunca apaga.** O que já foi preenchido continua guardado; se o recurso for religado, volta tudo.
- **O superintendente sempre vê tudo.** Só os anciãos deixam de ver.
- **A nuvem também obedece.** O que está desligado não é enviado ao acesso dos anciãos (não é só "escondido na tela").

O risco real é o tamanho: muitas telas mostram essas informações (acesso dos anciãos, Início, Resumo do dia, compartilhar, cópia offline). Por isso proponho três etapas, cada uma testada antes da próxima.

## Etapa 1 — Escolher quais recursos usar

Lugar: Meu Perfil → "Recursos do aplicativo" → novo cartão "Recursos da semana da visita".

```text
┌───────────────────────────────────┐
│ ‹  Meu Perfil                     │
│ ( Pessoal )(●Recursos)( Ajustes ) │
│                                   │
│ ┌───────────────────────────────┐ │
│ │ Recursos da semana da visita  │ │
│ │ Desligado some para você e    │ │
│ │ para os anciãos. Nada é       │ │
│ │ apagado.                      │ │
│ │───────────────────────────────│ │
│ │ Refeições                (●─) │ │
│ │ Transporte               (─○) │ │
│ │ Estudos e revisitas      (●─) │ │
│ │ Campo                    (●─) │ │
│ │ Reuniões e discursos   ⌄ (●─) │ │
│ │   Meio de semana         (●─) │ │
│ │   Fim de semana          (●─) │ │
│ │   Pioneiros              (●─) │ │
│ │   Anciãos e servos       (─○) │ │
│ │ Programa dos anciãos   ⌄ (●─) │ │
│ │   Pastoreio              (●─) │ │
│ │   Encorajamento          (─○) │ │
│ │   Recomendações          (●─) │ │
│ │   Assuntos locais        (●─) │ │
│ │ Pauta da reunião         (●─) │ │
│ │ Perguntas (checklist)    (●─) │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

Como funciona:

- Chave no recurso inteiro ou só em uma parte dele (a seta ⌄ abre as partes).
- Desligar o recurso inteiro desliga as partes; religar devolve as partes como estavam.
- Vale para todas as visitas da conta, a partir do momento da escolha.
- Recurso desligado some: da aba no acesso dos anciãos, do cartão no Início, do Resumo do dia, do "Compartilhar", do Programa da visita e do lembrete "visita sem modelos".
- No Itinerário, o modelo de um recurso desligado deixa de ser pedido.
- Se o recurso desligado já tem dados numa visita em andamento, aparece um aviso antes de confirmar: "Transporte tem 3 registros nesta semana. Eles ficam guardados, só deixam de aparecer."
- Funciona sem internet: a escolha vale no aparelho na hora e sobe depois, como as outras gravações.

Como fica para os anciãos (Transporte desligado):

```text
┌───────────────────────────────────┐
│ Visita · terça, 8 dez — dom, 13   │
│                        [♥ Apoiar] │
│ (☀)(👥)(🧭)(🍴)(🎤)(📖)(📋)(☑)   │
│   a aba do carro não aparece      │
└───────────────────────────────────┘
```

## Etapa 2 — "O que os anciãos preenchem" em todos os modelos

Mesma ideia do "Campo", agora em **todo modelo que pede informação ao corpo de anciãos** — não só no Programa dos anciãos. Cada modelo (e cada parte dele) ganha a mesma lista recolhível, com o mesmo visual.

```text
┌───────────────────────────────────┐
│ ‹  Modelo · Programa dos anciãos  │
│                                   │
│ Pastoreio                       ⌃ │
│ ┌───────────────────────────────┐ │
│ │ O que os anciãos preenchem 3/5│ │
│ │ ☑ Ancião/S.M acompanhante     │ │
│ │ 🔒 Família/Irmão(ã)           │ │
│ │ ☑ Endereço                    │ │
│ │ ☐ Membros da Família          │ │
│ │ ☐ Informações Espirituais e   │ │
│ │   Pessoais das ovelhas        │ │
│ └───────────────────────────────┘ │
│ Encorajamento              5/5  ⌄ │
│ Recomendações              4/4  ⌄ │
│ Assuntos locais            4/4  ⌄ │
└───────────────────────────────────┘
```

```text
┌───────────────────────────────────┐
│ ‹  Modelo · Programa (Refeições)  │
│                                   │
│ ┌───────────────────────────────┐ │
│ │ O que os anciãos preenchem 2/4│ │
│ │ 🔒 Anfitrião                  │ │
│ │ ☑ Local                       │ │
│ │ ☐ Telefone de contato         │ │
│ │ ☐ Observações                 │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

Lista de campos por modelo (os que hoje os anciãos preenchem):

| Modelo | Parte | Campos que o superintendente pode pedir |
|---|---|---|
| Programa da visita | Refeições | Anfitrião 🔒, Local, Telefone de contato, Observações |
| Programa da visita | Transporte | Motorista 🔒, Telefone de contato, Observações |
| Programa da visita | Estudos e revisitas | Acompanhante 🔒, Ponto de encontro, Telefone de contato, Observações |
| Campo | Saídas de campo | já existe (Nº do território, Local do território, Dirigentes auxiliares, Oração final) — fica igual |
| Reuniões e discursos | Meio de semana | Presidente, Oração final |
| Reuniões e discursos | Fim de semana | Presidente |
| Reuniões e discursos | Pioneiros | Oração inicial, Oração final, Local |
| Reuniões e discursos | Anciãos e servos | Oração inicial, Oração final, Local |
| Programa dos anciãos | Pastoreio | Acompanhante, Família/Irmão(ã) 🔒, Endereço, Membros da Família, Informações Espirituais e Pessoais |
| Programa dos anciãos | Encorajamento | Nome 🔒, Endereço, Contato, Problemas de Saúde, Informações Espirituais e Pessoais |
| Programa dos anciãos | Recomendações | Nome Completo 🔒, Membros da Família, Grupo de campo, Informações |
| Programa dos anciãos | Assuntos locais | Quem indicou, Tema do assunto 🔒, Fontes já pesquisadas, Informações sobre o assunto |
| Perguntas (checklist) | cada pergunta | Resposta/observação do ancião (ligar ou desligar o campo de resposta; marcar "feito" continua) |

Ficam de fora, porque não têm campos soltos: a **Pauta da reunião** (já tem a sua própria escolha do que os anciãos editam, que continua igual) e o que só o superintendente preenche (horários, temas, cânticos, observações do modelo).

Regras iguais para todos:

- Os anciãos só veem os campos marcados. Contadores de "falta preencher", lembretes e o envio para a agenda contam só os marcados.
- 🔒 = sempre marcado e travado: é o campo que identifica o registro (sem ele a linha fica sem nome).
- Campo desmarcado que já tinha texto continua guardado; o superintendente vê com o selo "Oculto para os anciãos".
- Modelos e visitas antigos: todos os campos aparecem, como hoje, até o superintendente escolher.
- Trocar a escolha no modelo atualiza as visitas que usam esse modelo, como já acontece no Campo.
- Parte desligada na Etapa 1 nem mostra a lista de campos.

Antes de programar, o primeiro passo é conferir esta tabela tela por tela; se eu achar campo a mais ou a menos, trago a diferença para você aprovar.

## Limites honestos

- A escolha de recursos é uma só para a conta, não por congregação (ver "Ideias opcionais").
- Ancião com o aplicativo aberto sem internet só vê a mudança quando o aparelho dele sincronizar.
- Um PDF ou imagem já compartilhado antes da mudança não é alterado.

## Ordem de entrega

1. Etapa 1 completa, testada, versão 6.1.5 (57).
2. Etapa 2a — Programa dos anciãos e Reuniões e discursos, versão seguinte.
3. Etapa 2b — Refeições, Transporte, Estudos e revisitas e Perguntas, versão seguinte.

A Etapa 2 é dividida em duas entregas só para testar com calma; a regra e o visual são os mesmos nas duas.

Cada etapa atualiza a Ajuda e os textos em português, inglês e espanhol.

## Detalhes técnicos

- Regra central nova `src/lib/visit-features.ts` (funções puras `featureOn(settings, key)` e `fieldRequested(list, key, isSuper)`), no molde de `field-requested.ts`; `null`/ausente = ligado.
- Etapa 1: tabela nova `visit_feature_settings` (uma linha por superintendente, `disabled text[]`), com GRANT, RLS do dono, gatilhos de atualização/sininho já usados; leitura com cópia no aparelho e gravação pela fila de ações (regra 13). Chaves fixas validadas por Zod.
- Filtragem no servidor em `guest.functions.ts` e `visit-summary.functions.ts` (regra 6), além das telas: `visitante.painel.tsx`, Início, Resumo do dia, `VisitProgramTabs`, compartilhar, `visit-template-reminder.ts`, validação do Itinerário e pacotes de visita.
- Etapa 2: uma única função `fieldRequested` e um único componente `RequestedFieldsPicker` para todos os modelos. Guarda da escolha (sempre `null` = todos): coluna `requested_fields text[]` em `elder_program_template_sections`/`elder_program_visit_sections`; coluna `requested_fields jsonb` (mapa parte → campos) em `program_templates` (refeições, transporte, estudos), `meeting_talk_templates` (quatro reuniões) e `checklist_templates`, espelhada na visita em `visit_template_overrides.requested_fields jsonb`; o Campo mantém as colunas atuais. Filtragem também no servidor (`guest.functions.ts`). Ordem da regra 6 (migração → Zod → upsert → importar/exportar → extras da visita → tela do modelo → painel → resumo → i18n); propagação pelo mesmo caminho do Campo.
- Testes: regra central (ligado por padrão, parte x recurso inteiro, superintendente vê tudo, campo travado), snapshot dos anciãos sem o recurso desligado, contadores ignorando campos ocultos; conferência no navegador como superintendente e como ancião, com a nuvem respondendo erro.
- Nenhuma tabela ou coluna existente é removida ou renomeada.

## Ideias opcionais

- Exceção por congregação: "nesta visita, ligar Transporte".
- Botão "Restaurar padrão (tudo ligado)".
