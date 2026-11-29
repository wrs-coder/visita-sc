# Analisador: caixas próprias, desfazer decisões e topo piscando

Mexe só em `public/ferramentas/Analisador/` (app.js, index.html, style.css, sw.js). O app Visita SC não muda.

## 01 · Caixas do próprio Analisador
Ainda usam a caixa do navegador: "Remover este grupo?", "Remover este cartão?" e "Abrir outra análise?". As três passam a usar a caixa que já existe em "Limpar tudo", com botão vermelho para remover.

```text
┌──────────────────────────┐
│        ░░░░░░░░░░        │
│ ┌──────────────────────┐ │
│ │  Remover o grupo e   │ │
│ │  os 18 cartões dele? │ │
│ │──────────────────────│ │
│ │  [ Cancelar ] [Remover]│
│ └──────────────────────┘ │
└──────────────────────────┘
```
Se precisar dar nome a algo (ex.: novo grupo), aparece uma caixa do Analisador com um campo de texto, nunca a do navegador. Um teste vai impedir o uso de confirm/prompt/alert nos arquivos do Analisador.

## 02 · Voltar atrás numa decisão
Hoje, ao tocar em "Ignorar", "Tem potencial…" ou "Marcar como Pioneiro Regular", a pessoa some da lista e não há como desfazer. Em cada aba das Potenciais designações haverá uma linha recolhível "Já decididos (n)", com o que foi escolhido e o botão Desfazer.

```text
┌──────────────────────────┐
│ ✦ Potenciais designações │
│ [PR 3] [Servo 2] [Anc 1] │
│ ┌──────────────────────┐ │
│ │ João Silva           │ │
│ │ Grupo 2 · 18 anos …  │ │
│ │ [Tem potencial] Ignorar│
│ └──────────────────────┘ │
│ ▸ Já decididos (2)       │
│   Pedro Lima · Ignorado  │
│                [Desfazer]│
│   Ana Souza · Potencial  │
│                [Desfazer]│
└──────────────────────────┘
```
- Desfazer devolve a pessoa à lista. Se a decisão criou uma anotação automática, ela é retirada (anotação editada à mão fica).
- "Marcar como Pioneiro Regular" desfeito volta a situação anterior do cartão.
- "Recomendação para pauta": continua o "Não" no cartão; além disso, o card da pauta mostra a lista dos recomendados com "Remover" — remover só tira da exportação, sem caixa do navegador.

## 03 · Topo piscando (vídeo)
Causa: quando a página desce, o topo recolhe sozinho; ao recolher a página fica mais curta, o navegador sobe a rolagem para menos de 20 px, o topo abre de novo, e repete — por isso pisca. Correção:
- Depois de recolher/abrir sozinho, ignorar a rolagem por um instante.
- Distância maior entre "recolher" e "abrir de novo"; o topo só reabre sozinho quando o usuário rola até o alto de verdade.
- Reservar a altura do topo para a página não pular.
Botão ⌃/⌄ continua igual.

## Detalhes técnicos
- `askConfirm(text, fn, {danger, okLabel})` e novo `askText(label, value, fn)` no `confirmDlg`; trocar as linhas 841, 853 e 915 de app.js.
- `desigDecisions[type][key]` e decisões de PR: guardar `{act, noteText, prevFlags}`; `desigUndo(type,key)` apaga a chave, retira a anotação se o texto ainda é igual, e restaura flags.
- Scroll: guarda `lockUntil = now+400ms` em `setTop` automático; limites 260 → recolhe, reabre só com `scrollY === 0`; `min-height` no wrapper do topo.
- Subir cache v13 → v14 (index.html, sw.js); testes guardiões em `ferramentas-testes/`.
