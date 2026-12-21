# Informações completas em todas as telas de consulta + conferência final de segurança

## Regra que passa a valer

Tudo o que os anciãos ou o superintendente preencheram (Reunião de Campo, Companhia, Reuniões da semana, Refeições, Transporte e eventos do Cronograma) aparece por completo em toda tela de consulta. Campo vazio não ocupa espaço. Nada fica escondido atrás de "Mais detalhes" nem cortado em duas linhas.

Única exceção, a seu pedido: todas as "Informações adicionais do superintendente" começam recolhidas. Fica visível só a linha com o título e uma seta; o texto abre quando a pessoa toca.

Nada muda nas telas de preenchimento, nos dados salvos, nas permissões da esposa (ela continua sem as abas que já não vê) nem nos recursos que o superintendente desligou.

## O que encontrei em cada tela (conferido no código)

Início do superintendente e do ancião com conta:

| Onde | O que falta hoje |
|---|---|
| Agenda / Hoje (linha do tempo) | Companhia: só o título, sem acompanhante, "Acompanha", telefone e observações. Refeição: só telefone, sem observações. Transporte: sem descrição e observações. Campo: sem informações do superintendente. Reuniões: sem local e sem informações do superintendente. Além disso, só 2 linhas aparecem; o resto fica em "Mais detalhes". |
| Aba Visita: Reuniões da semana | Presidente do fim de semana (nem é buscado), local e informações do superintendente. |
| Aba Visita: Reunião de Campo | Informações do superintendente. |
| Aba Visita: Refeições e Transporte | Rótulos ausentes (texto solto), observações gerais das refeições. |
| Janela "detalhes do dia" – Companhia | "Acompanha: esposa/superintendente" só aparece se houver nome; sem nome some. |
| Janela "detalhes do dia" – Reuniões | Presidente do fim de semana. |

Resumo da Semana, painel por código (anciãos e esposa):

| Onde | O que falta hoje |
|---|---|
| Cartão "Reunião de campo" do dia | Modalidade aparece como código interno e sem o texto de "Outro"; lista própria, diferente das outras telas. |
| Refeições e Transporte | Cada tela monta as linhas de um jeito; descrição do transporte e rótulos variam. |
| Compartilhar (texto) e imprimir | Companhia sem telefone e sem "Acompanha"; refeição e transporte resumidos. |

Causa comum: cada tela escreve a sua própria lista de campos. A lista única já existe (`visit-details.ts`), mas várias telas não a usam.

## Como fica (celular)

Agenda / Hoje — cada item já aberto, com tudo:

```text
┌────────────────────────────────────────┐
│ Hoje · qua, 23/12              Ver tudo│
├────────────────────────────────────────┤
│ 09:00  👥 Reunião de Campo · Casa em   │
│           casa                         │
│   Local          Salão do Reino        │
│   Território S-13  14                  │
│   Localização    Bairro Esperança      │
│   Dirigentes     Ir. Marcos, Ir. Silva │
│   Oração final   Ir. Silva             │
│   ▸ Informações adicionais do SC       │
├────────────────────────────────────────┤
│ 09:30  📖 Companhia · Casa em casa (🟢)│
│   Acompanhante   Ir. Daniel Santos     │
│   Acompanha      Esposa do SC          │
│   Encontro       Praça Central         │
│   Telefone       923 563 468           │
│   Observações    Iniciar pela quadra 3 │
├────────────────────────────────────────┤
│ 12:30  🍽 Almoço · Família Lima    (🟢)│
│   Local          Rua 5, casa 12        │
│   Telefone       934 542 091           │
│   Observações    Sem carne de porco    │
├────────────────────────────────────────┤
│ 18:00  🎤 Fim de Semana                │
│   Presidente     Ir. Roberto Lima      │
│   Cântico inicial  12                  │
│   Discurso Público  O amor leal...     │
│   Discurso Final    Permaneça firme... │
│   Cântico final  114                   │
│   ▾ Informações adicionais do SC       │
│     Reunião breve com os anciãos       │
│     depois do discurso final.          │
└────────────────────────────────────────┘
```

