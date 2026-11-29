# Levar a análise do Analisador para a Pauta do Visita SC

## Como vai funcionar (visão geral)

1. No **Analisador**, um novo botão **"Enviar para a Pauta (Visita SC)"** gera um arquivo `.visitasc`, com a análise dos grupos já organizada (os mesmos dados do PDF dos grupos) e os irmãos marcados como recomendados.
2. No **Visita SC**, na Pauta (modo Preparar, só para o SC), um botão **"Importar do Analisador"** lê esse arquivo.
3. A análise vira um **cartão visual com pílulas** (Geral, Grupo 1, Grupo 2, … e Pioneiros). Tocar numa pílula abre a informação numa folha, do mesmo jeito que hoje se abre um anexo.
4. Os anciãos também veem as pílulas, mas só depois que você toca em "Enviar pauta para os anciãos", e não podem editar nada.
5. Os irmãos marcados no Analisador entram na aba **"Recomendações"** da pauta com nome, finalidade (ancião ou servo), familiares e grupo já preenchidos. O cartão S-21 de cada um aparece em miniatura e abre ao tocar.

O arquivo é a ponte entre os dois: o Analisador continua separado do app (regra do instructions-ferramentas.md) e não envia nada pela internet.

## Prévia — Analisador

```text
┌─────────────────────────────┐
│ Cartão S-21 · João Silva    │
│ ...                         │
│ ┌─────────────────────────┐ │
│ │ ☆ Recomendar            │ │
│ │  ( Ancião ) ( Servo )   │ │
│ │  Familiares:            │ │
│ │  [✓] Maria Silva        │ │
│ │  [ ] + escolher cartão  │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘

Resumo › Exportar
┌─────────────────────────────┐
│  PDF dos grupos             │
│  PDF geral                  │
│  ▶ Enviar para a Pauta      │
│    (arquivo .visitasc)      │
│    2 recomendados incluídos │
└─────────────────────────────┘
```

## Prévia — Pauta do Visita SC

