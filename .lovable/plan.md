# Evolução do Analisador em ondas

## Objetivo e limites

Melhorar a confiança nos dados, a rapidez da conferência e a preparação da visita, sem transformar indicadores em decisões automáticas sobre pessoas.

O plano reúne as sete sugestões em seis ondas. Cada onda terá entrega e validação próprias; não é necessário executar todas de uma vez. A ordem começa pela revisão diária, protege o trabalho antes de mudar a importação e termina na comparação entre visitas.

Regras permanentes:
- Seguir `instructions.md` e, especificamente para estas ferramentas, `instructions-ferramentas.md`.
- Manter o Analisador separado do aplicativo Visita SC, da versão do app e do APK/AAB. Não alterar o Conversor S-21 neste plano.
- Processar e guardar os dados no aparelho. Nenhum envio novo pela internet; preservar a Ponte Rápida existente, apenas por ação do usuário.
- Funcionar sem internet e com sinal fraco, depois do primeiro carregamento dos arquivos necessários. A primeira abertura em um aparelho sem cópia ainda exige internet.
- Preservar cartões, anotações, confirmações, grupos, exportações e Back-ups antigos.
- Não mudar as regras de inatividade, risco de inatividade, estudos, pioneiros ou potenciais designações.
- Preservar os momentos atuais de atualização dos resumos. Buscar, filtrar ou marcar uma revisão não recalcula relatórios.
- Antes de mudanças de tela, usar prévia ASCII de celular, com referência iOS/One UI. Os desenhos abaixo fazem parte da aprovação.
- Novos blocos terão recolher/expandir; nenhum botão ficará encoberto pelas barras do celular.

## Base conferida

O código atual já contém avisos nos cartões, conferência dos totais, encerramento da análise por grupo, anotações, importação com atualização de cartões, vinculação entre anos e comparação de visitas. Há gravação local em IndexedDB com alternativa em localStorage, mas os caminhos de falha de gravação consultados não mostram confirmação de sucesso ou aviso final ao usuário.

O Progresso já apresenta percentuais e avisos de meses faltantes nas visitas sugeridas. A nova onda complementará isso; não criará outra comparação independente.

O modo sem internet próprio do Analisador usa tentativa de rede antes da cópia na abertura da página. O plano incluirá proteção contra espera prolongada com sinal fraco, limitada a essa ferramenta.

## Onda 1 — Central de pendências e busca geral

**Resultado:** encontrar rapidamente uma pessoa ou algo que merece conferência, sem percorrer todos os grupos.

### Etapas
1. Reunir avisos existentes de cartões e diferenças dos totais em uma Central de pendências. Separar qualidade dos dados de alertas de acompanhamento; um alerta de inatividade não será apresentado como erro do arquivo.
2. Mostrar origem e motivo de cada item. Abrir o cartão correspondente ou a conferência dos totais, mantendo um caminho claro de volta.
3. Acrescentar busca pelo nome em toda a congregação, incluindo pioneiros e inativos. Ignorar diferenças de maiúsculas e acentos; apresentar grupo e anos disponíveis sem duplicar a pessoa por cartão.
4. Oferecer filtros simples: Todos, Com alertas e Ainda não conferidos. A conferência por pessoa será independente do encerramento atual por grupo.
5. Guardar a marcação de conferência na análise. Quando um cartão mudar, devolver à conferência apenas o que foi afetado; a regra será compartilhada com a importação da Onda 3.

**Aceitação:** busca localiza a mesma pessoa em anos diferentes; abrir e voltar mantém o contexto; filtros não alteram totais; marcações sobrevivem ao Back-up e à reabertura. Arquivos não lidos entrarão com motivos detalhados na Onda 3.

### Prévia de celular

Manter os atalhos atuais e as pílulas de grupos. A busca e a central ficam no conteúdo, sem aumentar o topo fixo.