Na reunião de campo a seta está fechada (▸, como abre a tela); no fim de semana está aberta (▾, depois do toque).

Companhia sem nome preenchido (caso do seu circuito):

```text
│ 09:30  📖 Companhia · Casa em casa     │
│   Acompanha      Esposa do SC          │
│   Encontro       Salão do Reino        │
```

O título deixa de ser a única informação; as linhas preenchidas aparecem sempre. Padrão iOS/One UI: rótulo cinza pequeno à esquerda, valor em destaque, toque mínimo de 44 px, botão verde do WhatsApp só com ícone quando o espaço é curto.

## Passos

1. Lista única. Completar `visit-details.ts` para ser a única fonte: modalidade da Companhia entra em `studyDetailRows`; reuniões recebem local e informações do superintendente; eventos do Cronograma ganham observações. Testes novos: cada campo preenchido gera uma linha, campo vazio não gera.
2. Componente único de leitura. Um `DetailLines` (rótulo + valor, quebra de linha, telefone com botão WhatsApp) usado por todas as telas abaixo, no lugar das listas escritas à mão.
3. Início (`_app.dashboard.tsx`):
   - Linha do tempo: mostrar todas as linhas de `details` em cada item; remover o corte de 2 linhas e o botão "Mais detalhes" (a janela de detalhes ao tocar continua).
   - Buscar o presidente do fim de semana e juntar as informações do superintendente (`useVisitTemplateExtras`) em cada reunião.
   - Cartões da aba Visita (Reuniões, Campo, Companhia, Refeições, Transporte) e as janelas "detalhes do dia" passam a usar a lista única.
4. Resumo da Semana (`VisitSummaryView.tsx`), cartões do dia (`TodayStudyFieldCards.tsx`) e painel por código (`visitante.painel.tsx`): Refeições, Transporte, Campo e Companhia pela lista única, nas visões Hoje, Semana e impressão.
5. Informações adicionais do superintendente recolhidas. O bloco de leitura (`TemplateExtraBlock`) e as linhas equivalentes nas telas acima passam a abrir fechados, com título, seta e toque de 44 px. Vale para: Reuniões e Discursos, Reunião de Campo, Refeições (observações gerais), Programa dos anciãos, Resumo da Semana, painel por código (anciãos e esposa) e Início. Sempre começa fechado ao entrar na tela; o estado não é guardado. O campo de edição do superintendente continua aberto, para não esconder o que ele está escrevendo. Na impressão/PDF e no texto compartilhado o conteúdo sai por extenso, porque papel não tem como expandir.
6. Compartilhar em texto: incluir telefone, "Acompanha", observações, descrição do transporte e informações do superintendente.
7. Conferência campo a campo: uma visita de teste com todos os campos preenchidos, verificada no celular (393 px) em: Início do SC, Início do ancião com conta, Resumo da Semana, painel por código dos anciãos e da esposa. Os dados de teste são apagados no fim.
8. Ajuda, novidades da 7.1.0 e memória "Dados completos da semana" atualizadas. Versão continua 7.1.0 (61).

## Conferência final pedida

Plugins do aplicativo (Capacitor): pelo que conferi, nada do que entrou hoje exige plugin novo.

| Recurso | Depende de |
|---|---|
| Botão WhatsApp | link comum `wa.me` (abre o WhatsApp instalado) |
| QR para outro aparelho | biblioteca só de tela; a leitura é pela câmera do próprio celular |
| Exportar Word em zip | plugins já instalados (arquivos e compartilhar) |
| Ajustes da Play Store | biblioteca Android já declarada no projeto |

WhatsApp com duas formas de abrir (reserva uma da outra), só no aplicativo instalado:

```text
Toque em "Abrir WhatsApp"
   │
   ├─ 1ª forma: link direto (abre o WhatsApp instalado)
   │     falhou? ↓
   ├─ 2ª forma: navegador do aplicativo (mesmo caminho dos anexos)
   │     falhou? ↓
   └─ Aviso: "Não foi possível abrir" + botão Copiar mensagem
```

