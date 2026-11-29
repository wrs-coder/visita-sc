# Analisador: corrigir cards da aba Geral e reorganizar o topo

Tudo acontece só em `public/ferramentas/Analisador/` (regra do instructions-ferramentas.md). O app Visita SC não é tocado.

## (01) Correção: S-88 e Conferência dos totais sumiram da aba Geral

Hoje os dois cards só aparecem quando, ao mesmo tempo: a aba é Geral, existem cartões de pessoas importados e o período escolhido contém meses do S-88 / dos cartões de totais. Suspeitas a confirmar primeiro (reproduzindo com os seus PDFs reais):
- importar só S-88/totais (sem cartões de pessoas) esconde os cards;
- o período "6 meses" não cruza com os meses do S-88, então a tabela fica vazia e o card some sem aviso;
- a tela não se redesenha depois de importar o S-88.

Correção: o card aparece na aba Geral sempre que houver S-88 ou cartões de totais importados. Se o período não tiver meses, o card mostra "Sem dados neste período" em vez de sumir. Nas abas de grupo continuam ocultos. Teste guardião novo cobrindo isso.

## (02) Topo novo, fixo e recolhível

### Aberto (padrão)
```text
┌───────────────────────────────┐
│ Analisador de congregações  ⌃ │
│ Lido só neste aparelho.       │
│ Nada vai para a internet.     │
│                               │
│ ┌─────────────┐┌────────────┐ │
│ │📁 Nova      ││🔄 Enviar p/│ │
│ │   análise   ││   Pauta    │ │
│ └─────────────┘└────────────┘ │
│ ┌─────────────┐┌────────────┐ │
│ │📤 Back-up   ││📄 Exportar │ │
│ │             ││   PDF      │ │
│ └─────────────┘└────────────┘ │
│ CONGREGAÇÃO                   │
│ ┌───────────────────────────┐ │
│ │ Central                   │ │
│ └───────────────────────────┘ │
│ PERÍODO                       │
│ (6 meses)(25/26)(26/27)(Outro)│
│ jun/2026 – nov/2026 · 6 meses │
├───────────────────────────────┤
│ (Geral)(Grupo 1)(Grupo 2)…    │
└───────────────────────────────┘
```

### Recolhido (ao rolar ou tocar ⌃)
```text
┌───────────────────────────────┐
│ Central · jun–nov/26       ⌄  │
│ (Geral)(Grupo 1)(Grupo 2)…    │
└───────────────────────────────┘
```
A barra fica presa no alto da tela. A escolha aberto/recolhido fica guardada neste aparelho.

### Menus (folha que sobe de baixo, estilo iOS/One UI)
```text
📁 Nova análise                 📤 Back-up
┌─────────────────────────┐     ┌─────────────────────────┐
│ 📁 Importar pastas dos  │     │ 💾 Salvar análise (.json)│
│    grupos               │     │    cópia p/ outro aparelho│
│ ⬆ Arquivo .json / .xml  │     │ ⬇ Arquivo Circuit Manager│
│   (TSWin, Hourglass…)   │     │    publicadores e grupos │
│ 📂 Abrir análise salva  │     ├─────────────────────────┤
│ ─────────────────────── │     │        Cancelar          │
│ ℹ Uma pasta por grupo;  │     └─────────────────────────┘
│   o nome vira o grupo.  │
│   No PC, arraste aqui.  │     📄 Exportar PDF
│ ─────────────────────── │     ┌─────────────────────────┐
│ 🗑 Limpar tudo (verm.)  │     │ Relatório PDF  ›         │
│        Cancelar         │     │  (você escolhe o que entra)│
└─────────────────────────┘     │ PDF dos grupos ›         │
                                │  (uma página por grupo)  │
                                │        Cancelar          │
                                └─────────────────────────┘
```
Cada opção abre exatamente as mesmas escolhas que existem hoje (nada muda no conteúdo dos arquivos). Os botões grandes do rodapé saem; o botão "📄 PDF" ao lado do Resumo continua (atalho do grupo atual).

### "De/Até" x "Outro" — minha opinião
Concordo em parte: as caixas De/Até não devem ficar sempre na tela. Mas o "Outro" precisa delas para você escolher os meses. Proposta: De/Até só aparecem quando tocar em "Outro", dentro de uma folha pequena ("De: jan/2026 · Até: jun/2026 · Aplicar"). A pílula passa a mostrar o intervalo escolhido, ex.: "jan–jun/26".

### Sugestões extras (só se você aprovar)
- "⟳ Recalcular dados" vai para dentro do menu Nova análise.
- O texto explicativo longo fica no ℹ do menu, deixando o topo limpo.

## Detalhes técnicos
- `index.html`: novo `<header class="top sticky">` com 4 botões-menu, congregação, pílulas de período; `.range` vira conteúdo de uma folha aberta por "Outro"; rodapé `.actions` substituído por três `<dialog>`/sheets reutilizando a mesma estrutura `.sheet` existente.
- `app.js`: os botões antigos (`pdf`, `groupsPdf`, `circuitJson`, `save`, `open`, `importFolder`, `importData`, `clear`, `recalc`) mantêm os mesmos ids e handlers, só mudam de lugar (dentro das folhas), garantindo que nada que já funciona quebre. Estado recolhido em `localStorage("analisador.topOpen")`; recolhe automático ao rolar com IntersectionObserver.
- `renderExtras`: condição `geral` deixa de exigir cartões de pessoas; vazio mostra mensagem.
- `style.css`: `position:sticky; top:0`, fundo translúcido com blur (iOS), grade 2x2 no celular e 4 colunas no PC.
- Cache v13 → v14 (`index.html`, `sw.js`). Testes guardiões em `ferramentas-testes/`.
