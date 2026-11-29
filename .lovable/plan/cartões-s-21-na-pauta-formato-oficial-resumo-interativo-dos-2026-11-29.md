# Cartões S-21 na Pauta: formato oficial + resumo interativo dos grupos

## Resposta (01): o S-21 na Pauta fica igual ao do Analisador?
Hoje não. Na Pauta ele aparece numa versão simplificada: nome, nascimento, batismo e uma tabela por ano.
No Analisador ele segue o formato oficial: cabeçalho com caixinhas (Masc./Fem., Ancião, Servo, P. regular, P. especial, Missionário), as mesmas colunas e o aviso "Cartão AAAA/AAAA não importado" quando falta um ano.
O plano deixa os dois iguais, no formato oficial.

```text
┌──────────────────────────────┐
│        ─── (puxador)         │
│  REGISTRO DE PUBLICADOR S-21 │
│ Nome: João da Silva          │
│ Nasc.: 12/03/1970 ☑Masc ☐Fem │
│ Batismo: 05/08/1988          │
│ ☑Ancião ☐Servo ☐P.reg ☐P.esp │
│ ☐Missionário                 │
│ Grupo 2 · Ancião             │
│ ▾ Ano de serviço 2026        │
│ ┌────┬────┬───┬────┬───┬───┐ │
│ │Mês │Part│Est│P.A.│H. │Obs│ │
│ │Set │ ☑  │ 1 │ ☐  │   │   │ │
│ │... │    │   │    │   │   │ │
│ │Total              │   │   │ │
│ └───────────────────────────┘ │
│ ▸ Ano de serviço 2025        │
│ ┆ Cartão 2024/2025 não import.│
└──────────────────────────────┘
```

## Resposta (02): é possível e viável?
Sim, e sem criar uma seção nova. A folha "Resumo dos grupos", que já vai para a pauta, passa a ser interativa. Nada muda nas pílulas nem no visual.
Os cards de irregulares, inativos, pioneiros regulares abaixo da média e anciãos/servos sem estudos ganham uma setinha ›. Tocando no card aparecem as pessoas, e tocando na pessoa abre o S-21.
O arquivo leva só os S-21 dessas pessoas, então continua pequeno.

```text
 Pauta: "Resumo dos grupos"       Ao tocar "Grupo 2"
┌──────────────────────────┐   ┌──────────────────────────┐
│ ▾ Resumo dos grupos      │   │ ‹ Grupo 2            ✕   │
│ (Geral)(Grupo 1)(Grupo 2)│   │ ┌──────────┐┌──────────┐ │
│ (Pioneiros)              │   │ │Publicad. ││Irregular.│ │
└──────────────────────────┘   │ │   18     ││    4   › │ │
                               │ └──────────┘└──────────┘ │
 Ao tocar "Irregulares"        │ ┌──────────┐┌──────────┐ │
┌──────────────────────────┐   │ │Inativos  ││A/SM sem  │ │
│ ‹ Irregulares (4)        │   │ │   2    › ││estudos 1›│ │
│ ┌──────────────────────┐ │   │ └──────────┘└──────────┘ │
│ │ Ana Souza          › │ │   │ (anotações como hoje)    │
│ ├──────────────────────┤ │   └──────────────────────────┘
│ │ Pedro Lima         › │ │
│ └──────────────────────┘ │    Ao tocar no nome: abre o
└──────────────────────────┘    S-21 oficial (mockup acima)
```

- Os cards sem lista, como totais e número de publicadores, continuam só informativos.
- "Anciãos/servos sem estudos" respeita a opção "ocultar na exportação" do Analisador.
- Os anciãos veem a folha só depois de "Enviar pauta", em modo leitura. Convidados não veem.
- Uma pauta que já tem o resumo importado continua funcionando como hoje. Para ficar interativa, basta reimportar, e o resumo novo substitui o antigo sem duplicar.

## Detalhes técnicos
- Analisador (`app.js`): na seção `summary` de `pautaExport()`, cada tile ganha `key` e `people:[{name, note, ref}]`. A seção também leva `s21:{ref: AnalysisS21}` em lista única, só com as pessoas desses tiles. O formato do S-21 recebe `sex`, `group`, `gaps` e os marcadores oficiais. A versão do cache sobe de v13 para v14, e o Analisador continua isolado do app.
- `analysis-import.ts`: o bloco de tiles passa a aceitar `people` e `ref`, e a seção aceita `s21` (máx. 60 pessoas por tile e 200 S-21, limite de 3 MB mantido). Tudo é opcional, então arquivos antigos continuam válidos.
- Novo componente `S21Official.tsx`, no formato oficial. `S21Thumbs` passa a usar esse componente.
- `AnalysisCard.tsx`: um tile com `people` vira botão e abre a navegação card → nomes → S-21 dentro da mesma folha, com botão voltar.
- Não muda o diálogo de importação, o PDF da pauta nem o número de seções.
- Testes: parse dos tiles com pessoas, compatibilidade com arquivo antigo e respeito ao "ocultar". Guardião das ferramentas.
- Android: a novidade só chega com a versão 6.0.3.
