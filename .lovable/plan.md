# Reuniões (sincronizar, boia em todas as telas, Oradores) e versículos direto no texto das anotações

Três ajustes na área "Reuniões" (botão ⏱ do Início) e um nas Anotações do Visita SC. Nada muda no Analisador nem no Conversor S-21.

## O que encontrei hoje

- As reuniões importadas ficam guardadas **só na memória do aparelho** (uma lista por conta, até 80 semanas). Não existe tabela para elas na nuvem, por isso não aparecem nos outros aparelhos.
- O relógio flutuante é "filho" do botão ⏱, e esse botão só existe na tela Início. Ao trocar de tela, o Início sai da tela e leva o relógio junto. **O tempo em si não se perde** (ele é calculado pelo relógio do aparelho e fica guardado), só a boia some.
- A boia só pode ser arrastada pela alça ⋮ e sempre "gruda" na borda esquerda ou direita. O tamanho só tem um botão que gira A → A+ → A++ → A. A boia fora do Visita SC recebe o tamanho escolhido no app, mas não tem botão de tamanho.
- Nas anotações, os versículos digitados vão para o balão 📖; é preciso abrir o balão e depois tocar no versículo (dois toques). Já no modo esboço (leitura), o versículo vira link no próprio texto.
- Em "Oradores", a lista colada é distribuída em todas as partes, na ordem, **inclusive nas que já têm nome**. Só o discurso de serviço do superintendente é pulado. Presidente e oração final (vindos do Programa da visita) aparecem na tela mas acabam recebendo um nome da lista por cima, e os nomes seguintes ficam deslocados.

## Parte 1 — Reuniões sincronizadas entre aparelhos

**É possível, sim**, com a mesma lógica dos Grandes Eventos e dos modelos de carta: o aparelho grava primeiro, a nuvem recebe depois, e os outros aparelhos da conta são avisados pelo "sininho" que já existe.

```text
 Aparelho A                Nuvem                 Aparelho B
┌───────────┐  grava   ┌───────────┐  sininho  ┌───────────┐
│ Importa   │ ───────▶ │ reuniões  │ ────────▶ │ baixa só  │
│ apostila  │          │ da conta  │           │ o que mudou│
└───────────┘          └───────────┘           └───────────┘
   (funciona sem nuvem: fica na fila e sobe depois)
```

**Quanto custa:**

- **Espaço no banco:** cada semana pesa de 3 a 5 KB. O limite de 80 semanas por conta dá no máximo ~0,4 MB por superintendente. Mesmo que todas as contas usassem o limite, ficaria em poucas dezenas de MB. Custo praticamente nulo.
- **Sincronização:** nenhuma consulta periódica. Sobe só quando você importa, edita ou apaga uma reunião; os outros aparelhos baixam só quando o sininho toca ou na sincronização que já acontece. Sem download completo ao abrir o app.
- **Limpeza:** como cada reunião é apagada sozinha na terça-feira seguinte (veja abaixo), a nuvem guarda só as semanas que ainda vão acontecer. O espaço usado fica ainda menor e nunca cresce.

**Finalizada junto com a visita (exclusão automática na terça-feira):**

```text
 seg  ter  qua  qui  sex  sáb  dom │ seg  TER
 └──── semana da reunião ────────┘ │      ▲
        (reunião na terça 15)      │      apagada sozinha
                                   │      (terça 22)
```

- Cada reunião vale até o domingo da sua semana. **Na terça-feira seguinte ela é excluída automaticamente**, a mesma regra das visitas, junto com o tempo marcado dela.
- A exclusão acontece nos dois lados: na nuvem (pela limpeza diária da madrugada que já existe para os Grandes Eventos, sem criar tarefa nova) e em cada aparelho ao abrir "Reuniões" ou o Início, **mesmo sem internet**, pela data do próprio aparelho. Assim não depende de outro aparelho avisar.
- Vale para qualquer reunião, importada ou criada à mão, na semana de visita ou não. A semana é a da **data da reunião** (se você mudar a data, vale a nova).
- Uma reunião com o controle de tempo em andamento naquele momento não é apagada enquanto a boia/controle estiver aberto; sai na próxima abertura.
- Reuniões antigas que já estão hoje no aparelho e passaram da terça **serão apagadas** na primeira abertura depois da atualização e não sobem para a nuvem.

