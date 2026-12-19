# Plano — ajustes no Visita SC (7 pedidos, em 2 pacotes)

Nada disto toca no Analisador nem no Conversor. Nenhuma mudança no banco de dados. Os dados já salvos (esboços, notas, pautas, reuniões) não são reescritos.

## Pacote 1 — correções e nomes (o que hoje incomoda)

### 1. Controle de tempo das reuniões

**1.1 Dois relógios fora do aplicativo.** Causa encontrada: a tela do controle de tempo liga um relógio "só de leitura" para quando o app vai para o fundo, e o desligamento dele falha quando a tela é fechada rápido demais. Ele continua ligado escondido e aparece junto com a boia normal.

- Corrigir o desligamento para o relógio de leitura nunca sobrar.
- Nas Reuniões, usar sempre a mesma boia (com anterior / iniciar-pausar / próxima, A− e A+), esteja a reunião minimizada ou na tela inteira.
- Grandes Eventos continuam como estão (bolinha com a parte atual), apenas sem o risco de duplicar.

```text
 Fora do Visita SC (antes)        Fora do Visita SC (depois)
┌──────────────────────┐        ┌──────────────────────┐
│  ┌────────┐          │        │                      │
│  │ 04:12  │ leitura  │        │        ┌───────────┐ │
│  │ Parte… │          │        │        │ Joias…    │ │
│  └────────┘          │        │        │ 04:12 /10 │ │
│        ┌───────────┐ │        │        │ «  ▶  »  ⤢│ │
│        │ 04:12 /10 │ │        │        │ A−  A+   ✕│ │
│        │ «  ▶  »   │ │        │        └───────────┘ │
│        └───────────┘ │        │   uma boia só        │
└──────────────────────┘        └──────────────────────┘
```

**1.2 Relatório de tempo.**

- Nome do arquivo e título: `Relatório de Tempo - Semana de 14 a 20 de dezembro` e, em semana de visita, `Relatório de Tempo - Semana de 14 a 20 de dezembro - Congregação Central`.
- "Por ancião" passa a "Por participantes" na tela e no PDF.
- Nos Grandes Eventos o nome continua com o nome do evento.

### 2.1 Balão de multimídia que fica na tela

Causa encontrada: ao voltar para a lista, o esboço fica guardado "por trás" (para não perder o que foi digitado) e o balão não era avisado. O cronômetro flutuante já era; o balão não.

- O balão (modo criação e modo esboço) some na hora em que você sai do esboço e volta ao abrir de novo. Nada do esboço é descarregado.

### 3. Nomes dos arquivos e códigos internos

Nomes novos, em português e legíveis (exemplos):

| Hoje | Passa a ser |
|---|---|
| `programacao-central.pdf` | `Programação da visita - Central.pdf` |
| `quadro-…-semana-da-visita-2026-12-14.pdf` | `Quadro de anúncios - Semana de 14 a 20 de dezembro.pdf` |
| `relatorio-executivo-ancioes-….pdf` | `Relatório executivo dos anciãos - Central.pdf` |
| `pauta-reuniao-anciaos-…-a1b2c3d4.pdf` | `Pauta da reunião de anciãos - Central.pdf` |
| `notas-privadas-20261219-1314.pdf` | `Notas privadas - 19-12-2026.pdf` |
| `checklist-central.csv` | `Checklist - Central.csv` |

Códigos internos confirmados que hoje aparecem escritos:

- "Acompanhante de" mostra `esposa_sc_substituto` no Resumo da semana e nos cartões de hoje → passa a "Esposa do S.C Substituto".
- Refeição mostra `lunch` no relatório completo da visita → passa a "Almoço".
- Vou conferir os demais relatórios (período, modalidade, tipo de transporte) e trocar qualquer código restante pelo texto da tela.

### 5. Textos bíblicos recentes

- Retirar a faixa "Consultas recentes" dos Esboços e da tela cheia do Dashboard. O histórico guardado no aparelho não é apagado, só deixa de ser mostrado.

### 7. Pauta — Assuntos Locais

Cada assunto ganha o próprio subcard numerado, com as suas anotações, como nas recomendações. A anotação única que já existe continua visível acima (nada se perde).

