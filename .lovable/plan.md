# Pauta dos anciãos: cartões por assunto local e visualização mais clara

Dois pacotes, só no app Visita SC (nada no Analisador nem no Conversor). Sem mudança no banco de dados.

## O que encontrei hoje

- No tópico "Assunto local", cada assunto já tem o seu quadro com "Quem indicou", "Fontes" e uma caixa de "Anotações".
- Os cartões "Informações adicionais dos anciãos" e "Resposta do SC" só podem ser colocados no tópico inteiro. Eles valem para todos os assuntos juntos, não para um assunto específico.
- No celular a Pauta é uma lista longa de cartões que abrem e fecham. O índice de tópicos só aparece em tablet deitado. A Tela cheia já tem "Anterior / Próximo".

## Pacote 1 — Cartões por assunto local (pedido 01)

Cada assunto local passa a aceitar os seus próprios cartões:

- Informações adicionais dos anciãos (com as perguntas e as respostas de cada ancião, igual ao cartão de hoje)
- Resposta do SC (texto e anexos, igual ao cartão de hoje)

Como funciona:

- No modo Montar, cada assunto mostra dois botões: "+ Informações dos anciãos" e "+ Resposta do SC". Tocar de novo retira (com confirmação se já houver conteúdo).
- No modo Preparar e na Leitura, esses cartões aparecem dentro do quadro do assunto, logo abaixo das Anotações.
- Os anciãos respondem dentro do assunto certo; o SC responde assunto por assunto.
- A Tela cheia, a aba Pauta do Resumo da Semana e o PDF mostram a resposta do SC junto do assunto.
- Os cartões gerais do tópico continuam existindo como hoje. Nada do que já foi escrito muda de lugar.
- Se um assunto for apagado no Programa dos anciãos, os cartões dele não se perdem: passam a aparecer como cartões soltos do tópico.

```text
┌──────────────────────────────┐
│ 4  Assunto local        10min│
│ ──────────────────────────── │
│ ┌──────────────────────────┐ │
│ │ 4.1 — Limpeza do Salão   │ │
│ │ Quem indicou: João       │ │
│ │ Fontes: od cap. 11       │ │
│ │ Anotações                │ │
│ │ [ texto…               ] │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ 👥 Informações dos   │ │ │
│ │ │    anciãos · 3 resp. │ │ │
│ │ └──────────────────────┘ │ │
│ │ ┌──────────────────────┐ │ │
│ │ │ ✍ Resposta do SC     │ │ │
│ │ │ [ texto…  📎 anexo ] │ │ │
│ │ └──────────────────────┘ │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ 4.2 — Territórios        │ │
│ │ Quem indicou: Pedro      │ │
│ │ (Montar)                 │ │
│ │ [+ Inf. dos anciãos]     │ │
│ │ [+ Resposta do SC]       │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Limite: um tópico aceita até 12 cartões no total (regra atual, mantida para não quebrar versões já instaladas). Isso cobre 5 assuntos com os dois cartões cada. Ao chegar no limite, o botão avisa em vez de falhar.

### Título livre nas "Fontes de matéria" (novo pedido 02)
No cartão "Fontes de matéria", o rótulo "Anotações" passa a ser editável nos modos Preparar e Montar: toque no nome e escreva outro título ou frase (ex.: "Pontos para comentar"). Em branco, volta a ser "Anotações". O novo nome aparece para os anciãos, na Tela cheia e no PDF.

### "Tema / Assunto" com formatação (novo pedido 03)
Em "Informações do SC", o campo "Tema / Assunto" ganha a mesma barra de formatação das anotações (negrito, itálico, sublinhado, cores, listas e versículos clicáveis). O texto já escrito continua lá.

```text
┌──────────────────────────────┐
│ ℹ INFORMAÇÕES DO SC          │
│ Tema / Assunto               │
│ [ **Zelo** pelo ministério ] │
│ ──────────────────────────── │
│ 📚 FONTES DE MATÉRIA         │
│ 📖 A Sentinela 15/2 p.15  ›  │
│ Pontos para comentar  ✎      │ ← era "Anotações"
│ [ texto…                   ] │
│ ──────────────────────────── │
│  B  I  U  🎨  ≡   (teclado)  │
└──────────────────────────────┘
```

## Pacote 2 — Visualização mais intuitiva (sugestões do pedido 02)

Quatro melhorias, pensadas para uso com uma mão durante a reunião. Todas são só de apresentação; nenhuma muda o conteúdo salvo.

### A + B. Roteiro em uma linha (não ocupa a tela)
Respondendo à sua dúvida: a lista aberta ocuparia espaço demais, sim. Por isso ela fica fechada. No topo sobra só uma linha fina e fixa com os números dos tópicos, destacando onde você está. Tocar num número leva ao tópico. Tocar em "☰" abre o Roteiro completo como folha que sobe de baixo (padrão iOS/One UI) e fecha sozinha ao escolher.

```text
 Fechado (1 linha, fixa)          Aberto (toque em ☰)
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ☰ ① ② ③ [④ Assunto local] ⑤ │ │ (pauta escurecida atrás)     │
│ ──────────────────────────── │ │ ╭──────────────────────────╮ │
│ 4.1 — Limpeza do Salão       │ │ │        ▬▬                │ │
│ Quem indicou: João           │ │ │ Roteiro · 50 min         │ │
│ …                            │ │ │ ① Encorajamento    15m ✓ │ │
│                              │ │ │ ② Cartas da filial  5m ✓ │ │
│                              │ │ │ ③ Recomendações 20m 2 👤 │ │
│                              │ │ │ ④ Assunto local 10m 3 💬 │ │
│                              │ │ │ ⑤ Leitura do SC          │ │
│                              │ │ ╰──────────────────────────╯ │
└──────────────────────────────┘ └──────────────────────────────┘
 ✓ = já tratado (marca só no seu aparelho)   💬 = respostas dos anciãos
