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

## Etapa 2 — Escolher os campos do Programa dos anciãos

Mesma ideia do "Campo": no modelo, cada parte ganha a lista "O que os anciãos preenchem".

```text
┌───────────────────────────────────┐
│ ‹  Modelo · Programa dos anciãos  │
│                                   │
│ Pastoreio                       ⌃ │
│ ┌───────────────────────────────┐ │
│ │ O que os anciãos preenchem 3/5│ │
│ │ ☑ Ancião/S.M acompanhante     │ │
│ │ ☑ Família/Irmão(ã)            │ │
│ │ ☑ Endereço                    │ │
│ │ ☐ Membros da Família          │ │
│ │ ☐ Informações Espirituais e   │ │
│ │   Pessoais das ovelhas        │ │
│ └───────────────────────────────┘ │
│ Encorajamento                   ⌄ │
│ Recomendações                   ⌄ │
│ Assuntos locais                 ⌄ │
└───────────────────────────────────┘
```

- Campos por parte: Pastoreio (5), Encorajamento (5), Recomendações (4), Assuntos locais (4) — os mesmos que existem hoje.
- Os anciãos só veem os campos marcados. Contadores de "falta preencher" e o envio para a agenda passam a contar só os marcados.
- "Família/Irmão(ã)" (Pastoreio) e "Nome" ficam sempre marcados e travados, porque identificam o registro e o agendamento depende deles.
- Campo desmarcado que já tinha texto: continua guardado; o superintendente vê com o selo "Oculto para os anciãos".
- Modelos e visitas antigos: todos os campos aparecem, como hoje, até o superintendente escolher.
- Trocar a escolha no modelo atualiza as visitas que usam esse modelo, como já acontece no Campo.

## Etapa 3 — Mesma escolha nos outros modelos

Refeições, Transporte, Estudos e revisitas e Reuniões e discursos, na mesma lógica e com a mesma regra da Etapa 2. O primeiro passo desta etapa é levantar, modelo por modelo, quais campos são dos anciãos; eu trago essa lista para você aprovar antes de mexer.

## Limites honestos

- A escolha de recursos é uma só para a conta, não por congregação (ver "Ideias opcionais").
- Ancião com o aplicativo aberto sem internet só vê a mudança quando o aparelho dele sincronizar.
- Um PDF ou imagem já compartilhado antes da mudança não é alterado.

## Ordem de entrega

1. Etapa 1 completa, testada, versão 6.1.5 (57).
2. Etapa 2, versão seguinte.
3. Etapa 3, depois da sua aprovação da lista de campos.

Cada etapa atualiza a Ajuda e os textos em português, inglês e espanhol.

## Detalhes técnicos

- Regra central nova `src/lib/visit-features.ts` (funções puras `featureOn(settings, key)` e `fieldRequested(list, key, isSuper)`), no molde de `field-requested.ts`; `null`/ausente = ligado.
- Etapa 1: tabela nova `visit_feature_settings` (uma linha por superintendente, `disabled text[]`), com GRANT, RLS do dono, gatilhos de atualização/sininho já usados; leitura com cópia no aparelho e gravação pela fila de ações (regra 13). Chaves fixas validadas por Zod.
- Filtragem no servidor em `guest.functions.ts` e `visit-summary.functions.ts` (regra 6), além das telas: `visitante.painel.tsx`, Início, Resumo do dia, `VisitProgramTabs`, compartilhar, `visit-template-reminder.ts`, validação do Itinerário e pacotes de visita.
- Etapa 2: coluna `requested_fields text[]` (nula = todos) em `elder_program_template_sections` e `elder_program_visit_sections`; ordem da regra 6 (migração → Zod → upsert → importar/exportar → extras da visita → tela do modelo → painel → resumo → i18n); propagação pelo mesmo caminho do Campo.
- Testes: regra central (ligado por padrão, parte x recurso inteiro, superintendente vê tudo, campo travado), snapshot dos anciãos sem o recurso desligado, contadores ignorando campos ocultos; conferência no navegador como superintendente e como ancião, com a nuvem respondendo erro.
- Nenhuma tabela ou coluna existente é removida ou renomeada.

## Ideias opcionais

- Exceção por congregação: "nesta visita, ligar Transporte".
- Botão "Restaurar padrão (tudo ligado)".
