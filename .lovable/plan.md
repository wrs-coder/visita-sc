# Plano — Segundo aparelho do ancião vira pedido de aprovação

## O que houve

- A regra que está no aplicativo é a primeira que montamos, em 21/12: um usuário do JW Hub que já entrou em um aparelho só entrava no segundo com o código temporário.
- No mesmo dia você pediu a **aprovação do superintendente**. Eu incluí a aprovação, mas não troquei a regra antiga do segundo aparelho.
- Por isso, ao preencher os dados normalmente com o mesmo usuário, o pedido é recusado e a tela pula sozinha para "Código temporário". O superintendente não recebe nada.
- Quem reinstala o aplicativo ou perde o celular antigo cai no mesmo problema.

## Como vai ficar

| O que a pessoa faz no outro aparelho | O que acontece |
|---|---|
| Preenche nome, último nome e usuário | Vai para **Aguardando aprovação** e o pedido aparece para você |
| Toca em **Já tenho acesso em outro aparelho** | Digita o código de 6 dígitos ou lê o QR Code e entra na hora, como hoje |

A tela nunca mais pula sozinha para o código.

### Segundo aparelho sempre pede a sua aprovação
- Vale também para quem está na **Lista de anciãos**. A lista continua liberando na hora o **primeiro** aparelho; do segundo em diante, você decide. Assim, quem souber o nome e o usuário de um ancião não entra sem você ver.
- O aparelho que já estava liberado continua funcionando enquanto o pedido espera.
- Recusar apaga só o pedido novo.

### Limite de 3 aparelhos
- Continua valendo. Se o ancião já usa 3, o pedido chega a você, mas **Aprovar** avisa que é preciso remover um aparelho antes.
- Um pedido ainda não aprovado não conta como aparelho.

## Prévia no celular

Superintendente, em Congregações:
```text
┌──────────────────────────────┐
│ ⏳ AGUARDANDO APROVAÇÃO (1)  │
│ ┌──────────────────────────┐ │
│ │ Carlos Silva             │ │
│ │ JW Hub: carlos.s · agora │ │
│ │ moto g84 · Android       │ │
│ │ 📱 Outro aparelho        │ │
│ │ Já usa: SM-A155F         │ │
│ │ (  Recusar ) ( Aprovar ) │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Ancião, no segundo aparelho:
```text
┌──────────────────────────────┐
│     Aguardando aprovação     │
│              ⏳              │
│ Seu pedido foi enviado ao    │
│ superintendente de circuito. │
│ [     Verificar agora      ] │
└──────────────────────────────┘
```

## O que não muda
- Quem já está liberado continua entrando, sem novo pedido.
- Usuários bloqueados continuam bloqueados.
- O código temporário, o QR Code, o acesso da esposa e as informações guardadas no aparelho.
- A tela de espera continua consultando só no toque em **Verificar agora**.

## Quando passa a valer
- A correção principal fica no servidor. **Depois de publicar o site, ela já vale para o aplicativo instalado**, sem esperar a Play Store.
- A marca "Outro aparelho · Já usa…" aparece no site depois da publicação e, no Android, na próxima versão do aplicativo.

## Como vou conferir
1. Mesmo usuário em outro aparelho: o pedido chega e o primeiro continua funcionando.
2. O mesmo caso com o usuário na Lista de anciãos: também aguarda.
3. Aprovar, recusar e **Aprovar todos**.
4. Quarto aparelho: não é aprovado e o aviso aparece.
5. Código temporário: continua entrando na hora.
6. Primeiro aparelho de quem está na lista: continua entrando na hora.
7. Usuário bloqueado: continua barrado.

Os testes serão em uma congregação de teste, em tela de celular, e os registros criados serão apagados no fim.

## Detalhes técnicos
- `registerGuestAccess` (`guest-access.functions.ts`): remover o retorno `taken`; se houver outro aparelho aprovado do mesmo usuário, gravar com `approved_at` nulo e não aplicar a aprovação automática da lista. Bloqueio e limites por congregação permanecem.
- `saveAccessList`: não aprovar automaticamente pedidos de quem já tem aparelho aprovado.
- `decideCodeAccess`: contar aparelhos aprovados por congregação e usuário e recusar o que passar de `MAX_DEVICES_PER_MEMBER`, inclusive dentro de "Aprovar todos"; devolver quantos ficaram de fora.
- `createGuestPairing` e `redeemGuestPairing`: contar só aparelhos aprovados. Um pedido pendente do mesmo aparelho é aprovado ao usar o código.
- Regras em uma função pura com testes em `guest-access.test.ts`.
- `visitante.identificar.tsx`: retirar o salto automático para `pair`. `CodeAccessList.tsx`: marca de outro aparelho, com os dados já carregados.
- Textos em pt, en e es, Ajuda dos anciãos e do superintendente, novidades conforme a regra 15 e regra correspondente em `src/lib/AGENTS.md`. Sem mudança no banco de dados.