```text
┌──────────────────────────────────┐
│ Analisador                 🛠  ⌃ │
│ [Geral] [Grupo 1] [Pioneiros] →   │
├──────────────────────────────────┤
│ [ Buscar publicador…           ] │
│ [Todos] [Com alertas] →           │
│                                  │
│ Pendências · 5                 ⌄ │
│ Dados a conferir                 │
│ Ana · data de batismo          › │
│ Totais · diferença em outubro  › │
│ Acompanhamento                   │
│ João · alerta existente        › │
│                                  │
│ Resumo atual                  ⌃ │
│ … conteúdo preservado …          │
├──────────────────────────────────┤
│ Nova    Progresso    Pauta    PDF │
└──────────────────────────────────┘
```

Números e nomes dos desenhos são apenas exemplos, não dados reais.

## Onda 2 — Proteção e recuperação do trabalho

**Resultado:** saber quando o trabalho foi guardado e ter uma saída segura quando o aparelho não conseguir gravar.

### Etapas
1. Mostrar “Guardado neste aparelho” somente depois da confirmação da gravação; enquanto houver alterações pendentes, indicar “Guardando…”.
2. Se a gravação principal e a alternativa falharem, manter o conteúdo aberto e mostrar aviso com acesso ao Back-up. Não apresentar sucesso falso nem apagar o trabalho.
3. Criar uma cópia local de recuperação antes de substituir a análise ou confirmar importações que alterem dados. Manter apenas a última cópia, sem crescimento ilimitado.
4. Restaurar essa cópia somente após confirmação, mostrando congregação, período e data. Preservar o estado atual antes da restauração; se não for possível protegê-lo, orientar baixar o Back-up antes de continuar.
5. Acrescentar lembrete discreto e dispensável para baixar o Back-up depois de mudanças importantes. Cópia no mesmo aparelho não protege contra limpeza dos dados do navegador.
6. Ajustar a abertura do Analisador para usar a cópia disponível sem depender de uma tentativa de rede prolongada. Preservar atualização dos arquivos e restringir a mudança ao modo sem internet próprio.
7. Incluir a cópia de recuperação no comportamento explícito de “Limpar tudo”, sem deixar dados esquecidos após a limpeza confirmada.

**Aceitação:** testar gravação normal, falha do armazenamento principal, falha de ambos, restauração, reabertura sem internet e rede que não responde. Nenhuma atualização dos arquivos pode apagar a análise.

### Prévia de celular

O estado de gravação será discreto; recuperação ficará no Back-up existente.

```text
┌──────────────────────────────────┐
│ Back-up                       ✕ │
├──────────────────────────────────┤
│ ✓ Guardado neste aparelho        │
│ [ Salvar análise (.json)       ] │
│ [ Abrir análise               ] │
│                                  │
│ Recuperação local             ⌄ │
│ Antes da última importação       │
│ Congregação · período · data     │
│ [ Ver e restaurar             ] │
│                                  │
│ Limpar dados do navegador pode   │
│ apagar também esta cópia.        │
└──────────────────────────────────┘
```

## Onda 3 — Importação com conferência das alterações

**Dependência:** Onda 2 concluída; reutiliza as marcações da Onda 1.

**Resultado:** saber o que entrará e o que será substituído antes de confirmar.

### Etapas
1. Ler os arquivos em uma área temporária, sem alterar a análise aberta. Aplicar a conferência a PDFs avulsos, pastas, JSON e XML, sem alterar os leitores que já funcionam.
2. Separar Novos, Atualizados, Sem mudanças e Não reconhecidos. Mostrar assistência e totais à parte, sem contá-los como pessoas.
3. Nos atualizados, mostrar diferenças de identificação e relatórios mensais. Permitir manter o cartão atual ou aceitar a substituição; manter IDs e grupo conforme as regras atuais.
4. Preservar anotações e decisões já guardadas. Reabrir a revisão da pessoa quando os dados relevantes forem alterados.
5. Explicar o motivo real de cada arquivo não lido, sem afirmar que toda falha significa “sem campos”. Permitir importar os reconhecidos, mantendo os rejeitados visíveis no resultado e na central.
6. Manter seleção do ano, criação de grupos a partir de pastas e vinculação de cartões entre anos. Não unir nomes automaticamente.
7. Cancelar sem alterar dados; confirmar só depois da proteção prevista na Onda 2. Não duplicar cartões ao repetir a mesma importação.

