# Pauta da reunião com os anciãos dentro do "Resumo da Semana"

## Respostas às duas perguntas

**(01) A exceção por visita foi aplicada?** Sim. Ela está nas telas da semana da visita (Refeições, Transporte, Reuniões etc.), no botão **"Recursos desta visita"**, logo acima das pílulas. Ali é possível ligar ou desligar um recurso só naquela visita (por exemplo, ligar o Transporte só nesta congregação) e o botão "Seguir a escolha do Meu Perfil" desfaz a exceção. Foi conferida no navegador na entrega anterior.

**(02) Por que a Pauta não aparece no Resumo da Semana?** Porque ela nunca fez parte dessa tela. A aba "Anciãos" do Resumo mostra somente o Programa dos anciãos (Pastoreio, Encorajamento, Recomendações e Assuntos locais). A Pauta hoje aparece em dois lugares: no cartão "Pauta – reunião com os anciãos" do Início e na tela própria da Pauta. Não é um defeito da mudança dos recursos; é algo que falta no Resumo.

## O que proponho

Colocar a Pauta no topo da aba "Anciãos" do Resumo da Semana, usando o mesmo cartão resumido do Início (recolhe e expande, links funcionando e o atalho "Abrir" para a tela completa).

```text
┌─────────────────────────────────────┐
│ ‹  Resumo da Semana                 │
│ Hoje  Cron  Campo  Ref  Trans  ●Anc │
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │ ▤ Pauta – reunião com os        │ │
│ │   anciãos              Abrir ›  │ │
│ │ sex, 18 dez · 19:00 · Salão     │ │
│ │ 1. Abertura                     │ │
│ │ 2. Recomendações (2)            │ │
│ │ 3. Assuntos locais (1)          │ │
│ │                              ⌃  │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ Pastoreio                       │ │
│ │ Encorajamento                   │ │
│ │ Recomendações                   │ │
│ │ Assuntos locais                 │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

Regras:
- Aparece só para o superintendente. A esposa e o relatório compartilhado continuam sem a Pauta, como hoje.
- Respeita "Recursos da semana da visita": Pauta desligada (na conta ou só naquela visita) não aparece; Programa dos anciãos desligado e Pauta ligada mostra só a Pauta.
- Os cartões "só meus" da Pauta continuam fora do resumo, igual ao cartão do Início.
- Sem internet mostra a cópia guardada no aparelho, com o aviso que já existe.
- Nada muda na Pauta em si, no Início nem no acesso dos anciãos.

## Detalhes técnicos

- `src/components/visit-summary/VisitSummaryView.tsx`: na `TabsContent value="pastoreios"`, renderizar `ElderAgendaDashboardCard` (lazy + Suspense, como no dashboard) quando `access.isSuper && access.on("agenda") && snap.visit?.id`; manter `ElderProgramReadOnly` só quando `access.on("elderProgram")`.
- Reutiliza `useElderAgenda` (mesma leitura local-first), sem função de servidor nova e sem mudança no banco.
- Conferência: abrir /resumo-semana em 393×687 como superintendente, ver a Pauta na aba Anciãos, desligar "Pauta" em Recursos e ver que some; typecheck e testes existentes.
- Entra na versão 6.1.5 (57), ainda não publicada; sem subir versão.
