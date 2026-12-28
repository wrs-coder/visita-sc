# Plano — Botão "Buscar atualização" e cartões S-21 na Pauta

## O que eu conferi antes de planejar

**Botão "Buscar atualização"** — o botão funciona por dentro, mas a resposta aparece no lugar errado:

- Ao tocar, o menu Ferramentas fecha na hora.
- A resposta ("Você já está na versão mais recente" ou "Sem internet agora") é escrita numa faixa que fica **no começo da página**. Com uma análise aberta e a tela rolada, essa faixa fica fora da vista. Por isso parece que nada aconteceu.
- Enquanto procura (até 3 segundos) não aparece nenhum sinal de que está procurando.
- Hoje o site publicado está na versão **47**; a versão 48 (da última entrega) ainda não foi publicada. Então, no seu aparelho, a resposta correta seria mesmo "já está na versão mais recente (47)" — só que você não a viu.

**Pauta** — o arquivo enviado pelo Analisador hoje leva cartões S-21 só para **6 cards**: Irregulares, Inativos batizados, Inativos não batizados, Abaixo da média, Não completaram 600 h e Anciãos e servos sem estudos. Os demais (Anciãos, Servos, Publicadores batizados, Publicadores não batizados, Novos, Pioneiros auxiliares, Dirigem estudos etc.) vão só como número. E as listas de nomes que aparecem abaixo dos cards, em "Pioneiros regulares · meta 600 h" e em "Potenciais designações", são texto simples, sem toque.

## Parte 1 — "Buscar atualização" com resposta visível

Ao tocar no botão, o menu **continua aberto** e a resposta aparece no próprio botão:

```text
┌──────────── 🛠 Ferramentas ────────────┐
│ ⟳ Recalcular dados                     │
│ 🔗 Unir publicadores                   │
│ ⬇ Buscar atualização                   │
│   Procurando…                          │  ← enquanto procura
│ 🗑 Limpar tudo                         │
│              Cancelar                  │
└────────────────────────────────────────┘

Depois, uma destas respostas no mesmo lugar:
  ✓ Você já está na versão mais recente (48)
  ⚠ Sem internet agora. Versão 48 continua funcionando
  ⟳ Nova versão 49 disponível   [ Atualizar agora ]
```

- "Atualizar agora" faz o mesmo que a faixa de atualização já faz hoje (guarda a análise antes e recarrega). Nenhuma análise é apagada.
- A faixa "Nova versão disponível" do topo passa a ficar presa no alto da tela, para ser vista mesmo com a página rolada.
- Nada muda na checagem automática nem no modo sem internet.

## Parte 2 — Cartões S-21 na Pauta como no Analisador

No Visita SC, dentro de "Análise da congregação":

```text
┌──────────── Grupo 1 ────────── 2/9 ────┐
│ ┌────────┐ ┌────────┐ ┌────────┐       │
│ │ 4    › │ │ 3    › │ │ 28   › │  ← todo card com lista
│ │Anciãos │ │Servos  │ │Batizad.│    passa a abrir
│ └────────┘ └────────┘ └────────┘       │
│ ┌────────┐ ┌────────┐ ┌────────┐       │
│ │ 5    › │ │ 2    › │ │ 0      │  ← zero continua sem toque
│ │Não bat.│ │Irregul.│ │Novos   │       │
│ └────────┘ └────────┘ └────────┘       │
│                                        │
│ NOVOS BATIZADOS (2)                    │
│ ┌────────────────────────────────────┐ │
│ │ Maria Silva                      › │ │ ← nome nas listas
│ │ Grupo 1                            │ │   também abre o S-21
│ └────────────────────────────────────┘ │
└────────────────────────────────────────┘

Toque no card → lista de nomes → toque no nome → cartão S-21
(com ‹ Voltar em cada etapa, como já é hoje nos 6 cards)
```

O que muda:

1. **No Analisador (arquivo da Pauta):** todos os cards que têm lista no Analisador passam a levar os nomes e os cartões S-21. As listas de "Pioneiros regulares · meta 600 h" e "Potenciais designações" também passam a levar o cartão de cada nome.
2. **No Visita SC (Pauta):** todo card com nomes fica tocável; cada nome das listas abre o cartão S-21. Só leitura, como hoje — na Pauta não se edita cartão.

O que **não** muda: números, classificações, Totais mensais, PDFs, back-ups, título editável das seções, quem enxerga a análise (continua só o superintendente), e análises já importadas (continuam abrindo como estão; para ganhar os novos toques é preciso **enviar para a Pauta de novo** e reimportar).

Limites que continuam valendo (para o arquivo não pesar): até 200 cartões S-21 por seção e 3 MB por arquivo. O limite de nomes por card sobe de 60 para 200, para caber "Publicadores batizados". Em congregação com mais de 200 pessoas, os nomes além do limite aparecem na lista, mas sem cartão — com o aviso "Cartão S-21 não veio no arquivo", que já existe.

## Pontos 1 e 3 do seu pedido

- **Uso principal no computador:** já deixei registrado. Daqui em diante desenho e confiro o Analisador primeiro na tela de computador; o celular segue utilizável para consulta e ajustes rápidos.
- **Aparência (iOS/One UI):** fica para depois, com mockups, como você pediu. Este plano não mexe na aparência além do que está desenhado acima.

## Conferência

- Testes automáticos novos: resposta do botão nos três casos (igual, nova versão, sem internet); arquivo da Pauta com nomes e cartões em todos os cards com lista; Visita SC lendo arquivo novo e arquivo antigo sem perder nada.
- Conferência na tela de computador (1280 px) e no celular (393 px), sem gerar imagens: tocar em "Buscar atualização" com a página rolada; exportar para a Pauta, importar no Visita SC e abrir um cartão a partir de um card e a partir de uma lista.
- Rodar todos os testes das ferramentas e do Visita SC.

## Detalhes técnicos

- `public/ferramentas/Analisador/index.html`: o guard inline passa a escrever o estado em `#buildInfo` e a não depender de `#msg`; `#updCheck` ganha `data-keep` e o ouvinte de `dialog.menu` em `app.js` deixa de fechar o menu para botões com essa marca. `.updbar` fica `position: sticky` também no modo normal.
- `pauta-export.js`: `S21_KEYS` passa a ser todo tile com `list: true` e lista não vazia (corte em 200 nomes); itens dos blocos `list` das seções `summary`, `pr` e `desig` ganham `ref` opcional; `pr` e `desig` ganham o próprio mapa `s21` (mesmo teto de 200, via `refOf` por seção).
- `src/lib/elder-agenda/analysis-import.ts`: `people` aceita até 200; itens de `list` aceitam `ref` opcional (ausente em arquivos antigos); `normalizeSection` inalterado no restante, então cartões já gravados continuam válidos.
- `src/components/elder-agenda/AnalysisCard.tsx`: linha de lista com `ref` vira botão que abre `S21Official`, reutilizando o estado `person` e o "Voltar".
- Versão do Analisador sobe para 49 em `index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js` e `version.json`. A versão do Visita SC (7.2.0) não muda.
- Testes: novo arquivo em `ferramentas-testes/` e casos em `analysis-import.test.ts`.