- A troca da 1ª para a 2ª forma é automática quando o aparelho recusa a abertura.
- Limite honesto: em alguns aparelhos o aplicativo não consegue saber se o WhatsApp realmente abriu. Por isso, depois do toque, a folha mostra também a linha "Não abriu? Tentar de outro modo", que usa a outra forma na hora. "Copiar" continua sempre disponível.
- No site (computador e navegador do celular) nada muda: o link atual já funciona. Dentro da prévia do editor do Lovable o WhatsApp aparece como "bloqueado"; isso é da prévia, não do aplicativo: teste no site publicado ou abrindo a prévia em nova aba.
- A fila "Vários" usa o mesmo caminho.
- Ainda precisa de um teste seu no aparelho com a 7.1.0 instalada, porque daqui não consigo abrir o WhatsApp de verdade.

Ao gerar o pacote, o comando normal (`bun run android:release:aab`) já sincroniza os plugins.

Segurança e permissões (conferido agora no banco):

| Item | Situação | Ação |
|---|---|---|
| Aparelhos dos anciãos | Só o SC dono lê; chave guardada apenas como código irreversível (SHA-256) | manter |
| Usuários bloqueados | Só o SC dono lê; ninguém grava direto | retirar permissões sobrando de visitante sem conta |
| Códigos temporários | Ninguém lê nem grava direto; só o servidor | manter |
| Aparelhos da conta | Ninguém lê direto | retirar permissões sobrando |
| Função interna `record_sync_tombstone` | Pode ser chamada por qualquer um (alerta do verificador) | retirar essa permissão; ela só deve rodar pelo gatilho |
| Dados da semana no acesso por código | Só saem do servidor depois de conferir código + aparelho + bloqueio | manter; reconferir as abas vedadas à esposa |

Depois dos ajustes: rodar a verificação de segurança rápida e revisar, usuário por usuário, o que cada um enxerga (SC, ancião com conta, ancião por código, esposa, sem login).

## Detalhes técnicos

- Arquivos: `src/lib/visit-details.ts` (+ teste), novo `src/components/visit-summary/DetailLines.tsx`, `src/routes/_app.dashboard.tsx`, `src/components/visit-summary/VisitSummaryView.tsx`, `TodayStudyFieldCards.tsx`, `MeetingLines.tsx`, `src/components/meetings/TemplateExtraBlock.tsx`, `src/routes/visitante.painel.tsx`, `src/lib/day-timeline` (tipo do item), textos pt/en/es, `help-content.ts`, `release-notes.ts`.
- Dashboard: `weekend_meetings` passa a selecionar `chairman`; `MeetingTodayItem` ganha `observations`; `meetingDetailRows` recebe `meetingInput(kind, row, extras)`. Leitura continua local-first (`readOneWithMirror`), sem chamada nova de rede.
- `TemplateExtraBlock` ganha estado local `open` (inicia `false`), conteúdo escondido e não desmontado; `TemplateExtraEditable` em modo edição não muda. As linhas de observações do superintendente saem da lista comum e são renderizadas por esse bloco.
- WhatsApp: novo `openWhatsApp(url)` em `src/lib/whatsapp-open.ts`; em Capacitor nativo tenta `window.open(url, "_system")` e, se lançar erro ou devolver nulo, `Browser.open({ url })` (`@capacitor/browser`, já instalado); na web mantém o `<a href>` atual sem alteração. Teste unitário da ordem das tentativas com as duas funções simuladas.
- Sem mudança de tabela para o item das telas. Servidor (`guest.functions.ts`, `visit-summary.functions.ts`) já envia todos os campos; só confirmo.
- Migração de segurança (uma só): `REVOKE ALL ON public.congregation_access_blocks, public.account_devices FROM anon`; em `congregation_access_blocks` deixar `authenticated` só com `SELECT`; `REVOKE EXECUTE ON FUNCTION public.record_sync_tombstone() FROM PUBLIC, anon, authenticated`. RLS e políticas existentes ficam como estão.
- Depois: `security--run_security_scan` e linter; typecheck e testes (`bunx vitest run --maxWorkers=2`).
