# Plano — versão 7.1.0 (61) em dois pacotes

Quatro pedidos, entregues em dois pacotes para poupar créditos. Nada do Analisador nem do Conversor é tocado.

- Pacote 1: (01) conformidade com a Play Store, (03) botão WhatsApp, (04) título das Anotações.
- Pacote 2: (02) identificação dos anciãos no acesso por código, aparelhos no painel do SC e fim da senha extra.

O que conferi hoje no projeto:
- A tela principal do Android ainda não liga o modo "ponta a ponta" do Android 15; o tema ainda define as cores das barras pelo jeito antigo (o que a Play Store aponta); a otimização nova de recursos não está ligada. Android está em SDK 36 e Gradle 8.14.3.
- A senha extra existe só no acesso por código (Pastoreios/Assuntos locais e Pauta) e é definida em Congregações.
- O acesso por código hoje só confere o código; não guarda quem entrou nem em qual aparelho.
- Telefones existem em Refeições, Transporte e Campo (companhia). O WhatsApp hoje só compartilha o resumo inteiro, sem destinatário.
- O título das Anotações usa letra grande (24 px) em uma linha só, por isso corta; a barra de ferramentas hoje só age no texto. No Início os telefones aparecem só como texto.

---

## Pacote 1

### (01) Três ajustes da Play Store

1. Ligar o modo ponta a ponta oficial na abertura do app.
2. Tirar as cores antigas das barras para Android 15+, mantendo-as só para aparelhos antigos.
3. Ligar a otimização nova de recursos, sem mudar o Gradle (continua 8.x).

Sem mudança de desenho: as telas já respeitam as áreas seguras. Conferência obrigatória em aparelho físico (sua parte): teclado nos editores, tela cheia, boia do cronômetro, modo escuro e um Android antigo.

### (04) Título das Anotações

- O título quebra em quantas linhas precisar e começa com letra menor (18 px, seminegrito), proporcional aos ícones do topo.
- A barra de ferramentas passa a valer também para o título: com o cursor no título, tamanho, negrito, itálico, sublinhado, cor e realce agem nele; com o cursor no texto, agem no texto, como hoje. Listas, recuo, anexos e versículos ficam apagados enquanto o cursor está no título.
- Seta ao lado do título para recolher (uma linha, com reticências) e expandir (título inteiro). A escolha fica guardada no aparelho.
- Vale para a esposa, para os anciãos e para "Estudo e Anotações" do SC, porque é a mesma tela.
- Na lista de anotações, na busca, nos arquivos exportados e no back-up o título continua como texto simples; anotações antigas abrem iguais.

```text
EXPANDIDO                          RECOLHIDO
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ ←      [ler][editar] [⤢] [⋮] │   │ ←      [ler][editar] [⤢] [⋮] │
│                              │   │                              │
│ Preparação para a reunião  ⌃ │   │ Preparação para a reu…     ⌄ │
│ com os pioneiros regulares   │   │ [▣ Pasta ▾]  há 2 min        │
│ e auxiliares de outubro      │   │                              │
│ [▣ Pasta ▾]  há 2 min        │   │ Texto da anotação…           │
│                              │   │                              │
│ Texto da anotação…           │   │                              │
├──────────────────────────────┤   ├──────────────────────────────┤
│ [12▾] B  I  U  A  ▓   …      │   │ [12▾] B  I  U  A  ▓   …      │
│ (age no título em foco)      │   │                              │
└──────────────────────────────┘   └──────────────────────────────┘
```

### (03) Botão WhatsApp para confirmar designações

Onde aparece: ao lado de todo telefone preenchido em Refeições, Transporte e Companhia no ministério, em todos os acessos (SC, esposa, ancião com conta, ancião por código): telas de preenchimento, Resumo da Semana, painel por código e também no Início — cartões do dia ("Hoje"), Agenda e detalhes do compromisso. Onde o espaço é curto aparece só o ícone do WhatsApp; onde há espaço, ícone e "Confirmar".

Um por um: tocar abre uma folha de baixo com a mensagem pronta, que pode ser ajustada antes de enviar.

```text
┌──────────────────────────────────────┐
│ HOJE · Almoço 12h30                  │
│ Marcos Souza                         │
│ Tel. (71) 98888-1111           (WA)  │  ← só o ícone
└──────────────────────────────────────┘
              toca ▼
┌──────────────────────────────────────┐
│ ━━━                                  │
│ Confirmar por WhatsApp               │
│ Para: (71) 98888-1111                │
│ Tratamento: (•) Irmão  ( ) Irmã      │
│ ┌──────────────────────────────────┐ │
│ │ Olá, irmão Marcos Souza, bom dia!│ │
│ │ Espero que esteja tudo bem…      │ │
│ │ • Refeição: Almoço               │ │
│ │ • Data: Terça-feira, 14/10 12h30 │ │
│ │ …                (editável)      │ │
│ └──────────────────────────────────┘ │
│ [ Copiar ]        [ Abrir WhatsApp ] │
└──────────────────────────────────────┘
```