**Aceitação:** testar cartão novo, idêntico, alterado, arquivo inválido, importação mista, cancelamento, preservação do anterior, S-88, totais e vinculação. Usar também o cartão do Abílio, se o anexo ainda estiver disponível, e PDFs tradicionais como regressão.

### Prévia de celular

```text
┌──────────────────────────────────┐
│ Conferir importação           ✕ │
├──────────────────────────────────┤
│ [Novos 3] [Atualizados 2] →       │
│ Sem mudanças: 8 · Não lidos: 1    │
│                                  │
│ Ana · ano de serviço          ⌃ │
│ Outubro · estudos: 1 → 2         │
│ [● Usar importado]               │
│ [○ Manter cartão atual]          │
│                                  │
│ Assistência e totais           ⌄ │
│ Arquivos não reconhecidos      ⌄ │
│                                  │
│ [Cancelar] [Confirmar importação] │
└──────────────────────────────────┘
```

A lista rola; as ações ficam visíveis com espaço seguro no rodapé.

## Onda 4 — Cobertura e meses sem informação

**Resultado:** entender os limites dos dados antes de interpretar os números.

### Etapas
1. Mostrar os meses com relatórios reconhecidos dentro do período selecionado; separar cobertura de cartões, assistência e totais.
2. No cartão, distinguir relatório presente, zero explícito e ausência de informação somente quando o formato permitir essa distinção.
3. Quando o arquivo não permitir distinguir, mostrar “Não é possível confirmar pelo arquivo”. Não converter vazio em zero nem mudar a classificação atual.
4. Acrescentar avisos na central e junto aos resumos afetados. Cobertura geral de um mês não significa que todos os publicadores tenham relatório nesse mês.
5. Preservar a informação reconhecida nos novos Back-ups, sem inventar detalhes para arquivos antigos.

**Aceitação:** testar zero explícito, mês ausente, informação ambígua, período atravessando anos e Back-up antigo. Totais e regras de classificação existentes continuam iguais.

### Prévia de celular

```text
┌──────────────────────────────────┐
│ Cobertura do período          ⌃ │
│ Cartões · 5 de 6 meses           │
│ [Jun ✓] [Jul ✓] [Ago ?] →        │
│ Agosto: conferir informações     │
│ Assistência: cobertura própria   │
│ [ Ver detalhes                ] │
└──────────────────────────────────┘
```

## Onda 5 — Roteiro de revisão para a visita

**Dependências:** pendências, marcações e cobertura já disponíveis.

**Resultado:** transformar itens escolhidos pelo superintendente em um roteiro prático, sem decisões automáticas.

### Etapas
1. Permitir adicionar uma pendência ou pessoa ao roteiro por ação explícita.
2. Usar os estados “A conferir”, “Conferido” e “Conversar na visita”, com observação opcional.
3. Ligar cada item ao cartão e às anotações existentes, sem copiar texto repetidamente nem sobrescrever anotações.
4. Guardar o roteiro no Back-up. A marcação não muda relatórios, situação ou designação.
5. Disponibilizar a lista no próprio Analisador. Nesta onda, não criar envio novo para a Pauta nem alterar o formato compartilhado com o app.

**Aceitação:** estados e observações sobrevivem à reabertura; itens não duplicam; remover do roteiro não remove cartões, alertas ou anotações.

### Prévia de celular

```text
┌──────────────────────────────────┐
│ Roteiro da visita             ⌃ │
│ [A conferir] [Conferidos] →       │
│                                  │
│ Ana · Grupo 1                  › │
│ [Conversar na visita         ▾] │
│ Observação: …                    │
│ [ Abrir cartão                ] │
└──────────────────────────────────┘
```

## Onda 6 — Progresso mais claro

**Dependência:** Onda 4 para detalhar a cobertura.

**Resultado:** interpretar a comparação já existente sem confundir diferenças nos arquivos com mudanças na atividade.

