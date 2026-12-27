# Organização do Analisador e ajustes no cartão S-21

## Objetivo
Organizar Geral, grupos e Pioneiros em áreas compactas, com referências iOS/One UI, sem mudar relatórios, totais, notas ou formatos de arquivos. Executar em um único pacote, após aprovação desta prévia, sem gerar imagens de teste.

## 1. Cartão S-21

### Confirmar situação
- Mostrar somente **Sim** e **Não** para cada situação existente.
- Sem escolha manual, selecionar o resultado do cálculo automático. Abrir o cartão não grava uma confirmação manual.
- Ao tocar em Sim ou Não, guardar a escolha manual apenas naquela situação, preservando as demais escolhas da pessoa.
- Não mostrar botão Auto nem a linha “Cálculo: sim/não”. Manter Confirmar situação recolhível.
- Preservar as confirmações dos arquivos antigos e o momento atual de aplicar/recalcular os resumos.

### Consideração especial
- Substituir os botões separados por **um único botão “☆ Consideração especial”**, abaixo da recomendação.
- Ao tocar, abrir uma caixa com os anos de serviço disponíveis nos cartões de pioneiro regular daquela pessoa, mesmo no modo Por página.
- Permitir marcar um ano ou ambos; mostrar as marcas já existentes ao abrir.
- Aplicar confirma a seleção; Cancelar ou fechar não altera nada. Desmarcar um ano remove apenas a consideração daquele ano.
- Mostrar no botão um resumo dos anos marcados; não criar ano sem cartão.
- Continuar excluindo apenas o ano marcado de Abaixo da média e Não completaram 600 h no ano anterior, sem alterar horas, relatórios ou totais.

### Verificação
- Colocar Verificar/Verificado imediatamente ao lado das setas “‹ N de M ›”.
- Manter períodos e anos numa linha própria, para não afastar a verificação das setas.
- Preservar Contínua/Por página, notas, edição e navegação entre pessoas.

### Retorno à lista
- Recolocar **‹ Voltar** na barra compacta, somente quando o cartão foi aberto a partir de uma lista interna de detalhes.
- Usar a origem existente `lastList` para retornar à mesma lista; não mostrar um botão sem destino quando o cartão for aberto diretamente pela busca, pendências ou roteiro.
- Preservar o retorno depois de navegar pelas setas entre pessoas, trocar o ano ou o modo de visualização.
- Antes de retornar, concluir os registros locais de edição pendentes pelo fluxo existente. Não alterar dados, notas ou cálculos por causa da navegação.
- Retornar sem fechar e reabrir o diálogo desnecessariamente.

### Prévia de celular
```text
┌─────────────────────────────────────┐
│ Nome da pessoa                    ✕ │
│        [Contínua] [Por página]       │
│ [6 meses] [2026] [2027]              │
│ [‹ Voltar] [Verificar] [‹] 1/19 [›]  │
│ Notas: [Para os anciãos] [Pessoal]   │
├─────────────────────────────────────┤
│          Tabela S-21 existente       │
├─────────────────────────────────────┤
│ Recomendar: [Ancião] [Servo] [Não]   │
│ [☆ Consideração especial         ▾]│
│ ▾ Confirmar situação               │
│ Irregular               [Sim][Não] │
│ Novo publicador batizado [Sim][Não] │
│ Novo publ. não batizado  [Sim][Não] │
│ Pioneiro em atraso      [Sim][Não] │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Consideração especial               │
│ Ano de serviço                      │
│ [✓] 2026                            │
│ [ ] 2027                            │
│ Vale apenas para os anos marcados.  │
│          [Cancelar] [Aplicar]       │
└─────────────────────────────────────┘
```
Os anos e números desta prévia são exemplos; a tela usará os cartões carregados. ‹ Voltar aparece apenas com uma lista interna de origem. A barra pode usar duas linhas compactas para preservar leitura e toque.

