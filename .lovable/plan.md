# Extensão JW Hub — reconhecer anciãos com mais de um selo

## O que aconteceu

Conferi o leitor da extensão e as duas fotos.

1. **Foto 1 — "A página contém pessoas que não são anciãos" (60 de 119 reconhecidos).**
   A sua suspeita tem fundamento. A extensão lê todos os selos de uma pessoa como um texto só. Quando há dois selos, eles chegam grudados ("PioneiroAncião") e a palavra "Ancião" deixa de ser reconhecida. Com um selo só funciona — por isso 60 passaram e 59 ficaram de fora.
   Não consigo abrir a sua página do JW Hub, então a confirmação final será o seu novo teste.

2. **Foto 2 — "Não foi possível ler esta página".**
   Não é erro de leitura: é o texto que a janela mostra ao abrir, antes de tocar em "Conferir novamente" ("Nenhum dado é enviado agora"). O texto engana e será trocado.

## O que será feito

1. **Ler cada selo separadamente.** Basta um dos selos ser "Ancião" (pt), "Elder" (en) ou "Anciano" (es), em qualquer ordem e junto de "Pioneiro" ou outros.
2. **Conferir sozinha ao abrir.** Abrir a janela já é um toque seu, então a leitura começa na hora; "Conferir novamente" continua igual.
3. **Aviso mais claro quando sobrar alguém sem selo.** Mostrar quantos e os primeiros nomes, só na janela (nada é enviado), para sabermos exatamente quem ficou de fora.
4. **Nada mais muda:** continua bloqueando lista incompleta, sem ler senha ou sessão, e o arquivo gerado tem o mesmo formato. O Visita SC, a importação e o Android não são tocados.

## Como ficará a janela

```text
┌──────────────────────────────┐
│ SC  Visita SC                │
│     Lista de anciãos         │
│ ┌──────────────────────────┐ │
│ │ JW HUB                   │ │
│ │ Lista completa           │ │
│ │ Carregados: 119 de 119   │ │
│ │ Gere o arquivo e confira │ │
│ │ tudo no Visita SC.       │ │
│ │ 119 anciãos · 10 congr.  │ │
│ └──────────────────────────┘ │
│ [Conferir novamente][Gerar]  │
└──────────────────────────────┘

Se ainda sobrar alguém:
│ 3 pessoas sem selo de ancião:│
│ Silva, João · Costa, Pedro…  │
```

## Depois da entrega

Será preciso baixar o ZIP de novo pelo botão "Extensão JW Hub · baixar e instalar", substituir a pasta e tocar em "Atualizar" na tela de extensões do Chrome/Edge.

## Detalhes técnicos

- `extension/visita-sc-jwhub/reader-core.js`: `isElder` passa a testar cada elemento-folha dentro de `.badges` (e o texto inteiro como reserva, sem exigir limite de palavra no início); `readDocument` devolve `otherNames` (até 5 nomes visíveis dos cartões sem selo).
- `popup.js`: `scan()` ao abrir; texto inicial neutro ("Conferindo…"); mensagem `nonElders` com quantidade e nomes.
- `manifest.json`: versão 1.0.1; regerar `public/extensoes/visita-sc-jwhub.zip`.
- `src/lib/jwhub-extension.test.ts`: casos novos — dois selos grudados (Pioneiro+Ancião nas duas ordens), en/es, pessoa só com "Pioneiro" continua bloqueando, `otherNames` preenchido.
- `roadmap.md`: registrar a correção; validação na página real continua pendente.