### Etapas
1. Mostrar diferença absoluta junto ao percentual: por exemplo, “+4 publicadores”, mantendo a regra atual de base zero sem percentual.
2. Mostrar cobertura e quantidade de pessoas analisadas por período, quando os dados disponíveis permitirem. Back-ups antigos sem esses detalhes mostrarão “Não disponível”, nunca uma estimativa apresentada como fato.
3. Destacar períodos de duração ou cobertura diferentes, mantendo a comparação possível e explicando sua limitação.
4. Reforçar a diferença entre Atual, Sugerida e Back-up. Não presumir quem entrou ou saiu da congregação usando apenas números agregados.
5. Preservar limites de visitas, prioridade dos Back-ups sobre sugestões, cores e cálculos atuais. Os novos detalhes ficarão no Analisador e no seu Back-up; o envio existente para a Pauta continuará compatível, sem mudanças no app.

**Aceitação:** testar aumento, queda, base zero, dados ausentes, períodos diferentes e Back-ups antigos. Conferir que o arquivo para a Pauta mantém o formato atual.

### Prévia de celular

```text
┌──────────────────────────────────┐
│ Progresso                     ✕ │
│ Visitas comparadas            ⌄ │
│                                  │
│ Publicadores                  ⌃ │
│ 80 → 84                          │
│ +4 publicadores · +5%            │
│                                  │
│ Cobertura dos períodos        ⌄ │
│ Anterior: 6/6 · Atual: 5/6        │
│ Atenção: cobertura diferente     │
│ Gráficos e tabela existentes   ⌄ │
└──────────────────────────────────┘
```

## Detalhes técnicos e arquivos previstos

- `public/ferramentas/Analisador/app.js`: integração das telas, navegação, importação temporária, gravação e recuperação; ponto comum entre as ondas.
- `public/ferramentas/Analisador/analyzer.js`: funções puras para busca, pendências, diferenças de importação, cobertura e apresentação das diferenças no Progresso, sem reescrever os cálculos existentes.
- `public/ferramentas/Analisador/index.html` e `style.css`: controles e aparência das ondas, preservando o desenho e os estilos próprios da ferramenta.
- `public/ferramentas/Analisador/sw.js`: somente proteção da abertura com rede lenta e atualização da cópia dos arquivos da ferramenta. Ler a orientação de PWA antes da implementação.
- `ferramentas-testes/`: testes de cada regra nova e regressões nos testes existentes, incluindo isolamento.
- Manter campos novos da análise opcionais para ler Back-ups antigos. Definir chaves estáveis por pessoa/cartão e por pendência; confirmar esse vínculo antes de implementar a Onda 1.
- Guardar só descrições necessárias dos erros de importação, nunca o conteúdo bruto dos arquivos rejeitados. Limitar os registros ao último lote.
- Não acrescentar serviço externo, tabela, migração, login ou dependência sem necessidade demonstrada.
- Em execução, atualizar a lista de tarefas, as regras técnicas e as instruções das ferramentas apenas no que mudar. Cada onda terá commit próprio com prefixo `ferramentas:`.

## Validação e encerramento de cada onda

1. Criar ou atualizar testes pequenos para cada regra nova e manter os testes de regressão.
2. Rodar `bunx vitest run ferramentas-testes --maxWorkers=2`, incluindo a trava de isolamento.
3. Conferir a checagem de tipos conforme as regras atuais do projeto; nenhuma onda será encerrada com erros.
4. Testar no navegador em 393×687 e 1280×1800: rolagem, teclado, ações do rodapé, recolher/expandir e retorno ao cartão.
5. Exercitar reabertura, Back-up antigo e novo, ausência de internet e rede sem resposta. Falhas de gravação serão simuladas na Onda 2.
6. Comparar os números antes e depois com os mesmos cartões. Uma mudança de usabilidade não pode alterar resultados.
7. Informar exatamente o que foi validado e qualquer limite não testado. Só avançar depois de concluir a onda atual; publicar o site quando o usuário decidir, sem gerar pacote Android.

## Fora do escopo

Novas decisões automáticas sobre publicadores, mudanças nas regras atuais de análise, envio do roteiro ao app, novas exportações, alterações no Conversor S-21 e recursos da Play Store. A seleção de ano existente será preservada, não substituída por um fluxo novo neste plano.
