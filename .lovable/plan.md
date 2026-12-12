# Barra lateral "Última sincronização" + Progresso com períodos sugeridos no Analisador

## O que achei da ideia

A ideia é boa e dá para fazer bem. Hoje o "⚖️ Progresso" só compara quando existe o arquivo "Salvar análise (.json)" de cada visita anterior. Mas quando os cartões carregados já cobrem 2 ou 3 anos de serviço, os números das visitas anteriores estão ali dentro: basta o Analisador recalcular os mesmos indicadores em períodos mais antigos, usando os mesmos cartões.

## Parte 1 — Visita SC: texto da barra lateral

Só troca de texto, nada de funcionamento muda.

```text
┌──────────────────────────────┐
│ 👤 Meu Perfil                │
│ ──────────────────────────── │
│ Versão 6.1.3 (55)            │
│ Última sincronização         │
│ Hoje às 13:25                │
└──────────────────────────────┘
```

- Português: "Última sincronização"
- Inglês: "Last sync"
- Espanhol: "Última sincronización"

Entra na versão 6.1.3 (55), que ainda não foi publicada na Play Store.

## Parte 2 — Analisador: Progresso com períodos sugeridos

### Como vai funcionar

1. Ao abrir "⚖️ Progresso", a visita atual continua entrando sozinha com o selo "Atual" (o período escolhido na tela principal).
2. O Analisador olha os meses que têm relatório nos cartões e anda para trás em blocos do mesmo tamanho do período atual (6 meses por padrão), sugerindo até 5 visitas anteriores.
3. Cada sugestão aparece com o selo "Sugerida". Tocar nela abre "De / Até" para ajustar; os números, gráficos e a tabela são refeitos na hora.
4. O "✕" remove uma sugestão. "↺ Sugerir de novo" devolve as sugestões originais.
5. O botão "+ Adicionar visita anterior (.json)" continua igual. Se um Back-up cobrir o mesmo período de uma sugestão, vale o Back-up (selo "Back-up"), porque ele guarda a congregação como era na época.
6. Com 2 ou mais visitas, a comparação continua indo junto no "Enviar para a Pauta", como hoje.

### Esboço da tela (celular)

```text
┌──────────────────────────────────┐
│ ✕  ⚖️ Progresso                  │
├──────────────────────────────────┤
│ Visitas comparadas (3 de 6)      │
│                                  │
│ Nov/26  [Atual]                  │
│ jun/2026 a nov/2026 · 6 meses    │
│ ──────────────────────────────── │
│ Mai/26  [Sugerida]           ✕   │
│ dez/2025 a mai/2026 · 6 meses  ⌄ │
│ ──────────────────────────────── │
│ Nov/25  [Sugerida]           ✕   │
│ jun/2025 a nov/2025 · 6 meses  ⌃ │
│  De  [ jun/2025 ▾ ]              │
│  Até [ nov/2025 ▾ ]              │
│  ⚠ 2 meses sem relatório         │
│ ──────────────────────────────── │
│ [ + Adicionar visita (.json) ]   │
│ [ ↺ Sugerir de novo ]            │
│                                  │
│ ⓘ Períodos sugeridos usam só os  │
│   cartões carregados hoje.       │
├──────────────────────────────────┤
│ Indicadores principais           │
│ ┌────────────┐ ┌────────────┐    │
│ │Publicadores│ │ Irregulares│    │
│ │ 82 → 88    │ │  9 → 6     │    │
│ │ 🟢 +7,3%   │ │ 🟢 -33,3%  │    │
│ └────────────┘ └────────────┘    │
│ Gráficos · Tabela · Legenda      │
└──────────────────────────────────┘
```

Visual no padrão iOS/One UI: linhas com selo em pílula, seta discreta para abrir o ajuste, seletores nativos de mês.

### Regras para não haver falhas

1. Só sugere um período se houver relatório em pelo menos metade dos meses dele. Menos que isso, não sugere.
2. Período com meses faltando mostra o aviso "⚠ X meses sem relatório".
3. Os períodos não se sobrepõem: cada sugestão termina no mês anterior ao início da seguinte. Ao ajustar "De / Até", se encostar em outro período aparece aviso e a mudança não é aceita.
4. "De" depois de "Até" não é aceito.
5. Os números das sugestões não ficam gravados: são sempre recalculados dos cartões. Assim, corrigir um cartão corrige também o Progresso. Só os períodos escolhidos ficam salvos com a análise.
6. Trocar o período da visita atual refaz as sugestões, a menos que você já tenha ajustado alguma à mão; nesse caso as suas ficam.
7. Limite continua em 6 visitas no total (atual + 5).
8. As confirmações manuais ("Irregular: Sim", "Não está inativo" etc.) valem só para a visita atual, não para os períodos antigos.

### Limites honestos

- Quem saiu da congregação e não está nos cartões carregados não entra nos períodos antigos. Por isso os números antigos podem sair um pouco menores do que eram. O Back-up .json de cada visita continua sendo a comparação mais fiel.
- Anciãos, servos e pioneiros regulares: uso a marcação do cartão do ano daquele período. Em arquivos .json/.xml, que trazem só a situação de hoje, esses três indicadores aparecem com "*" e a nota "situação atual".
- Assistência às reuniões só aparece nos períodos antigos se o S-88 carregado cobrir aqueles meses.

## Detalhes técnicos

Parte 1
- `src/i18n/locales/pt.json`, `en.json`, `es.json`: chave `support.lastFullSync`. Sem mudança em `SidebarSyncInfo.tsx`.

Parte 2 (só `public/ferramentas/Analisador/` e `ferramentas-testes/`)
- `analyzer.js`: nova função pura `suggestVisits(cards, period, max)` baseada em `reportedMonths`, `addMonths` e `monthsBetween`; devolve `{from, to, months, missing}`. Nova `checkVisitPeriod(list, from, to)` para sobreposição e ordem. `visitMetrics` ganha opção para usar o cartão do ano do período em anciãos/servos/PR e marcar `fromToday` quando não houver cartão daquele ano.
- `app.js`: `state.progressAuto = { periods: [{from,to}], edited: bool }` em `blank()`, `snapshot()` e na leitura do Back-up (análises antigas sem o campo recebem sugestões). `progressVisits()` junta Back-ups + sugeridas (Back-up vence em período igual) + atual. `progressHtml()` ganha selos, ajuste "De / Até", avisos e "Sugerir de novo". `pautaExport()` passa a usar a mesma lista.
- `style.css`: selos e linha de ajuste. `index.html`: `?v=27`. `sw.js`: cache v27.
- Testes novos em `ferramentas-testes/analisador-progresso-sugerido.test.ts`: blocos de 6 meses andando para trás; período com menos da metade dos meses não é sugerido; sem sobreposição; Back-up vence sugestão; ajuste de período refaz os números; confirmações não vazam para períodos antigos.
- Atualizar a seção "Analisador — Progresso" do `instructions-ferramentas.md` com as regras acima.
- Validação: `bunx vitest run ferramentas-testes` e conferência no celular simulado 393×687 com um .json de vários anos.
- Dois commits: um do app (texto) e um "ferramentas: ..." do Analisador.