Vários de uma vez: no cabeçalho de cada bloco (Refeições, Transporte, Companhia) entra "Confirmar vários". Escolhe-se quem recebe, com atalhos por tipo (ex.: "Todos os almoços"), e o app prepara uma mensagem para cada um, já com o nome, o dia e os dados de cada designação.

```text
┌──────────────────────────────────────┐
│ Refeições             [(WA) Vários]  │
└──────────────────────────────────────┘
              toca ▼
┌──────────────────────────────────────┐
│ Confirmar vários                     │
│ [Todos] [Almoços] [Jantares] [Lanche]│
│ [x] Ter 14/10 Almoço · Marcos Souza  │
│     Irmão ▾                          │
│ [x] Qua 15/10 Almoço · Ana Lima      │
│     Irmã ▾                           │
│ [ ] Qui 16/10 Almoço · sem telefone  │
│ [x] Sex 17/10 Almoço · Carlos Silva  │
│     Irmão ▾          ✓ enviado       │
│                                      │
│ [ Ver mensagens ]   [ Enviar 3 → ]   │
└──────────────────────────────────────┘
              toca ▼
┌──────────────────────────────────────┐
│ Envio 1 de 3 — Marcos Souza          │
│ [ Abrir WhatsApp ]                   │
│ Ao voltar para o app:                │
│ [ Pular ]            [ Próximo → ]   │
└──────────────────────────────────────┘
```

Limite importante: o WhatsApp não deixa nenhum aplicativo disparar mensagens sozinho para várias pessoas. Por isso o envio em grupo é uma fila: o app abre a conversa de cada pessoa com o texto pronto, você toca em enviar no WhatsApp, volta e toca em "Próximo". A alternativa seria o serviço pago do WhatsApp Business, que não recomendo.

Regras:
- SC e esposa: seus três modelos pessoais (refeição, transporte, companhia), com saudação pela hora (bom dia 5h–11h59, boa tarde 12h–17h59, boa noite 18h–4h59).
- Assinatura: refeição e transporte "Seus irmãos, [SC] e [esposa] [sobrenome]"; companhia "Seu irmão, [SC]" ou "Sua irmã, [esposa]" conforme quem envia. Sem nome da esposa no perfil, assina só o SC.
- Estudo bíblico na companhia: entra sozinho o pedido de nome do estudante, lição e ajuda específica.
- Anciãos: modelo de confirmação da congregação, com "Irmão/Irmã" antes do nome e o telefone do SC (linha omitida se o SC não tiver telefone no perfil).
- "Irmão/Irmã": não duplica se o nome já trouxer; na companhia já vem conforme é para o SC ou para a esposa; nos demais começa em "Irmão" e troca-se com um toque (o app não sabe o sexo do anfitrião).
- Linhas vazias não aparecem; quem não tem telefone fica fora da seleção.
- A marca "enviado" fica só neste aparelho, por designação, e pode ser desfeita; é apenas um lembrete de que a conversa foi aberta.
- Telefone sem código do país é tratado como Brasil (+55).
- Funciona sem internet até o momento de abrir o WhatsApp; nada é gravado no servidor.

---

## Pacote 2

### (02) Acesso do Corpo de Anciãos: identificação, aparelhos e fim da senha extra

Só o acesso dos anciãos por código muda. O acesso da esposa continua igual.

Passo 1 — identificação obrigatória (três campos, sem opção de pular):

```text
┌──────────────────────────────────────┐
│ Identifique-se                       │
│ Congregação Central                  │
│                                      │
│ Nome            [ Marcos           ] │
│ Último nome     [ Souza            ] │
│ Usuário JW Hub  [ msouza           ] │
│                                      │
│ ⓘ Nunca digite sua senha do JW Hub.  │
│ Não lembra o usuário? Peça ajuda ao  │
│ coordenador ou ao superintendente.   │
│                                      │
│ [          Continuar               ] │
│ Já tenho acesso em outro aparelho →  │
└──────────────────────────────────────┘
```

Passo 2 — confirmação: mostra os três dados, com "Editar" e "Confirmar e entrar".

Segundo ou terceiro aparelho (como WhatsApp/Telegram): no aparelho já liberado, menu ⋮ → "Conectar outro aparelho" mostra um QR Code e um código de 6 dígitos, válidos por 5 minutos e de uso único. No aparelho novo, "Já tenho acesso em outro aparelho" lê o QR ou digita o código e herda a mesma identificação. Sem o aparelho antigo, o irmão se identifica de novo e o SC vê a nova entrada.

Painel do SC, em Congregações → congregação:

