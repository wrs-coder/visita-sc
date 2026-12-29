# Extensão JW Hub — reconhecer os filtros de verdade

## O que o trecho mostrou

Sim, melhora bastante. O trecho traz três informações seguras:

1. **Pílulas dos filtros ativos** — cada filtro aparece como uma pílula com o texto ("Ancião", "Petição … (A-2)", "Cidade do Sequele 02").
2. **Contador "Filtros ativos: 3"** — permite conferir se li todas as pílulas.
3. **Botões rápidos** (Ancião, Servo ministerial, Pioneiro regular) — o que está ligado tem uma marca própria, e a **posição** dos três é a mesma em qualquer idioma.

Hoje a extensão tenta adivinhar o filtro de forma genérica. Com isso ela passa a ler exatamente esses três pontos.

## O que muda (só a extensão, versão 1.2.0)

1. **Tipo da lista reconhecido com segurança**
   - Ancião / Servo ministerial / Pioneiro regular: pelo botão rápido ligado (funciona em qualquer idioma) e pela pílula.
   - Petição A-2: pela pílula que contém "(A-2)".
   - Só sugere quando há **um único** filtro de tipo e o contador confere com as pílulas lidas.
2. **A janela mostra os filtros ativos**, incluindo as congregações escolhidas, para você conferir antes de gerar.
3. **Avisos novos**
   - **Sem filtro nenhum:** "A página mostra todas as pessoas" — o arquivo do Visita SC fica bloqueado, para não liberar acesso a quem não é ancião.
   - **Dois filtros de tipo juntos** (ex.: Petição A-2 + Ancião): avisa que a lista é a combinação dos dois e pede que você escolha o tipo.
   - **Tipo escolhido diferente do filtro:** aviso em âmbar; o arquivo do Visita SC só sai quando o filtro Ancião está ativo.
   - Se a extensão não encontrar a área de filtros (página mudou), tudo continua como hoje: você escolhe o tipo.
4. **O arquivo guarda os filtros usados** (só os textos das pílulas), para ficar registrado de onde a lista veio. Os formatos atuais continuam válidos.

```text
┌──────────────────────────────┐
│ SC  Visita SC · JW Hub       │
│ ┌──────────────────────────┐ │
│ │ Lista completa           │ │
│ │ Carregados: 12 de 12     │ │
│ │ 12 pessoas · 1 congreg.  │ │
│ │ Filtros ativos (2):      │ │
│ │ Ancião · Cid. Sequele 02 │ │
│ └──────────────────────────┘ │
│ Esta lista é de:             │
│ (●) Anciãos   ← pelo filtro  │
│ ( ) Servos ministeriais      │
│ ( ) Pioneiros regulares      │
│ ( ) Petição A-2              │
│ [ Arquivo para o Visita SC ] │
│ [ Arquivo para o Analisador ]│
│ [    Conferir novamente    ] │
└──────────────────────────────┘

Sem filtro:
│ ⚠ Nenhum filtro ativo: a     │
│ página mostra todas as       │
│ pessoas. Aplique o filtro.   │
```

O Visita SC, o Analisador e o Android não mudam neste pacote.

## Depois da entrega

Publicar o site, baixar o ZIP de novo, substituir a pasta e tocar em "Atualizar" na tela de extensões.

## Ideia opcional

- Mostrar no Analisador e no Visita SC, na conferência da importação, a linha "Filtros usados: …" lida do arquivo (exigiria Analisador versão 59).

## Detalhes técnicos

- `reader-core.js`: trocar a heurística de `detectFilter` por `readFilters(doc)` → `{ found, pills[], declared, quick[] , kinds[], suggestedKind }`:
  - pílulas: `ptrn-pills .pill__text` (inclusive com `details` fechado); `declared` = número em `ptrn-pills p.text-normal`; se `declared !== pills.length`, não sugere.
  - botões rápidos: os três primeiros `button.button` de `.grid.buttons`; ligado = classe `bg-p100` (desligado `bg-g0`); posição 0/1/2 = elder/ms/rp.
  - A-2: pílula com `(A-2)` ou os textos já conhecidos pt/en.
  - `kinds` = união (sem repetir) de botões ligados e pílulas reconhecidas; `suggestedKind` só com exatamente um.
- `readDocument` devolve `filters`; `eldersReason` ganha `noFilter` e `notElderFilter` (apenas quando `found`).
- `buildExport`: acrescenta `filters: string[]` (até 20 textos, 120 caracteres) nos dois arquivos; `parseJwHubElderList` e `jwhub-list.js` já ignoram chaves extras (confirmar com teste).
- `popup.html/js/css`: linha "Filtros ativos", avisos em âmbar, textos dos novos motivos; manifest 1.2.0; regerar `public/extensoes/visita-sc-jwhub.zip`.
- Testes (`src/lib/jwhub-extension.test.ts`) com o trecho real sanitizado: um filtro; filtro + congregação; A-2 + Ancião (não sugere); sem filtro (bloqueia Visita SC); contador divergente; botão ligado em outro idioma; página sem área de filtros (comportamento atual); arquivos com `filters` aceitos pelos dois leitores.
- `README.md`, `extension/AGENTS.md`, `roadmap.md` (fechar o item do reconhecimento do filtro) e memória.
