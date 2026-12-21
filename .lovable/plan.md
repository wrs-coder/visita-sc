# Recolher os controles secundários da tela cheia

## O que encontrei

- Nos Esboços, a segunda linha do topo reúne diminuir/aumentar o texto, desvio do tempo, ajustes da pílula de tempo e recolher os tópicos. Ela fica sempre visível.
- A mesma linha aparece nos Esboços dos anciãos e na nota aberta em tela cheia pelo Início. Nas Anotações, o zoom divide a primeira linha com o título e o botão de fechar.
- Nos discursos e nas considerações de campo, o título aparece no topo e novamente dentro do botão (i), causando a repetição observada.
- O cronômetro principal já tem seu próprio comando para recolher os botões. Ele é separado dessa linha e não precisa mudar.

## Prévia visual

```text
DISCURSO HOJE — título repetido e controles sempre abertos
┌──────────────────────────────┐
│ [tempo]  00:00    [botões]   │
│ Tema do discurso    [i]  [x] │ ← o (i) já mostra este tema
│ [-] 100% [+] desvio [⚙] [...] │
├──────────────────────────────┤
│ Texto do esboço...           │
└──────────────────────────────┘

AO ABRIR — tudo recolhido, sem repetir o tema
┌──────────────────────────────┐
│ [tempo]  00:00    [botões]   │
│ Controles de leitura [v] [x] │
├──────────────────────────────┤
│                              │
│ Texto do esboço...           │
│ O conteúdo ganha espaço.     │
│                              │
└──────────────────────────────┘

DEPOIS DE TOCAR EM [v] — uma única faixa de controles
┌──────────────────────────────┐
│ [tempo]  00:00    [botões]   │
│ [-]100%[+] desvio [⚙][tópicos][i] │
│ Controles de leitura [^] [x] │
├──────────────────────────────┤
│ Texto do esboço...           │
│ Tema continua dentro do (i). │
└──────────────────────────────┘
```

A faixa usa ícones e rótulos curtos para caber em uma linha; em aparelhos muito estreitos, desliza horizontalmente sem virar uma segunda faixa. Nos esboços comuns sem botão (i), o título continua visível porque não há repetição. Nas Anotações, o botão `[v]` abre somente os controles de zoom, e o título continua visível.

## O que será feito

1. Reunir em uma única faixa recolhível diminuir/aumentar o texto, desvio do tempo, ajustes da pílula, recolher/expandir os tópicos e o botão (i).
2. Colocar uma seta discreta para “Mostrar controles de leitura” e “Ocultar controles de leitura”. A faixa começa recolhida e só abre por um toque; não haverá escondimento automático por rolagem ou por tempo.
3. Nos discursos e nas considerações de campo, retirar somente a repetição visual do título no topo da tela cheia. O título continua guardado e aparece dentro do botão (i); listas, buscas, exportações e sincronização não mudam.
4. Nos esboços sem botão (i), manter o título visível. Nas Anotações, manter o título e recolher somente os controles disponíveis.
5. Aplicar o comportamento a:
   - Esboços do superintendente, inclusive o esboço de pastoreio que reutiliza essa tela;
   - Esboços do corpo de anciãos;
   - nota em tela cheia aberta pelo Início;
   - Anotações do superintendente, da esposa e dos anciãos.
6. Manter sempre visíveis o botão de fechar, o cronômetro principal e seus avisos. O comando próprio do cronômetro continua funcionando como hoje.
7. Preservar o tamanho de letra já escolhido, a posição de leitura, os tempos por tópico e os demais ajustes. Ao recolher a linha, nenhum painel de ajustes pode ficar solto sobre o texto.
8. Não mudar a Pauta em tela cheia: ela não tem essa linha de zoom e usa outra organização.

## Verificação

- Conferir no celular em 393 px e também no computador: abrir recolhido, expandir, usar o zoom, abrir os ajustes da pílula e o botão (i), recolher novamente e sair da tela cheia.
- Confirmar que discursos e considerações não repetem o título, enquanto esboços sem (i) continuam identificados.
- Confirmar que todos os controles ficam em uma faixa, o cronômetro não reinicia, os tópicos não perdem o tempo, o texto não é remontado e nenhum botão fica cortado.
- Executar os testes existentes e a verificação automática do projeto.
- A versão continua 7.1.0 (61); não há mudança de publicação, banco de dados ou servidor.

## Detalhes técnicos

- Ajustar somente a apresentação dos componentes `FullscreenOutline`, `FieldNoteFullscreenDialog` e `FullscreenRead`, sem alterar conteúdo, armazenamento ou sincronização.
- Mover o `FieldNoteInfoButton` para a faixa recolhível e omitir o título do cabeçalho apenas quando esse botão já apresenta o mesmo título.
- Manter os controles e o espaço do portal compatíveis ao alternar a linha, para que desvio, ajustes e recolhimento dos tópicos continuem ligados ao conteúdo.
- Adicionar os textos dos dois estados da seta em português, inglês e espanhol, com `aria-expanded` e `aria-controls`.
- Atualizar a orientação correspondente na Ajuda, sem criar nova tela nem nova preferência permanente.
