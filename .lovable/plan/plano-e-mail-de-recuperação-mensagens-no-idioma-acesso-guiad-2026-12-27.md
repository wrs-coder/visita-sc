# Plano — E-mail de recuperação, mensagens no idioma, acesso guiado, Bíblia e Perfil da comissão

Tudo no Visita SC. Analisador e Conversor não são tocados. Sem mudança no banco de dados. Entrega em um único pacote, sem imagens de teste.

## Parte 1 — E-mail de recuperação que não mostra mais erro

Situação conferida: o Meu Perfil pede a troca do e-mail direto ao serviço de entrada. Você recebeu os e-mails de confirmação no Hotmail e no Gmail, mas a tela mostrou um erro em inglês.

Primeiro passo (verificação): repetir o caso numa conta de teste para confirmar se, ao tocar no link recebido, o e-mail fica mesmo confirmado, e qual é o código exato do erro devolvido.

Depois, conforme o resultado:
- Se o link confirma normalmente: a tela passa a tratar esse retorno como "confirmação enviada" e mostra o aviso certo, em vez do erro.
- Se o link não confirma: o pedido de troca passa a ser feito pelo servidor do aplicativo, que grava o e-mail pessoal só depois de confirmado, sem mexer no nome de usuário nem na senha.

Regras mantidas: e-mail continua opcional; @jwpub e @bethel continuam recusados; a tela orienta a usar e-mail pessoal (não organizacional nem empresarial); a redefinição pelo superintendente continua existindo.

```text
┌───────────────────────────────┐
│ E-mail (opcional)             │
│ Serve para recuperar a senha. │
│ Use um e-mail pessoal.        │
│ ┌───────────────────────────┐ │
│ │ dit12@hotmail.com         │ │
│ └───────────────────────────┘ │
│ ✓ Enviamos um link para este  │
│   e-mail. Abra e confirme.    │
│          [ Salvar e-mail ]    │
└───────────────────────────────┘
```

## Parte 2 — Mensagens de erro no idioma do aplicativo

Hoje 36 telas mostram o texto cru do erro (por isso apareceu inglês). Será criado um tradutor único de erros: os erros conhecidos (e-mail inválido, senha fraca, sem internet, sessão expirada, sem permissão, muitas tentativas, registro duplicado) ganham frases em português, inglês e espanhol; qualquer outro vira uma frase simples "Não foi possível concluir. Tente de novo." O detalhe técnico fica só no registro interno.

Aplicado nas telas de entrada, cadastro, senha, Meu Perfil, Transporte, Refeições, Escala, Cronograma, Congregações, Itinerário, Notas, Esboços, Lista de verificação, Grandes Eventos e modelos. Os avisos de gravação no aparelho também passam pelo idioma escolhido.

## Parte 3 — Acesso guiado no primeiro acesso da comissão de serviço

Vale só para a conta nova de ancião da comissão, uma vez por aparelho. Pode ser pulado e reaberto pela Ajuda.

```text
 Passo 1 de 3          Passo 2 de 3          Passo 3 de 3
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│ Meu Perfil      │  │ Meu Perfil      │  │ Programa da     │
│ ┌─────────────┐ │  │ ┌─────────────┐ │  │ visita          │
│ │ Nome        │◄┼  │ │ E-mail      │◄┼  │ (Anciãos)(Pauta)│
│ │ completo    │ │  │ │ pessoal     │ │  │ (Escala)(Campo) │
│ └─────────────┘ │  │ └─────────────┘ │  │ ┌─────────────┐ │
│ Digite seu nome │  │ Serve para      │  │ │ Anciãos:    │ │
│ como os irmãos  │  │ recuperar a     │  │ │ programa da │ │
│ conhecem.       │  │ senha. Não use  │  │ │ semana ...  │ │
│                 │  │ e-mail da       │  │ └─────────────┘ │
│                 │  │ organização nem │  │  ‹ aba  aba ›   │
│                 │  │ do trabalho.    │  │                 │
│ [Pular] [Próx.] │  │ [Pular] [Próx.] │  │ [   Concluir  ] │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

- Passo 1 destaca o campo do nome; "Próximo" só salva se houver nome.
- Passo 2 destaca o e-mail; pode seguir sem preencher.
- Passo 3 abre o Programa da visita e explica, uma por vez, somente as abas que aquela conta enxerga, em uma frase simples cada.

## Parte 4 — Convite para importar a Bíblia ao abrir Esboços

Aparece para superintendente, comissão e corpo de anciãos quando não há Bíblia importada no aparelho.

```text
┌───────────────────────────────┐
│ Importar a Bíblia          ✕  │
│ Com a Bíblia no aparelho, os  │
│ textos citados abrem ao toque.│
│ 1. Abra o site jw.org         │
│ 2. Baixe a Tradução do Novo   │
│    Mundo no formato EPUB      │
│    (não é o arquivo JWPUB)    │
│ 3. Volte e toque em Importar  │
│ [ Importar Bíblia agora     ] │
│ [ Farei o download da Bíblia] │
│ [ Usarei sem a Bíblia       ] │
└───────────────────────────────┘
```

- Importar Bíblia agora: abre o mesmo gerenciador de importação que já existe.
- Farei o download da Bíblia: abre https://www.jw.org/pt/biblioteca/biblia/nwt/livros/ e o convite volta na próxima abertura de Esboços.
- Usarei sem a Bíblia: não aparece mais; mostra onde importar depois (Meu Perfil → Bíblia).
- ✕: fecha e só volta no dia seguinte.

## Parte 5 — Anotações da comissão e Meu Perfil

```text
 Anotações (hoje)            Anotações (depois)
