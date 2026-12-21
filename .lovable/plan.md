# Plano — Dados completos em todos os acessos e bloqueio do ancião desconectado

Dois pacotes, para poupar créditos. Nada muda no que o superintendente digita nem no que já está salvo.

## Pacote A — (01) Informações completas e aba "Companhia"

### O que conferi no código
O servidor já envia quase tudo; a falha está no que as telas mostram.

- Resumo da Semana (superintendente e anciãos com conta): os dados chegam, mas a tela nunca mostra cântico final (meio de semana), cânticos de abertura e final (fim de semana), as observações das reuniões (meio de semana, fim de semana, pioneiros, campo) nem as observações gerais. A reunião com os anciãos aparece sem o local.
- Acesso por código (anciãos e esposa): o presidente da reunião de fim de semana não é enviado pelo servidor; na reunião de campo a modalidade aparece com o nome interno e o texto de "Outro" não aparece.
- Cada tela monta a sua própria lista de campos, por isso uma mostra o que a outra esquece.

Primeiro passo da execução: conferir campo por campo as telas restantes (Programação, exportar/compartilhar e Detalhes do dia) com a mesma régua.

### O que será feito
1. Uma única lista de campos por tipo de designação (meio de semana, fim de semana, pioneiros, transporte, reunião de campo, companhia), usada por todas as telas: acesso da esposa, acesso por código, Resumo da Semana e Detalhes do dia. Campo preenchido sempre aparece; campo vazio não ocupa espaço.
2. Texto longo quebra em linhas, nunca corta com reticências.
3. Esposa: continua sem as abas que já não tem (Reuniões, Anciãos, Pauta, Checklist) e sem a reunião com os anciãos. Nas telas que ela tem (Hoje, Programação, Companhia, Campo, Refeições, Transporte) as reuniões de meio de semana, fim de semana e pioneiros passam a aparecer completas.
4. A aba "Estudos" passa a se chamar "Companhia" em todos os acessos e nos três idiomas (Companionship / Compañía), inclusive nos títulos "Estudos do dia" → "Companhia do dia" e na Ajuda.
5. Um teste automático garante que nenhum campo fique de fora de novo.

### Prévia (cartão de reunião no "Hoje" e no Resumo da Semana)
```text
┌───────────────────────────────────┐
│ 🎤 Reuniões                     ⌃ │
│ ┃ Meio de semana • Ter 19:30      │
│ ┃ Presidente: Carlos Lima         │
│ ┃ Discurso de serviço: Tema...    │
│ ┃ Cântico final: 123              │
│ ┃ Oração final: João Sousa        │
│ ┃ Observações: texto completo,    │
│ ┃ em quantas linhas precisar      │
│ ┃ Fim de semana • Dom 9:00        │
│ ┃ Presidente: Paulo Reis          │
│ ┃ Discurso público: Tema...       │
│ ┃ Discurso final: Tema...         │
│ ┃ Cântico de abertura: 45         │
│ ┃ Cântico final: 150              │
│ ┃ Observações: ...                │
└───────────────────────────────────┘
 Abas:  Hoje  Companhia  Campo  Refeições  Transporte
```

## Pacote B — (02) Ancião desconectado fica bloqueado

### Minha opinião
A ideia é boa e fecha a brecha de hoje, em que o ancião desconectado pode se identificar de novo. Três pontos para você saber:

- O aplicativo não consegue conferir o usuário no JW Hub. Quem for bloqueado poderia tentar com outro usuário inventado; ele apareceria na lista como pessoa nova, para você desconectar. A trava definitiva continua sendo trocar o código da congregação.
- O bloqueio vale por congregação e por usuário JW Hub, em todos os aparelhos dele.
- Sem internet o aparelho só descobre o bloqueio quando voltar a falar com o servidor.

### Como vai funcionar
1. Ao tocar em "Desconectar", o usuário JW Hub entra na lista "Bloqueados" daquela congregação.
2. O ancião vê uma tela própria, no lugar do painel: aviso de que foi desconectado pelo superintendente de circuito e o botão para exportar.
3. "Exportar anotações e esboços" gera um arquivo zip com tudo em Word, em pastas (Anotações / Esboços, mantendo as pastas dele). Anexos entram como arquivos ao lado.
4. Exportando ou não, ele não entra mais com aqueles dados: a identificação e o código temporário recusam o usuário bloqueado. A programação guardada é apagada, como hoje. As anotações e esboços ficam no aparelho, acessíveis só por essa tela de exportação.
5. Para liberar: em Congregações → Acessos por código, toque em "Liberar" ao lado do nome bloqueado ou digite o usuário em "Liberar um usuário". Depois disso o ancião se identifica normalmente.
6. O acesso da esposa não muda.

### Prévia — tela do ancião desconectado
```text
┌───────────────────────────────────┐
│            🔒                     │
│   Acesso desconectado             │
│                                   │
│ O superintendente de circuito     │
│ desconectou este acesso à         │
│ congregação Cabiri.               │
│                                   │
│ Suas anotações e esboços ainda    │
│ estão neste aparelho.             │
│                                   │
│ ┌───────────────────────────────┐ │
│ │ ⬇ Exportar em Word (.zip)     │ │
│ └───────────────────────────────┘ │
│                                   │
│ Para voltar a entrar, peça ao     │
│ superintendente de circuito que   │
│ libere o seu usuário.             │
│                                   │
│          [ Sair ]                 │
└───────────────────────────────────┘
```

### Prévia — painel do superintendente
```text
┌───────────────────────────────────┐
│ Acessos por código — Cabiri       │
│ João Sousa · joao.sousa           │
│   Galaxy A54 · hoje  [Desconectar]│
│ ───────────────────────────────── │
│ BLOQUEADOS                        │
│ Pedro Lima · pedro.lima [Liberar] │
│ ───────────────────────────────── │
│ Liberar um usuário                │
│ [ usuário do JW Hub      ] [ OK ] │
└───────────────────────────────────┘
```

## Detalhes técnicos
- Pacote A: ampliar `visit-details.ts` (linhas de reunião, campo, companhia, transporte, com extras do modelo) e usá-lo em `visitante.painel.tsx`, `VisitSummaryView.tsx`, `MeetingsTalksPanel.tsx`, `TodayStudyFieldCards.tsx`, `DayDetailsDialog.tsx`; incluir `chairman` na leitura de `weekend_meetings` em `guest.functions.ts`; rótulo de modalidade com `modality_other`; textos `guest.tabs.studies` e afins em pt/en/es; teste em `visit-details.test.ts`. Sem mudança no banco.
- Pacote B: nova tabela `congregation_access_blocks` (congregação, chave do usuário, nome, data; única por congregação+usuário; GRANT + RLS com leitura só do SC dono; escrita só pelo servidor). `revokeCodeAccess` grava o bloqueio; `registerGuestAccess`, `redeemGuestPairing` e `checkGuestDevice` recusam com `reason: "blocked"`; novas funções para listar e liberar. Nova rota `/visitante/desconectado` com exportação local via `docx-export.ts` (anotações do `guest-workspace-store` e esboços do `elder-outlines-store`). `CodeAccessList.tsx` ganha "Bloqueados" e "Liberar". Testes das regras de bloqueio e liberação. Ajuda, Política de Privacidade e novidades atualizadas.
- Versão: fica 7.1.0 (61) se ela ainda não foi enviada à Play Store; se já foi, sobe para 7.1.1 (62) com novo texto de até 500 caracteres. Me diga qual ao aprovar.
