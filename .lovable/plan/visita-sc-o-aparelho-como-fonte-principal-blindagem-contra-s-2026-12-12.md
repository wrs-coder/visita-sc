# Visita SC — o aparelho como fonte principal (blindagem contra servidor parado)

## O que aconteceu

O modo off-line do app foi construído pensando em um cenário: **a internet não responde** (modo avião, sinal fraco, tempo esgotado). No dia da pausa da nuvem aconteceu outro cenário, que o app não trata bem: **a internet funcionava, mas o servidor respondia "estou parado"**. Para o app isso não parecia "sem internet", e por isso ele não usou os dados guardados no aparelho como deveria.

Conferi no código os pontos onde isso acontece:

1. **A entrada (conta logada) depende do servidor.** O aparelho guarda um único "crachá" de sessão. Quando o servidor recusa a renovação desse crachá por um erro que não é de rede, ele pode ser apagado do aparelho. O app ignora essa saída enquanto está aberto, mas ao **abrir de novo** não encontra mais o crachá e cai na tela de login — que não funciona com o servidor parado. Só quem já entrou alguma vez pelo PIN tem um caminho alternativo.
2. **Leitura das telas.** Dados já guardados aparecem direto do aparelho. Mas quando o app precisa consultar o servidor (cópia marcada como antiga depois de uma gravação, ou lista vazia em cópia incompleta), ele só volta para a cópia do aparelho se o erro for "falha de rede" ou erro 500+. Outros tipos de recusa do servidor passam direto para a tela como erro/lista vazia.
3. **Listas e resumos calculados no servidor.** Das 149 funções do servidor, só 37 têm cópia no aparelho. As demais mostram erro quando o servidor não responde.
4. **Gravações.** Só entram na fila de espera quando o erro parece "falha de rede". Com o servidor parado, a gravação é recusada na hora em vez de ficar guardada para enviar depois.

Não consigo afirmar qual desses quatro pontos você viu na sua tela naquele dia (tela de login ou telas vazias), por isso o primeiro passo é reproduzir.

## Como vai ficar

```text
 HOJE                              DEPOIS
┌──────────────────────┐          ┌──────────────────────┐
│ Abrir o app          │          │ Abrir o app          │
│   ↓                  │          │   ↓                  │
│ Servidor confirma?   │          │ Aparelho reconhece   │
│   ├ sim → entra      │          │ você → entra (0s)    │
│   └ parado → login   │          │   ↓                  │
│        ou tela vazia │          │ Telas leem do        │
│                      │          │ aparelho             │
│                      │          │   ↓                  │
│                      │          │ Servidor (se houver) │
│                      │          │ só atualiza por trás │
└──────────────────────┘          └──────────────────────┘

 Topo da tela quando o servidor não responde:
┌──────────────────────────────┐
│ ☁︎ Nuvem indisponível         │
│ Usando os dados do aparelho  │
└──────────────────────────────┘
```

## Passos

1. **Reproduzir a falha em teste.** Criar um teste que simula o servidor respondendo "parado" (com internet ligada) e registrar o que acontece na entrada, nas leituras e nas gravações. Isso confirma a causa antes de mexer.
2. **Entrada que não depende do servidor.** Guardar no aparelho uma segunda cópia da identidade de quem entrou (sem senha), que só o botão "Sair" apaga. Se o crachá do servidor sumir ou for recusado, o app abre com essa identidade e os dados do aparelho, sem pedir login. Quando o servidor voltar, a sessão é renovada sozinha.
3. **Qualquer falha do servidor = usar o aparelho.** Nas leituras de tabela e nas listas calculadas, toda resposta de erro do servidor (não só falha de rede) passa a cair na cópia do aparelho, inclusive a cópia antiga. Tela vazia só quando o dado realmente nunca foi baixado.
4. **Gravações nunca recusadas por servidor parado.** Erros de "servidor indisponível" passam a ser tratados como falha de rede: a mudança fica salva no aparelho e na fila, e sobe quando a nuvem voltar. Recusas reais (sem permissão, dado inválido) continuam avisando como hoje.
5. **Todas as funções de leitura com cópia no aparelho.** Toda função do servidor que só busca informação (listas, resumos, pauta, recados, árvore de esboços, situação de senha da aba) passa a guardar a última resposta no aparelho e a responder por ela. Nenhuma tela de consulta fica dependente do servidor.
5b. **Todas as funções de gravação com fila no aparelho.** Criar, renomear, duplicar, apagar e aplicar modelos, congregações, recados, pauta, programa dos anciãos e notas: a mudança aparece na tela na hora, fica guardada no aparelho e sobe sozinha quando o servidor voltar, na ordem em que foi feita.
6. **Aviso claro.** Faixa discreta "Nuvem indisponível — usando os dados do aparelho" quando o servidor responde com erro, para você saber que está tudo guardado e será enviado depois.
7. **Testes e conferência.** Testes automáticos para os quatro pontos (entrada, leitura, listas, gravação) com servidor parado, e conferência no celular simulado bloqueando o servidor.


