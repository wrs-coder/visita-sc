# Visita SC — parar de pedir login todos os dias

## O que eu conferi agora

1. Hoje, às 13:56 (UTC), o servidor recusou a renovação automática da sua conta com a resposta "chave de renovação não encontrada". Dezoito segundos depois você entrou de novo com a senha.
2. A sua conta tem hoje **uma única** entrada guardada no servidor, criada nesse login. Todas as anteriores foram apagadas.
3. Isso não acontece com os outros usuários: há contas com a mesma entrada viva desde maio, outubro e novembro, renovando sozinhas, e contas com até 8 aparelhos ao mesmo tempo. Ou seja, a renovação automática do app funciona; o que acontece é que as entradas da sua conta estão sendo apagadas no servidor.
4. O botão **Sair** do app, do jeito que está hoje, encerra a conta em **todos** os aparelhos e navegadores, não só naquele onde foi tocado.
5. Quando o servidor recusa a renovação, o app continua mostrando você como conectado (para nunca esconder os seus dados), mas a chave que ele guarda já não vale. Ele fica tentando de novo com a mesma chave morta.
6. O botão de sincronizar do esboço (orações, cânticos) não confere se o servidor recusou o pedido: com a chave morta ele falha ou diz "Nada preenchido", sem explicar o motivo.

## Causa mais provável (ainda não confirmada)

Você usa a mesma conta em mais de um lugar (celular, site no computador, prévia aqui no Lovable). Ao tocar em **Sair** em um deles, o servidor apaga a conta de todos. O celular continua parecendo conectado, mas no dia seguinte os recursos que precisam do servidor falham até você entrar de novo.

Não consegui confirmar esse passo porque o registro de saídas do servidor só guarda as últimas horas. Os itens 1 a 6 acima estão confirmados; a ligação entre o "Sair" em outro lugar e a queda no celular é dedução. Por isso o plano corrige as duas pontas: a causa provável e o comportamento do app quando a conta é recusada por qualquer motivo.

## O que muda (um pacote só)

### 1. Confirmar a causa antes de mexer
Conferir com você se costuma sair da conta no site, no computador ou em outro aparelho, e olhar o registro do servidor logo depois de uma nova ocorrência. Se a causa for outra, o item 3 abaixo continua valendo e o item 2 é revisto.

### 2. "Sair" encerra só este aparelho
O botão Sair passa a encerrar a conta apenas onde foi tocado. O celular, o site e outros aparelhos continuam conectados. Nada muda no que o botão apaga do próprio aparelho.

### 3. Aviso claro quando o servidor recusa a conta
Hoje o app esconde essa situação. Passa a mostrar uma faixa fina e fixa, sem apagar nem esconder nenhum dado:

```text
┌──────────────────────────────┐
│ 9:41                    ▂▄▆ ▮│
├──────────────────────────────┤
│ ⚠ Conta precisa ser          │
│   confirmada para            │
│   sincronizar.   [ Entrar ]  │
├──────────────────────────────┤
│  Início                      │
│  ┌────────────────────────┐  │
│  │ Agenda de hoje         │  │
│  │ (dados do aparelho)    │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ Esboços                │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

- Tocar em **Entrar** abre só a confirmação da senha (o e-mail já vem preenchido) e volta para a mesma tela.
- Tudo o que está no aparelho continua visível e editável; as alterações ficam na fila e são enviadas depois de confirmar.
- A faixa só aparece quando o servidor recusa de verdade a conta. Sinal fraco, modo avião e servidor fora do ar continuam como hoje, sem aviso de login.
- O app para de repetir a tentativa com a chave recusada.

### 4. Sincronizar do esboço com mensagem certa
Nos botões que puxam orações, cânticos, território e ajudantes para o esboço:

- se o servidor recusar a conta: "Confirme sua conta para sincronizar" com o botão Entrar;
- se a rede falhar: "Sem conexão agora. Tente de novo.";
- "Nada preenchido" só aparece quando realmente não há nada preenchido na visita.

### 5. Fechamento
- Testes novos para: sair só deste aparelho; faixa aparece apenas em recusa definitiva; sincronizar do esboço diferencia recusa, falha de rede e vazio.
- Rodar todos os testes e a conferência do projeto.
- Ajuda e "O que há de novo" atualizados (para superintendente e anciãos).
- Versão: se a 6.1.6 (58) ainda não foi enviada à Play Store, entra nela; se já foi, vira 6.1.7 (59).

## O que não muda
- Analisador e Conversor S-21.
- Banco de dados (nenhuma tabela ou coluna nova).
- Leitura dos dados do aparelho, fila de envio, PIN sem internet e a regra de nunca deslogar por falha de rede.

## Depois de aplicado
Será preciso publicar o site e gerar o novo pacote Android. Na primeira vez você ainda entra com a senha uma vez em cada aparelho; depois disso, sair de um não derruba os outros.

## Detalhes técnicos
- `src/hooks/use-auth.tsx`: `supabase.auth.signOut({ scope: "local" })`; no `SIGNED_OUT` não deliberado, distinguir recusa definitiva (`refresh_token_not_found`, `session_not_found`, `refresh_token_already_used`, `invalid_grant`) de falha de rede ou servidor parado; na recusa definitiva não chamar `restoreStoredSession` e disparar `RESUME_REFUSED_EVENT`.
- `src/lib/session-ready.ts`: `ensureFreshSession` devolve o motivo `refused` quando o erro da renovação é definitivo (reaproveitar `isRefusedRefresh` de `resume-online.ts`).
- `src/components/SyncPausedBanner.tsx`: reutilizar a faixa existente da retomada por PIN para o caso online, com ação Entrar que abre a confirmação de senha sem limpar caches (mesmo usuário em `AUTH_USER_KEY`, sem `clearIdentityScopedCaches`).
- `src/components/notes/TalkOutlineFields.tsx` (`useTalkSync`) e sincronização de campo em `src/components/outlines/OutlinesWorkspace.tsx`: checar `error` de cada consulta e mapear 401/JWT para a mensagem de conta, erro de rede para a de conexão.
- Textos novos em pt/en/es; testes ao lado de `resume-online` e `session-ready`; `release-notes.ts`, Ajuda e arquivos de versão.

## Ideia opcional
Uma opção separada "Sair de todos os aparelhos" no menu, para quando perder um celular.
