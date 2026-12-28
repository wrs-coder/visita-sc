# Plano — Aparência iOS/One UI do Analisador

## O que foi confirmado

- O computador é o uso principal do Analisador; o celular continua servindo para consulta e ajustes rápidos.
- A aparência vem do estilo do Conversor e de regras próprias do Analisador. Hoje há botões com alturas de 34, 36, 38, 40, 44, 48 e 52 pixels, além de várias regras repetidas para os mesmos elementos.
- Os controles estão espalhados pelo topo, filtros, cartões, janelas e barra inferior. Sem um padrão único, eles ficam com tamanhos, alinhamentos e quebras de linha diferentes.
- Os cálculos e os dados não precisam mudar. Esta etapa é somente visual.

## Objetivo

Fazer um único pacote de aparência, com botões bem desenhados, medidas consistentes, textos alinhados e espaçamentos previsíveis. O computador vem primeiro; o celular mantém leitura confortável e toques fáceis.

## Prévia no computador

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ Analisador de congregações                                  [Ferramentas]  │
│ Congregação: Central                                                       │
│                                                                            │
│ [Nova análise]  [Progresso]  [Enviar para a Pauta]  [Back-up]  [PDF]       │
│ Período: [6 meses] [Ano inteiro] [Outro]                                   │
│ [Geral] [Grupo 1] [Grupo 2] [Pioneiros]                        [Grupos]     │
├────────────────────────────────────────────────────────────────────────────┤
│ [Buscar publicador...                                                    ] │
│ [Ver cartões] [Potenciais] [Pendências] [Todos] [Alertas] [Não conferidos] │
│                                                                            │
│ Resumo — Geral · 48 pessoas                                       [PDF]    │
│ ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐     │
│ │ 4  Anciãos         │  │ 28  Batizados      │  │ 6  Potenciais      │     │
│ │ 3  Servos          │  │ 5   Não batizados  │  │ 3 PR · 2 SM · 1 A  │     │
│ └────────────────────┘  └────────────────────┘  └────────────────────┘     │
│                                                                            │
│ Totais mensais                                                             │
│ [tabela com a mesma largura e alinhamento em todas as colunas]             │
└────────────────────────────────────────────────────────────────────────────┘
```

## Prévia no celular

```text
┌──────────────────────────────┐
│ Analisador          [Opções] │
│ [Nova análise] [Progresso]   │
│ [Pauta]        [Back-up]     │
│ [Exportar PDF]               │
│ [Geral] [Grupo 1] › [Grupos] │
│ [Buscar publicador...]       │
│ [Ver cartões] [Potenciais] › │
│                              │
│ Resumo — Geral               │
│ ┌────────────┐ ┌────────────┐│
│ │ 4 Anciãos  │ │28 Batizados││
│ │ 3 Servos   │ │5 Não batiz.││
│ └────────────┘ └────────────┘│
│ ┌──────────────────────────┐ │
│ │ 6 Potenciais designações │ │
│ │ 3 PR · 2 SM · 1 Ancião   │ │
│ └──────────────────────────┘ │
│                              │
│ [Nova][Progresso][Pauta][PDF]│
└──────────────────────────────┘
```

## Cartão S-21

```text
┌──────────────────────────────┐
│ [Contínua | Por página]    × │
│ [6 meses] [2027] [2026]      │
│ ‹ Voltar       ‹ 1 de 2 ›    │
│ Notas: Para os anciãos | Pessoal │
│                    [Verificar] │
│ Período avaliado             │
│ [meses, estudos, horas]      │
│ [Consideração especial]      │
│ [Confirmar situação]         │
└──────────────────────────────┘
```

- A organização de duas linhas do cartão continua: período e anos; depois notas e verificação.
- Fechar, anterior e próximo continuam no lugar já aprovado. Muda apenas o alinhamento e a consistência dos botões.

## Padrão visual a aplicar

- **Botão principal:** uma ação principal por área, fundo de destaque, altura de 48 pixels e texto centralizado.
- **Botão secundário:** fundo neutro, borda discreta, altura de 44 pixels e mesmo alinhamento dos principais.
- **Filtros e pílulas:** altura de 40 pixels no computador e 44 no celular, cantos arredondados, sem quebrar o texto no meio.
- **Botões de ícone:** largura e altura iguais, área de toque mínima de 44 pixels, sem símbolos desalinhados.
- **Ações perigosas:** separadas das ações comuns, sem competir visualmente com o botão principal.
- **Espaçamento:** escala única de 4, 8, 12, 16 e 24 pixels; títulos, botões e cartões seguem a mesma linha de alinhamento.
- **Formas:** cantos de 12 pixels em botões, 16 em cartões e formato de pílula apenas nos filtros e seletores.
- **Cores:** usar as cores já existentes do Analisador, inclusive no modo escuro; nenhuma regra nova de cores ou relatórios.
- **Ícones:** manter os símbolos já usados, com largura reservada e alinhamento fixo, para não empurrar os textos.

## Execução em um único pacote

1. **Base visual**
   - Reunir as medidas de botões, cartões e espaçamentos numa única parte do estilo do Analisador.
   - Substituir as regras conflitantes somente depois de a nova regra estar aplicada e conferida.
   - Não separar nem reescrever a lógica da ferramenta.

2. **Topo e navegação**
   - Padronizar os cinco atalhos principais, com textos curtos e subtítulos alinhados.
   - Manter o topo recolhível, a lista horizontal de grupos e o botão Grupos.
   - No computador, aproveitar melhor a largura; no celular, manter dois atalhos por linha e a barra inferior fora da área dos gestos.

3. **Busca, filtros e resumo**
   - Alinhar a busca e os filtros sem criar uma segunda fileira acidental.
   - Manter a ordem já aprovada dos filtros.
   - Dar a mesma altura aos cartões duplos e individuais, alinhar números e subtítulos e impedir textos cortados.
   - Manter Potenciais como um único cartão inteligente, sem mudar suas pílulas ou regras.

4. **Cartão S-21 e janelas**
   - Alinhar modos, anos, Voltar, anterior/próximo, notas e Verificar.
   - Padronizar menus, confirmações, gaveta lateral e janelas de leitura.
   - Manter todos os campos, botões e comportamentos atuais; somente a apresentação muda.

5. **Tabelas, documentos e Progresso**
   - Uniformizar cabeçalhos, células, botões e áreas de rolagem.
   - Manter o destaque do período avaliado e os meses fora do período visíveis e editáveis.
   - Garantir que tabelas largas deslizem só na própria área, sem empurrar a página inteira.

6. **Versão e modo sem internet**
   - Atualizar juntas a versão do Analisador e a lista de arquivos do modo sem internet.
   - Não criar arquivos novos se a mudança puder ficar nos arquivos atuais.
   - Não alterar a versão do Visita SC, as notas de versão nem a Ajuda do app.

## O que não muda

- Cálculos, classificações, alertas, horas, totais e confirmações.
- Cartões, análises salvas, Back-up, recuperação e dados do aparelho.
- Importação, conteúdo dos PDFs, formato do arquivo `.visitasc` e funcionamento da Pauta.
- Regras de Potenciais, Petição A-2, Consideração especial e Progresso.
- Conversor S-21, Visita SC, banco de dados e compilação Android.

## Conferência

- Rodar todos os testes das ferramentas e conferir que nenhuma regra de negócio mudou.
- Conferir com dados fictícios no computador (1280×1800) e no celular simulado (393×687), sem gerar imagens por IA.
- Abrir: tela inicial, Geral, um grupo, Pioneiros, documentos, Progresso, Potenciais, cartão S-21, menus e confirmações.
- Medir e verificar: botões sem corte, textos sem sobreposição, nenhum controle fora da tela, rolagem horizontal apenas onde prevista e toques mínimos de 44 pixels.
- Conferir também modo escuro, foco pelo teclado e retorno sem internet.
- Confirmar que uma análise existente continua abrindo e que a atualização da ferramenta não mistura arquivos de versões diferentes.

## Entrega

Um único pacote visual para o Analisador, com a versão da ferramenta atualizada e commit próprio. Nenhuma mudança será publicada antes da aprovação deste plano.