```

### C. Leitura "limpa", com o essencial primeiro
- Cartão vazio não ocupa espaço na Leitura (aparece só em Preparar).
- Cada cartão ganha uma cor suave e um rótulo curto por tipo: do SC, dos anciãos, só você.
- Selo "Novo" nas respostas dos anciãos que chegaram depois da última vez que você abriu (controle guardado no aparelho).
- Botões "Abrir tudo / Recolher tudo" ao lado de "Tela cheia".

### D. Tela cheia como "um tópico por vez"
Opção na Tela cheia para mostrar um tópico por tela, com barra de progresso, deslizar para os lados e os botões Anterior/Próximo na parte de baixo (zona do polegar). A opção "todos em lista" continua disponível.

```text
┌──────────────────────────────┐
│ ✕   ⏱ 12:40      Tópico 4/5  │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░       │
│                              │
│ 4  Assunto local             │
│ 4.1 — Limpeza do Salão       │
│ Quem indicou: João           │
│ Resposta do SC               │
│ …                            │
│                              │
│ [ ‹ Anterior ] [ Próximo › ] │
└──────────────────────────────┘
```

Se preferir, posso executar só parte do Pacote 2.

## Como garanto que nada quebra

- Mesmo caminho de salvar, enviar aos anciãos, respostas e trabalho sem internet; nenhum deles é reescrito.
- Pautas já salvas e modelos de pauta abrem iguais.
- Testes automáticos novos para a regra "cartão pertence ao assunto" e para o caso do assunto apagado, mais os testes atuais da Pauta.
- Conferência no navegador em tamanho de celular, sem gerar imagens.
- A versão continua 6.2.0 (59), como você pediu; só acrescento as novidades na lista "O que há de novo" dessa versão (por público) e na Ajuda.

## Uma conta para cada ancião: é viável? (pergunta 04, sem execução neste plano)

Hoje: 218 contas (47 superintendentes e 146 anciãos), 376 congregações ativas e o banco inteiro ocupa 27 MB. Só coordenador, secretário e superintendente de serviço criam conta; os demais anciãos entram pelo código da congregação.

- Custo: a documentação do Lovable Cloud não cobra por conta criada; o gasto vem do uso (consultas, tráfego, arquivos e tempo do banco). Uma conta parada quase não pesa. Com 20 a 30 anciãos em 376 congregações seriam cerca de 9 mil contas, usadas em poucas semanas a cada seis meses, espalhadas pelo calendário das visitas. Não consigo confirmar daqui o valor exato em créditos; o gasto real aparece em Mais → Uso → "Run credits".
- O que pesa de verdade não é o custo, é o cuidado: mais e-mails e senhas esquecidas para atender, anciãos que mudam de congregação ou deixam de servir (quem remove a conta?) e mais dados pessoais guardados.
- Minha recomendação: é viável e saudável desde que a conta seja opcional, criada pelo código da congregação, com o coordenador ou o SC podendo remover, e mantendo o acesso por código como está. O ganho seria respostas da Pauta com nome certo e em qualquer aparelho. Se quiser, monto um plano separado só para isso.

## Detalhes técnicos

- `src/lib/elder-agenda/agenda.ts`: campo opcional `forItem` (id do assunto local) em `AgendaCard`, aceito só para `eldersInfo` e `scReply`; `normalizeCard` preserva; helpers puros `cardsForItem(block, itemId)` e `topLevelCards(block, auto)` (cartão com `forItem` sem assunto correspondente volta a ser de nível do tópico). Os cartões continuam na lista plana `block.cards`, então `mergeAgenda`, `mergeScAgenda`, `elderView`, `withoutPrivate`, `responseIds` e `removedCloudPaths` não mudam.
- `MAX_CARDS` fica em 12: versões instaladas cortam em 12 ao salvar, e aumentar poderia apagar cartões.
- Uma versão antiga do app, ao salvar como SC, descarta `forItem`; os cartões viram cartões soltos do tópico (conteúdo preservado). Registrar isso em `src/components/elder-agenda/AGENTS.md`.
- `ElderAgendaView.tsx`: no bloco `c.type === "local"`, renderizar os cartões filhos com o `cardView` existente; botões de adicionar/retirar no modo Montar; `cardsView` e `buildCardRow` usam `topLevelCards`.
- `ElderAgendaFullscreen.tsx`, `agenda-pdf.ts` (resposta do SC sob o assunto; respostas dos anciãos seguem na folha separada, com o nome do assunto), `ElderAgendaDashboardCard.tsx` (contagens).
- `applyTemplate`/modelos de pauta: `forItem` aponta para assunto de uma visita, então é removido ao guardar como modelo.
- Pacote 2: estado só no aparelho (mapa `agenda-open` existente, mais chaves novas para "visto por último" e modo da Tela cheia); faixa fixa com `IntersectionObserver` montado em efeito (sem diferença entre servidor e aparelho); deslizar com CSS scroll-snap, como no painel.
- Textos novos em `pt.json`, `es.json`, `en.json`; testes em `agenda.test.ts` e `agenda-pdf.test.ts`.
- Título das anotações em "Fontes de matéria": reutiliza o campo `subject` já existente no cartão `links` (máx. 300; vazio = "Anotações"), porque todas as versões instaladas já o preservam e os merges já o copiam.
- Tema/Assunto formatado: novo campo opcional `subjectHtml` no cartão `notes`; `subject` continua guardando a versão em texto simples (até 300) para versões antigas e buscas. `mergeAgenda`, `elderView` e `stripForTemplate` passam a copiar `subjectHtml`; Leitura, Tela cheia e PDF mostram o formatado quando existir. Usa o `richField`/`scField` e o sanitizador de notas já existentes.
- Versão permanece 6.2.0 (59); sem alteração em `package.json`/`build.gradle`.
