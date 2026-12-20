# Formatação que permanece, correções do Analisador/Conversor e anotações para os anciãos

Dois pacotes. O Pacote 1 é o que você pediu para corrigir. O Pacote 2 responde à sua pergunta sobre os anciãos e só é feito se você aprovar.

## O que conferi antes de planejar

- O app tem um único editor com barra de ferramentas. Ele é usado em: Esboços, Estudo e Anotações, Anotações de pastoreio, Pauta dos anciãos e na área da esposa. Corrigindo o editor, a correção vale em todos esses lugares de uma vez.
- Os campos de texto simples (sem barra de ferramentas), como observações de refeições e transporte, não têm formatação e continuam como estão.
- No Analisador, a falha dos pioneiros especiais acontece porque o cartão dessas pessoas é confundido com um documento de totais na tela "Conferir importação".
- No leitor de PDF das duas ferramentas, a leitura de arquivos protegidos está desligada desde a mudança do leitor compartilhado.
- Ainda não reproduzi a perda de formatação num celular de verdade. Por isso o primeiro passo do Pacote 1 é reproduzir a falha no teste antes de corrigir.

## Pacote 1 — Correções

### 1A. Formatação que permanece (igual ao Word)

Como vai funcionar em todo editor do app, para o superintendente e para a esposa:

- Com texto selecionado: aplica no trecho (como hoje).
- Sem seleção: a escolha fica ligada e vale para tudo o que for digitado depois.
- Ao dar Enter: a linha nova continua com a mesma formatação.
- Só desliga quando você toca de novo no botão, escolhe "Padrão"/"Automática" ou usa "Limpar formatação".
- Ao tocar em outro ponto do texto, o editor assume a formatação daquele ponto (igual ao Word).

Vale para todos os itens da caixa de ferramentas:

| Grupo | Itens | Depois do Enter |
|---|---|---|
| Letra | Tamanho, Fonte, Cor da fonte, Cor do fundo, Marca-texto | Continua |
| Estilo | Negrito, Itálico, Sublinhado, Subscrito, Sobrescrito, Código | Continua |
| Parágrafo | Alinhamento, Recuo, 1ª linha/deslocado, Citação | Continua |
| Listas | Marcadores, Numerada, Tarefas | Continua (Enter em item vazio sai da lista, como hoje) |
| Título e Subtítulo | — | A linha seguinte volta a "Texto normal", como no Word |

```text
┌──────────────────────────────┐
│ Esboço                       │
│ ──────────────────────────── │
│ Texto normal (16)            │
│                              │
│ Ponto em 12, negrito, azul   │
│ ↵                            │
│ continua em 12, negrito,     │
│ azul até você desligar|      │
│                              │
├──────────────────────────────┤
│ ↶ Aa [12▾] T̲ [B] I  U  ⋯    │
│        ▲    ▲   ▲            │
│      aceso aceso aceso       │
└──────────────────────────────┘
```

Os botões ficam acesos enquanto a formatação está ligada, mesmo numa linha ainda vazia. O texto já salvo não é alterado.

### 1B. Analisador — pioneiros especiais e missionários

- A importação deixa de travar quando um cartão tem "Pioneiro especial" ou "Missionário em campo" marcado.
- Essas pessoas entram no grupo dos Pioneiros regulares e são contadas no card "Pioneiros regulares" (com a indicação "Pioneiro especial" ou "Missionário" no nome).
- Os números dos S-21 delas (horas, estudos, "relatou") ficam fora dos totais do grupo, dos cards e da congregação: Totais mensais, Conferência dos totais, médias, PDF dos grupos e "Enviar para a Pauta".
- O cartão da pessoa continua visível e editável, com um aviso "Não entra nos totais".
- O Conversor S-21 continua exportando essas pessoas como hoje.

### 1C. Analisador e Conversor — PDFs S-21 protegidos

- PDF com proteção contra edição/cópia (o caso comum): volta a ser lido direto, sem pedir nada.
- PDF com o conteúdo embaralhado pela proteção: passa a ser lido pelo segundo leitor, que sabe abrir esse tipo.
- PDF que exige senha para abrir: a ferramenta pede a senha na hora e lê o arquivo. Sem a senha não existe forma de ler; o arquivo aparece em "Não lidos" com essa explicação.
- Vale para importar vários arquivos e para "Trocar cartão".

