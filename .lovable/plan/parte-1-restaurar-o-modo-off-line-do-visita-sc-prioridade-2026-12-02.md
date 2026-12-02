# Parte 1 — Restaurar o modo off-line do Visita SC (prioridade)

Objetivo: voltar ao comportamento de 6–8 de novembro. Com dados no aparelho, toda tela abre na hora, com Wi-Fi bom, sinal fraco ou modo avião, e nada some ao trocar de tela.

## O que muda

1. Remover a trava de segurança nova: o espelho do aparelho volta a responder sempre que tiver a tabela, sem exigir a confirmação de "sincronização completa".
2. A nuvem atualiza em segundo plano, com tempo limite, e só substitui o que está na tela quando chegar resposta válida; falha ou demora nunca esvazia congregações e visitas.
3. Após atualizar o app pela Play Store, o espelho antigo continua valendo (sem precisar sincronizar de novo).

## Detalhes técnicos

- local-first-fetch.ts: em answerFromMirror, retirar o requisito isTableComplete introduzido no commit 0a3fb47e; manter markTableComplete só como informação.
- Conferir dashboard, configuracoes, congregacoes e cronograma para não zerar o estado enquanto a rede responde.
- Testes: unidade do answerFromMirror (espelho sem marca responde online); Playwright navegando entre telas com rede lenta simulada e com rede desligada, confirmando que os dados ficam visíveis.
- Gerar nova versão Android pelos scripts com check-shell-fresh.

---

# Parte 2 — Analisador de Congregações: dados S-88, Pauta, recolher e novo visual

Tudo dentro de public/ferramentas/Analisador, seguindo instructions-ferramentas.md; o Visita SC só é tocado se a importação de subcards precisar (ver item 3).

## 1. Assistência às reuniões (S-88)

Mostrar lado a lado quem assiste e quem poderia assistir:
- Potencial = todos os publicadores (inclui pioneiros auxiliares e regulares, anciãos e servos) + estudos bíblicos.
- Card mostra: média de assistência, potencial e % de presença (verde ≥ 80%, laranja 60–79%, vermelho < 60%).

## 2. Botões de envio

"📡 Enviar sem fio" e "📲 Compartilhar neste aparelho" saem de Back-up e passam a aparecer ao tocar "🔄 Enviar para a Pauta". Back-up fica só com salvar/abrir .json.

## 3. .visitasc com subcards

Os cards "Progresso da visita" e "Análise da congregação" são exportados divididos em subcards (ex.: Progresso → Resumo, Gráficos, Tabela; Análise → Totais gerais + um por grupo), cada um com contagem, como os widgets. No Visita SC, ao importar, o SC marca quais subcards entram na Pauta.
- Os totais mensais de cada grupo aparecem nos dois lugares: dentro do subcard "Resumo do grupo" e também como subcard no card "Totais gerais". Nada se anula: o SC marca o que quer (ex.: Resumos dos grupos já com totais mensais + em Totais gerais só a congregação e os pioneiros).
- O SC pode reordenar os subcards (arrastar ≡) e movê-los para outro card (ex.: levar "Assistência às reuniões" para dentro de "Totais gerais").
- Com muitos subcards, a lista quebra em linhas e fica recolhível ("+ 6 subcards ⌄").
Primeiro passo: confirmar em analysis-import.ts o que a importação já permite; o restante é feito lá sem alterar Pautas já salvas.

```text
┌───────────────────────────┐
│ Importar: Análise (9)     │
│ ▾ Totais gerais           │
│   ≡ ☑ Congregação         │
│   ≡ ☑ Pioneiros           │
│   ≡ ☐ Grupo Centro (mês)  │
│   ≡ ☑ Assistência (movido)│
│ ▾ Resumo dos grupos       │
│   ≡ ☑ Centro + mensais    │
│ + 6 subcards           ⌄ │
│        [ Inserir na Pauta ]│
└───────────────────────────┘
```

## 4. Listas recolhíveis

Falhas de informação, possíveis irregulares, irregulares, perigo de inatividade e inativos viram blocos recolher/expandir com contagem no título; estado salvo no aparelho.

## 5. Visual e fluidez

- Cor tema igual ao Visita SC (mesmo azul).
- Tela inicial: ícone + "Analisador de Congregações" e lista de botões principais; ícone sempre junto do título.
- Barra inferior fixa estilo Telegram/Instagram (Início, Analisar, Progresso, Pauta, Mais) no lugar dos botões do topo, deixando o deslizar mais leve.

```text
┌───────────────────────────┐   ┌───────────────────────────┐
│ [ícone] Analisador de     │   │ [ícone] Analisador        │
│         Congregações      │   │ ▸ Irregulares · 4      ⌄ │
│                           │   │ ▾ Inativos · 2         ⌃ │
│ [📁 Nova análise        ] │   │   Fulano ...              │
│ [⚖️ Progresso           ] │   │ S-88: 78 de 112 (70%) 🟠  │
│ [🔄 Enviar para a Pauta ] │   │                           │
│ [📤 Back-up             ] │   │                           │
├───────────────────────────┤   ├───────────────────────────┤
│ 🏠   📊   ⚖️   🔄   ⋯     │   │ 🏠   📊   ⚖️   🔄   ⋯     │
└───────────────────────────┘   └───────────────────────────┘
```

## Detalhes técnicos

- Engasgo: trocar animações de deslize por transform/opacity com will-change, remover sombras/blur pesados durante o scroll, passive listeners; medir antes/depois no Playwright.
- Potencial S-88 calculado em analyzer.js (função pura) com teste em ferramentas-testes.
- Subcards: cada página da seção vira item selecionável no payload (sem quebrar arquivos antigos).
- Recolher: details/summary ou classe, conteúdo escondido sem desmontar; localStorage.
- Cache do sw.js incrementado; testes das ferramentas rodando; checagem visual em 393×687.
