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
5. **Cobrir as telas principais que ainda dependem do servidor.** Levantar quais das funções sem cópia local alimentam telas do dia a dia (dashboard, visita, pauta, circuito) e dar cópia no aparelho a essas. Funções de administração ou que só fazem sentido on-line ficam como estão.
6. **Aviso claro.** Faixa discreta "Nuvem indisponível — usando os dados do aparelho" quando o servidor responde com erro, para você saber que está tudo guardado e será enviado depois.
7. **Testes e conferência.** Testes automáticos para os quatro pontos (entrada, leitura, listas, gravação) com servidor parado, e conferência no celular simulado bloqueando o servidor.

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
- `src/lib/local-first-fn.ts`: mesma regra para funções de leitura; marcar com `readCacheMiddleware` as funções de leitura das telas principais ainda sem cópia.
- `src/lib/offline-supabase.ts`, `src/lib/local-write.ts`, `src/lib/offline-queue.ts`: classificador único "servidor indisponível" (status ≥500/540 ou corpo de pausa) tratado como rede: enfileira e mantém na fila; `isPermanentError` inalterado para recusas reais.
- Novo estado leve "nuvem indisponível" (evento + faixa no cabeçalho de `src/routes/_app.tsx`), limpo na primeira resposta ok.
- Testes: novo `offline-server-down.test.ts` cobrindo entrada, leitura REST, leitura por função e gravação; atualizar `src/lib/AGENTS.md` com a regra.
- Versão Android nova ao final (necessária para chegar aos aparelhos pela Play Store).
