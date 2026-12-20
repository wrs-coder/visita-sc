# Esboços completos para os anciãos (cópia independente, só no aparelho)

Um pacote só. A versão continua 6.2.0 (59), porque ela ainda não foi enviada à Play Store.

## Resposta às duas perguntas

**(01) Duas pílulas para a mesma coisa.** Você tem razão. Do jeito que está hoje, "Anotações" e "Esboços" dos anciãos abrem a mesma área simples da esposa, só mudando o nome. São duas pílulas para um recurso só.

**(02) Cópia separada dos Esboços do superintendente.** Sim, é possível, e resolve o ponto (01): as duas pílulas continuam, mas cada uma passa a abrir um recurso diferente.

- **Anotações**: a área simples de hoje (pastas, cores, busca).
- **Esboços**: uma cópia da tela de Esboços do superintendente, em arquivos próprios, com tudo o que ela tem, menos a nuvem.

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

São dois recursos separados, cada um com os seus próprios arquivos:

- **Tela**: a tela de Esboços dos anciãos é uma cópia em arquivo novo. O arquivo da tela de Esboços do superintendente não é aberto para edição neste pacote.
- **Gaveta de dados**: os esboços dos anciãos ficam numa gaveta nova do aparelho (uma por código de congregação, uma por conta de ancião). O arquivo que guarda os esboços do superintendente também não é editado.
- **Nuvem**: a cópia dos anciãos não contém nenhum código de sincronização. Nada vai para o servidor e o banco de dados não muda.
- **Conferência no final**: comparo os arquivos do superintendente antes e depois; eles têm de estar idênticos, linha por linha.

O que as duas telas continuam usando em comum, sem alteração: as peças prontas do app (o editor com a barra de ferramentas, o cronômetro, os tópicos recolhíveis, os anexos e a exportação em Word). Elas não são modificadas; a cópia apenas as usa.

O preço dessa escolha: uma melhoria futura nos Esboços do superintendente não aparece sozinha nos Esboços dos anciãos. Quando quiser a mesma melhoria nos dois, ela é pedida e feita nos dois.

Aviso fixo na tela dos anciãos: desinstalar o app ou limpar os dados apaga os esboços; para guardar, exporte.

## Esboços já criados na área simples

Na primeira abertura, cada um é copiado uma única vez para a nova tela, numa pasta "Esboços anteriores", com a formatação. O original não é apagado.

## Passos

1. Conferir no teste o que o arquivo exportado leva (texto, formatação, anexos).
2. Criar a gaveta nova do aparelho para os esboços dos anciãos, em arquivo próprio.
3. Criar a tela de Esboços dos anciãos como cópia em arquivo novo, sem a nuvem e sem os dois botões da visita.
4. Ligar a pílula "Esboços" do acesso por código e da tela do ancião com conta a essa tela nova; tirar o "Esboços" da área simples.
5. Copiar uma vez os esboços antigos da área simples.
6. Atualizar a Ajuda e o "O que há de novo" (só para anciãos), em português, inglês e espanhol.
7. Conferir em tamanho de celular e de computador: criar, formatar, cronometrar, exportar, importar.
8. Confirmar que os arquivos dos Esboços do superintendente ficaram idênticos e que os esboços dele não aparecem na tela dos anciãos.

## Detalhes técnicos

- Arquivos novos: `src/lib/elder-outlines-store.ts` (notas e pastas num banco IndexedDB próprio por espaço, `visita-sc-elder-outlines-<espaço>`, com reserva em localStorage; mesmos tipos `FieldNote`/`NoteFolder` importados só como tipo) e `src/components/elder-outlines/ElderOutlinesWorkspace.tsx` (cópia de `OutlinesWorkspace.tsx` sem `useOutlinesSync`, `personal-outlines.functions`, `SwipeToSync`, `useTalkSync`, `useActiveVisit` e sem as pastas fixas da semana).
- Sem nenhuma edição em `OutlinesWorkspace.tsx`, `bible-notes-store.ts`, `use-outlines-sync.ts`, `personal-outlines.functions.ts` e nas rotas `/consideracoes-campo` e `/estudo-pessoal`; `git diff --stat` desses caminhos tem de sair vazio.
- Peças compartilhadas usadas sem alteração: `RichNoteEditor`, `OutlineTimer`, `FloatingOutlineTimer`, `OutlineTopicBlock`, `OutlineAttachmentsBar`, `docx-export.ts`, `docx-import.ts`, `outline-search.ts`. Se alguma delas ler o banco do superintendente por dentro, recebe uma cópia própria em vez de ser alterada.
- Chaves de aparelho próprias (recentes, rascunhos, tamanho da letra) com prefixo `elderOutlines.`, para não ler nem gravar as chaves do superintendente.
- Espaços: `code.<hash do código>` (mesmo hash de `wsSessionKey`) e `user.<id>` para `/caderno`.
- `visitante.painel.tsx` e `_app.caderno.tsx`: a pílula "Esboços" monta a tela nova (carregada sob demanda) e esconde o topo do painel ao escrever.
- `GuestWorkspace.tsx`: a seção "outlines" sai da navegação; `WsKind "outline"` continua aceito na leitura para a cópia única (marcada em localStorage por espaço) e para backups antigos.
- Regras em `src/components/guest-workspace/AGENTS.md` são atualizadas; memória `features/pauta-ancioes-visual.md` recebe a nova decisão.
- Testes novos: a gaveta dos anciãos não lê nem grava o banco `visita-sc-field`, espaços diferentes não se enxergam, e a cópia única dos esboços antigos. Os 1.318 testes atuais continuam passando.
