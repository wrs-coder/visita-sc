# Esboços completos para os anciãos (cópia independente, só no aparelho)

Um pacote só. A versão continua 6.2.0 (59), porque ela ainda não foi enviada à Play Store.

## Resposta às duas perguntas

**(01) Duas pílulas para a mesma coisa.** Você tem razão. Do jeito que está hoje, "Anotações" e "Esboços" dos anciãos abrem a mesma área simples da esposa, só mudando o nome. São duas pílulas para um recurso só.

**(02) Cópia separada dos Esboços do superintendente.** Sim, é possível, e resolve o ponto (01): as duas pílulas continuam, mas cada uma passa a abrir um recurso diferente.

- **Anotações**: a área simples de hoje (pastas, cores, busca).
- **Esboços**: a mesma tela de Esboços do superintendente, com tudo o que ela tem, menos a nuvem.

## O que conferi antes de planejar

- A tela de Esboços do superintendente guarda tudo primeiro no aparelho e só depois envia para a nuvem. Por isso ela funciona sem a nuvem; basta desligar essa parte.
- Hoje ela usa uma única "gaveta" no aparelho, que pertence à conta do superintendente. Os anciãos precisam de uma gaveta própria, senão os esboços se misturariam num celular usado pelos dois acessos.
- Exportar e importar esboço e pasta (arquivo do app e Word) já existem nessa tela e funcionam sem internet.
- Dois botões dessa tela buscam dados da visita na conta do superintendente: "buscar orações" no esboço de discurso e "buscar do programa" nas considerações da semana. Eles dependem dessa conta.
- Os esboços que os anciãos já criaram na área simples (desde a última entrega) ficam guardados na área de Anotações com a marca "esboço".

## Como vai ficar

### Acesso do corpo de anciãos (código da congregação)

```text
┌──────────────────────────────┐
│ ‹  Congregação Central    ⋮  │
│ ┌──────────────────────────┐ │
│ │ Semana │Anotações│Esboços│ │
│ └──────────────────────────┘ │
│                              │
│ Esboços          📱 No aparelho│
│ ┌──────────────────────────┐ │
│ │ 🔍 Buscar esboço…        │ │
│ └──────────────────────────┘ │
│ [Considerações] [Esboços]    │
│                              │
│ 📁 Discursos públicos     ›  │
│ 📁 Reunião de campo       ›  │
│ 📄 Funeral — João         ⋮  │
│    ⏱ 30 min · 4 tópicos      │
│                              │
│                 ( ＋ Novo )  │
└──────────────────────────────┘
```

### Dentro de um esboço (igual ao do superintendente)

```text
┌──────────────────────────────┐
│ ‹  Discurso público   ⏱ ⤢ ⋮ │
│ ──────────────────────────── │
│ ▾ Introdução          3 min  │
│   Texto do tópico…           │
│ ▸ Ponto 1            10 min  │
│ ▸ Ponto 2            10 min  │
│ ▾ Conclusão           2 min  │
│   Jo 3:16  (toque para ler)  │
│                              │
│ 📎 Fotos e vídeos            │
├──────────────────────────────┤
│ ↶ Aa [12▾] T̲ [B] I  U  ⋯    │
└──────────────────────────────┘
        ⋮  →  Exportar para outro aparelho
              Exportar em Word
              Mover · Excluir
```

### Ancião com conta (comissão de serviço)

A tela "Anotações e Esboços" do menu mantém as duas pílulas. "Esboços" passa a abrir a tela completa acima.

## O que os anciãos ganham em Esboços

| Recurso | Hoje (área simples) | Depois |
|---|---|---|
| Pastas e subpastas, mover, arrastar | Pastas simples | Sim |
| Tópicos recolhíveis com minutos | Não | Sim |
| Cronômetro do discurso e boia flutuante | Não | Sim |
| Tela cheia de leitura | Não | Sim |
| Fotos e vídeos anexados | Não | Sim |
| Dados do discurso (tema, orador, cântico) | Não | Sim, preenchidos à mão |
| Recentes e busca | Busca simples | Sim |
| Importar Word, exportar Word e pasta em zip | Parcial | Sim |
| Exportar para outro aparelho | Sim | Sim (esboço ou pasta inteira) |
| Lixeira | Não | Sim |
| Nuvem (enviar, baixar, sincronizar) | Não | **Não** (por decisão sua) |