## 2. Navegação dos grupos
- Exibir uma barra horizontal abaixo das pílulas dos grupos.
- Preservar o deslize pelo dedo, a seleção visível e a lista rápida Grupos ▾.
- Garantir indicador de deslocamento visível, mesmo onde a barra nativa é ocultada.
- Não mudar ordem, nomes, cartões ou dados dos grupos.

## 3. Geral
- Reunir numa mesma faixa, exatamente nesta ordem: **[Ver cartões] [✦ Potenciais (12)] [Pendências] [Todos] [Com alertas] [Não conferidos]**. O número de Potenciais é o real da análise.
- Pendências e Potenciais abrem/recolhem seus conteúdos abaixo da faixa, sem duplicar títulos grandes soltos.
- Manter as contagens, critérios e alcance atuais de busca, pendências e potenciais; este ajuste não muda filtros nem classificações.
- Reunir Período avaliado e Cobertura do período num único bloco recolhível: intervalo e quantidade de meses no cabeçalho; detalhes da cobertura abaixo ao abrir.
- Manter as informações de cobertura, os meses sem dados e os atalhos de conferência.
- Colocar Roteiro da visita como pílula recolhível logo abaixo das Anotações gerais. Preservar conteúdo, filtros e notas do roteiro, sem enviá-lo para a Pauta.

### Prévia de celular — Geral
```text
┌─────────────────────────────────────┐
│ [Geral][Grupo 1][Grupo 2]… [Grupos ▾]│
│ ━━━━━━━━────────────────────────── │
├─────────────────────────────────────┤
│ ▾ Período avaliado                  │
│ Jun 2026 a Nov 2026 · Cobertura 6/6 │
├─────────────────────────────────────┤
│ Buscar publicador…                  │
│ [Ver cartões][✦ Potenciais (12)]   →│
│ ━━━━━━━━────────────────────────── │
│ Na mesma faixa, ao deslizar:         │
│ [Pendências][Todos][Com alertas]     │
│ [Não conferidos]                    │
├─────────────────────────────────────┤
│ Resumo — Geral                      │
│         Cards existentes            │
│         Totais e documentos         │
├─────────────────────────────────────┤
│ Anotações gerais                    │
│ [Texto das anotações…              ]│
│ [📋 Roteiro da visita · 0          ▾]│
└─────────────────────────────────────┘
```
A faixa é uma única linha horizontal; a prévia separa sua continuação apenas para mostrar todos os nomes.

## 4. Grupos e Pioneiros
- Reunir numa mesma faixa, exatamente nesta ordem: **[✦ Potenciais (12)] [Pendências] [Todos] [Com alertas] [Não conferidos]**. Aplicar também aos Pioneiros, usando sua contagem real.
- Reunir Ver cartões, Importar S-21 e Encerrar análise numa segunda faixa horizontal.
- Manter os nomes completos dos controles. No celular, usar deslocamento horizontal visível quando não couberem, sem diminuir excessivamente os botões ou cortar ações.
- Mostrar a quantidade de pessoas no título: **Resumo — Grupo 1 · 14 pessoas**. Contar pessoas, não cartões de anos diferentes.
- Retirar essa quantidade da área de edição do nome do grupo.
- Reunir Remover grupo e PDF deste grupo na mesma linha. Preservar as condições atuais de disponibilidade e a confirmação de remoção.
- Aplicar organização equivalente em Pioneiros, respeitando seus controles próprios: PDF dos pioneiros, Encerrar análise dos pioneiros e sem inventar Remover grupo nessa área.
- Aproximar as Anotações do grupo/dos pioneiros e o Roteiro, com a mesma organização do Geral. Não alterar o conteúdo nem o alcance atual do roteiro.
- Manter as notas editáveis e os conteúdos recolhidos presentes na página, para não perder rascunhos.

