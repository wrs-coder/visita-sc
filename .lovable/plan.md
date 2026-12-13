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

O código já tem avisos nos cartões, conferência dos totais, encerramento por grupo, anotações, atualização na importação, vinculação entre anos e Progresso. A gravação local tem alternativa, mas os caminhos consultados de falha não mostram aviso final ao usuário. O modo sem internet próprio tenta a rede antes da cópia na abertura; será protegido contra espera prolongada com sinal fraco.

## Onda 1 — Central de pendências e busca geral

**Resultado:** encontrar rapidamente uma pessoa ou algo que merece conferência, sem percorrer todos os grupos.

### Etapas
1. Reunir avisos dos cartões e diferenças dos totais na Central. Separar qualidade dos dados de acompanhamento: inatividade não é erro de arquivo.
2. Mostrar motivo e origem; abrir o cartão ou a conferência dos totais e permitir voltar ao contexto anterior.
3. Buscar nomes em toda a congregação, incluindo pioneiros e inativos, sem distinguir acentos/maiúsculas. Mostrar grupo e anos sem duplicar a pessoa.
4. Filtrar Todos, Com alertas e Ainda não conferidos. Guardar a conferência por pessoa, independente do encerramento por grupo; reabri-la quando dados relevantes mudarem.

**Aceitação:** busca entre anos, navegação de volta, marcações no Back-up e totais inalterados. Erros detalhados de arquivos entrarão na Onda 3.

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
1. Mostrar “Guardando…” e só confirmar “Guardado neste aparelho” após a gravação.
2. Se ambos os meios de gravação falharem, manter o conteúdo aberto e oferecer Back-up; nunca anunciar sucesso falso.
3. Guardar apenas a última cópia de recuperação antes de substituições e importações importantes. Restaurar com confirmação e identificação da análise; proteger o estado atual antes de restaurar.
4. Oferecer lembrete discreto e dispensável de Back-up. Explicar que limpar o navegador também pode apagar a recuperação local; “Limpar tudo” deve removê-la explicitamente.
5. Usar a cópia disponível na abertura sem esperar indefinidamente pela rede; preservar atualização dos arquivos, apenas no Analisador.

**Aceitação:** gravação normal, falha principal, falha de ambos, restauração, reabertura sem internet e rede sem resposta. Atualização de arquivos não apaga análise.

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
1. Ler em área temporária PDFs avulsos, pastas, JSON e XML, sem alterar a análise antes de confirmar nem mudar os leitores existentes.
2. Separar Novos, Atualizados, Sem mudanças e Não reconhecidos; assistência e totais ficam à parte, não como pessoas.
3. Mostrar diferenças de identificação e meses; permitir usar o importado ou manter o cartão atual. Preservar IDs, grupos, anotações e decisões conforme as regras atuais.
4. Explicar o motivo real de cada falha e manter rejeitados visíveis no resultado e na central. Permitir importar os reconhecidos.
5. Preservar seleção do ano, grupos por pasta e conferência de vínculos entre anos. Não unir nomes automaticamente.
6. Cancelar sem alterações; confirmar depois da proteção da Onda 2. Repetir importação não duplica cartões; alteração relevante reabre revisão da pessoa.

**Aceitação:** novo, idêntico, alterado, inválido, lote misto, cancelamento, preservação do anterior, S-88, totais e vínculos. Testar o cartão do Abílio se o anexo estiver disponível, além de PDFs tradicionais.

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
1. Mostrar cobertura no período, separando cartões, assistência e totais. Um mês com dados gerais não prova relatório de todas as pessoas.
2. Distinguir relatório presente, zero explícito e ausência apenas quando o arquivo permitir. Caso contrário, mostrar “Não é possível confirmar pelo arquivo”.
3. Acrescentar avisos na central e nos resumos afetados; não converter vazio em zero nem mudar classificações.
4. Preservar informação reconhecida nos Back-ups novos, sem inventar detalhes para antigos.

**Aceitação:** zero, mês ausente, ambiguidade, período entre anos e Back-up antigo; cálculos existentes iguais.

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
1. Adicionar pendência ou pessoa ao roteiro somente por escolha do superintendente.
2. Usar “A conferir”, “Conferido” e “Conversar na visita”, com observação opcional.
3. Ligar ao cartão e às anotações, sem sobrescrever ou duplicar texto; guardar o roteiro no Back-up.
4. Marcação não muda relatórios ou designações. Remover item não remove cartão, alerta ou anotação. Não criar envio novo para a Pauta nesta onda.

**Aceitação:** estados e observações após reabertura/Back-up, ausência de duplicação e remoção segura.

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
1. Mostrar diferença absoluta junto ao percentual, mantendo base zero sem percentual.
2. Mostrar cobertura e quantidade de pessoas por período quando disponíveis; Back-ups antigos sem detalhes mostram “Não disponível”.
3. Destacar duração/cobertura diferentes, sem impedir a comparação. Reforçar Atual, Sugerida e Back-up; números agregados não identificam quem entrou ou saiu.
4. Preservar limites, prioridade dos Back-ups, cores e cálculos atuais. Detalhes novos ficam no Analisador/Back-up; envio atual para a Pauta permanece compatível, sem alterar o app.

**Aceitação:** aumento, queda, base zero, dados ausentes, períodos diferentes, Back-ups antigos e formato atual da Pauta.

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

- `public/ferramentas/Analisador/app.js`: telas, navegação, importação temporária, gravação e recuperação; integra as ondas.
- `public/ferramentas/Analisador/analyzer.js`: funções puras de busca, pendências, diferenças, cobertura e apresentação do Progresso, sem reescrever os cálculos existentes.
- `public/ferramentas/Analisador/index.html` e `style.css`: controles e aparência, mantendo os estilos próprios.
- `public/ferramentas/Analisador/sw.js`: proteção da abertura com sinal fraco e atualização dos arquivos próprios; consultar orientação de PWA na execução.
- `ferramentas-testes/`: testes de regras e regressões, incluindo isolamento.
- Campos novos opcionais para ler Back-ups antigos. Definir vínculos estáveis por pessoa/cartão e pendência antes da Onda 1.
- Guardar só descrições necessárias dos erros do último lote, nunca conteúdo bruto de arquivos rejeitados. Manter apenas uma recuperação local.
- Não criar serviço externo, tabela, migração ou login. Não mudar `src/`, versão, Ajuda ou notas do app.
- Na execução, atualizar tarefas, regras técnicas e instruções das ferramentas no que mudar. Commit próprio por onda, com prefixo `ferramentas:`.

## Validação por onda

1. Testes pequenos para cada regra nova; executar `bunx vitest run ferramentas-testes --maxWorkers=2`, incluindo isolamento.
2. Conferir checagem de tipos conforme as regras atuais do projeto; não encerrar com erros.
3. Navegador em 393×687 e 1280×1800: teclado, rolagem, rodapé, recolher/expandir e retorno ao cartão.
4. Reabertura, Back-up antigo/novo, ausência de internet e rede sem resposta; simular falhas de gravação na Onda 2.
5. Comparar números antes/depois com os mesmos cartões. Usabilidade não altera resultados.
6. Concluir e informar limites testados antes de avançar. Publicação do site por decisão do usuário, sem pacote Android.

## Fora do escopo

Decisões automáticas sobre pessoas, mudança das regras atuais, envio novo do roteiro ao app, novas exportações, Conversor S-21 e Play Store. A seleção de ano existente será preservada.