## O que fica de fora, e por quê

- **Tudo o que é nuvem**: botões de enviar e baixar, "sincronizar esta pasta", puxar para sincronizar e a lista da nuvem. No lugar aparece o selo "No aparelho".
- **Os dois botões que buscam dados da visita** (orações do discurso e programa das considerações): eles leem a conta do superintendente, que o ancião não tem. Os campos continuam lá para preencher à mão.
- **Fotos e vídeos não viajam no arquivo exportado**: só o texto com a formatação. Confirmo isso no primeiro passo e deixo o aviso na tela se for o caso.

## Independência total

- Os esboços dos anciãos ficam numa gaveta própria do aparelho, separada da do superintendente: uma por código de congregação e uma por conta de ancião.
- A tela do superintendente, os esboços dele e a sincronização dele não mudam em nada.
- Nenhum dado novo vai para o servidor; não há mudança no banco de dados.
- Aviso fixo na tela: desinstalar o app ou limpar os dados apaga os esboços; para guardar, exporte.

## Esboços já criados na área simples

Na primeira abertura, cada um é copiado uma única vez para a nova tela, numa pasta "Esboços anteriores", com a formatação. O original não é apagado.

## Passos

1. Conferir no teste o que o arquivo exportado leva (texto, formatação, anexos).
2. Criar a gaveta separada no aparelho para os esboços dos anciãos.
3. Dar à tela de Esboços o modo "só no aparelho", que esconde a nuvem e os dois botões da visita.
4. Ligar a pílula "Esboços" do acesso por código e da tela do ancião com conta a essa tela; tirar o "Esboços" da área simples.
5. Copiar uma vez os esboços antigos da área simples.
6. Atualizar a Ajuda e o "O que há de novo" (só para anciãos), em português, inglês e espanhol.
7. Conferir em tamanho de celular e de computador: criar, formatar, cronometrar, exportar, importar, e confirmar que os esboços do superintendente não aparecem nem mudam.

## Detalhes técnicos

- `bible-notes-store.ts`: as funções de notas e pastas passam a existir também por "espaço" (`notesStore(space)`), cada espaço com banco IndexedDB próprio (`visita-sc-outlines-<espaço>`, com reserva em localStorage). O espaço padrão continua sendo o banco atual `visita-sc-field`, sem migração. O espaço é passado explicitamente, nunca por variável global, porque a sincronização do superintendente pode estar rodando no mesmo aparelho.
- `OutlinesWorkspace.tsx`: novas props `deviceOnly` e `space`. Com `deviceOnly`, `useOutlinesSync`, as server functions de `personal-outlines.functions.ts`, `SwipeToSync`, `useTalkSync` e a busca do programa da visita não são chamados nem exibidos; `ensureLocalNotesOwner` não toca nos espaços dos anciãos. Sem essas props o comportamento é o de hoje.
- Espaços: `code.<hash do código>` (mesmo hash de `wsSessionKey`) e `user.<id>` para `/caderno`.
- `visitante.painel.tsx` e `_app.caderno.tsx`: a pílula "Esboços" monta `OutlinesWorkspace` (carregado sob demanda) e usa `onFocusChange` para esconder o topo do painel ao escrever.
- `GuestWorkspace.tsx`: a seção "outlines" sai da navegação; `WsKind "outline"` continua aceito na leitura para a cópia única (marcada em localStorage por espaço) e para backups antigos.
- Anexos: `outline-attachments.ts` já grava por caminho com o id da nota; sem mudança de formato.
- Regras em `src/components/guest-workspace/AGENTS.md` e `src/components/notes/AGENTS.md` são atualizadas; memória `features/pauta-ancioes-visual.md` recebe a nova decisão.
- Testes novos: isolamento entre espaços (gravar num não aparece no outro nem no padrão), cópia única dos esboços antigos e modo `deviceOnly` sem chamadas de nuvem. Os 1.318 testes atuais continuam passando.
