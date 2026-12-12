# Resumo da Semana: Pauta como aba própria e Cronograma como calendário

## Respostas

**(01) A exceção por visita foi aplicada?** Sim. Está nas telas da semana da visita, no botão **"Recursos desta visita"**, acima das pílulas: liga ou desliga um recurso só naquela visita (por exemplo, ligar o Transporte só nesta congregação) e "Seguir a escolha do Meu Perfil" desfaz.

**(02) Por que a Pauta não aparecia no Resumo?** Porque ela nunca fez parte dessa tela; a aba "Anciãos" mostra só o Programa dos anciãos. Não foi causado pela mudança dos recursos.

**O que acho da sua ideia:** é boa e combina com o objetivo do Resumo, que é ver a semana como os anciãos veem. O Cronograma é consulta rápida, então funciona bem como um ícone; a Pauta é conteúdo que se lê com calma, então merece a aba.

## Como fica

```text
┌─────────────────────────────────────┐
│ ‹  Resumo da Semana                 │
│ ┌─────────────────────────────────┐ │
│ │ Visita                  📅  ⋯   │ │
│ │ 15/12 — 20/12                   │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ Hoje ●Pauta Est Campo Ref Trans │ │
│ │ Reuniões  Anciãos  Perguntas    │ │
│ └─────────────────────────────────┘ │
│  👁 Você está vendo como os anciãos │
│                    [ Editar pauta ›]│
│ ┌─────────────────────────────────┐ │
│ │ Pauta – reunião com os anciãos  │ │
│ │ sex, 18 dez · 19:00 · Salão     │ │
│ │ 1. Abertura                  ⌄  │ │
│ │ 2. Recomendações             ⌄  │ │
│ │ 3. Assuntos locais           ⌄  │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘

Toque em 📅:
┌─────────────────────────────────────┐
│ Cronograma da visita             ✕  │
│ ter 15/12  19:00  Reunião de meio…  │
│ qua 16/12  09:00  Campo             │
│ sex 18/12  19:00  Anciãos e servos  │
│ ...                                 │
└─────────────────────────────────────┘
```

### Aba "Pauta" (no lugar do Cronograma)
- Mostra a Pauta **exatamente como os anciãos recebem**: a versão já enviada a eles, sem os cartões "só meus" e com os mesmos tópicos, links e anexos.
- É só visualização: nada é gravado por ali, para o superintendente não escrever como se fosse um ancião. O botão "Editar pauta" leva à tela completa da Pauta.
- Se a Pauta ainda não foi enviada aos anciãos, aparece o aviso "Os anciãos ainda não receberam a pauta", com o atalho para a tela da Pauta.
- Aparece só para o superintendente (a esposa continua sem a aba) e respeita "Recursos da semana da visita": Pauta desligada, a aba some.
- Sem internet, mostra a última cópia guardada no aparelho, com o aviso de sempre.

### Cronograma vira o ícone 📅
- A aba "Cronograma" sai. No cartão do topo, ao lado dos três pontinhos, entra o ícone de calendário.
- Tocar abre o mesmo cronograma de antes (mesma lista, mesmos dados) numa folha que sobe por baixo, com ✕ para fechar.
- Nada do cronograma é apagado ou alterado; o "Hoje" continua mostrando os eventos do dia.

### O que não muda
- O acesso dos anciãos e da comissão de serviço (já têm a aba Pauta).
- A tela da Pauta, o cartão da Pauta no Início e o compartilhamento/PDF do Resumo.
- A aba "Anciãos" continua com o Programa dos anciãos.

## Detalhes técnicos

- `src/components/visit-summary/VisitSummaryView.tsx`: remover `TabsTrigger/TabsContent value="cron"`; mover a lista do cronograma para um componente interno aberto por um botão `CalendarDays` (Sheet `side="bottom"`) ao lado do `DropdownMenu`; novo `TabsTrigger value="pauta"` logo após "hoje", visível com `access.isSuper && access.on("agenda") && !snap.wifeMode`.
- Nova leitura "prévia como ancião": função de servidor em `elder-agenda.functions.ts` (auth do dono da visita) que reutiliza em `agenda.server.ts` o mesmo montador usado por `guestGetElderAgenda` (payload publicado, papel `elder`, cartões privados fora), para não haver duas regras.
- Novo `ScElderAgendaPreview.tsx`: usa `ElderAgendaView` com papel de ancião e um `save` que não grava (somente leitura; campos editáveis desativados por uma prop `readOnly`), cópia local em `agenda-cache` com escopo próprio (`preview.<visitId>`), anexos pela rota do superintendente.
- Textos novos em pt/en/es; Ajuda (`help-content.ts`) atualizada onde cita a aba Cronograma do Resumo; `help-content.test.ts` continua valendo.
- Teste: a prévia devolve o mesmo conteúdo do acesso por código para a mesma visita e nunca inclui cartão privado.
- Conferência no navegador em 393×687: aba Pauta, aviso de pauta não enviada, ícone 📅 abrindo o cronograma, Pauta desligada some.
- Sem mudança no banco. Entra na 6.1.5 (57), ainda não publicada.

## Ideia opcional
- Usar o mesmo ícone 📅 no acesso dos anciãos, para as duas telas ficarem iguais (hoje lá o Cronograma é aba).