## Resposta: as 149 funções no aparelho

Sim, é possível para quase todas, mas de duas formas diferentes, porque as funções são de dois tipos:

- **Funções que mostram informação** (cerca de 40; 22 já têm cópia): basta guardar a resposta no aparelho. Simples e seguro. Com isso, tudo o que já foi enviado ao servidor e já passou por este aparelho aparece sempre.
- **Funções que gravam ou executam algo** (cerca de 100: criar, editar, apagar, duplicar, aplicar modelo): não dá para "copiar" a função, mas dá para guardar o pedido numa fila e mostrar o resultado na tela na hora.

**Prós**
- O app abre e mostra tudo em qualquer situação: servidor caído, projeto pausado, modo avião, rede fraca.
- Telas mais rápidas (resposta do aparelho em 0s).
- Menos consultas ao servidor, portanto menos custo.
- Nada do que você digita se perde: fica na fila até subir.

**Contras**
- Trabalho grande: são cerca de 100 funções de gravação para adaptar e testar, em etapas.
- Mais espaço ocupado no aparelho.
- Se dois aparelhos mudarem a mesma coisa enquanto o servidor está fora, vale a mudança mais recente quando ele voltar.
- Uma gravação feita com o servidor fora pode ser recusada depois (por exemplo, sem permissão); o app precisa avisar e desfazer na tela.
- O anexo da pauta e o backup completo na nuvem são arquivos que vivem no servidor: só abrem sem servidor se já tiverem sido abertos antes neste aparelho.

**O que nunca pode funcionar sem servidor (por segurança, não por limitação do app)**
- Criar conta, entrar pela primeira vez num aparelho, recuperar senha, trocar senha de ancião.
- Cadastrar ancião novo e códigos de convite.
- A resposta do orador no link público de Grandes Eventos.
- Aparelho novo que nunca baixou os dados.

Essas ações mostram um aviso claro "precisa da nuvem" em vez de erro, e nada do que já está guardado some.


## Esboços das telas

Só três pontos visuais mudam; o resto das telas fica igual.

```text
 1) Faixa discreta no topo            2) Ação que precisa da nuvem
┌────────────────────────────┐       ┌────────────────────────────┐
│ ☰  Visita SC         ⟳  🔔 │       │                            │
├────────────────────────────┤       │   ☁︎  Precisa da nuvem      │
│ ☁︎ Nuvem indisponível  ⌄    │       │                            │
│ Usando os dados do aparelho│       │ Cadastrar um ancião novo   │
├────────────────────────────┤       │ só funciona com a nuvem    │
│ ● Agenda  Esboços  Visita  │       │ no ar. Seus dados estão    │
│ ┌────────────────────────┐ │       │ guardados neste aparelho.  │
│ │ Cong. Kilunda          │ │       │                            │
│ │ 10 a 15 de agosto      │ │       │        (  Entendi  )       │
│ └────────────────────────┘ │       └────────────────────────────┘
│ ┌────────────────────────┐ │
│ │ Próximos compromissos  │ │
│ └────────────────────────┘ │
└────────────────────────────┘

 3) Faixa aberta (toque no ⌄)
┌────────────────────────────┐
│ ☁︎ Nuvem indisponível  ⌃    │
│ Usando os dados do aparelho│
│                            │
│ 3 mudanças guardadas aqui  │
│ Sobem sozinhas quando a    │
│ nuvem voltar.              │
│        ( Tentar agora )    │
└────────────────────────────┘
```

- A faixa segue o estilo de aviso fino do iOS/One UI: uma linha, cor neutra dos tokens existentes, some sozinha quando a nuvem volta.
- A tela do dashboard e todas as outras continuam exatamente como estão, com os dados do aparelho.
- Nenhum aviso em tela cheia nem bloqueio: o aviso nunca impede o uso.

## Ajustes sugeridos no instructions.md

