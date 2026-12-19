# Visita SC — conta, aparelhos e circuitos

## O que eu conferi

- Hoje o servidor recusou a renovação da sua conta e você entrou de novo com a senha. A sua conta tem só uma entrada guardada no servidor; as anteriores foram apagadas. Outros usuários mantêm a mesma entrada há meses.
- O botão **Sair** encerra hoje a conta em todos os aparelhos e navegadores. É a causa mais provável do login diário (não consegui confirmar no registro, que só guarda as últimas horas).
- O circuito hoje é apenas um texto no seu perfil. As congregações pertencem direto à sua conta, com limite de 9 ativas.
- Não existe hoje lista de aparelhos, nem exclusão de conta ou de circuito para o superintendente.
- A visita do substituto é a "Visita SCS". O lembrete diário de modelos não a diferencia das outras.

## Pacote 1 — conta e aparelhos

### 1.1 "Sair" encerra só este aparelho
Sair passa a desconectar apenas o aparelho onde foi tocado. Os outros continuam conectados. O aviso extra de "conta recusada" que eu tinha proposto fica fora, como você pediu.

### 1.2 Aparelhos conectados (Configurações → Meu Perfil)

```text
┌──────────────────────────────┐
│ ←  Meu Perfil                │
├──────────────────────────────┤
│ APARELHOS CONECTADOS         │
│ ┌──────────────────────────┐ │
│ │ 📱 Galaxy A54 · Android  │ │
│ │ Este aparelho            │ │
│ ├──────────────────────────┤ │
│ │ 💻 Chrome · Windows      │ │
│ │ Usado ontem, 21:40       │ │
│ │              [Desconectar]│ │
│ ├──────────────────────────┤ │
│ │ 📱 Moto G35 · Android    │ │
│ │ Usado há 12 dias         │ │
│ │              [Desconectar]│ │
│ └──────────────────────────┘ │
│ [ Desconectar todos os outros ]│
└──────────────────────────────┘
```

- Cada aparelho se identifica ao entrar (modelo ou navegador) e mostra a última vez em que foi usado.
- Desconectar encerra a conta só naquele aparelho; os dados já baixados nele ficam protegidos pelo PIN, como hoje.
- A lista precisa de internet; sem sinal mostra a última lista vista.
- Aparelhos que entraram antes desta versão aparecem como "Aparelho sem nome" até abrirem o app atualizado.

### 1.3 Sem lembrete de modelos na Visita SCS
Visitas marcadas como do Substituto do Superintendente deixam de entrar no lembrete diário de "visita sem modelos". As demais continuam iguais.

## Pacote 2 — circuitos e exclusões

### 2.1 Mais de um circuito
- Em Meu Perfil, a parte "Circuito" vira uma lista: adicionar, renomear e escolher o circuito ativo.
- O seu circuito atual vira o primeiro da lista e todas as congregações e visitas de hoje ficam nele, sem você fazer nada.
- Com dois ou mais circuitos, aparece um seletor no topo do app:

```text
┌──────────────────────────────┐
│ ☰  Visita SC   [ BA-12 ▾ ] 🔔│
├──────────────────────────────┤
│  ┌────────────────────────┐  │
│  │ ● BA-12  (ativo)       │  │
│  │ ○ BA-07                │  │
│  │ ＋ Novo circuito        │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

- Congregações, itinerário, visitas, cronograma e Grandes Eventos mostram só o circuito ativo.
- Modelos, pacotes de visita, esboços, anotações e preferências continuam os mesmos para todos os circuitos.
- O limite de 9 congregações ativas passa a valer por circuito.
- Com um circuito só, o seletor não aparece e o app fica como hoje.
- O circuito ativo é lembrado em cada aparelho; anciãos e esposa não percebem mudança.

### 2.2 Itinerário avisa semanas ocupadas em outro circuito

```text
│ 14–20 dez  Central           │
│ 21–27 dez  — livre —         │
│            ⚑ BA-07: Visita   │
│              Jardim América  │
│ 28 dez–3 jan  Pioneiros      │
```

A marca aparece na lista e no calendário do mês, só para consulta; tocar nela oferece trocar para aquele circuito.

### 2.3 Excluir circuito e excluir conta (Meu Perfil, no fim da tela)

```text
│ ZONA DE EXCLUSÃO             │
│ ┌──────────────────────────┐ │
│ │ Excluir circuito BA-07   │ │
│ │ Apaga as congregações e  │ │
│ │ os anciãos deste circuito│ │
│ ├──────────────────────────┤ │
│ │ Excluir minha conta      │ │
│ │ Apaga tudo, de todos os  │ │
│ │ circuitos                │ │
│ └──────────────────────────┘ │
```

- **Excluir circuito:** apaga as congregações daquele circuito, suas visitas e tudo o que pertence a elas, e as contas dos anciãos dessas congregações. Modelos, esboços, anotações pessoais e os outros circuitos ficam. Se for o único circuito, a conta continua, vazia de congregações.
- **Excluir minha conta:** apaga todos os circuitos, congregações, anciãos, visitas, modelos, esboços, anotações, recados, o acesso da esposa e a própria conta, e limpa este aparelho.
- Nos dois casos: a tela mostra quantas congregações e anciãos serão apagados, oferece fazer o Back-up antes, pede a senha e que você digite o nome do circuito (ou EXCLUIR). Não tem como desfazer.
- Só funciona com internet, porque precisa ser confirmado no servidor.

## Fechamento de cada pacote
Testes das regras novas (sair só deste aparelho, lembrete sem Visita SCS, filtro por circuito ativo, limite por circuito, o que cada exclusão apaga e o que preserva), todos os testes do projeto, Ajuda e "O que há de novo". Versão: se a 6.1.6 (58) ainda não foi enviada à Play Store, o Pacote 1 entra nela; o Pacote 2 sai como 6.2.0.

## O que não muda
Analisador e Conversor S-21; leitura sem internet; PIN; modelos e dados já lançados.

## Detalhes técnicos
- `use-auth.tsx`: `signOut({ scope: "local" })`.
- Aparelhos: tabela `account_devices` (user_id, session_id do token, rótulo, plataforma, last_seen_at), só o dono lê e grava; funções de servidor autenticadas para listar e revogar (apagam a sessão no serviço de login pelo session_id e a linha). Rótulo via Capacitor Device no Android e navegador/sistema na web.
- `visit-template-reminder.ts`: `pickVisitsNeedingTemplates` ignora `title === "Visita SCS"`.
- Circuitos: tabela `circuits` (superintendent_id, name, sort_order) só do dono; coluna `circuit_id` anulável em `congregations`, `itinerary_weeks`, `circuit_schedule_events` e `circuit_big_events`, preenchida com o circuito criado a partir de `profiles.circuit` (que continua existindo como nome do circuito ativo, para telas e PDFs atuais). Trigger do limite de 9 passa a contar por `circuit_id`. Circuito ativo em localStorage por usuário; filtros aplicados nas leituras locais e no espelho.
- Exclusões: funções de servidor autenticadas que revalidam a senha, conferem o dono e apagam em ordem (visitas e filhos, papéis e contas dos anciãos, congregações, depois o resto na exclusão de conta), registrando as remoções para a sincronização dos aparelhos.

## Ideia opcional
Mover uma congregação de um circuito para outro, para ajustes de território.