### Prévia de celular — Grupo
```text
┌─────────────────────────────────────┐
│ [Geral][Grupo 1][Grupo 2]… [Grupos ▾]│
│ ━━━━━━━━────────────────────────── │
│ Período avaliado · Jun a Nov 2026    │
│ Nome do grupo: [Grupo 1            ]│
│ Superintendente: [                 ]│
├─────────────────────────────────────┤
│ Buscar publicador…                  │
│ [✦ Potenciais (12)][Pendências]    →│
│   Continuação: Todos, Com alertas,   │
│   Não conferidos                    │
│ [Ver cartões][Importar S-21]        →│
│   Continuação: Encerrar análise     │
├─────────────────────────────────────┤
│ Resumo — Grupo 1 · 14 pessoas       │
│ [Remover grupo] [PDF deste grupo]   │
│           Cards existentes          │
│           Totais mensais            │
├─────────────────────────────────────┤
│ Anotações — Grupo 1                 │
│ [Texto das anotações…              ]│
│ [📋 Roteiro da visita · 0          ▾]│
└─────────────────────────────────────┘
```

## 5. Execução e detalhes técnicos
Executar em um pacote: cartão e retorno; faixas na ordem indicada; resumo, cobertura e notas; atualização coordenada da ferramenta; testes.

- Preservar `state.confirm`, `autoFlags`, `considerationYear` e os consumidores atuais. O retorno usa `lastList` e conclui edições pendentes pelo fluxo existente.
- Alterações de apresentação em `public/ferramentas/Analisador/app.js`, `index.html` e `style.css`.
- Atualizar a revisão própria conjuntamente em `index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js` e `version.json`, sem apagar análises nem misturar cópias.
- Acrescentar regressões em `ferramentas-testes/` e acompanhar este pacote em `roadmap.md` na execução.
- Sem novas dependências, banco, alterações em `src/`, Conversor, versão do Visita SC ou Android.

## 6. Conferências antes da entrega
- Sim/Não corresponde ao cálculo sem gravar manualmente na abertura; alterar uma situação preserva as demais e persiste após reabrir.
- Consideração: um ano, ambos, desmarcar, cancelar, só um ano disponível e marcas de arquivos antigos; horas e totais iguais.
- ‹ Voltar retorna à origem após setas, troca de ano e edição, sem perder registros; não aparece sem lista interna de origem.
- Verificar, modos S-21, notas e edição continuam funcionando.
- Ordem exata das pílulas; contagem de pessoas sem duplicar cartões de anos diferentes.
- Conferir celular e computador, barras acessíveis, controles legíveis e rascunhos preservados ao recolher seções.
- Reabrir offline e com conexão lenta; atualizar cópia anterior sem perder análise.
- Rodar testes de `ferramentas-testes`, incluindo isolamento, e conferir a checagem de tipos registrada pelo projeto. Sem imagens de teste; informar cenários não exercitados.

## Sugestões opcionais — não incluídas na execução
- Distinguir ações dos filtros com variações discretas de contorno e um pequeno espaço entre os conjuntos, sem mudar sua ordem.
- Destacar o grupo selecionado com contorno e peso do texto, sem depender somente da cor.
- Oferecer áreas de toque confortáveis, referência de 44 px, sem ampliar desnecessariamente os cartões.
- Acrescentar orientação curta nas listas vazias: o que está vazio e qual ação permite continuar.
- Mostrar contagem de resultados filtrados perto da busca, sem substituir o total de pessoas no título do grupo.

Recomendação: priorizar as três primeiras sugestões numa futura revisão visual; deixar novos recursos para depois de testar esta organização. Reusar os tokens semânticos da própria ferramenta, sem cores avulsas ou mudanças em `src/styles.css`, mantendo o isolamento do Visita SC.

## Fora do escopo
Não alterar envio para a Pauta, mudar regras de classificação, modificar cadastros/e-mails nem reorganizar funções adjacentes. A inclusão de ‹ Voltar é somente navegação. As regras já aprovadas de confirmação e consideração permanecem, sem criar novas classificações.
