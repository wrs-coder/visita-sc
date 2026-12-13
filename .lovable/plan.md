# Evolução do Analisador em dois pacotes

## Objetivo

Melhorar confiança nos dados, conferência e preparação da visita, sem decisões automáticas sobre pessoas. Entrega em dois pacotes para economizar créditos, com boa visualização no celular e no site.

- **Pacote 1 — Essencial (concluído):** Onda 1 (pendências, busca geral, conferência por pessoa) + Onda 2 (proteção e recuperação do trabalho).
- **Pacote 2 — Restante (concluído):** Onda 3 (importação com conferência das alterações) + Onda 4 (cobertura e meses sem informação) + Onda 5 (roteiro da visita) + Onda 6 (Progresso mais claro).

### Regras permanentes
- Seguir `instructions.md` e `instructions-ferramentas.md`; preservar o funcionamento atual.
- Tudo no aparelho, sem novos envios, login ou nuvem. Preservar a Ponte Rápida por ação explícita.
- Isolamento do Visita SC, Conversor S-21 e APK/AAB; não mudar versão, notas ou Ajuda do app.
- Preservar cartões, anotações, grupos, confirmações, exportações e Back-ups antigos.
- Não mudar cálculos ou regras de classificação. Busca e revisão não recalculam relatórios.
- Funcionar sem internet e com sinal fraco após baixar os arquivos necessários; primeira abertura sem cópia exige internet.
- Prévias ASCII abaixo para aprovação, referência iOS/One UI, blocos recolhíveis e ações livres das barras do celular.

## Base

Já há avisos, totais, encerramento por grupo, anotações, atualização de cartões, vínculos entre anos e Progresso. A gravação local consultada não mostra aviso final quando ambos os meios falham. A abertura tenta a rede antes da cópia; será protegida contra espera prolongada.

## Pacote 1 · Onda 1 — Central de pendências e busca geral (feito)

**Resultado:** encontrar rapidamente uma pessoa ou algo que merece conferência, sem percorrer todos os grupos.

### Etapas
1. Reunir avisos dos cartões e diferenças dos totais na Central. Separar qualidade dos dados de acompanhamento: inatividade não é erro de arquivo.
2. Mostrar motivo e origem; abrir o cartão ou a conferência dos totais e permitir voltar ao contexto anterior.
3. Buscar nomes em toda a congregação, incluindo pioneiros e inativos, sem distinguir acentos/maiúsculas. Mostrar grupo e anos sem duplicar a pessoa.
4. Filtrar Todos, Com alertas e Ainda não conferidos. Guardar a conferência por pessoa, independente do encerramento por grupo; reabri-la quando dados relevantes mudarem.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Analisador              🛠 ⌃ │
│ [Geral] [Grupo 1] [PR] →      │
│ [Buscar publicador…        ] │
│ [Todos] [Com alertas] →       │
│ Pendências · 5             ⌄ │
│ Dados: Ana · data          › │
│ Totais: outubro            › │
│ Acompanhamento: João       › │
│ Resumo existente           ⌃ │
│ Nova  Progresso  Pauta  PDF   │
└──────────────────────────────┘
```

Busca e central no conteúdo, sem aumentar o topo fixo. Nomes e números de todos os desenhos são exemplos.

## Pacote 1 · Onda 2 — Proteção e recuperação do trabalho (feito)

**Resultado:** saber quando o trabalho foi guardado e ter uma saída segura quando o aparelho não conseguir gravar.

### Etapas
1. Mostrar “Guardando…” e só confirmar “Guardado neste aparelho” após a gravação.
2. Se ambos os meios de gravação falharem, manter o conteúdo aberto e oferecer Back-up; nunca anunciar sucesso falso.
3. Guardar apenas a última cópia de recuperação antes de substituições e importações importantes. Restaurar com confirmação e identificação da análise; proteger o estado atual antes de restaurar.
4. Oferecer lembrete discreto e dispensável de Back-up. Explicar que limpar o navegador também pode apagar a recuperação local; “Limpar tudo” deve removê-la explicitamente.
5. Usar a cópia disponível na abertura sem esperar indefinidamente pela rede; preservar atualização dos arquivos, apenas no Analisador.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Back-up                    ✕ │
│ ✓ Guardado neste aparelho    │
│ [Salvar análise (.json)    ] │
│ [Abrir análise            ] │
│ Recuperação local          ⌄ │
│ Congregação · período · data │
│ [Ver e restaurar          ] │
│ Limpar o navegador pode      │
│ apagar também esta cópia.    │
└──────────────────────────────┘
```

## Pacote 2 · Onda 3 — Importação com conferência das alterações

**Dependência:** Onda 2 concluída; reutiliza as marcações da Onda 1.

**Resultado:** saber o que entrará e o que será substituído antes de confirmar.

