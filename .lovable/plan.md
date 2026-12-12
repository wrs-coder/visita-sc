# Reuniões: sincronizar entre aparelhos, relógio flutuante em todas as telas e Oradores sem sobrescrever

Três ajustes na área "Reuniões" (botão ⏱ do Início) do Visita SC. Nada muda no Analisador nem no Conversor S-21.

## O que encontrei hoje

- As reuniões importadas ficam guardadas **só na memória do aparelho** (uma lista por conta, até 80 semanas). Não existe tabela para elas na nuvem, por isso não aparecem nos outros aparelhos.
- O relógio flutuante é "filho" do botão ⏱, e esse botão só existe na tela Início. Ao trocar de tela, o Início sai da tela e leva o relógio junto. **O tempo em si não se perde** (ele é calculado pelo relógio do aparelho e fica guardado), só a boia some.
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
- **Limpeza:** reuniões com mais de 80 semanas guardadas continuam sendo descartadas, as mais antigas primeiro, então o espaço não cresce sem fim.

**Como vai se comportar:**

- Importou a apostila num aparelho → aparece nos outros, com oradores, data, hora e conselhos.
- Editou a mesma semana em dois aparelhos → vale a alteração mais recente (mesma regra dos modelos de carta).
- Apagou num aparelho → some dos outros (não "ressuscita").
- Sem nuvem ou sem sinal → tudo continua funcionando no aparelho; o envio fica pendente e sobe sozinho depois.
- Reuniões que já existem hoje no aparelho sobem na primeira sincronização, sem perder nada.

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

- A boia continua em qualquer tela do Visita SC, com os mesmos botões (anterior, iniciar/pausar, próxima, tamanho A / A+ / A++) e na mesma posição em que você a deixou.
- Tocar no tempo ou em ⤢ abre o controle completo da reunião **por cima da tela em que você está**; ao fechar, você volta para onde estava.
- Se o aplicativo for fechado e reaberto com a reunião em andamento, a boia volta sozinha.
- A boia some quando você abre o controle completo, ou toca num novo "✕" pequeno nela (o tempo continua guardado; o ⏱ do Início reabre).
- Fora do Visita SC (por cima de outros apps no Android) continua exatamente como hoje.
- O botão ⏱ continua só no Início.

## Parte 3 — Oradores: avisar o que já está preenchido e usar só os campos vazios

```text
┌──────────────────────────────┐
│ Oradores                   ✕ │
│ Um nome por linha, na ordem  │
│ das partes sem orador.       │
│                              │
│ ⓘ Já preenchidos (4) — a     │
│   lista não mexe neles:      │
│   • Comentários iniciais     │
│     Carlos Lima · Programa   │
│   • Discurso de serviço      │
│     Wanderson · Superint.    │
│   • Comentários finais       │
│     Carlos Lima · Programa   │
│   • Cântico 45 e oração      │
│     José Reis · Programa     │
│                              │
│ ( ) Substituir nomes         │
│     digitados à mão          │
│                              │
│ [ Importar arquivo ]         │
│ ┌──────────────────────────┐ │
│ │ João Silva               │ │
│ │ Pedro Souza              │ │
│ └──────────────────────────┘ │
│ Prévia                       │
│  Joias espirituais           │
│  João Silva                  │
│  Leitura da Bíblia           │
│  Pedro Souza                 │
│                              │
│ [ Cancelar ]    [ Aplicar ]  │
└──────────────────────────────┘
```

- Ao abrir, o aviso mostra **quais partes já têm nome e de onde veio** (Programa da visita, superintendente ou digitado à mão).
- A lista colada vai **somente para as partes sem orador**, na ordem. Os nomes não ficam mais deslocados.
- Presidente, oração final e superintendente vindos do Programa da visita **nunca** são trocados pela lista (para mudar, toque na parte e edite).
- Nomes digitados à mão ficam protegidos por padrão; a chave "Substituir nomes digitados à mão" permite trocar quando você quiser refazer a lista.
- Se os comentários iniciais já têm o presidente, a lista não gasta um nome com "comentários".
- Os avisos "Faltam X nomes" e "X nomes sobrando" passam a contar só as partes vazias.
- Fora da semana da visita, tudo igual: o aviso só aparece se já houver nomes preenchidos.

## Cuidados para não quebrar o que funciona

- O cronômetro, a boia por cima de outros apps, a importação da apostila (.zip/.rtf) e o "Exportar/Importar semanas" ficam como estão.
- As reuniões já guardadas no aparelho são mantidas e enviadas, nunca apagadas na primeira sincronização.
- Sem nuvem, a tela "Reuniões" abre e grava normalmente (regra do off-line).
- Ajuda do aplicativo atualizada nos três pontos; textos em português, inglês e espanhol.
- Versão **6.1.4 (56)**, porque há mudança no banco.

## Detalhes técnicos

- **Banco:** nova tabela `meeting_programs` (id, superintendent_id, monday, meeting_date, start_time, title, parts jsonb, created_at, updated_at), só do dono (RLS + GRANT para authenticated), com os gatilhos existentes `touch_updated_at`, `record_sync_tombstone` e `ring_device_sync_new/old`. Sem FKs para visitas.
- **Sincronização:** novo `src/lib/meeting/meeting-sync.ts` no padrão de `letter-template-sync.ts` / `visit-packages.ts`: localStorage = cache + fila pendente (alterados e removidos), vence o `updatedAt` mais recente, exclusões respeitam `sync_tombstones`, primeira subida migra o que só existe no aparelho. Registrar em `mirror-tables.ts`, `screen-sync.ts` e no warm-up off-line. `meeting-store.ts` continua sendo a única leitura das telas.
- **Boia:** novo `src/lib/meeting/meeting-float.ts` (estado minimizado/aberto em memória + localStorage, com evento) e `MeetingFloatHost` montado em `_app.tsx` (lazy, só superintendente, nunca desmontado ao trocar de rota). `MeetingTimerButton` passa a só acionar esse estado. As partes da boia são recalculadas do programa guardado + `applyVisitWeek`, para sobreviver ao reinício.
- **Oradores:** `assignSpeakers` ganha as partes "travadas" (preenchidas pelo Programa da visita) e a opção `onlyEmpty`; `applyVisitWeek` passa a devolver quais ids foram preenchidos automaticamente e a origem; `SpeakersDialog` mostra o aviso e a chave.
- **Testes:** novos casos em `meeting.test.ts`/`meeting-rules.test.ts` (lista vai só para vazios; presidente/oração/SC nunca trocados; comentários já preenchidos não consomem nome), `meeting-sync.test.ts` (mais recente vence, apagado não volta, só-no-aparelho sobe) e conferência no navegador (boia ao trocar de tela, com a nuvem parada).
- **Documentos:** regras novas em `src/lib/big-events/AGENTS.md`/`AGENTS.md` (reuniões agora sincronizam; boia hospedada na moldura) e `instructions.md` se citar "só no aparelho".

## Ideia opcional (fora deste plano)

- Sincronizar também o relógio em andamento entre aparelhos (um conduz, outro só assiste). Exige troca constante com a nuvem durante a reunião; só vale a pena se você realmente usar dois aparelhos ao mesmo tempo.
