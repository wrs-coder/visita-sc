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
Sim. O arquivo do Analisador leva os cartões S-21 apenas das pessoas que aparecem nestes cards: irregulares, inativos, pioneiros regulares abaixo da média e anciãos/servos sem estudos. São poucas pessoas por congregação, então o arquivo continua pequeno.
Na Pauta isso vira uma nova seção, "Resumo interativo", com as mesmas pílulas dos grupos. Fluxo: tocar na pílula, depois no card (por exemplo "Irregulares 4"), depois no nome, e o S-21 abre.

```text
 Pauta (seção escolhida)          Ao tocar "Grupo 2"
┌──────────────────────────┐   ┌──────────────────────────┐
│ ▾ Resumo interativo      │   │ ‹ Grupo 2            ✕   │
│ (Geral)(Grupo 1)(Grupo 2)│   │ ┌──────────┐┌──────────┐ │
│ (Pioneiros)              │   │ │Irregular.││Inativos  │ │
└──────────────────────────┘   │ │    4   › ││   2    › │ │
                               │ └──────────┘└──────────┘ │
 Ao tocar "Irregulares"        │ ┌──────────┐┌──────────┐ │
┌──────────────────────────┐   │ │PR abaixo ││A/SM sem  │ │
│ ‹ Irregulares (4)        │   │ │ média 1 ›││estudos 1›│ │
│ ┌──────────────────────┐ │   │ └──────────┘└──────────┘ │
│ │ Ana Souza          › │ │   └──────────────────────────┘
│ │ 3 meses sem relatar  │ │
│ ├──────────────────────┤ │    Ao tocar no nome: abre o
│ │ Pedro Lima         › │ │    S-21 oficial (mockup acima)
│ └──────────────────────┘ │
└──────────────────────────┘
```

- O SC escolhe essa seção no diálogo de importação, como as outras, e o tópico da pauta onde ela fica.
- O card "Anciãos/servos sem estudos" respeita a opção do Analisador "ocultar na exportação". Se estiver oculto, ele não vai para o arquivo.
- Os anciãos veem o resumo só depois de "Enviar pauta", em modo leitura, como as outras seções. Convidados não veem.
- Reimportar substitui o resumo anterior, sem duplicar.
- O card pode ser recolhido e expandido, como todos os cards.

## Detalhes técnicos
- Analisador (`public/ferramentas/Analisador/app.js`): `pautaExport()` ganha a seção `people`: `{areas:[{label, cards:[{key,label,people:[{name, note, s21Ref}]}]}], s21:{ref: AnalysisS21}}`. Os S-21 ficam em lista única, sem repetir a mesma pessoa. O formato do S-21 recebe os campos `sex`, `group`, `gaps:[ano]` e os marcadores (ancião, servo, PR, PE, missionário). A versão do cache sobe de v13 para v14. O Analisador continua isolado do app.
- `analysis-import.ts`: novo `SECTION_KEYS` "people", com tipos e sanitização (máx. 60 pessoas por card, 200 S-21, limite de 3 MB mantido). Os campos novos do S-21 são opcionais, então arquivos v1 antigos continuam válidos.
- Novo componente `S21Official.tsx` no formato oficial. `S21Thumbs` (recomendados) passa a usar esse componente.
- `AnalysisCard.tsx`: os blocos do tipo `people` abrem uma navegação em 3 níveis dentro da mesma folha (card → nomes → S-21), com botão voltar.
- `AnalysisImportDialog.tsx`: novo checkbox "Resumo interativo (cartões S-21)". O destino padrão é "Assunto local".
- `agenda-pdf.ts`: a seção imprime "Resumo interativo: ver no app".
- Testes: parse da seção `people`, compatibilidade com arquivo v1 e respeito ao "ocultar A/SM sem estudos". Guardião das ferramentas e bump de cache.
- Android: a novidade só chega com a versão 6.0.3. Aparelhos antigos ignoram o cartão.
