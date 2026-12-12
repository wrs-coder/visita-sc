# "O que os anciãos preenchem" dentro de cada parte do modelo, igual ao Campo

## O que aconteceu

Abri os quatro modelos com a sua conta. A escolha foi aplicada, mas **não do jeito combinado**: ela ficou numa única barra recolhida no alto da tela ("O que os anciãos preenchem 18/18"), acima do "Recolher tudo", e só aparece depois de escolher um modelo. Dentro das partes (Refeições, Pastoreio, Meio de semana…), onde você procura, tudo continua como antes. No Campo as caixinhas ficam ao lado de cada campo, dentro de "A ser preenchido pelos anciãos" — e era isso que o plano mostrava. Foi falha minha na forma de entregar.

A regra por trás já funciona e foi conferida (campo não pedido some para os anciãos, nada é apagado). Falta corrigir **onde e como** a escolha aparece.

## Como vai ficar

A barra do alto sai. As caixinhas passam para dentro de cada bloco "A ser preenchido pelos anciãos", no mesmo desenho do Campo.

```text
┌───────────────────────────────────┐
│ ‹ Modelos · Programação           │
│ Refeições · Qua                   │
│ ┌───────────────────────────────┐ │
│ │ Almoço · 12:00              ⌃ │ │
│ │ Tipo [Almoço ▾]  Hora [12:00] │ │
│ │                               │ │
│ │ A ser preenchido pelos        │ │
│ │ anciãos                 2/3 ⌃ │ │
│ │ Marque o que os anciãos devem │ │
│ │ preencher. Vale para todas as │ │
│ │ refeições deste modelo.       │ │
│ │ 🔒 Anfitrião · sempre pedido  │ │
│ │    [                        ] │ │
│ │ ☑ Local                       │ │
│ │    [                        ] │ │
│ │ ☐ Telefone de contato         │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘

┌───────────────────────────────────┐
│ ‹ Modelos · Anciãos               │
│ VISITAS DE PASTOREIO            ⌃ │
│ ┌───────────────────────────────┐ │
│ │ A ser preenchido pelos        │ │
│ │ anciãos                 4/5 ⌃ │ │
│ │ ☑ Ancião/S.M acompanhante     │ │
│ │ 🔒 Família/Irmão(ã)           │ │
│ │ ☑ Endereço                    │ │
│ │ ☐ Membros da Família          │ │
│ │ ☑ Informações Espirituais e   │ │
│ │   Pessoais das ovelhas        │ │
│ └───────────────────────────────┘ │
│ ENCORAJAMENTO              5/5  ⌄ │
└───────────────────────────────────┘
```

Onde as caixinhas aparecem:

| Modelo | Parte | Campos |
|---|---|---|
| Programação | Refeições | Anfitrião 🔒, Local, Telefone de contato |
| Programação | Transporte | Motorista 🔒, Telefone de contato, Observações |
| Programação | Estudos e revisitas | Acompanhante 🔒, Ponto de encontro, Telefone de contato |
| Reuniões | Meio de semana | Presidente, Oração final |
| Reuniões | Fim de semana | Presidente |
| Reuniões | Pioneiros | Oração inicial, Oração final, Local |
| Reuniões | Anciãos e servos | Oração inicial, Oração final, Local |
| Anciãos | Pastoreio | Acompanhante, Família/Irmão(ã) 🔒, Endereço, Membros da Família, Informações espirituais |
| Anciãos | Encorajamento | Nome 🔒, Endereço, Contato, Problemas de saúde, Informações espirituais |
| Anciãos | Recomendações | Nome completo 🔒, Membros da família, Grupo de campo, Informações |
| Anciãos | Assuntos locais | Quem indicou, Tema 🔒, Fontes, Informações |
| Perguntas | — | uma chave "Pedir resposta/observação dos anciãos" no cartão do modelo |
| Campo | — | fica como está |

Regras (as mesmas já aprovadas):
- Desmarcar esconde o campo dos anciãos; o texto já escrito fica guardado e o superintendente continua vendo, com o selo "Oculto para os anciãos".
- Campo com 🔒 identifica o registro e fica sempre pedido.
- A escolha vale para a parte inteira do modelo (todas as refeições, todos os pastoreios), não item por item; marcar num item reflete na hora nos outros. O Campo continua item por item, como já era.
- O contador "2/3" passa a contar só os campos marcados.
- Modelos e visitas sem escolha continuam mostrando tudo.
- O bloco abre sozinho na primeira vez, para a opção não ficar escondida.
- Funciona sem internet (guarda no aparelho e sobe depois), como hoje.

## Detalhes técnicos

- Novo `RequestedFieldsContext` (provider por modelo aberto): lê/grava `requested_fields` pelo mesmo caminho do `RequestedFieldsPicker` (`getTemplateRequestedFields`, ação `features.requested` na fila, coalesce por modelo); expõe `picked(part, field)`, `toggle(part, field)` e `locked(part, field)`.
- Novo `AskCheckField` (checkbox ou cadeado + rótulo + filho só quando marcado), usado dentro dos `EldersFillSection` existentes de `_app.modelos.tsx` (estudo, refeição, transporte), `_app.modelo-reunioes-discursos.tsx` (meio, fim, pioneiros, anciãos) e nos eventos por seção de `_app.modelo-programacao-ancioes.tsx`; chave única em `_app.checklist-modelos.tsx`.
- Onde hoje não há bloco "A ser preenchido pelos anciãos" (seções do modelo dos anciãos, presidente do fim de semana), criar o bloco com `EldersFillSection defaultOpen`.
- Remover as quatro chamadas `<RequestedFieldsPicker>` do alto das telas; o componente passa a ser só o provider (sem tabela nova, sem migração; `visit-features.ts` não muda).
- Contadores `filled/total` dos blocos calculados com `countAsked`.
- Ajuda e textos pt/en/es ajustados ("Vale para todas as … deste modelo").
- Conferência no navegador (393×687) nos quatro modelos: caixinhas visíveis dentro da parte, desmarcar/recarregar mantém, e o acesso dos anciãos pelo código esconde o campo; depois devolver tudo ao padrão. Testes existentes de `visit-features` continuam valendo.
- Entra na 6.1.5 (57), ainda não publicada.