### Etapas
1. Ler em área temporária PDFs avulsos, pastas, JSON e XML, sem alterar a análise antes de confirmar nem mudar os leitores existentes.
2. Separar Novos, Atualizados, Sem mudanças e Não reconhecidos; assistência e totais ficam à parte, não como pessoas.
3. Mostrar diferenças de identificação e meses; permitir usar o importado ou manter o cartão atual. Preservar IDs, grupos, anotações e decisões conforme as regras atuais.
4. Explicar o motivo real de cada falha e manter rejeitados visíveis no resultado e na central. Permitir importar os reconhecidos.
5. Preservar seleção do ano, grupos por pasta e conferência de vínculos entre anos. Não unir nomes automaticamente.
6. Cancelar sem alterações; confirmar depois da proteção da Onda 2. Repetir importação não duplica cartões; alteração relevante reabre revisão da pessoa.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Conferir importação        ✕ │
│ [Novos 3] [Atualizados 2] →   │
│ Iguais: 8 · Não lidos: 1      │
│ Ana · ano                  ⌃ │
│ Estudos: outubro · 1 → 2     │
│ [● Usar importado]           │
│ [○ Manter atual]             │
│ Assistência e totais        ⌄ │
│ Não reconhecidos            ⌄ │
│ [Cancelar] [Confirmar]       │
└──────────────────────────────┘
```

Lista com rolagem; ações visíveis com espaço seguro no rodapé.

## Pacote 2 · Onda 4 — Cobertura e meses sem informação

**Resultado:** entender os limites dos dados antes de interpretar os números.

### Etapas
1. Mostrar cobertura no período, separando cartões, assistência e totais. Um mês com dados gerais não prova relatório de todas as pessoas.
2. Distinguir relatório presente, zero explícito e ausência apenas quando o arquivo permitir. Caso contrário, mostrar “Não é possível confirmar pelo arquivo”.
3. Acrescentar avisos na central e nos resumos afetados; não converter vazio em zero nem mudar classificações.
4. Preservar informação reconhecida nos Back-ups novos, sem inventar detalhes para antigos.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Cobertura do período       ⌃ │
│ Cartões · 5 de 6 meses       │
│ [Jun ✓] [Jul ✓] [Ago ?] →    │
│ Agosto: conferir informação  │
│ [Ver detalhes             ] │
└──────────────────────────────┘
```

## Pacote 2 · Onda 5 — Roteiro de revisão para a visita

**Dependências:** pendências, marcações e cobertura já disponíveis.

**Resultado:** organizar um roteiro escolhido pelo superintendente.

### Etapas
1. Adicionar pendência ou pessoa ao roteiro somente por escolha do superintendente.
2. Usar “A conferir”, “Conferido” e “Conversar na visita”, com observação opcional.
3. Ligar ao cartão e às anotações, sem sobrescrever ou duplicar texto; guardar o roteiro no Back-up.
4. Marcação não muda relatórios ou designações. Remover item não remove cartão, alerta ou anotação. Não criar envio novo para a Pauta nesta onda.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Roteiro da visita          ⌃ │
│ [A conferir] [Conferidos] →   │
│ Ana · Grupo 1              › │
│ [Conversar na visita     ▾] │
│ Observação: …                │
│ [Abrir cartão             ] │
└──────────────────────────────┘
```

## Pacote 2 · Onda 6 — Progresso mais claro

**Dependência:** Onda 4 para detalhar a cobertura.

**Resultado:** interpretar a comparação sem confundir arquivos incompletos com atividade.

### Etapas
1. Mostrar diferença absoluta junto ao percentual, mantendo base zero sem percentual.
2. Mostrar cobertura e quantidade de pessoas por período quando disponíveis; Back-ups antigos sem detalhes mostram “Não disponível”.
3. Destacar duração/cobertura diferentes, sem impedir a comparação. Reforçar Atual, Sugerida e Back-up; números agregados não identificam quem entrou ou saiu.
4. Preservar limites, prioridade dos Back-ups, cores e cálculos atuais. Detalhes novos ficam no Analisador/Back-up; envio atual para a Pauta permanece compatível, sem alterar o app.

### Prévia de celular

```text
┌──────────────────────────────┐
│ Progresso                  ✕ │
│ Visitas comparadas         ⌄ │
│ Publicadores               ⌃ │
│ 80 → 84 · +4 · +5%           │
│ Cobertura                  ⌄ │
│ Anterior: 6/6 · Atual: 5/6    │
│ Atenção: cobertura diferente │
│ Gráficos e tabela atuais    ⌄ │
└──────────────────────────────┘
```

## Detalhes técnicos

- `public/ferramentas/Analisador/app.js`: integração, navegação, importação temporária, gravação e recuperação.
- `public/ferramentas/Analisador/analyzer.js`: funções puras de busca, pendências, diferenças e cobertura, sem reescrever cálculos.
- `public/ferramentas/Analisador/index.html` e `style.css`: controles e estilos próprios.
- `public/ferramentas/Analisador/sw.js`: abertura com rede lenta e atualização; consultar orientação de PWA na execução.
- `ferramentas-testes/`: regras novas, regressões e isolamento.
- Campos novos opcionais; confirmar vínculos estáveis por pessoa/cartão antes da Onda 1. Erros guardam só descrição do último lote, não arquivos brutos.
- Atualizar tarefas e regras das ferramentas na execução. Commit próprio por onda, prefixo `ferramentas:`.

## Validação por onda

1. Testes pequenos para cada regra nova; executar `bunx vitest run ferramentas-testes --maxWorkers=2`, incluindo isolamento.
2. Conferir checagem de tipos conforme as regras atuais do projeto; não encerrar com erros.
3. Navegador em 393×687 e 1280×1800: teclado, rolagem, rodapé, recolher/expandir e retorno ao cartão.
4. Reabertura, Back-up antigo/novo, ausência de internet e rede sem resposta; simular falhas de gravação na Onda 2.
5. Comparar números antes/depois com os mesmos cartões. Usabilidade não altera resultados.
6. Concluir e informar limites testados antes de avançar. Publicação do site por decisão do usuário, sem pacote Android.

## Fora do escopo

Novas exportações, envio do roteiro ao app e Play Store. Preservar a seleção de ano existente.