O documento já diz "celular primeiro" e "abre sem PIN", mas só fala de "sem internet". Faltou a situação do dia da pausa. Sugiro acrescentar, na regra 13 e na seção de Celular primeiro:

1. **Servidor indisponível vale como sem internet.** "Qualquer resposta de erro do servidor (parado, pausado, em manutenção, fora do ar) é tratada como falta de internet: o app usa os dados do aparelho e guarda as gravações na fila. Só recusas reais (sem permissão, dado inválido) são mostradas como erro."
2. **Identidade guardada no aparelho.** "A identidade de quem entrou fica guardada no aparelho em cópia própria, apagada apenas pelo botão Sair ou troca de conta; a falta ou recusa da sessão do servidor nunca leva à tela de login."
3. **Toda função nova nasce com cópia ou fila.** "Função de leitura nova: obrigatório guardar cópia no aparelho. Função de gravação nova: obrigatório passar pela fila do aparelho. Exceções (criar conta, senha, convites) devem mostrar o aviso 'Precisa da nuvem'."
4. **Teste obrigatório.** Acrescentar ao checklist de entrega: "testado com o servidor respondendo erro, além de modo avião".

Aviso exigido pela seção de arquivos protegidos: este plano altera arquivos vitais do off-line (`local-first-fetch.ts`, `local-first-fn.ts`, `offline-queue.ts`, `offline-supabase.ts`, `local-write.ts`, `use-auth.tsx`). A aprovação deste plano conta como o pedido explícito citando a função afetada: entrada sem servidor, leitura pelo aparelho e fila de gravações.

## Ordem de entrega

1. Entrada sem servidor + leituras (passos 1 a 5 e 6): resolve "ficar sem as informações". Entrega primeiro.
2. Gravações em fila (passo 5b), por área: visitas e modelos, depois circuito e congregações, depois pauta e programa dos anciãos, depois notas e esboços.

## O que não muda

- Regra "celular primeiro" de novembro (resposta em 0s do aparelho).
- Sincronização entre aparelhos só quando há mudança real.
- PIN, cofre off-line, regra da terça-feira e dados já guardados.
- Analisador e Conversor S-21 (ficam fora desta mudança).
- Nenhuma mudança no banco de dados.

## Limite honesto

Um aparelho só mostra o que já baixou alguma vez. Aparelho novo, ou conta que nunca sincronizou nele, continua precisando do servidor na primeira vez.

## Detalhes técnicos

- `src/hooks/use-auth.tsx`: gravar um "retrato de identidade" (userId, email) em chave própria a cada sessão válida; `sessionOrStored()` e `enterOfflineSession()` passam a aceitá-lo quando `readStoredSession()` vier vazio, sem exigir abertura prévia do cofre por PIN; apagar apenas em `signOut` deliberado e em troca de conta (`ensureLocalDataOwner`).
- `src/lib/local-first-fetch.ts`: no caminho de leitura, cair em `localRead()` para qualquer resposta não-ok que indique indisponibilidade (5xx, 540, 502/503/504, e 4xx sem corpo PostgREST válido), mantendo 401/403/404 de regra real como estão.
- `src/lib/local-first-fn.ts`: mesma regra para funções de leitura; marcar com `readCacheMiddleware` todas as funções de leitura ainda sem cópia (inclusive `getElderAgenda`, `guestGetElderAgenda`, `wifeListCoupleMessages`, `getGuestSnapshot`, `getElderTabPasswordStatus`, `getAvailableElderPositions`).
- Gravações por função: caixa de saída genérica (nome da função + dados + ordem), aplicação otimista no espelho local para tabelas espelhadas, reenvio em ordem ao voltar, desfazer + aviso em recusa real; ids gerados no aparelho para criações.
- `src/lib/offline-supabase.ts`, `src/lib/local-write.ts`, `src/lib/offline-queue.ts`: classificador único "servidor indisponível" (status ≥500/540 ou corpo de pausa) tratado como rede: enfileira e mantém na fila; `isPermanentError` inalterado para recusas reais.
- Novo estado leve "nuvem indisponível" (evento + faixa no cabeçalho de `src/routes/_app.tsx`), limpo na primeira resposta ok.
- Testes: novo `offline-server-down.test.ts` cobrindo entrada, leitura REST, leitura por função e gravação; atualizar `src/lib/AGENTS.md` com a regra.
- `instructions.md`: acrescentar as quatro regras acima.
- Versão Android nova ao final (necessária para chegar aos aparelhos pela Play Store).
