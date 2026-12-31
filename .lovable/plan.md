# Plano: Escola do Serviço de Pioneiro em Grandes Eventos

## Como vai funcionar
1. Em **Eventos › Novo**, você escolhe o tipo **Escola do Serviço de Pioneiro** e cria quantas turmas quiser.
2. Importa ou digita os alunos e confere por congregação.
3. Exporta as cartas. Cada aluno responde pelo link e a resposta aparece para você.
4. Distribui as 18 sessões de treino e acompanha quantas partes cada aluno recebeu.

Assembleias e demais eventos continuam iguais. A escola terá cadastro separado, porque os eventos atuais são apagados logo depois da data, e a escola dura uma semana inteira.

## 1. Turmas
```text
┌────────────────────────────────┐
│ [ Eventos ] [Modelos de carta] │
│ ▾ Escola de Pioneiros 2027  ⋯  │
│   2 turmas · 48 alunos · 31 ✓  │
│ (Turma 1) (Turma 2) (+ Turma)  │
│ ▾ Detalhes da escola           │
│   Início  [seg 09/08/2027]     │
│   Fim     [sáb 14/08/2027] auto│
│   Local   [Salão — Sequele   ] │
│   Instrutores [Nome 1][Nome 2] │
│   Seg–Sex  08:20 – 16:35       │
│   Sáb      08:20 – 15:20       │
│   Almoço   12:00 – 13:00       │
│   Intervalos 10:30 / 14:25     │
│   Entrega do livro sáb 10/07   │
│   Local da entrega [         ] │
│ [Pioneiros Convid.|S. de treino]│
└────────────────────────────────┘
```
- O fim é calculado para o sábado e pode ser alterado.
- Os horários são digitados uma vez. A nova turma copia local, instrutores e horários da anterior.
- A entrega do livro é calculada para 30 dias antes. Data e local podem ser editados.

## 2. Importar alunos
- Aceita o Excel da extensão, outros `.xlsx` e Word `.docx`, além da inclusão manual. Um `.doc` antigo precisa ser salvo como `.docx`; o app avisará.
- Você escolhe a turma de cada congregação ou deixa em **Sem turma**. Nada é gravado antes da conferência.
- Repetidos são avisados. Quem já respondeu não é substituído.
- O Excel atual não traz sexo nem ancião/servo. A extensão passará a incluir ancião e servo, que ela já reconhece no JW Hub. O sexo só virá sozinho se aparecer na página do JW Hub, o que ainda não confirmei; caso contrário, você marca na ficha. O Excel antigo continua aceito.

## 3. Pioneiros Convidados
```text
┌────────────────────────────────┐
│ ✓31  ○12  ✕3   ⌂ 5 hospedagem  │
│ [Buscar aluno…]   (Selecionar) │
│ ▾ ▌Rio Seco (21899)       6  ⋯ │
│   NUNCA CURSARAM               │
│   Ana Silva               ✓    │
│   Bruno Costa  [Ancião]   ○    │
│   JÁ CURSARAM                  │
│   Carla Dias  [Idoso][Família] │
│ ▸ ▌Cabiri (18911)         4  ⋯ │
│ ▾ ⚠ A CONFERIR            3    │
│   Davi Luz · idade não inform. │
│ ────────────────────────────── │
│ 2 selecionados [Mover][Família]│
└────────────────────────────────┘
```
- Cada congregação tem uma cor suave, como no Excel, e pode ser recolhida. Os nomes ficam em ordem alfabética.
- **Ancião, Servo, Irmão, Idoso** e **Família** têm etiquetas com cor e texto. "Idoso" começa em 65 anos e pode ser ajustado.
- Tocar no aluno abre a ficha: dados do JW Hub, contatos, resposta e **Editar**.
- **Mover** transfere um ou vários e cria a congregação na outra turma. Se alguém for da mesma família, o app sugere mover junto.
- Depois da mudança, o link é o mesmo, mas a resposta volta para "Aguardando" e aparece **Reenviar convite**, porque a data mudou.
- Estão incluídos filtros, copiar convite, WhatsApp, novo link/PIN e lembrar pendentes, como nos demais eventos.

## 4. Carta convite
Em **Modelos de carta**, a chave **Convite para Escola de Pioneiro** muda o layout. Timbre, cores, início, observações e encerramento continuam editáveis.
```text
┌────────────────────────────────┐
│          TIMBRE                │
│ Ana Silva · Rio Seco           │
│ Ref.: Escola do Serviço de     │
│ Pioneiro                       │
│ Texto de abertura…             │
│ ┌────────────────────────────┐ │
│ │ Data Escola: 09/ago–14/ago │ │
│ │ Instrutores: Nome 1/Nome 2 │ │
│ │ Local: Salão — Sequele     │ │
│ │ Seg–Sex 08:20–16:35        │ │
│ │ Sáb 08:20–15:20            │ │
│ │ Almoço 12:00–13:00         │ │
│ │ Intervalos 10:30 / 14:25   │ │
│ │      ( Clique aqui! )      │ │
│ └────────────────────────────┘ │
│ INFORMAÇÕES & LEMBRETES        │
│ Data e Local da entrega do     │
│ livro: 10/07 · Salão…          │
│ Observações · Encerramento     │
└────────────────────────────────┘
```
- Eu preparo um texto de abertura próprio para a escola, para você revisar.
- PDF: `Ana Silva - Rio Seco - Turma 1.pdf`, com primeiro e último nome.
- Exportar uma congregação gera o ZIP dela. Exportar a turma gera um ZIP com uma pasta por congregação.