### Conferência do Pacote 1

- Testes automáticos novos para cada regra (formatação após Enter, especiais fora dos totais e dentro dos pioneiros regulares, PDF protegido lido).
- Conferência em tamanho de celular e de computador, sem imagens, para poupar créditos.
- "O que há de novo" e Ajuda atualizados. A versão do app continua 6.2.0 (59) se ela ainda não foi enviada à Play Store; se já foi, me avise e subo para a próxima.
- As ferramentas do site sobem de versão interna para os navegadores pegarem os arquivos novos.

## Pacote 2 — Anotações e Esboços para os anciãos (sua pergunta 02)

Resposta curta: é viável e barato.

- Hoje 8 contas guardam 30 esboços, ocupando cerca de 0,5 MB. Mesmo que as 146 contas de anciãos usassem no mesmo ritmo, seriam por volta de 10 MB. O custo vem do uso, não da quantidade de contas.
- "Estudo e Anotações" fica guardado só no aparelho, então não custa nada no servidor.
- O banco de dados já permite que cada conta guarde os seus próprios esboços. Falta só liberar as telas no menu dos anciãos. Não precisa mudar o banco.

O que seria feito:

```text
┌──────────────────────────────┐
│ ☰  Menu do ancião            │
│ ──────────────────────────── │
│ 🏠 Início                    │
│ 📅 Programa da visita        │
│ 📋 Pauta da reunião          │
│ ──────────────────────────── │
│ 📝 Esboços            (novo) │
│ 🎓 Estudo e Anotações (novo) │
└──────────────────────────────┘
```

- "Esboços": os mesmos recursos do superintendente (pastas, tópicos com tempo, anexos, Word), guardados na conta do ancião e sincronizados.
- "Estudo e Anotações": igual ao do superintendente, guardado no aparelho, com Back-up.
- As Notas Privadas e as considerações de campo do superintendente continuam exclusivas dele.

Um ponto para você decidir: hoje só a comissão de serviço (coordenador, secretário e superintendente de serviço) tem conta própria; não existe nenhuma conta separada para o corpo de anciãos. Então os esboços ficariam por conta: quem entra com o mesmo acesso vê as mesmas anotações. Anotações realmente individuais para cada ancião dependem da "conta por ancião", que ficou adiada.

## Detalhes técnicos

- Editor: nova extensão em `src/components/notes/extensions/` que guarda a formatação pendente no próprio estado do editor (não depende só dos storedMarks, que o teclado do Android descarta), reaplica no texto digitado e na linha criada pelo Enter, e é limpa ao desmarcar ou mudar o cursor de lugar. `RichNoteToolbar.tsx` passa a ler o estado aceso dessa extensão. HTML salvo e formato de sincronização não mudam.
- Analisador: `readPdf`/`stageFiles` em `Analisador/app.js` só tratam como documento à parte os tipos `s88`, `a2`, `s1` e `totals`; `analyzer.js` ganha um único teste "fora dos totais" (`special` = `sp`/`fm`) usado por `monthlyTotals`, `totalsCheck`, médias e `exportTiles`, e `rpSummary`/contagem de pioneiros regulares passa a incluí-los. Tela, PDFs e Pauta usam o mesmo seletor.
- PDFs protegidos: `S21_Export/document-reader.js` abre com `ignoreEncryption: true`; quando o documento está cifrado, os campos são lidos pelo pdf.js (que decifra) em vez do pdf-lib; `PasswordException` abre o pedido de senha. Arquivo compartilhado: conferir as duas ferramentas e atualizar as listas dos dois service workers junto com o `?v=`.
- Testes em `ferramentas-testes` e ao lado dos testes do editor. Achados do Project monitoring são marcados como resolvidos depois da conferência.
- Pacote 2: liberar `/consideracoes-campo` (só esboços) e `/estudo-pessoal` para `role === "elder"`, itens novos no menu de `_app.tsx`, sem migração.
