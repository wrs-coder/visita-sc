# Analisador — cards duplos compactos e cards inteligentes

Só o Analisador muda. O Visita SC, o Conversor, o Android e os dados guardados ficam como estão. É um pacote único.

## 1. Card duplo do tamanho de um card normal

Hoje cada metade tem a altura de um card inteiro, por isso o card duplo fica com o dobro da altura. Cada metade passa a ter metade da altura, com número e texto menores, para o card duplo ficar igual ao card vizinho (como na sua imagem).

```text
ANTES                         DEPOIS
┌──────────┐ ┌──────────┐     ┌──────────┐ ┌──────────┐
│ 11 ›     │ │ 22 ›     │     │ 11 ›     │ │ 22 ›     │
│ Anciãos  │ │ Pioneiros│     │ Anciãos  │ │ Pioneiros│
│          │ │ regulares│     ├──────────┤ │ regulares│
├──────────┤ │ 3 Anciãos│     │ 4 ›      │ │ 3 Anciãos│
│ 4 ›      │ └──────────┘     │ Servos   │ └──────────┘
│ Servos   │                  └──────────┘
│          │
└──────────┘
```

Cada metade continua com o seu próprio toque.

## 2. "Pioneiros auxiliares diferentes" inteligente

- Subtítulo com quantos são Anciãos e Servos ministeriais (ex.: "2 Anciãos; 1 Servo ministerial").
- Ao abrir, pílulas no topo: **Todos · Ancião · S. Ministerial**. Pode marcar mais de uma; "Todos" limpa as outras.
- O card "Anciãos e servos como P.A." sai da tela, porque a informação passa a estar aqui.

```text
┌─ Pioneiros auxiliares diferentes ─┐
│ (Todos) (Ancião) (S. Ministerial) │
│ ───────────────────────────────── │
│ João Silva · Grupo 2              │
│ Ancião · P.A. em mar, abr         │
│ ...                               │
└───────────────────────────────────┘
```

## 3. Card duplo "Irregulares" em cima e "Inativos" embaixo

- Em cima: Irregulares (como hoje).
- Embaixo: Inativos da área aberta (no Geral, toda a congregação; num grupo, os que pertenciam a ele). Ao tocar, abre a lista com o motivo de cada um, usando a mesma regra de inativos que já existe.

## 4. "Dirigem estudos" inteligente

- Subtítulo: "Sem estudos: 2 Anciãos; 1 Servo ministerial" (some quando não há ninguém).
- Ao abrir, a lista normal aparece e no topo há a pílula **Anciãos e servos sem estudos**. Ao tocar nela, aparece a mesma lista que o card antigo mostrava; tocar de novo volta à lista normal.
- O card "Anciãos e servos sem estudos" sai da tela. Vale também na aba Pioneiros.

## 5. Card duplo "Pioneiros auxiliares diferentes" + "Pioneiros regulares"

No Geral os dois ficam no mesmo card, auxiliares em cima e regulares embaixo, cada um com o seu subtítulo. Nos grupos, onde não existe o card de pioneiros regulares, o de auxiliares fica sozinho.

## Como fica o resumo Geral

```text
┌────────────┐ ┌────────────┐
│ Anciãos    │ │ Batizados  │
├────────────┤ ├────────────┤
│ Servos     │ │ Não batiz. │
└────────────┘ └────────────┘
┌────────────┐ ┌────────────┐
│ Novos bat. │ │ P. auxil.  │
├────────────┤ ├────────────┤
│ Novos publ.│ │ P. regul.  │
└────────────┘ └────────────┘
┌────────────┐ ┌────────────┐
│ Irregulares│ │ Dirigem    │
├────────────┤ │ estudos    │
│ Inativos   │ │ Sem est.: …│
└────────────┘ └────────────┘
┌────────────┐
│ Petição A-2│
└────────────┘
```

De 9 cards na tela para 7, todos com a mesma altura. No computador a mesma ordem aparece em 4 colunas.

## O que não muda

- Os números, as regras de cálculo, os cartões, o Back-up e o uso sem internet.
- O PDF dos grupos e o "Enviar para a Pauta" continuam trazendo "Anciãos e servos como P.A." e "Anciãos e servos sem estudos" como hoje, com a mesma opção de incluir ou não. A mudança é só na tela do resumo.

## Detalhes técnicos

- `style.css`: `.half` sem `min-height:76px`, padding e fonte menores; pílulas de filtro reutilizando o estilo de pílula existente.
- `app.js`: `DUO` passa a `[elder,ms] [bap,unbap] [newBap,newUnbap] [aux,rpAll] [irregular,inactive] [elderRp,msRp]`; `apptAux` e `apptNoStudies` ficam fora da tela mas continuam em `A.TILES` para PDF e Pauta; metades "rpAll" e "inactive" montadas a partir de `rpSum()` e de `INFO` (sem novo cálculo); `openList` ganha os filtros de `aux` (função lida do detalhe do item, como `apptSub`) e a pílula de `studies` que mostra `r.lists.apptNoStudies`.
- `analyzer.js`: pequeno auxiliar para a função (Ancião/Servo) de um item de lista, reutilizado por `apptSub`.
- Versão `?v=39` / `analisador-v39` no HTML e no worker juntos.
- Testes em `ferramentas-testes` para subtítulos, filtros e lista de inativos por área; rodar a bateria completa; conferência no navegador em celular e computador sem capturas de imagem.
- Atualizar a memória dos cards compactos e o `AGENTS.md` do Analisador.
