# Plano — Resumos do Analisador na Pauta, Potenciais e navegação entre S-21

## O que foi confirmado

- O Analisador já mostra os resumos com cartões duplos, subtítulos e listas que abrem ao tocar no cartão.
- O arquivo `.visitasc` ainda envia vários blocos de lista de nomes abaixo dos cartões, repetindo o que já pode ser aberto pelo toque.
- A Pauta já tem o caminho `cartão → lista de nomes → cartão S-21`; falta apenas permitir passar de um S-21 para outro sem voltar à lista.
- `Potenciais designações` já tem as três listas (pioneiros, servos e anciãos), com grupo e motivo de cada pessoa. O Analisador já sabe filtrar essas listas por Geral ou por grupo.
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
│ ┌────────────────────────────────────────┐     │
│ │ 6 Potenciais designações              › │     │
│ │ 3 pioneiros · 1 servo · 2 anciãos       │     │
│ └────────────────────────────────────────┘     │
│                                                │
│ Ao abrir Potenciais:                           │
│ [Pioneiros 3] [Servos 1] [Anciãos 2]           │
│ Filtros · Pioneiros regulares                › │
│ [nomes, motivos e cartões S-21]                │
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
- Entra **um único cartão inteligente `Potenciais designações`** no resumo de Geral e de cada grupo.
- Na capa, ele mostra o total e a quantidade de cada tipo: pioneiros, servos e anciãos. No Geral, conta a congregação inteira; num grupo, conta só aquele grupo.
- Ao abrir, continua exatamente como hoje: três pílulas (`Pioneiros`, `Servos`, `Anciãos`), filtros, motivos e nomes com acesso ao S-21.
- Muda apenas a localização; os recursos internos, os filtros e as regras não mudam.
- No Analisador, o bloco separado sai de sua posição atual e passa a ser aberto por esse cartão do resumo; as três pílulas e o filtro continuam funcionando como hoje.
- Na Pauta, o mesmo cartão aparece no resumo com o conteúdo para leitura; o card separado deixa de ser gerado nas novas exportações, para não duplicar.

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
- No Analisador, Irregulares e Inativos continuam como estão; nenhum dado ou regra é removido.

### Navegação entre cartões S-21

```text
┌────────────── Cartão S-21 ────────────────────┐
│ ‹ Voltar          ‹   2 de 18   ›           × │
│                                                │
│ Maria Silva                                    │
│ Pioneira regular · Grupo 1                     │
│                                                │
│ [Ano de serviço 2026]                          │
│ [meses, estudos, horas e observações]          │
│                                                │
│ ‹ anterior        próximo ›                    │
└────────────────────────────────────────────────┘
```

- `‹` abre a pessoa anterior e `›` abre a próxima, sem sair do S-21.
- A posição mostra, por exemplo, `2 de 18`.
- As setas percorrem somente a lista que foi aberta: Anciãos, Dirigem estudos, Potenciais servos etc.; não misturam listas diferentes.
- Na primeira pessoa, a seta de anterior fica desativada; na última, a de próximo fica desativada.
- `Voltar` retorna à lista de nomes; `×` fecha a janela, como já acontece hoje.
- Também funciona dentro de Potenciais: as setas percorrem a pílula aberta (Pioneiros, Servos ou Anciãos) e as demais listas da análise que trouxerem cartões S-21.

## Mudanças

1. **Uma única montagem do resumo no Analisador**
   - Reunir a ordem dos cartões, os pares duplos, os subtítulos e as listas de pessoas num mesmo modelo usado pela tela e pelo arquivo da Pauta.
   - `Potenciais designações` entra como um único cartão inteligente; o conteúdo interno existente é reutilizado, não recriado.
   - Esse modelo apenas lê os resultados já calculados; não recalcula nem altera classificações.