```text
┌─────────────────────────────┐
│ 4. Assuntos locais    10 min│
│ ┌─────────────────────────┐ │
│ │ 4.1 — Limpeza do salão  │ │
│ │ Quem indicou: João      │ │
│ │ Fontes: w23.05 p.12     │ │
│ │ Anotações  [ ……… ]      │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ 4.2 — Território rural  │ │
│ │ Quem indicou: Pedro     │ │
│ │ Anotações  [ ……… ]      │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

Vale para o superintendente, comissão/anciãos, tela cheia da pauta e PDF.

## Pacote 2 — conteúdo completo e telas

### 2.2 Faixa de multimídia recolhível na tela cheia

```text
 Expandida                       Recolhida
┌─────────────────────────┐     ┌─────────────────────────┐
│ ✕  Título do esboço  A± │     │ ✕  Título do esboço  A± │
│ Mídias (3)           ⌃  │     │ Mídias (3)           ⌄  │
│ [img] [img] [▶ vídeo]   │     │                         │
│─────────────────────────│     │ texto do esboço ocupa   │
│ texto do esboço…        │     │ a tela toda…            │
└─────────────────────────┘     └─────────────────────────┘
```

- Em Esboços e no Dashboard. A escolha fica lembrada no aparelho. As mídias não são descarregadas ao recolher.

### 3 (conteúdo) e 4. Mesmos dados da Agenda no Resumo da semana e nos PDFs

- Criar uma única "lista de detalhes" por tipo de compromisso (reunião, reunião de campo, estudos/revisitas, refeição, transporte, pastoreio) e usá-la na Agenda, no Resumo da semana e nos PDFs. Assim o que aparece num lugar aparece nos outros.
- Exemplo pedido: designação de campo passa a mostrar "Acompanhante: Carlos — acompanha: Esposa do S.C".
- A Agenda do Dashboard não muda de aparência; ela vira a referência.
- Recursos ocultados pelo superintendente continuam ocultos para anciãos e convidados.

```text
┌─────────────────────────────┐
│ Qua 16 · 09:00  Campo       │
│ Casa em casa                │
│ Ponto: Rua A, 120           │
│ Acompanhante: Carlos        │
│ Acompanha: Esposa do S.C    │
│ Contato: (11) 9…            │
└─────────────────────────────┘
```

### 6. Anotações no acesso da esposa

Avaliação: as anotações do SC usam lista + editor no estilo Samsung Notes (barra colada no teclado, topo só com ícones, modo leitura). As da esposa já usam o mesmo editor de texto, mas numa tela mais simples.

- Aplicar à esposa a mesma organização de tela do SC (lista, abrir nota, topo com ícones, barra no rodapé, tela cheia).
- As notas dela continuam só no aparelho, por código de convite, com o mesmo Back-up. As notas atuais abrem sem conversão.

## Detalhes técnicos

- 1.1: `EventTimerFocus.tsx` — guarda `alive` no efeito de `appStateChange`; nova prop para as Reuniões usarem `showMeetingOverlay`/`takeMeetingOverlay` (mesma lógica de `MeetingFloatingTimer`), sem mudança em Java.
- 1.2: `timer-report-pdf.ts`, `EventTimerFocus.tsx`, `MeetingHub.tsx` (semana e congregação via `useVisitWeekInfo`).
- 2.1: `OutlinesWorkspace.tsx` e `RichNoteEditor.tsx` — balão só com `visible`.
- 2.2: `FullscreenOutline`, `FieldNoteFullscreenDialog.tsx`, `OutlineAttachmentsBar` (modo `strip`), preferência em localStorage, conteúdo oculto e não desmontado.
- 3: função única de nome de arquivo sobre `safeFileName`; rótulos via i18n (pt/en/es); `VisitSummaryView.tsx`, `TodayStudyFieldCards.tsx`, `FullVisitReportDialog.tsx` e demais relatórios de `visit-week/`.
- 4: extrair os `toDetails` de `_app.dashboard.tsx` para um módulo em `src/lib`, com teste; `visit-summary.functions.ts` só ganha colunas se faltar alguma (sem alterar regras de acesso).
- 5: remover `BibleHistoryChips` dos dois usos, da Ajuda e textos.
- 7: `ElderAgendaView.tsx`, `ElderAgendaFullscreen.tsx`, `agenda-pdf.ts`; anotação por assunto em `card.notes[idDoAssunto]` (campo já existente), com teste em `agenda.test.ts`.
- 6: `GuestWorkspace.tsx` (seção `notes`), sem servidor.
- Fechamento de cada pacote: testes, verificação de tipos, Ajuda e "O que há de novo" atualizados, número de versão conforme `instructions.md`. Para chegar ao celular é preciso gerar o novo pacote Android; no site basta publicar.