```text
┌─────────────────────────────┐
│ ‹  Pauta · Nova Jacareí     │
│ (Leitura)(Preparar)(Montar) │
├─────────────────────────────┤
│ 📊 Análise da congregação  ⌃│
│ Analisador · 29/11/2026     │
│ ┌───────┬───────┬───────┐   │
│ │ Geral │Grupo 1│Grupo 2│ › │  ← pílulas roláveis
│ └───────┴───────┴───────┘   │
│ (Pioneiros) (Inativos)      │
└─────────────────────────────┘
        toque em "Grupo 1"
┌─────────────────────────────┐
│ ✕   Grupo 1          1/7  › │  ← folha igual ao anexo
├─────────────────────────────┤
│ ┌──────┐┌──────┐┌──────┐    │
│ │  18  ││  3   ││  1   │    │
│ │public││ irreg││inativ│    │
│ └──────┘└──────┘└──────┘    │
│ Totais mensais              │
│ set ▇▇▇▇▇ out ▇▇▇▇ nov ▇▇▇  │
│ ⚠ Irregulares            ›  │
│   Ana Souza · 2 meses       │
│ ✦ Pioneiros regulares       │
│   Carlos · 540/600 h        │
│ Observações do grupo        │
└─────────────────────────────┘

Aba Recomendações
┌─────────────────────────────┐
│ Recomendações            ⌃  │
│ ┌─────────────────────────┐ │
│ │ João Silva — Ancião     │ │
│ │ Família: Maria Silva    │ │
│ │ Grupo: 2                │ │
│ │ [S-21 João] [S-21 Maria]│ │ ← miniaturas, tocam e abrem
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

Todos os cartões novos têm a opção de recolher e expandir.

## Escolher o que importar e onde colocar

O arquivo leva tudo o que o Analisador tem: Resumo dos grupos, Totais mensais, Pioneiros regulares, Potenciais designações, Conferência dos totais, Assistência às reuniões (S-88) e Recomendados. Ao importar, o SC escolhe o que entra e em qual tópico da pauta.

```text
┌─────────────────────────────┐
│ ✕  Importar do Analisador   │
│ Nova Jacareí · 2025/2026    │
├─────────────────────────────┤
│ O QUE IMPORTAR      Tópico ›│
│ [✓] Resumo dos grupos       │
│      → Assunto local      › │
│ [✓] Potenciais designações  │
│      → Recomendações      › │
│ [✓] Conferência dos totais  │
│      → Assunto local      › │
│ [✓] Assistência (S-88)      │
│      → Encorajamentos     › │
│ [ ] Pioneiros regulares     │
│ [✓] Recomendados (2)        │
│      → Recomendações        │
├─────────────────────────────┤
│        [ Continuar ]        │
└─────────────────────────────┘
```

Cada item marcado vira um cartão com pílulas dentro do tópico escolhido. A lista de tópicos é a da própria pauta, e cada cartão abre e fecha.

## Vincular os recomendados aos nomes da pauta

```text
┌─────────────────────────────┐
│ ‹  Vincular cartões S-21    │
├─────────────────────────────┤
│ S-21 João Silva (+ Maria)   │
│  Na pauta: [João P. Silva ▾]│  ← sugestão automática
│ S-21 Pedro Lima             │
│  Na pauta: [— Criar novo ▾] │
├─────────────────────────────┤
│        [ Importar ]         │
└─────────────────────────────┘
```

O app sugere o nome da pauta mais parecido, sem considerar acentos nem a ordem dos nomes. O SC pode trocar a sugestão, escolher "Criar novo" ou "Não vincular". Quando há vínculo, o app só acrescenta os S-21 ao recomendado que já existe e não altera o que já foi escrito.

## O que não muda

- O Analisador continua funcionando como hoje (PDFs, cartões, filtros, cache offline).
- A Pauta, os anexos, as respostas dos anciãos e o "Enviar pauta" seguem iguais.
- Recomendações lançadas à mão no Programa dos anciãos continuam iguais. Se a pessoa já existir pelo nome, o app pergunta antes de duplicar.

## Detalhes técnicos

- **Arquivo**: JSON `{ app:"visitasc-analise", version:1, congregation, period, groups:[{id,name,tiles,monthly,irregular,inactive,pr,notes}], recs:[{name,purpose:"elder"|"servant",family:[..],fieldGroup,s21:[{name,years:[{year,months}]}]}] }`, gerado em `public/ferramentas/Analisador/app.js` a partir dos mesmos dados de `buildAreaPdf`. Não importa nenhum código de `src/`; as regras de isolamento e os testes guardiões continuam valendo. O cache sobe v12 → v13.
- **Marcação de recomendado**: `state.recs` salvo no estado local e no backup `snapshot()`. Familiares são outros cartões escolhidos à mão, porque o S-21 não traz o vínculo de família.
- **Visita SC**: novo leitor validado no aparelho, `src/lib/elder-agenda/analysis-import.ts` (limites de tamanho, esquema estrito e texto sem HTML), com testes.
- **Cartão da análise**: novo tipo de cartão `analysis` no payload da pauta (`agenda.ts` normalize, sem mudar os outros tipos). Pílulas em `AnalysisCard.tsx`; a folha reutiliza o visual de `AttachmentViewer`. Visibilidade: o SC e também os anciãos. Os anciãos veem as pílulas só depois de "Enviar pauta para os anciãos" (published_payload), como os outros cartões. Elas são só leitura e não aparecem para convidados.
- **Seções**: o arquivo traz `sections:{summary,monthly,pr,desig,totalsCheck,s88}`. O diálogo de importação guarda o destino `{section, blockId}`, e cada seção vira um cartão `analysis` com `section` no bloco escolhido.
- **Vínculo**: casamento por nome sem acentos, por tokens, contra `auto.recommendations`. O vínculo grava os S-21 em `recInfo[recId].s21` e só cria uma linha nova quando o SC escolhe "Criar novo".
- **Recomendações**: insere linhas em `elder_recommendations` (purpose, full_name, family_members, field_group, info), o mesmo caminho do Programa dos anciãos. Os S-21 ficam guardados como dados no `recInfo` do cartão `recs` e são desenhados como miniaturas; nada de PDF é enviado.
- **Play Store**: a mudança é no app, então precisa de uma nova versão (6.0.3, versionCode 52) para Android. O site e o iPad recebem ao publicar.
- Regras novas no AGENTS.md e na Ajuda (/ajuda), com as chaves no pt.json.