**Como vai se comportar:**

- Importou a apostila num aparelho → aparece nos outros, com oradores, data, hora e conselhos.
- Editou a mesma semana em dois aparelhos → vale a alteração mais recente (mesma regra dos modelos de carta).
- Apagou num aparelho → some dos outros (não "ressuscita").
- Sem nuvem ou sem sinal → tudo continua funcionando no aparelho; o envio fica pendente e sobe sozinho depois.
- Reuniões desta semana e das próximas que já existem hoje no aparelho sobem na primeira sincronização.

**O que continua só no aparelho:** o tempo marcado de cada parte (o cronômetro correndo). Assim dois aparelhos nunca brigam pelo relógio durante a reunião.

Na lista de semanas entra um selo discreto, igual ao dos modelos de carta:

```text
┌──────────────────────────────┐
│ ✕        Reuniões     ＋  ⋯  │
├──────────────────────────────┤
│ ter., 15 dez · 19:30       ⋯ │
│ 14-20 de dezembro · 105 min  │
│ ☁︎ Sincronizada               │
├──────────────────────────────┤
│ ter., 22 dez · 19:30       ⋯ │
│ 21-27 de dezembro · 105 min  │
│ ⏳ Guardada neste aparelho    │
└──────────────────────────────┘
```

## Parte 2 — Relógio flutuante em todas as telas

A boia passa a morar na "moldura" do aplicativo (a mesma que segura o menu e as faixas de aviso), e não mais dentro do Início.

```text
   Início              Agenda             Notas
┌──────────┐       ┌──────────┐       ┌──────────┐
│          │       │          │       │          │
│   ┌─────┐│       │   ┌─────┐│       │   ┌─────┐│
│   │04:32││  ──▶  │   │04:31││  ──▶  │   │04:30││
│   │◂ ▶ ▸││       │   │◂ ▶ ▸││       │   │◂ ▶ ▸││
│   └─────┘│       │   └─────┘│       │   └─────┘│
└──────────┘       └──────────┘       └──────────┘
        a mesma boia, no mesmo lugar, sem reiniciar
```

- A boia continua em qualquer tela do Visita SC, com o tempo correndo, sem reiniciar.
- **Solta:** pode ser arrastada segurando em qualquer parte dela (não só na alça) e fica **onde você soltar**, em qualquer ponto da tela, sem grudar na borda. A posição fica guardada no aparelho. Se a tela girar ou o teclado abrir, ela só é empurrada o mínimo para não sair da tela.
- **Tamanho com dois botões:** "A−" diminui e "A+" aumenta (pequeno, médio, grande). No menor tamanho o "A−" fica apagado; no maior, o "A+".

```text
 Pequeno            Médio                 Grande
┌───────────┐   ┌───────────────┐   ┌───────────────────┐
│⏱ 04:32 ▶ │   │ Joias espirit.│   │ Joias espirituais │
│  A−  A+  ✕│   │ 04:32 / 10:00 │   │  04:32  / 10:00   │
└───────────┘   │ ◂   ▶   ▸  ⤢ │   │  ◂    ▶    ▸   ⤢ │
                │ A−   A+     ✕ │   │  A−    A+       ✕ │
                └───────────────┘   └───────────────────┘
```

- **Fora do Visita SC (por cima de outros apps no Android):** a boia ganha os mesmos "A−" e "A+". O tamanho escolhido lá fora volta para o app e vice-versa. Ela continua podendo ser arrastada para qualquer lugar.
- Tocar no tempo ou em ⤢ abre o controle completo **por cima da tela em que você está**; ao fechar, você volta para onde estava.
- Se o aplicativo for fechado e reaberto com a reunião em andamento, a boia volta sozinha.
- O "✕" pequeno esconde a boia (o tempo continua guardado; o ⏱ do Início reabre).
- O botão ⏱ continua só no Início.

