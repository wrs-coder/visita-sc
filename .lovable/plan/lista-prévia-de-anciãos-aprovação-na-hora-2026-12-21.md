# Lista prévia de anciãos (aprovação na hora)

## Resposta curta

Sim, é possível e realista. Não quebra o que existe: quem já entrou continua entrando, e congregação sem lista continua exatamente como hoje (pedido aguarda a sua aprovação). O banco não fica sobrecarregado: o arquivo anexado tem 119 anciãos em 16 congregações, ou seja, 119 linhas pequenas de texto para o circuito inteiro.

Li o arquivo anexado: o usuário está sempre na última coluna, antes de "@jwpub.org", e os nomes vêm em três colunas (primeiro nome, nomes do meio, último sobrenome). Um cuidado que o arquivo exige: algumas linhas trazem e-mails particulares dentro do endereço, então o app lerá o usuário somente da coluna de e-mail do JW Hub.

## Como vai funcionar

1. Em Congregações > Acessos por código surge "Lista de anciãos", com "Importar arquivo" e "Adicionar à mão".
2. O arquivo é lido só no aparelho. Você revê antes de salvar: cada congregação do arquivo é ligada à congregação do app pelo nome ou número; a que não for reconhecida você escolhe na hora ou ignora.
3. Do arquivo o app guarda apenas nome completo e usuário. Endereço, telefone e e-mail particular são descartados e nunca saem do aparelho.
4. Quando o ancião se identifica:
   - usuário na lista e nomes conferem: entra aprovado na hora, sem depender de você estar com internet;
   - fora da lista ou com algo diferente: fica em "Aguardando aprovação", como hoje.
5. Nomes: o ancião pode digitar qualquer um dos nomes dele. "Primeiro nome" e "Último nome" precisam ser palavras do nome completo cadastrado, sem diferenciar acentos nem maiúsculas.
6. Pedido diferente do cadastro: se o nome bate com alguém da lista mas o usuário não (ou o contrário), o pedido aparece com a sugestão "Parece ser …" e o botão "Vincular". Ao vincular, o pedido passa a ser daquela pessoa da lista, fica aprovado e não nasce um duplicado. Você escolhe qual usuário fica valendo: o da lista (padrão) ou o digitado.
7. Ao salvar a lista, pedidos que já estavam aguardando e conferem com ela são aprovados juntos.
8. Interruptor por congregação "Exigir minha aprovação mesmo para quem está na lista". Você escolhe em cada congregação; começa desligado. Ligado: ninguém entra na hora, todos aguardam você, e a lista serve só para conferir (o pedido aparece marcado "Na lista" ou com "Parece ser…") e para o "Vincular". Ligar ou desligar não desconecta quem já entrou, e com ele ligado o item 7 não aprova ninguém sozinho.

## Mockups

Congregações > Acessos por código:

```text
┌──────────────────────────────────┐
│ ‹  Cabiri            Acessos     │
├──────────────────────────────────┤
│ LISTA DE ANCIÃOS            8    │
│ Quem está na lista entra         │
│ aprovado na hora.                │
│ Exigir minha aprovação           │
│ mesmo para a lista        ( ○ )  │
│ [ Importar arquivo ] [ + À mão ] │
│ ────────────────────────────────  │
│ João Pedro Silva                 │
│ jpsilva · já entrou          ⋯   │
│ Manuel Costa Neto                │
│ mcneto · ainda não entrou    ⋯   │
│                     Ver todos ›  │
├──────────────────────────────────┤
│ AGUARDANDO APROVAÇÃO        1    │
│ José Silva · jpsilv              │
│ ⚠ Parece ser João Pedro Silva    │
│   (lista: jpsilva)               │
│ [ Vincular ] [Aprovar] [Recusar] │
├──────────────────────────────────┤
│ COM ACESSO                  5    │
│ …como hoje…                      │
└──────────────────────────────────┘
```

Revisão da importação:

