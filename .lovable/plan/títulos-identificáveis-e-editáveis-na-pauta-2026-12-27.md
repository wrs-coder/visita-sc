# Títulos identificáveis e editáveis na Pauta

## Objetivo
Em Visita SC, mostrar o título de cada cartão trazido do Analisador e permitir que o superintendente o edite na importação, em Preparar e em Montar, sem perder os dados. O trabalho será entregue em um único pacote.

## O que foi conferido
- Cada seção importada já guarda um título em `analysis.title`, com limite de 120 caracteres.
- `buildCardRow` em `ElderAgendaView.tsx` mostra o nome do tipo (“Análise da congregação”), não o título da seção.
- `AnalysisCard.tsx` já mostra o título específico nas visualizações dos dados, mas não oferece edição.
- `AnalysisImportDialog.tsx` permite escolher, ordenar e mover partes, mas não editar os títulos.
- A reimportação identifica a seção pela chave, não pelo título.
- O PDF usa `analysis.title`. Portanto, a renomeação poderá aparecer no PDF pelo mesmo caminho, sem mudar o formato do arquivo.

## Proposta visual
Manter o desenho atual, com referências iOS e One UI, cores existentes, títulos legíveis e lápis separado dos botões de ordenar e recolher. Não criar nova aba nem reorganizar a Pauta.

### Montar
```text
+-------------------------------------+
| Pauta                               |
| [Leitura] [Preparar] [Montar]        |
|                                     |
| 3. Analise da congregacao           |
| +---------------------------------+ |
| | Resumo dos grupos          [✎]  | |
| | Analisador                      | |
| | [Visivel]             [↑][↓][×] | |
| +---------------------------------+ |
| +---------------------------------+ |
| | Progresso das visitas       [✎]  | |
| | Analisador                      | |
| | [Visivel]             [↑][↓][×] | |
| +---------------------------------+ |
+-------------------------------------+
```
O título do tópico (linha “3.”) continua independente. O ajuste muda os nomes dos cartões dentro dele. Os controles atuais de acesso e visibilidade permanecem.

### Preparar
```text
+-------------------------------------+
| [Leitura] [Preparar] [Montar]        |
|                                     |
| v Analise da congregacao            |
| +---------------------------------+ |
| | v Resumo dos grupos        [✎]  | |
| | Analisador · periodo · 3 partes  | |
| | [Geral] [Grupo 1] [Grupo 2]      | |
| +---------------------------------+ |
| +---------------------------------+ |
| | > Progresso das visitas     [✎]  | |
| +---------------------------------+ |
+-------------------------------------+
```
O agrupamento existente pode continuar como organização externa; cada cartão mantém o nome próprio e o lápis. Recolher e abrir os dados continuam com o comportamento atual. Leitura, tela cheia e acesso dos anciãos mostram o nome salvo, sem acrescentar edição de título.

### Editar título
```text
+-------------------------------------+
| Editar titulo                       |
|                                     |
| Titulo                              |
| [Resumo dos grupos                ] |
|                                     |
| Apenas o nome sera alterado.        |
| Os dados permanecem iguais.         |
|                                     |
| [Cancelar]                 [Salvar] |
+-------------------------------------+
```
Salvar altera apenas o título da seção. Cancelar não grava. Não aceitar título vazio; manter o limite existente de 120 caracteres e tratar o nome como texto simples, não como HTML.

### Importar do Analisador
```text
+-------------------------------------+
| Importar do Analisador              |
|                                     |
| [✓] Resumo dos grupos · 3 partes    |
| Titulo na pauta                     |
| [Resumo dos grupos                ] |
| Topico: [3. Analise             v]  |
| [✓] Geral                    [↑][↓] |
| [✓] Grupo 1                  [↑][↓] |
|                                     |
| [✓] Progresso das visitas · 2 partes|
| Titulo na pauta                     |
| [Progresso das visitas            ] |
| Topico: [3. Analise             v]  |
|                                     |
| [Outro arquivo]          [Importar] |
+-------------------------------------+
```
O nome original continua identificando o conteúdo recebido, enquanto “Título na pauta” define o nome a salvar. A seleção, ordem, movimentação de partes e vinculação de S-21 permanecem intactas. Cancelar a importação não altera a pauta.

