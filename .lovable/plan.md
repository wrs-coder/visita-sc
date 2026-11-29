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
