# Visita SC — tela cheia única, e-mail de recuperação e modelo de Reuniões

Um pacote só, sem mudança no banco de dados e sem tocar no Analisador nem no Conversor.

## Parte 1 — Tela cheia do Início igual à da aba Esboços

Hoje a tela cheia do Início abre como janela que trava a rolagem do que fica fora dela; por isso o balão de versículo não rola. A da aba Esboços é só uma camada por cima da tela e não tem esse problema.

O que muda: a tela cheia do Início passa a usar a mesma camada da aba Esboços, por meio de uma base única usada pelos dois lugares.

```text
┌───────────────────────────────┐
│ −  100%  +   (i)   ⏱ 12:30  ✕ │  ← mesma barra de hoje
├───────────────────────────────┤
│ 1. Introdução                 │
│    Leia Mateus 24:14  ◄ toque │
│ ┌───────────────────────────┐ │
│ │ Mateus 24:14            ✕ │ │
│ │ "E estas boas novas…"     │ │
│ │ …                       ▲ │ │  ← o balão volta a
│ │ …                       ▼ │ │    rolar com o dedo
│ └───────────────────────────┘ │
│ 2. Desenvolvimento            │
└───────────────────────────────┘
```

Fica igual ao que já existe: abrir a nota pelo Início, zoom guardado no aparelho, botão (i) com Sincronizar, cronômetro, sensor de inatividade, anexos e inserir versículo na nota. O que o Início ganha: tela sem a barra de status (deslizar do topo mostra), Voltar do Android e tecla Esc fechando do mesmo jeito que em Esboços, e um único ✕ no canto.

## Parte 2 — E-mail pessoal e "Esqueci minha senha"

Achado importante ao conferir o código: hoje, se um ancião confirma um e-mail pessoal em Meu Perfil, o endereço não é gravado no cadastro dele. Além de "Esqueci minha senha" não encontrar esse e-mail, a entrada pelo nome de usuário passa a procurar o endereço antigo e pode falhar. A sincronização abaixo corrige os dois casos.

O que muda:
1. Regra única de bloqueio: endereços cujo servidor contenha "jwpub" ou "bethel" são recusados com o aviso:
   "Use um e-mail pessoal. Endereços organizacionais (@jwpub / @bethel) não recebem e-mails externos."
2. A regra vale em Meu Perfil, em Esqueci minha senha e também no servidor (busca do e-mail de recuperação e cadastro do superintendente, que é o único cadastro com e-mail).
3. Ao abrir Meu Perfil, e ao voltar ao aplicativo depois de tocar no link de confirmação, o aplicativo confere o e-mail já confirmado da própria conta e grava no cadastro, se for diferente. Endereços internos do aplicativo e organizacionais nunca são gravados.

```text
┌───────────────────────────────┐
│ ✉ E-mail                      │
│ ┌───────────────────────────┐ │
│ │ joao@jwpub.org            │ │
│ └───────────────────────────┘ │
│ ⚠ Use um e-mail pessoal.      │
│   Endereços organizacionais   │
│   (@jwpub / @bethel) não      │
│   recebem e-mails externos.   │
│ [ Atualizar e-mail ]          │
└───────────────────────────────┘
```

Fica igual: cadastro de ancião sem e-mail obrigatório, recuperação por nome de usuário ou e-mail com o código de 6 dígitos, e a redefinição manual pelo superintendente em Congregações.

## Parte 3 — Modelo "Reuniões e discursos" em visita sem reuniões

Confirmado no código: a prévia só lista como mudança o que altera uma reunião que já existe. Numa visita ainda sem reuniões, as linhas a criar não entram na lista, o aplicativo conclui "nada muda", mostra "Visita atualizada" e não grava temas nem horários. O mesmo acontece com o programa dos anciãos quando o modelo só traz informações adicionais e horários, e faz o aviso "Modelo alterado — Atualizar" sumir sem aplicar.

