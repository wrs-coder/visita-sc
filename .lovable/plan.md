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
- A escolha manual permanece mesmo se o usuário voltar a selecionar o valor que coincide com o cálculo; ela não volta silenciosamente ao automático.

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
- Não fechar e reabrir o diálogo desnecessariamente, evitando o problema conhecido dos eventos de fechamento assíncronos.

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
Os anos e números desta prévia são exemplos; a tela usará os cartões carregados. ‹ Voltar aparece apenas com uma lista interna de origem. A barra pode distribuir controles em duas linhas compactas se necessário para preservar a leitura e o toque.

## 2. Navegação dos grupos
- Exibir uma barra horizontal abaixo das pílulas dos grupos.
- Preservar o deslize pelo dedo, a seleção visível e a lista rápida Grupos ▾.
- Usar barra discreta com contraste suficiente. Em navegadores que ocultam a barra nativa, garantir um indicador/controlador visível de deslocamento.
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

## 5. Ordem de execução e detalhes técnicos
1. Ajustar a apresentação Sim/Não preservando `state.confirm`, o cálculo de `autoFlags` e os consumidores existentes das confirmações.
2. Criar a escolha de anos usando o campo existente `considerationYear`; manter a gravação e as exclusões atuais por ano.
3. Recolocar ‹ Voltar quando existir lista de origem, aproximar Verificar das setas e organizar as faixas na ordem indicada, resumo, cobertura e notas.
4. Atualizar conjuntamente a revisão própria do Analisador e todas as referências necessárias para distribuir uma cópia coerente, sem apagar análises.
5. Executar testes e conferência por interação no navegador, sem imagens.

### Arquivos envolvidos
- `public/ferramentas/Analisador/app.js`: controles, caixa de anos, títulos e organização das seções.
- `public/ferramentas/Analisador/index.html`: áreas e posição dos controles.
- `public/ferramentas/Analisador/style.css`: pílulas, cards, faixas horizontais e barras visíveis.
- `public/ferramentas/Analisador/analyzer.js`: somente revisão própria, salvo necessidade comprovada de um pequeno helper para os controles; não reescrever cálculos.
- `public/ferramentas/Analisador/sw.js` e `version.json`: atualização coordenada com os arquivos acima.
- `ferramentas-testes/`: testes das regras afetadas e regressões.
- `roadmap.md`: acompanhar este pacote durante a execução.

Sem novas dependências, alterações de banco ou mudanças em `src/`, Conversor, versão do Visita SC ou Android.

## 6. Conferências antes da entrega
- Sim/Não inicial corresponde ao cálculo; abrir e fechar não cria escolha manual.
- Alterar uma situação não altera as demais; a escolha permanece após salvar e reabrir.
- Caixa de Consideração especial: um ano, ambos, desmarcar, cancelar, um único ano disponível e reabertura com marcas antigas.
- Horas e totais permanecem iguais; somente as listas afetadas pela consideração mudam.
- Navegação por pessoa, Verificar, modos S-21, edição e notas continuam funcionando.
- ‹ Voltar aparece com lista de origem e retorna à mesma lista após usar setas, trocar ano e editar; não aparece nas aberturas diretas e não perde registros pendentes.
- Ordem das pílulas corresponde exatamente ao pedido no Geral, grupos e Pioneiros.
- Barras e controles acessíveis em 393×687 e no computador, sem encobrir botões pelas barras inferiores.
- Geral, grupos e pioneiros mantêm contagens e ações; a quantidade de pessoas não duplica quem tem dois cartões.
- Conteúdos recolhíveis preservam rascunhos, filtros e estado aberto.
- Reabertura sem internet, conexão lenta e atualização de cópia anterior preservam a análise.
- Rodar `bunx vitest run ferramentas-testes`, incluindo isolamento; conferir a checagem de tipos registrada pelo projeto.
- Informar na entrega qualquer cenário não exercitado.

## Sugestões opcionais — não incluídas na execução
- Distinguir ações dos filtros com variações discretas de contorno e um pequeno espaço entre os conjuntos, sem mudar sua ordem.
- Destacar o grupo selecionado com contorno e peso do texto, sem depender somente da cor.
- Oferecer áreas de toque confortáveis, referência de 44 px, sem ampliar desnecessariamente os cartões.
- Acrescentar orientação curta nas listas vazias: o que está vazio e qual ação permite continuar.
- Mostrar contagem de resultados filtrados perto da busca, sem substituir o total de pessoas no título do grupo.

Recomendação: priorizar as três primeiras sugestões numa futura revisão visual; deixar novos recursos para depois de testar esta organização. Reusar os tokens semânticos da própria ferramenta, sem cores avulsas ou mudanças em `src/styles.css`, mantendo o isolamento do Visita SC.

## Fora do escopo
Não alterar envio para a Pauta, mudar regras de classificação, modificar cadastros/e-mails nem reorganizar funções adjacentes. A inclusão de ‹ Voltar é somente navegação. As regras já aprovadas de confirmação e consideração permanecem, sem criar novas classificações.