```text
┌──────────────────────────────────┐
│ ✕  Importar lista de anciãos     │
├──────────────────────────────────┤
│ 119 anciãos em 16 congregações   │
│ Só nome e usuário serão salvos.  │
│ ────────────────────────────────  │
│ ☑ Cabiri (8)       → Cabiri      │
│ ☑ Funda 01 (7)     → Funda 01    │
│ ☐ Kifangondo (6)   → Escolher ▾  │
│ ────────────────────────────────  │
│ 3 linhas sem usuário: ignoradas  │
│                                  │
│ [        Salvar lista        ]   │
└──────────────────────────────────┘
```

Vincular:

```text
┌──────────────────────────────────┐
│ Vincular a João Pedro Silva?     │
│ Usuário que vale:                │
│ (•) jpsilva  (da lista)          │
│ ( ) jpsilv   (digitado)          │
│ [ Cancelar ]   [ Vincular ]      │
└──────────────────────────────────┘
```

## Riscos e limites (com a solução)

- Menos conferência humana (com o interruptor desligado): quem souber o código da congregação, o usuário e o nome de um ancião da lista entra sem você ver. Proteções: só o primeiro aparelho entra pela lista (o segundo continua pedindo QR ou código do primeiro); o usuário bloqueado nunca entra pela lista; cada entrada pela lista aparece em "Com acesso" marcada "pela lista" e conta no aviso do Início, para você conferir depois e desconectar se preciso.
- Lista desatualizada: ancião novo fora da lista só aguarda aprovação, nada quebra. Ancião que deixou de servir: ao reimportar, o app mostra quem saiu do arquivo e pergunta se remove da lista e se desconecta.
- O ancião ainda precisa de internet para se identificar a primeira vez. A lista resolve só a sua falta de internet.
- Arquivo com outro formato: o leitor acha as colunas pelo título; se não achar a coluna de e-mail do JW Hub, avisa e nada é salvo.
- Limite de 60 nomes por congregação e do tamanho do arquivo, como na importação de congregações.

## Passos de execução (um pacote)

1. Tabela nova da lista, visível só ao superintendente dono.
2. Leitor do arquivo no aparelho, com testes usando o formato do anexo (dados fictícios).
3. Tela de revisão, lista por congregação, adicionar/editar/remover à mão e interruptor por congregação.
4. Aprovação na hora na identificação do ancião e aprovação dos pendentes ao salvar a lista.
5. Sugestão "Parece ser" e "Vincular".
6. Reimportação mostrando novos, iguais e ausentes.
7. Ajuda, novidades da 7.1.0, memória e conferência no celular (393 px) com dados de teste.

## Detalhes técnicos

- Tabela `congregation_access_allowed` (congregation_id, full_name, name_keys text[], jw_username, jw_username_key, unique por congregação + chave), RLS de leitura só do SC dono, sem escrita pelo cliente; tudo por funções em `guest-access.functions.ts`.
- `congregation_access_devices` ganha `approved_by_list boolean` (opcional, padrão falso) para a marca "pela lista".
- `congregations` ganha `access_list_needs_approval boolean` (padrão falso), alterado só pelo SC dono por função do servidor e lido em `registerGuestAccess`.
- `registerGuestAccess`: antes de gravar, uma leitura da lista por (congregação, chave do usuário); se achar, o interruptor estiver desligado, nomes conferirem, não houver bloqueio e não houver outro aparelho aprovado do mesmo usuário, grava `approved_at`. Uma consulta a mais por identificação, nenhuma em uso normal.
- Leitor em `src/lib/elder-list-import.ts`, reaproveitando `parseCsvRows`/`normalizeName` de `congregation-import.ts`; usuário = texto antes de `@jwpub.org` ou `@bethel…` na coluna de e-mail do JW Hub.
- "Vincular" = `linkCodeAccess`: atualiza o aparelho pendente com o usuário escolhido, aprova e, se escolhido o digitado, atualiza a lista.
- Nenhuma mudança nas regras de bloqueio, pareamento, limite de 3 aparelhos e tela "Aguardando aprovação".

## Ideias opcionais (não incluídas)

- Guardar também o telefone do arquivo para o botão WhatsApp dos anciãos.
