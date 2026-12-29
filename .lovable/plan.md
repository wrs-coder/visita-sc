# Extensão JW Hub — filtros de verdade e designações de cada pessoa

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

## Designações de cada pessoa (extensão + Analisador versão 59)

1. **A extensão lê, de cada pessoa, o que ela é:** Ancião, Servo ministerial e Pioneiro regular (pelos selos, lidos um a um, e pelo campo "Modalidades"). Isso vale para qualquer lista — Petição A-2, Pioneiros regulares, Anciãos ou Servos.
   - O seu exemplo confirmou o formato: cada selo vem separado ("Secretário", "Pioneiro", "Ancião", "Servo ministerial"). "Ancião" e "Servo ministerial" vêm do selo. O selo "Pioneiro" sozinho não diz qual tipo, então **pioneiro regular** só é marcado quando o campo "Modalidades" da pessoa diz "Pioneiro regular". Outros selos (ex.: "Secretário") são ignorados.
   - Os selos **não bloqueiam** nada: se a extensão não reconhecer um selo (outro idioma), a pessoa segue na lista sem designação e a janela avisa quantas ficaram assim.
2. **O arquivo do Analisador leva nome, congregação e designações.** Continua sem e-mail, telefone ou idade.
3. **No Analisador, importar nunca cria cartão S-21.** Cada nome é ligado a um cartão que já existe (mesma regra da Petição A-2: nome igual liga direto; parecido só quando é único; o resto fica "sem cartão" para você vincular).
4. **Diferença vira alerta, nunca alteração automática:**
   - no JW Hub é ancião/servo e o cartão não está marcado (ou o contrário);
   - no JW Hub é pioneiro regular e o cartão não está como pioneiro (ou o contrário).
   O alerta aparece no cartão "Conferência com o JW Hub", na lista da Petição A-2 e na conferência antes de confirmar a importação.
5. **Petição A-2:** cada pessoa passa a mostrar a designação que veio do JW Hub ao lado da que está no cartão.
6. Corrigir continua igual: "Marcar/Desmarcar" com confirmação para ancião e servo; pioneiro regular se ajusta no cartão S-21. Relatórios, horas, totais, PDF e Pauta não mudam.

```text
┌ Petição A-2 · Geral ──────────────────┐
│ José Amadeu ›            Grupo 2      │
│ Ancião · Pioneiro regular             │
│                                       │
│ Carlos Costa ›           Grupo 1      │
│ ⚠ JW Hub: Ancião · cartão: sem        │
│   designação              [Marcar]    │
│                                       │
│ SEM CARTÃO VINCULADO (1)              │
│ Nunes, Zé · Servo ministerial         │
│ Vincular a [ Escolher pessoa…      ▾] │
└───────────────────────────────────────┘
```

O Visita SC e o Android não mudam neste pacote. Arquivos já gerados pela versão anterior continuam aceitos.

## Depois da entrega

Publicar o site, baixar o ZIP de novo, substituir a pasta e tocar em "Atualizar" na tela de extensões. No Analisador, "Buscar atualização".

## Ideia opcional

- Mostrar no Analisador, na conferência da importação, a linha "Filtros usados: …" lida do arquivo.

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
- Designações: `readDocument` guarda em cada pessoa `roles` (subconjunto de `elder`, `ms`, `rp`) lendo cada folha de `.badges` separadamente (pt/en/es) e o `dd` do par "Modalidades" (pioneiro regular); `rolesUnknown` conta cartões com selo não reconhecido. Nada disso entra em `reason`.
- Arquivo do Analisador passa a `visita-sc-jwhub-list` versão 2: `groups[].people: [{ name, roles }]`; `jwhub-list.js` aceita v1 (`names`) e v2. O arquivo do Visita SC não muda.
- Analisador: `state.jwhub[kind].list` e `state.a2.list` guardam `roles` opcionais (ausente = desconhecido, sem alerta); `jwhubCompare` ganha, por pessoa ligada, `hubRoles` × cartão e uma lista `roleDiffs`; `a2Summary` devolve `hubRoles`/`diff` por item sem mudar contagens; `openA2`, `Jwhub.open` e a conferência de importação mostram os alertas. Nenhuma função de importação chama `placeCard`. Versão 59 nos seis pontos e nas listas offline.
- Testes: selos lidos um a um (Pioneiro+Ancião), Modalidades, selo desconhecido não bloqueia; v1 e v2 aceitos; importação não cria cartão; alertas de diferença nos três tipos e na A-2; análises e back-ups antigos abrem iguais; PDF e Pauta sem mudança.
- `instructions-ferramentas.md`, `AGENTS.md` do Analisador, `roadmap.md` (inclui este pedido) e memória da extensão.
- Estrutura real dos selos (exemplo de 29/12): `ptrn-badges ul.badges li.list__item > span.badge > span`; os testes usam esse trecho sanitizado com três pessoas (Secretário+Pioneiro+Ancião, Pioneiro, Servo ministerial).