```text
┌──────────────────────────────────────┐
│ Acessos por código (4)             ▾ │
│ ┌──────────────────────────────────┐ │
│ │ Marcos Souza · msouza      NOVO  │ │
│ │ Samsung A54 · hoje 08:12         │ │
│ │ Chrome (PC) · há 3 dias          │ │
│ │                   [Desconectar]  │ │
│ ├──────────────────────────────────┤ │
│ │ Carlos Silva · csilva            │ │
│ │ iPhone · ontem     [Desconectar] │ │
│ └──────────────────────────────────┘ │
│ [ Desconectar todos ] [ Trocar código]│
└──────────────────────────────────────┘
```

Regras:
- Desconectar vale por aparelho ou pela pessoa inteira. O aparelho desconectado volta à tela de código na próxima vez que falar com a nuvem.
- Sem internet ou com sinal fraco, o ancião já liberado continua vendo a cópia guardada; nunca fica sem informação por falha de rede.
- Quem já usa o código hoje verá o cartão de identificação uma vez, na próxima abertura com internet.
- Anotações e Esboços do ancião continuam só no aparelho e não são apagados ao desconectar.
- Nome e usuário JW Hub ficam visíveis apenas para o SC dono da congregação. O app não se conecta ao JW Hub; a conferência é sua.
- Senha extra: depois do controle acima funcionando, a tela deixa de pedir a senha em Pastoreios/Assuntos locais e na Pauta, e o cartão "Senha" some de Congregações. As senhas antigas ficam guardadas no banco, sem uso, caso queira voltar atrás.

---

## Fechamento de cada pacote

Textos em pt/en/es, Ajuda atualizada, "O que há de novo" por público, testes automáticos novos (montagem das mensagens, telefone, saudação, tratamento; identificação, pareamento e desconexão), conferência em 393 px e no computador sem gerar imagens. No fim do Pacote 2: versão 7.1.0 (61), texto de 500 caracteres para a Play Store e Política de Privacidade com o novo dado (usuário JW Hub).

## Detalhes técnicos

Pacote 1
- `MainActivity.java`: `EdgeToEdge.enable(this)` antes de `super.onCreate`; primeiro passo é confirmar a versão de `androidx.activity` no Gradle e os usos de cor de barra em `immersive.ts`/StatusBar.
- `styles.xml`: `statusBarColor`/`navigationBarColor` saem do tema base para Android 15+ (recurso por versão `values-v35`).
- `gradle.properties`: `android.r8.optimizedResourceShrinking=true`; build release de teste.
- Título: `WsItem` ganha `titleHtml` opcional; `title` continua texto simples (derivado), para lista, busca, exportações e back-ups antigos. Primeiro passo: confirmar em `RichNoteEditor` como a barra é ligada ao editor, para um editor de título de bloco único compartilhar a mesma barra conforme o foco, com `StickyFormat`. Recolher/expandir em localStorage, conteúdo oculto e nunca desmontado.
- Novo `src/lib/whatsapp-confirm.ts` (funções puras + testes) e `WhatsAppConfirmSheet.tsx`; consumidores: `_app.refeicoes.tsx`, `_app.transporte.tsx`, tela de campo, `VisitSummaryView.tsx`, `TodayStudyFieldCards.tsx`, `_app.dashboard.tsx` (cartões do dia, Agenda e detalhes), `visitante.painel.tsx`. `WhatsAppBatchSheet.tsx` para a fila; marca "enviado" em localStorage por usuário/código.
- `guest.functions.ts` e `visit-summary.functions.ts` (revistos juntos, regra 6) passam a entregar nome/telefone do SC e nome da esposa para a assinatura e o contato; cópia local já existente cobre o offline.

Pacote 2
- Migração com GRANT + RLS (regra 7): `congregation_access_members` (congregação, nome, último nome, usuário JW Hub, revogado em) e `congregation_access_devices` (membro, hash da chave do aparelho, rótulo, plataforma, último uso, revogado em); `congregation_access_pairings` (hash do código, validade 5 min, uso único, contador de tentativas). SELECT só para o SC dono; escrita só por server functions com Zod.
- A chave do aparelho é aleatória, fica no aparelho, e o servidor guarda só o hash; `getGuestSnapshot` e as funções da Pauta por código passam a exigi-la no acesso dos anciãos e devolvem "revogado".
- Server functions novas: identificar, parear, listar, desconectar, trocar código; UI `GuestIdentifyCard`, `PairDeviceDialog`, `CongregationAccessCard`.
- `ElderTabGate` sai de `visitante.painel.tsx`; `ElderTabPasswordCard` sai de `_app.congregacoes.tsx`; colunas `elder_tab_password_*` permanecem.
- `auth.functions.ts` e `__root.tsx` não são alterados (regra 16).

## Pontos para sua decisão

- 7.0.0 (60) ainda consta como não publicada no meu controle; se já foi, sigo para 7.1.0 (61), senão posso manter o número.
- Assinatura do casal: uso o nome do SC e o nome da esposa do perfil; se preferir um campo "Assinatura do casal" editável no Perfil, incluo.
