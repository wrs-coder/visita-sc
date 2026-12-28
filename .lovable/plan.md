# Plano — Resumos do Analisador na Pauta

## O que foi confirmado

- O Analisador já mostra os resumos com cartões duplos, subtítulos e listas que abrem ao tocar no cartão.
- O arquivo `.visitasc` ainda envia vários blocos de lista de nomes abaixo dos cartões, repetindo o que já pode ser aberto pelo toque.
- A Pauta já tem o caminho `cartão → lista de nomes → cartão S-21`. Assim, dá para tirar as listas soltas sem perder o acesso às pessoas.
- Os cálculos, as classificações e os Totais mensais não precisam mudar.

## Como fica na Pauta

### Geral e grupos

```text
┌────────────── Resumo dos grupos ──────────────┐
│ [Geral] [Grupo 1] [Grupo 2] [Pioneiros]       │
├────────────────────────────────────────────────┤
│ ┌──────────────────┐  ┌──────────────────┐     │
│ │ 4  Anciãos      › │  │ 28 Batizados    › │    │
│ │ 3  Servos       › │  │ 5  Não batizados› │    │
│ └──────────────────┘  └──────────────────┘     │
│                                                │
│ ┌──────────────────┐  ┌──────────────────┐     │
│ │ 2  Novos batiz. › │  │ 6  Auxiliares   › │    │
│ │ 1  Novos não bat.› │  │ 12 Pioneiros reg.›│    │
│ └──────────────────┘  └──────────────────┘     │
│                                                │
│ ┌──────────────────┐  ┌──────────────────┐     │
│ │ 2  Irregulares  › │  │ 18 Dirigem       ›│    │
│ │ 1  Inativo      › │  │    estudos        │    │
│ └──────────────────┘  │ Sem estudos: 1     │    │
│                       └──────────────────┘     │
│                                                │
│ Totais mensais                                 │
│ [tabela que já existe hoje]                    │
└────────────────────────────────────────────────┘
```

- Dois cartões irmãos ocupam uma única moldura, cada metade com seu próprio toque.
- Os subtítulos resumem informações já calculadas, como a função dos pioneiros auxiliares e quem está sem estudos.
- Não aparecem mais listas de nomes soltas embaixo dos cartões.
- Ao tocar num cartão com pessoas, abre a lista; ao tocar no nome, abre o S-21 somente para leitura.
- Cartões zerados continuam sem abrir uma lista vazia.

### Pioneiros regulares

```text
┌────────────── Pioneiros regulares ────────────┐
│ ┌──────────────────┐  ┌──────────────────┐    │
│ │ 2 Anciãos – PR   › │  │ 8 Dirigem       ›│    │
│ │ 3 Servos – PR    › │  │   estudos        │    │
│ └──────────────────┘  └──────────────────┘    │
│                                                │
│ ┌──────────────────┐  ┌──────────────────┐    │
│ │ 2 Abaixo da      › │  │ 1 Não completou │    │
│ │   média           │  │   600 h no ano    ›│    │
│ └──────────────────┘  └──────────────────┘    │
│                                                │
│ Não aparecem: Irregulares | Inativos           │
└────────────────────────────────────────────────┘
```

- A retirada de **Irregulares** e **Inativos** vale somente para o resumo de Pioneiros regulares **na Pauta**.
- No Geral e nos grupos da Pauta, esses dois cartões continuam.
- No Analisador, os resumos continuam como estão; nenhum dado ou regra é removido.

## Mudanças

1. **Uma única montagem do resumo no Analisador**
   - Reunir a ordem dos cartões, os pares duplos, os subtítulos e as listas de pessoas num mesmo modelo usado pela tela e pelo arquivo da Pauta.
   - Esse modelo apenas lê os resultados já calculados; não recalcula nem altera classificações.

2. **Arquivo `.visitasc` mais enxuto**
   - As páginas `Geral`, grupos e `Pioneiros` deixam de receber os blocos de lista de nomes do resumo.
   - Os nomes continuam dentro dos cartões, como dados para o toque, e os cartões S-21 continuam no arquivo.
   - Anotações e Totais mensais continuam no mesmo lugar.
   - As seções `Pioneiros regulares · meta 600 h`, `Potenciais designações` e `Inativos` não mudam.

3. **Pauta com a mesma organização visual**
   - Mostrar os cartões duplos e os subtítulos do Analisador.
   - No celular, usar duas colunas; no computador, aproveitar melhor a largura sem esticar os textos.
   - Manter as pílulas, a folha de leitura, o Voltar e a abertura do S-21 que já existem.

4. **Compatibilidade**
   - Arquivos antigos e análises já importadas continuam abrindo; se tiverem listas antigas, elas continuam visíveis naquela cópia.
   - Para ganhar o novo formato, é preciso usar **Enviar para a Pauta** novamente no Analisador e reimportar no Visita SC.
   - Títulos editados, ordem escolhida dos subcards, limite de 300 pessoas e limite de 3 MB continuam valendo.
   - Nenhuma mudança de banco de dados, login, PDF ou cálculo.

## Conferência

- Testes do arquivo: resumo sem listas soltas; nomes e referências S-21 preservados; cartões duplos e subtítulos preservados na importação; Pioneiros regulares sem Irregulares/Inativos; Geral e grupos mantendo esses cartões.
- Testes da Pauta: tocar em cada metade de um cartão duplo abre a lista certa; nome abre o S-21; Voltar retorna uma etapa; arquivo antigo continua funcionando.
- Conferência no computador e no celular simulado: Geral, um grupo e Pioneiros regulares, sem listas duplicadas e sem texto cortado.
- Rodar todos os testes das ferramentas e do Visita SC, além da conferência automática do projeto.
- Atualizar juntas a revisão do Analisador e a lista do modo sem internet, sem criar arquivos novos.

## Detalhes técnicos

- `public/ferramentas/Analisador/app.js`: disponibilizar o modelo do resumo já usado pela tela, sem duplicar regras.
- `public/ferramentas/Analisador/pauta-export.js`: usar esse modelo, retirar os blocos `list` somente do resumo e omitir `irregular`/`inactive` apenas na página de Pioneiros regulares.
- `src/lib/elder-agenda/analysis-import.ts`: aceitar de forma opcional a identificação dos cartões, os subtítulos e os pares duplos; arquivos antigos seguem válidos.
- `src/components/elder-agenda/AnalysisCard.tsx`: desenhar os pares duplos e subtítulos, mantendo `tile.people`, `section.s21` e os blocos antigos.
- A revisão do Analisador e os arquivos de versão/cache sobem juntos; o Visita SC não precisa de nova versão de loja para este ajuste.
