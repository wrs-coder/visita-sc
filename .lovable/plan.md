# Recolher/expandir igual nos quatro modos da Pauta

Objetivo: tudo o que já foi feito (tópicos, cartões internos, grupos do Analisador, faixa de abas do topo do SC) e o ajuste atual (card de Modos e card do Cabeçalho/Tela cheia) funcionam igual em Leitura, Preparar, Montar e Tela cheia.

## O que muda

1. Card de Modos (Leitura | Preparar | Montar) recolhível; recolhido mostra "📖 Modo: Leitura" (ou o modo ativo). Continua clicável para trocar de modo quando aberto.
2. Card do Cabeçalho (título, versículos, Tela cheia, Tópicos, Atualizar) recolhível; recolhido mostra "📋 Pauta · Congregação".
3. Preparar e Montar: mesmos tópicos e cartões recolhíveis da Leitura (com resumo curto, ex.: "3 links · 1 anexo"). Em Montar, a setinha não atrapalha arrastar/ordenar.
4. Tela cheia: tópicos, cartões internos, anexos e grupos do Analisador ganham a mesma setinha, usando o mesmo estado salvo — fechar na Leitura fecha na Tela cheia e vice-versa.
5. Tudo só para o SC na faixa do topo; anciãos mantêm o topo como está, mas tópicos e cartões recolhem para todos (já era a regra).

```text
Tela cheia                         Montar
┌───────────────────────────┐      ┌───────────────────────────┐
│ 1. Pastoreio      12:00 ⌃ │      │ ≡ 1. Pastoreio         ⌄ │
│ ▸ Fontes · 3 links     ⌄ │      │ ≡ 2. Pioneiros         ⌃ │
│ ▾ Anotações            ⌃ │      │   ▸ Anotações  · 2     ⌄ │
│   texto...                │      │   ▸ Recomendações      ⌄ │
│ ▸ Resumo dos grupos    ⌄ │      │ [+ Cartão]                │
└───────────────────────────┘      └───────────────────────────┘
```

## Detalhes técnicos

- Primeiro passo: conferir em cada modo (read/prepare/build e ElderAgendaFullscreen) quais blocos já usam o mapa agenda-open (chaves card:/grp:) — a busca inicial não encontrou uso dele na Tela cheia.
- Extrair um componente/hook compartilhado de cabeçalho recolhível (estado device-local por visita, chaves card:, grp:, top:modes, top:header) e usá-lo nas quatro renderizações.
- Conteúdo recolhido fica escondido, nunca desmontado (rascunhos e campos não salvos sobrevivem).
- Nada muda no payload, published_payload nem na visão dos anciãos além dos tópicos/cartões.
- Testes: unidade do hook de estado; Playwright percorrendo os quatro modos recolhendo/expandindo e confirmando que o estado persiste entre Leitura e Tela cheia.

---

# Analisador de Congregações: dados S-88, Pauta, recolher e novo visual

Tudo dentro de public/ferramentas/Analisador, seguindo instructions-ferramentas.md; o Visita SC só é tocado se a importação de subcards precisar (ver item 3).

## 1. Assistência às reuniões (S-88)

Mostrar lado a lado quem assiste e quem poderia assistir:
- Potencial = todos os publicadores (inclui pioneiros auxiliares e regulares, anciãos e servos) + estudos bíblicos.
- Card mostra: média de assistência, potencial e % de presença (verde ≥ 80%, laranja 60–79%, vermelho < 60%).

## 2. Botões de envio

"📡 Enviar sem fio" e "📲 Compartilhar neste aparelho" saem de Back-up e passam a aparecer ao tocar "🔄 Enviar para a Pauta". Back-up fica só com salvar/abrir .json.

## 3. .visitasc com subcards

Os cards "Progresso da visita" e "Análise da congregação" são exportados divididos em subcards (ex.: Progresso → Resumo, Gráficos, Tabela; Análise → Totais gerais + um por grupo), cada um com contagem, como os widgets. No Visita SC, ao importar, o SC marca quais subcards entram na Pauta.
Primeiro passo: confirmar em analysis-import.ts se a seleção por página já existe; se sim, só o Analisador muda.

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