## Regras de preservação
1. Usar `analysis.title`, sem nova coluna, novo formato de arquivo ou novo campo obrigatório.
2. Ao editar, preservar a chave da seção, id do cartão, páginas, números, tabelas, pessoas, S-21, período, anexos, permissões e posição.
3. Cartões já importados passam a mostrar seus títulos atuais, sem exigir reimportação.
4. Numa reimportação da mesma chave, preencher “Título na pauta” com o título já salvo; o SC pode alterá-lo antes de importar. Não usar o título como identidade e não criar duplicatas por renomeação.
5. Usar o salvamento e a fila existentes da Pauta: sem internet ou com a nuvem indisponível, guardar no aparelho sem esconder os dados. Não alterar os arquivos protegidos de acesso ou sincronização.
6. O envio aos anciãos continua explícito: renomear o rascunho não publica a alteração sozinho.
7. Não modificar o Analisador, o Conversor, classificações, cronômetros, cadastros, e-mails ou outras telas.

## Implementação e dependências técnicas
- `src/lib/elder-agenda/analysis-import.ts`: acrescentar helpers pequenos para normalizar/validar e aplicar nomes preservando o restante da seção. Manter limite de 120 e a chave original.
- `src/components/elder-agenda/AnalysisImportDialog.tsx`: estado de títulos separado da seleção e do layout, inicializado pelo arquivo ou pela seção existente; aplicar nomes às seções escolhidas depois da composição. As páginas movidas continuam com a identificação de origem atual.
- `src/components/elder-agenda/ElderAgendaView.tsx`: usar o título específico em Montar; abrir a edição do título em Preparar/Montar e gravar somente `analysis.title` pelo fluxo existente.
- `src/components/elder-agenda/AnalysisCard.tsx`: oferecer ação opcional de editar no cabeçalho, sem interferir no recolhimento nem na abertura das páginas; preservar todos os consumidores que não recebem essa ação.
- `src/lib/elder-agenda/analysis-import.test.ts`, `src/lib/elder-agenda/agenda.test.ts` e testes próximos da interface: cobrir as novas regras de preservação.
- `src/i18n/locales/pt.json`, `en.json`, `es.json`: rótulos, validação e mensagens novas.
- `src/lib/help/help-content.ts`: explicar os títulos editáveis e a publicação aos anciãos.
- Verificar os consumidores de AnalysisCard, normalização/salvamento da Pauta e PDF antes de editar; mudanças adicionais somente se necessárias para preservar o título neste fluxo.

Impacto: nenhuma migração ou alteração de permissão. A edição usa o conteúdo da Pauta e seu caminho atual de cache/fila. Sem dependências novas ou alterações na compilação Android para incluir ferramentas do site.

## Conferência antes da entrega
- Renomear na importação e nas duas abas; cancelar sem alteração; recusar vazio e entrada acima do limite.
- Comparar os dados completos antes/depois: somente o título pode mudar.
- Reabrir a pauta e manter o nome; abrir dados antigos sem reimportar.
- Reimportar a mesma chave após renomear e confirmar que o título é preservado e não há duplicação.
- Conferir seleção e movimentação de partes, inclusive S-21 associados.
- Conferir o nome no PDF e no acesso dos anciãos após enviar a pauta.
- Conferir salvamento sem internet e com falha da nuvem, usando a fila atual.
- Verificar celular de 393 px e computador por interação, sem gerar imagens de teste.
- Executar os testes do projeto com no máximo dois trabalhadores e conferir tipos pelo procedimento do projeto. Corrigir erros antes de declarar conclusão.

## Fora do escopo
Não renomear automaticamente títulos de tópicos nem editar os nomes das páginas internas nesta entrega. Não remover o agrupamento da Leitura/Preparar ou mudar o conteúdo calculado do Analisador. Não mudar versão do app apenas para este ajuste; a distribuição Android dependerá da próxima atualização publicada.