O que muda:
- A prévia passa a listar as reuniões que serão criadas (meio de semana, fim de semana, pioneiros, anciãos) com o tema ou o horário.
- A gravação acontece sempre que houver algo a criar ou preencher, mesmo sem nada a alterar ou descartar.
- Nada do que os anciãos já preencheram é apagado; as regras atuais de manter e descartar não mudam.

```text
┌───────────────────────────────┐
│ Atualizar a visita            │
│ Rio Seco · 04 a 10 jan        │
│                               │
│ MUDA                          │
│ • Meio de semana (novo)       │
│   Tema do discurso de serviço │
│ • Fim de semana (novo)        │
│   Tema do discurso público    │
│ • Pioneiros (novo) sáb 10:30  │
│ • Anciãos e servos (novo)     │
│                               │
│ Nada preenchido é descartado. │
│ [ Cancelar ]  [ Atualizar ]   │
└───────────────────────────────┘
```

## Ordem de execução

1. Regra de e-mail organizacional + testes.
2. Sincronização do e-mail confirmado e uso da regra na busca de recuperação e no cadastro do superintendente.
3. Meu Perfil e Esqueci minha senha (validação, aviso e textos em pt/en/es).
4. Base única da tela cheia e troca no Início.
5. Prévia e gravação das reuniões novas + testes.
6. Conferência no celular simulado, sem gerar imagens: balão de versículo rolando no Início e em Esboços; bloqueio de @jwpub/@bethel; visita vazia recebendo o modelo de Reuniões; tipos e testes.

## Detalhes técnicos

- Tela cheia: novo `src/components/notes/OutlineFullscreenLayer.tsx` com a `div` fixa (`data-back-closable`, `role="dialog"`, `aria-modal`, `z-[100]`, `webkit-stable-layer`), `useImmersiveWhile(true)`, Escape, trava de `overflow-x` e classe `outline-fs-open` no body, e o ✕. `FullscreenOutline` (OutlinesWorkspace) e `FieldNoteFullscreenDialog` passam a renderizar dentro dela; no Início sai `Dialog/DialogContent/DialogTitle/DialogDescription` (título vira `h2`) e os tratadores `onPointerDownOutside/onInteractOutside/onFocusOutside`. A camada é montada só com `noteId` e via portal no `body`. `ElderOutlinesWorkspace` não muda neste pacote.
- E-mail: `src/lib/email-rules.ts` (`isOrgEmail`, domínio contendo `jwpub` ou `bethel`) + `email-rules.test.ts`. Em `auth.functions.ts`: `syncConfirmedEmail` (`requireSupabaseAuth`; lê o usuário pelo admin, exige `email_confirmed_at`, ignora `@visita-sc.local` e organizacionais, atualiza `profiles.email` só do próprio id); `lookupRecoverableEmail` devolve `reason: "org_email"` quando o identificador ou o e-mail achado é organizacional; cadastro do superintendente recusa no validador. `_app.perfil.tsx`: validação em `saveEmail`, chamada da sincronização ao montar e no evento `USER_UPDATED`, e atualização do perfil em memória. `esqueci-senha.tsx`: validação antes da busca. Chaves novas em `pt/en/es`.
- Visita: em `plan.ts`, `planMeetings` registra `rowNew` em `changes` quando a linha não existe e há valor do modelo; `AreaPlan`/`VisitUpdateResult` ganham `creates` (número de gravações pendentes) e `planElderProgram` conta as seções/horários do modelo. `hasEffect` em `VisitUpdateHost.tsx` passa a considerar `creates > 0`. Rótulos novos em `labels.ts` e i18n. Testes em `plan.test.ts`: visita sem linhas + modelo de reuniões gera inserções e efeito; visita já igual continua "nada muda".
- Versão do aplicativo e novidades seguem a regra 15 do instructions.md no fechamento do pacote.

## Fora do escopo

- Migração de banco de dados.
- `public/ferramentas/` (Analisador e Conversor).
- Download automático da Bíblia.
- Botão "‹ Voltar" do cartão do Analisador (segue aguardando sua decisão).
