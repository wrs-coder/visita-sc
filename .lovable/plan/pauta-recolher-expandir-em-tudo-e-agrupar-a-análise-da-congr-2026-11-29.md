# Pauta: recolher/expandir em tudo e agrupar a Análise da congregação

## O que muda (em palavras simples)

1. Todo cartão dentro de um tópico ganha a setinha de recolher/expandir, igual aos Anexos: Fontes de matéria, Anotações, Recomendações, Assunto local, Respostas dos anciãos, Nota privada e Análise da congregação. Recolhido, mostra só o título e um resumo curto (ex.: "3 links", "2 anexos").
2. Cartões do Analisador no mesmo tópico ficam juntos sob um título "Análise da congregação", com um subcartão para cada parte (Resumo dos grupos, Totais mensais, Pioneiros regulares...), cada um recolhível.
   Se o tópico tiver só um cartão do Analisador, o título é o próprio nome dele (ex.: "Totais mensais"), sem "Análise da congregação".
3. Também recolhem: cada tópico (onde ainda faltar) e a faixa de pílulas do topo (Anciãos · Pauta · Refeições...). Recolhida, vira uma linha fina com o nome da tela atual e a setinha. Isso vale só para o superintendente; para os anciãos o topo continua como está hoje.

A escolha de aberto/fechado fica só no seu aparelho. Nada do que foi salvo ou enviado aos anciãos muda, e pautas antigas abrem igual.

## Prévia

```text
┌───────────────────────────────┐
│ Pauta · Visita    ▾ recolher  │  ← faixa das pílulas
│ (Anciãos)(Pauta)(Refeições)…  │
├───────────────────────────────┤
│ 3. Análise da congregação   ▾ │  ← tópico
│ ┌───────────────────────────┐ │
│ │ 📖 FONTES DE MATÉRIA    ▸ │ │  recolhido
│ │    3 links · 1 anexo      │ │
│ └───────────────────────────┘ │
│ ┌───────────────────────────┐ │
│ │ 📊 ANÁLISE DA CONGREG.  ▾ │ │  cartão-mãe
│ │ ┌───────────────────────┐ │ │
│ │ │ Resumo dos grupos   ▾ │ │ │
│ │ │ (G1)(G2)(G3)(Geral)   │ │ │
│ │ └───────────────────────┘ │ │
│ │ ┌───────────────────────┐ │ │
│ │ │ Totais mensais (10) ▸ │ │ │
│ │ └───────────────────────┘ │ │
│ │ ┌───────────────────────┐ │ │
│ │ │ Pioneiros regulares ▸ │ │ │
│ │ └───────────────────────┘ │ │
│ └───────────────────────────┘ │
├───────────────────────────────┤
│ 5. Recomendações            ▾ │
│ ┌───────────────────────────┐ │
│ │ 📊 TOTAIS MENSAIS       ▸ │ │  ← sozinho no tópico:
│ └───────────────────────────┘ │     leva só o seu nome
└───────────────────────────────┘

Topo recolhido:
┌───────────────────────────────┐
│ Pauta                       ▸ │
└───────────────────────────────┘
```

## Detalhes técnicos

- `ElderAgendaView.tsx` `cardView`: cabeçalho vira botão com chevron (aria-expanded); estado em localStorage `visita-sc:agenda-card-closed` (mapa por card id). Corpo escondido com `hidden`, nunca desmontado (rascunhos e editores sobrevivem). Resumo curto calculado do próprio cartão.
- Agrupamento só na exibição: no render do bloco, cartões `analysis` consecutivos (mesmo bloco) com 2+ itens são envolvidos por um cartão-mãe "Análise da congregação"; cada subcartão usa `section.title` (com contagem, como hoje). Com 1 só, o rótulo do cartão passa a ser `section.title`. `CARD_TYPE_LABEL` e dados salvos não mudam; vale também para modo leitura, tela cheia (`ElderAgendaFullscreen.tsx`) e lista do modo Preparar. Recolher interno atual do `AnalysisCard` é substituído pelo do subcartão (mesmo id, preferência antiga migrada na leitura).
- Tópicos: conferir em leitura, edição e tela cheia que todos usam o toggle existente (`openKey`); completar onde faltar.
- `visit-week/VisitProgramTabs.tsx`: botão de recolher a faixa de pílulas, estado em localStorage `visita-sc:program-tabs-closed`; recolhida mostra a pílula ativa. Botão aparece só para o perfil superintendente (anciãos e convidados mantêm o topo atual). Afeta todas as telas da visita do SC, sem mudar rotas.
- PDF da pauta não muda (recolher é só da tela).
- Testes: helper puro `groupAnalysisCards(cards)` com teste (2+ → grupo; 1 → título próprio; tópicos diferentes separados). Conferência em Playwright 393px: recolher/expandir cartão, grupo e faixa do topo. Registrar regra no AGENTS.md.