## Parte 3 — Oradores: uma lista só, com o que já está preenchido e o que vai entrar

Gostei da sua ideia de unificar: em vez de um aviso separado mais uma prévia, fica **uma lista única das partes**, que recolhe e expande. Cada linha mostra o nome e um selo dizendo de onde ele vem.

```text
┌──────────────────────────────┐
│ Oradores                   ✕ │
│ Um nome por linha, na ordem  │
│ das partes sem orador.       │
│ [ Importar arquivo ]         │
│ ┌──────────────────────────┐ │
│ │ João Silva               │ │
│ │ Pedro Souza              │ │
│ └──────────────────────────┘ │
│                              │
│ ▾ Partes e oradores          │
│   4 já preenchidos · 2 novos │
│   · 3 sem nome               │
│ ┌──────────────────────────┐ │
│ │ Comentários iniciais     │ │
│ │ Carlos Lima   🔒 Programa│ │
│ │ Joias espirituais        │ │
│ │ João Silva        ● Novo │ │
│ │ Leitura da Bíblia        │ │
│ │ Pedro Souza       ● Novo │ │
│ │ Primeira conversa        │ │
│ │ —             ○ Sem nome │ │
│ │ Discurso de serviço      │ │
│ │ Wanderson    🔒 Superint.│ │
│ │ Cântico 45 e oração      │ │
│ │ José Reis     🔒 Programa│ │
│ └──────────────────────────┘ │
│ ( ) Substituir nomes         │
│     digitados à mão          │
│ [ Cancelar ]    [ Aplicar ]  │
└──────────────────────────────┘

 Recolhido:
│ ▸ Partes e oradores          │
│   4 já preenchidos · 2 novos │
```

- A linha de resumo ("4 já preenchidos · 2 novos · 3 sem nome") aparece sempre, mesmo recolhida: esse é o alerta de que já existem nomes. O estado recolhido/expandido fica guardado no aparelho.
- Selos: "🔒 Programa" (presidente e oração vindos do Programa da visita), "🔒 Superint." (discurso de serviço), "✎ Digitado" (nome que você pôs à mão), "● Novo" (vai entrar pela lista) e "○ Sem nome".
- A lista colada vai **somente para as partes sem orador**, na ordem. Os nomes não ficam mais deslocados.
- Nomes com 🔒 **nunca** são trocados pela lista (para mudar, toque na parte e edite).
- Nomes digitados à mão ficam protegidos por padrão; a chave "Substituir nomes digitados à mão" permite trocar quando você quiser refazer a lista.
- Se os comentários iniciais já têm o presidente, a lista não gasta um nome com "comentários".
- "Faltam X nomes" e "X nomes sobrando" passam a contar só as partes vazias.

## Parte 4 — Anotações: versículo vira link no próprio texto e abre sozinho

**É uma boa ideia e é realista.** O aplicativo já reconhece as citações enquanto você digita (é assim que o balão 📖 se enche) e já sabe abrir o versículo num toque (modo esboço). Falta só ligar as duas coisas dentro do texto em edição.

```text
┌──────────────────────────────┐
│ (barra do Android: hora, 4G) │
├──────────────────────────────┤
│ ⋮ 1 Coríntios 13:8        ✕ │
│ O amor nunca falha...        │
├──────────────────────────────┤
│ ⋮ Mateus 5:3              ✕ │
│ Felizes os que têm           │
│ consciência de sua...        │
├──────────────────────────────┤
│                              │
│ O amor nunca falha           │
│ 1 Cor 13:8 e também Mat 5:3 |│
│ ‾‾‾‾‾‾‾‾‾‾           ‾‾‾‾‾‾‾ │
│                              │
│ [ barra de formatação ]      │
│ [ teclado ]                  │
└──────────────────────────────┘
```