2. **Arquivo `.visitasc` mais enxuto**
   - As páginas `Geral`, grupos e `Pioneiros` deixam de receber os blocos de lista de nomes do resumo.
   - Os nomes continuam dentro dos cartões, como dados para o toque, e os cartões S-21 continuam no arquivo.
   - Anotações e Totais mensais continuam no mesmo lugar.
   - Potenciais vira um único cartão do resumo, com as três contagens na capa e o conteúdo atual ao abrir, usando os dados e os filtros já existentes.
   - No Analisador, o antigo bloco separado é apenas realocado; pílulas, filtros, decisões e anotações continuam os mesmos.
   - A seção `Pioneiros regulares · meta 600 h` e a página `Inativos` não mudam.

3. **Pauta com a mesma organização visual**
   - Mostrar os cartões duplos e os subtítulos do Analisador.
   - No celular, usar duas colunas; no computador, aproveitar melhor a largura sem esticar os textos.
   - Manter as pílulas, a folha de leitura, o Voltar e a abertura do S-21 que já existem.

4. **Navegação contínua entre pessoas**
   - Guardar, só na tela, a lista e a posição da pessoa aberta; nada disso entra no arquivo ou na Pauta salva.
   - Trocar de pessoa reutiliza o mesmo cartão S-21 somente para leitura, sem nova importação e sem alterar dados.

5. **Compatibilidade**
   - Arquivos antigos e análises já importadas continuam abrindo; se tiverem listas antigas ou o card separado de Potenciais, continuam visíveis naquela cópia.
   - Para ganhar o novo formato, é preciso usar **Enviar para a Pauta** novamente no Analisador e reimportar no Visita SC.
   - Títulos editados, ordem escolhida dos subcards, limite de 300 pessoas e limite de 3 MB continuam valendo.
   - Nenhuma mudança de banco de dados, login, PDF ou cálculo.

## Conferência

- Testes do arquivo: resumo sem listas soltas; nomes e referências S-21 preservados; cartões duplos e subtítulos preservados na importação; Pioneiros regulares sem Irregulares/Inativos; Geral e grupos mantendo esses cartões.
- Testes de Potenciais: um único cartão com as três contagens; Geral mostra todas as pessoas; cada grupo mostra só as suas; pílulas, filtros, motivos e cartões S-21 continuam funcionando; o card separado não é gerado no arquivo novo.
- Testes da Pauta: tocar em cada metade de um cartão duplo abre a lista certa; nome abre o S-21; anterior/próximo respeitam a ordem e os limites; Voltar retorna à lista; arquivo antigo continua funcionando.
- Conferência no computador e no celular simulado: Geral, um grupo e Pioneiros regulares, sem listas duplicadas e sem texto cortado; abrir dois S-21 seguidos pelas setas.
- Rodar todos os testes das ferramentas e do Visita SC, além da conferência automática do projeto.
- Atualizar juntas a revisão do Analisador e a lista do modo sem internet, sem criar arquivos novos.

## Detalhes técnicos

- `public/ferramentas/Analisador/app.js`: disponibilizar o modelo do resumo já usado pela tela, sem duplicar regras; `desigData()` e `desigHtml()` continuam sendo a fonte e o conteúdo dos Potenciais, apenas abertos a partir do novo cartão.
- `public/ferramentas/Analisador/pauta-export.js`: usar esse modelo, retirar os blocos `list` somente do resumo, omitir `irregular`/`inactive` apenas na página de Pioneiros regulares e colocar um único cartão de Potenciais por escopo, com as três contagens e o conteúdo atual.
- `src/lib/elder-agenda/analysis-import.ts`: aceitar de forma opcional a identificação dos cartões, os subtítulos, os pares duplos e o resumo de Potenciais; arquivos antigos seguem válidos, inclusive a antiga seção `desig`.
- `src/components/elder-agenda/AnalysisCard.tsx`: desenhar os pares duplos e subtítulos, abrir Potenciais com as três pílulas e o filtro atuais, manter `tile.people`/`section.s21` e guardar a lista atual para anterior/próximo no S-21.
- A revisão do Analisador e os arquivos de versão/cache sobem juntos; o Visita SC não precisa de nova versão de loja para este ajuste.