## 5. Confirmação do aluno
```text
┌────────────────────────────────┐
│ Escola do Serviço de Pioneiro  │
│ Ana Silva · 09 a 14/08/2027    │
│ Telefone * [900 000 000]       │
│ [ ] Não tenho telefone         │
│ Livro *  [✓] Impresso          │
│          [ ] Digital           │
│ Precisa de hospedagem? [ ]     │
│ Como gostaria de ser chamado?  │
│ [____________________________] │
│ [ Estarei presente ]           │
│ [ Não poderei participar ]     │
└────────────────────────────────┘
```
Em **Não poderei participar**, escolhe: prefere cursar no próximo ano; não é mais pioneiro; se mudou; doença ou emergência; motivos pessoais. Nesse caso, telefone e livro não são exigidos.

A escola oferece **Link pessoal** ou **Link único + PIN**. Virá marcado Link pessoal: com um link único, algumas tentativas erradas de PIN bloqueariam a turma toda por 15 minutos.

## 6. Sessões de treino
```text
┌────────────────────────────────┐
│ TERÇA · 5(b) Sessão de treino 1│
│ ▾ 1 Demonstração · 4 min    ⋯  │
│   Cena / Instruções            │
│   a. Ana Silva · Pioneiro   ✓  │
│   b. João Dias · Morador    ○  │
│      Rio Seco · 9xx…     (WhA) │
│   Observações: …               │
│   (+ Adicionar participante)   │
│ ▸ 2 Demonstração · 2 min       │
│                  ╭───────────╮ │
│                  │ Partes 14 │ │
│                  ╰───────────╯ │
└────────────────────────────────┘
┌──── Adicionar participante ────┐
│ (Alunos da turma) (Outra pess.)│
│ Papel: (Pioneiro)(Publicador)  │
│        (Morador)(Outro: ____)  │
│ Ana Silva · Rio Seco           │
│   2 partes: Ter 1 Pioneiro ·   │
│   Qui 8 Morador                │
│ Bruno Costa · Rio Seco         │
│   Nenhuma parte                │
└────────────────────────────────┘
```
- As 18 designações vêm prontas do ZIP, com dia, unidade, tempo, cena e instruções. Todas podem ser editadas; a próxima turma aproveita suas edições.
- Os textos do PDF 02 diferem dos do ZIP em algumas partes, como 1, 2, 5 e 8. Usarei os do **ZIP**; do PDF aproveito participantes, telefones, WhatsApp e observações.
- O controle **Partes** pode ficar fixo ou flutuante. Mostra o total por aluno, dia e papel, com quem ainda não recebeu nada no topo.
- Cada participante confirma ou recusa pelo próprio link, inclusive quem não é aluno. A carta da designação sai em PDF no formato do anexo 02.
- Telefones dos colegas aparecem na carta, não na página pública.
- Se um aluno desistir ou mudar de turma, as partes dele aparecem como **Precisa substituir**.

## Escolhas que fiz e você pode mudar
- Contatos e respostas são apagados 30 dias após a última turma. Também haverá **Apagar escola** a qualquer momento.
- O aluno responde uma vez; para mudar, você toca em **Liberar nova resposta**.

## Entrega em dois pacotes
1. **Turmas e convites:** partes 1 a 5 e a atualização da extensão.
2. **Sessões de treino:** parte 6.

O site passa a ter cada parte após publicar. O aplicativo Android, na próxima versão da Play Store.

## Autorização necessária
Para a escola abrir sem internet, preciso incluir as novas listas em `mirror-tables.ts`, arquivo protegido pela regra 29. É só acréscimo. **Aprovar este plano autoriza essa mudança.**

## Conferência antes de entregar
- Importar o Excel da extensão, mover uma família, exportar um ZIP e responder pelo link, no celular e no computador.
- Sem internet, com a nuvem fora do ar e com 150 alunos.
- Um link nunca mostra dados de outro aluno.
- Grandes Eventos e cartas atuais continuam passando nos testes.

O plano do **segundo aparelho dos anciãos** continua guardado na memória do projeto; basta pedir "mostre o plano do segundo aparelho".

## Detalhes técnicos
- Cinco tabelas novas: `pioneer_schools`, `pioneer_school_classes`, `pioneer_school_students`, `pioneer_school_tasks`, `pioneer_school_participants`. Acesso só do superintendente dono (RLS + GRANT), `circuit_id`, `updated_at` e registro de exclusão. `circuit_big_events` e suas partes não mudam.
- Limpeza acrescentada à função diária existente. Incluir as tabelas também em `screen-sync.ts`, `account-deletion.server.ts` e `circuits.functions.ts`.
- Lógica em `src/lib/pioneer-school/` e telas em `src/components/circuit/pioneer-school/`; `BigEvents.tsx` recebe só o tipo e o encaixe do cartão.
- Rota pública nova `/e/$code` com funções próprias: Zod, código aleatório, PIN de 6 dígitos em hash e bloqueio por turma. `/c/$code` fica intacta.
- `LetterTemplate.kind` opcional (ausente = modelo atual). A carta-padrão dos demais eventos ignora modelos da escola. `letter-render.ts` ganha o quadro da escola sem alterar o atual.
- Leitura de Excel/Word no aparelho, com limites de tamanho. Reuso de `saveBlob`, WhatsApp, fila offline e `FloatingDock`. Nenhum pacote novo previsto.
- Extensão: colunas novas no fim das abas Aptos e Conferir, número da congregação em Conferir, versão no `manifest.json`.
- Testes das regras (datas, 30 dias, ordem, duplicados, mover, contagem, validação da resposta). Textos pt/en/es, Ajuda, novidades e versão conforme as regras 10, 15 e 30.