- Ao terminar a citação com **espaço, ponto, vírgula, ponto e vírgula ou Enter**, ela fica sublinhada como link e o versículo abre num balão **no topo da tela**, logo abaixo da barra do Android (respeitando o limite do sistema e o recorte da câmera). Como o texto digitado fica perto do teclado, o balão não cobre o que você está escrevendo.
- **O balão só fecha no "✕".** Continuar digitando, rolar a nota ou tocar fora não fecha.
- **Dá para escrever com o balão aberto:** o teclado não fecha e o cursor não sai do lugar.
- **Mais de um balão:** cada nova citação abre o seu, empilhado abaixo do anterior. Até 3 ficam inteiros; do 4º em diante os mais antigos encolhem para uma linha só com o nome (toque para expandir), para sempre sobrar espaço para o texto. Texto longo rola dentro do próprio balão. A mesma citação nunca abre duas vezes.
- A pilha de balões ocupa no máximo a metade de cima da área livre; pode ser arrastada pela alça ⋮ se você preferir outro lugar.
- Várias citações seguidas ("Mat 5:3; 6:33") abrem cada uma no seu balão.
- Os balões fecham todos ao sair da nota.
- Tocar numa citação já escrita abre o versículo, como no modo esboço. Para editar a citação, toque logo ao lado dela ou use as setas: o cursor entra normalmente.
- O balão 📖 com a lista de todos os versículos **deixa de aparecer**. O que ele oferecia continua ao alcance: "Inserir o texto do versículo na nota" passa para dentro do balão do versículo, e as "consultas recentes" continuam na aba Bíblia.
- Uma chave nova em "⋯" → "Abrir versículo ao digitar" permite desligar a abertura automática (o link continua). Fica guardada no aparelho.
- Vale nas três telas que hoje usam o balão: Estudo e Anotações (e a área da esposa), Esboços e o esboço do pastoreio.
- **O texto salvo não muda**: o link é só uma "pintura" na tela durante a edição, como a busca. Notas antigas, sincronização, exportação para Word e backups ficam iguais.
- Se a Bíblia (TNM) ainda não foi importada no aparelho, a citação vira link do mesmo jeito e o balão mostra o aviso que já existe hoje pedindo a importação.

**Limite honesto:** só abre sozinho quando a citação está completa (livro, capítulo e versículo). Só capítulo ("João 3") vira link, mas não abre sozinho, para não atrapalhar a digitação.

## Cuidados para não quebrar o que funciona

- O cronômetro, os toques da boia por cima de outros apps (anterior/iniciar/próxima), a importação da apostila (.zip/.rtf) e o "Exportar/Importar semanas" ficam como estão.
- As reuniões atuais e futuras já guardadas no aparelho são mantidas e enviadas; só as que passaram da terça-feira seguinte são apagadas, pela regra nova.
- Sem nuvem, a tela "Reuniões" abre e grava normalmente (regra do off-line).
- Nas anotações, nada é gravado diferente; o reconhecimento de citações continua o mesmo de hoje.
- A mudança na boia fora do app mexe na parte Android, então só chega com o novo pacote da Play Store.
- Ajuda do aplicativo atualizada nos quatro pontos; textos em português, inglês e espanhol.
- Versão **6.1.4 (56)**, porque há mudança no banco.

## Detalhes técnicos