┌───────────────────┐      ┌───────────────────┐
│ Anotações      ⚙  │      │ Anotações         │
│ (Todas)(Pasta) +  │      │ (Todas)(Pasta) +  │
└───────────────────┘      └───────────────────┘

 Meu Perfil da comissão (depois)
┌───────────────────────────────┐
│ Bíblia        [ Gerenciar ]   │
│ Backup e Dados                │
│ [ Gerar cópia ] [ Restaurar ] │
└───────────────────────────────┘
```

- Sai o botão de configurações (⚙) das Anotações da comissão.
- "Importar Bíblia" e "Backup e Dados" das anotações pessoais passam para o Meu Perfil da comissão, usando as mesmas funções de hoje; nenhuma anotação ou cópia existente muda.
- Modo escuro continua na barra lateral.
- Criar, renomear, colorir e apagar pastas passa a ser feito na própria linha de pastas, como na aba Esboços.
- O acesso do superintendente e o da esposa ficam como estão.

## Ordem de execução

1. Verificar o caso do e-mail e aplicar a correção.
2. Tradutor de erros e troca nas telas.
3. Convite da Bíblia em Esboços.
4. Anotações e Meu Perfil da comissão.
5. Acesso guiado.
6. Novidades, Ajuda, testes automáticos e conferência em tela de celular (sem imagens).

## Detalhes técnicos

- E-mail: `saveEmail` em `src/routes/_app.perfil.tsx` (hoje `supabase.auth.updateUser`), `syncConfirmedEmail` e `lookupRecoverableEmail` em `src/lib/auth.functions.ts`, regra em `src/lib/email-rules.ts`.
- Erros: novo `src/lib/error-messages.ts` (`describeError(e, t)`) com chaves `errors.*` em pt/en/es; substitui os `toast.error(x.message)`; `save-errors.ts` passa a usar chaves de tradução. Teste garante que nenhum erro conhecido cai no texto cru.
- Acesso guiado: marca só no aparelho, no mesmo padrão de `src/lib/first-run.ts`, acionada ao concluir o cadastro do ancião; componente de passos sobre `_app.perfil.tsx` e `VisitProgramTabs.tsx` (usa a lista de abas visíveis da conta).
- Convite da Bíblia: componente único usado em `OutlinesWorkspace`, `ElderOutlinesHost` e na seção de esboços do acesso por código; estado (dispensado / adiado até amanhã / voltar na próxima) em localStorage por conta ou código; presença da Bíblia via `listLibraries()`; importação pelo `BibleManagerDialog` existente.
- Comissão: `GuestWorkspace` ganha opção para ocultar o botão ⚙ em `_app.caderno.tsx` e ações de pasta na linha de pastas; cartões de Bíblia e de Backup das anotações pessoais (chave `wsUserKey(user.id)`) no `_app.perfil.tsx` para ancião.
- Versão: novidades por público e tópicos da Ajuda atualizados; número da versão segue a regra do instructions.md.

## Fora do escopo

- Entrada com Google.
- Download automático da Bíblia.
- Analisador, Conversor e botão "‹ Voltar".