- **Exclusão na terça:** `meetingDeadline(date)` em `meeting-store.ts` reaproveita `finishDeadline` de `finished-visits.ts` (domingo da semana da data → terça seguinte); `loadPrograms` filtra e limpa (também `clearTimer`) pela data do aparelho; a função diária `delete_expired_circuit_events()` ganha um `DELETE FROM meeting_programs WHERE meeting_date < (terça corrente − 8 dias, regra equivalente)` usando o agendamento já existente; a migração inicial ignora semanas vencidas e o merge nunca reenvia uma semana vencida.
- **Banco:** nova tabela `meeting_programs` (id, superintendent_id, monday, meeting_date, start_time, title, parts jsonb, created_at, updated_at), só do dono (RLS + GRANT para authenticated), com os gatilhos existentes `touch_updated_at`, `record_sync_tombstone` e `ring_device_sync_new/old`. Sem FKs para visitas.
- **Sincronização:** novo `src/lib/meeting/meeting-sync.ts` no padrão de `letter-template-sync.ts` / `visit-packages.ts`: localStorage = cache + fila pendente (alterados e removidos), vence o `updatedAt` mais recente, exclusões respeitam `sync_tombstones`, primeira subida migra o que só existe no aparelho. Registrar em `mirror-tables.ts`, `screen-sync.ts` e no warm-up off-line. `meeting-store.ts` continua sendo a única leitura das telas.
- **Boia:** novo `src/lib/meeting/meeting-float.ts` (estado minimizado/aberto em memória + localStorage, com evento) e `MeetingFloatHost` montado em `_app.tsx` (lazy, só superintendente, nunca desmontado ao trocar de rota). `MeetingTimerButton` passa a só acionar esse estado. As partes da boia são recalculadas do programa guardado + `applyVisitWeek`, para sobreviver ao reinício. `FloatingDock` ganha a opção `free` (posição x/y livre, só limitada à tela, arrasto pela boia toda com limiar de 8 px para não roubar toques dos botões); as outras boias (esboço, anexos) continuam grudando na borda. `timer-float-prefs.ts` aceita o formato novo sem perder posições antigas.
- **Boia nativa:** `MeetingOverlayService.java` ganha os botões A−/A+ (reconstrói a vista no tamanho novo) e `takeMeeting` devolve também o tamanho; `meeting-overlay.ts` grava em `meeting.dockSize`.
- **Oradores:** `assignSpeakers` ganha as partes "travadas" (preenchidas pelo Programa da visita) e a opção `onlyEmpty`; `applyVisitWeek` passa a devolver quais ids foram preenchidos automaticamente e a origem; `SpeakersDialog` troca aviso + prévia por uma lista única recolhível (collapsible-blocks.tsx, estado em localStorage).
- **Versículos nas anotações:** nova extensão TipTap só de decoração (`bible-ref-decor.ts`, mesmo padrão de `search-replace.ts`) usando `bible-refs.ts`; clique na decoração abre o `BibleVersePopover`; abertura automática quando a citação é fechada por separador, numa pilha de balões não modais (`VerseStack`, portal, `top: env(safe-area-inset-top)`, `onMouseDown preventDefault` para nunca tirar o foco do editor), fechados só pelo ✕, sem repetir a mesma citação. `FloatingVersePanel` deixa de ser montado em `GuestWorkspace`, `OutlinesWorkspace` e `PastoralNoteDetail`; a ação "inserir texto" vai para o balão do versículo. Preferência em localStorage.
- **Testes:** novos casos em `meeting.test.ts`/`meeting-rules.test.ts` (lista vai só para vazios; presidente/oração/SC nunca trocados; comentários já preenchidos não consomem nome), `meeting-sync.test.ts` (mais recente vence, apagado não volta, só-no-aparelho sobe) testes da posição livre da boia e do tamanho (A−/A+), teste da terça-feira (reunião de domingo 20 some na terça 22, não na segunda 21; vencida não sobe), testes da decoração de citações (texto salvo idêntico; abre só em citação completa; vários balões, sem repetir) e conferência no navegador (boia ao trocar de tela com a nuvem parada; digitar citação com o teclado aberto).
- **Documentos:** regras novas em `src/lib/big-events/AGENTS.md`/`AGENTS.md` (reuniões agora sincronizam; boia hospedada na moldura) e `instructions.md` se citar "só no aparelho".

## Ideia opcional (fora deste plano)

- Sincronizar também o relógio em andamento entre aparelhos (um conduz, outro só assiste). Exige troca constante com a nuvem durante a reunião; só vale a pena se você realmente usar dois aparelhos ao mesmo tempo.
