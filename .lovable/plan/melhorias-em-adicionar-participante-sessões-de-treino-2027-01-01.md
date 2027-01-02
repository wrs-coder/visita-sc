# Melhorias em Adicionar participante — Sessões de treino

## Objetivo e avaliação
Os cinco ajustes reduzem a necessidade de voltar à lista de sessões: consultar a designação, acompanhar os participantes, escolher vários alunos, desfazer seleções e navegar entre partes ficam na mesma janela. O visual seguirá iOS e One UI, com os tokens de cores do aplicativo.

A leitura confirmou que a janela atual mostra apenas o título, fecha após adicionar um participante e exclui da lista alunos já vinculados àquela parte. A ordenação por quantidade de designações e a contagem de Partes por aluno já existem; serão reutilizadas, sem mudar o critério que exclui partes recusadas.

## 1. Informações da designação dentro da janela
- Manter a tela atual das Sessões de treino, sem retirar informações de quem consulta a programação.
- Dentro de Adicionar participante, mostrar um cartão recolhível com dia/data, unidade, número, título completo, tempo, cena, instruções e observações quando existirem.
- Instruções começam resumidas, com Ver mais/Ver menos; todo o texto permanece acessível.
- As informações são de consulta; a edição continua pelo lápis existente.
- Cartões recolhidos ficam ocultos, nunca desmontados, para preservar campos e escolhas.

## 2. Participantes da parte, atualizados sem sair
- Logo abaixo do título Adicionar participante, mostrar o cartão Participantes desta parte, recolhível, com todos os participantes já vinculados à designação.
- Mostrar nome, congregação, selo do papel e quantidade de designações do aluno na turma, usando a mesma contagem de Partes por aluno. Identificar claramente o número como total de designações, não como quantidade de participantes.
- Manter todos os Pioneiros primeiro e a ordem salva dentro dos grupos.
- Pessoas adicionadas manualmente aparecem com nome, congregação e papel, sem inventar uma contagem de aluno.
- Atualizar cartão, visto e contagem a cada adição ou remoção, sem fechar a janela. Quando vazio, mostrar Nenhum participante nesta parte.
- A lista superior não é afetada pelos filtros ou pela busca dos alunos disponíveis.

## 3. Selecionar vários alunos e desfazer
- Tocar no + adiciona o aluno com o papel escolhido e mantém a janela aberta.
- O aluno continua na lista, agora com visto e indicação do papel nesta parte, se corresponder à busca e ao filtro ativos.
- O visto significa designado nesta parte, nunca aceite do convite. Não alterar respostas por causa da seleção visual.
- Mudar o seletor de papel vale somente para a próxima adição, sem reatribuir participantes existentes. Preservar o campo obrigatório de Outro.
- Tocar no visto desfaz a participação somente nesta designação, não remove o aluno da escola nem suas outras designações.
- Conforme a escolha do usuário, permitir desfazer qualquer participante. Para quem já estava designado antes de abrir a janela, pedir confirmação no estilo do aplicativo, informando que o link e a resposta daquela participação serão removidos. Cancelar preserva tudo.
- Adições feitas nesta abertura podem ser desfeitas diretamente; se já houver convite enviado ou resposta registrada durante a abertura, exigir confirmação também.
- Disponibilizar remoção no cartão superior, inclusive para pessoas manuais e alunos que já não aparecem na lista disponível, com a mesma proteção.
- Manter os caminhos atuais para Outra pessoa e remover pelo menu da sessão.
- Concluir ou X apenas fecham a janela: as escolhas são gravadas a cada operação, como no fluxo atual. Não criar um segundo botão de salvar nem interpretar o fechamento como cancelamento.
- Bloquear cliques repetidos na operação em andamento; não duplicar alunos na mesma parte. Liberar os controles após sucesso ou falha.

## 4. Navegar entre as designações
- Rodapé fixo com Anterior, posição atual/total, Próxima e Concluir.
- Seguir a mesma ordem da tela atual: dia e número, dentro da turma selecionada. Não passar para outra turma nem dar a volta ao chegar no fim.
- Desativar Anterior na primeira parte e Próxima na última; durante uma gravação, aguardar a operação antes de trocar a parte.
- Atualizar informações, participantes e vistos para a designação de destino, sem fechar a janela.
- Preservar busca e filtro ao navegar. Inicializar o papel de cada parte pelo critério atual: Pioneiro quando ainda não há Pioneiro, Morador quando já há. Não transportar nome manual ou texto de Outro de uma parte para outra; manter rascunhos separados por designação durante a abertura.
- Consultar sempre os dados atuais da parte, em vez de manter uma cópia desatualizada capturada ao abrir.

## 5. Pílulas de filtragem
Uma pílula ativa por vez, combinada com a busca; Todos restaura a lista geral. Usar linha horizontal deslizável para não apertar os rótulos no celular.

- Anciãos e Servo: alunos com privilégio de ancião ou servo ministerial.
- Homens: sexo masculino ou privilégio de ancião/servo, coerente com a identificação já usada na Escola. Não inferir novamente o sexo nem modificar o cadastro.
- Idosos: idade igual ou superior à definida em Detalhes da escola; idade desconhecida não entra nesse filtro.
- Já designados: alunos com ao menos uma designação não recusada em outra parte da mesma turma. Ter somente esta parte não é suficiente para entrar nesse filtro.
- Todos: alunos disponíveis da turma, preservando o critério atual de não oferecer alunos que recusaram a escola.

Manter a ordenação existente por quantidade de designações e nome e o destaque discreto de quem já tem partes. Busca por nome/congregação e indicação de falta de telefone continuam disponíveis. Se nenhum aluno corresponder, mostrar mensagem de lista vazia, sem esconder os participantes do cartão superior.

## 6. Prévia visual no celular
O cabeçalho e o rodapé permanecem visíveis. A área central desliza; recolher os cartões libera espaço para a lista. As setas > na linha dos filtros indicam continuação horizontal, não botões novos.

```text
+-------------------------------------+
| Adicionar participante          [X] |
|-------------------------------------|
| v Participantes desta parte     (2) |
| +---------------------------------+ |
| | João Silva                      | |
| | Central · [Pioneiro]         [V] | |
| | 2 designações na turma           | |
| | Ana Costa                       | |
| | Norte · [Morador]            [V] | |
| | 1 designação na turma            | |
| +---------------------------------+ |
|                                     |
| v Informações da designação         |
| Segunda · Unidade 1 · Nº 3          |
| Título completo da demonstração     |
| Tempo: 5 min                        |
| Cena: ...                           |
| Instruções: ... [Ver mais]           |
| Observações: ...                    |
|-------------------------------------|
| Papel para a próxima seleção        |
| [Pioneiro] [Publicador] [Morador] >  |
| [ Aluno da turma ] [ Outra pessoa ] |
| [ Buscar nome ou congregação      ] |
|                                     |
| [Todos] [Anciãos e Servo] [Homens] > |
|         > [Idosos] [Já designados]   |
|-------------------------------------|
| Carlos Lima                     [+] |
| Sul · Nenhuma designação            |
|                                     |
| João Silva                      [V] |
| Central · 2 designações             |
| Nesta parte: Pioneiro               |
|                                     |
| Paulo Souza                     [+] |
| Oeste · 1 designação em outra parte  |
|-------------------------------------|
| [< Anterior]    3/18    [Próxima >]  |
|              [ Concluir ]           |
+-------------------------------------+
```

Exemplo da confirmação de uma participação anterior:

```text
+-------------------------------------+
| Remover participante?               |
|                                     |
| Remover João Silva desta designação?|
| O link deixará de funcionar e a     |
| resposta desta participação será   |
| removida. As outras partes ficam.  |
|                                     |
| [ Cancelar ]          [ Remover ]   |
+-------------------------------------+
```

Os nomes, números e textos dos exemplos são ilustrativos. A implementação usa os dados reais. Não criar imagens ou protótipos fora destes diagramas de texto.

## 7. Detalhes técnicos e arquivos envolvidos
Implementação cirúrgica em um pacote, após aprovação deste plano e do esboço:

1. `src/components/circuit/pioneer-school/SessionsTab.tsx`: ampliar o AddParticipant existente, retirar o fechamento após adicionar, passar dados atuais da parte e navegação da turma, acrescentar os cartões, estados de seleção, filtros, remoção protegida e rodapé. Reutilizar Fold, Instructions, ordenação e componentes de confirmação; não alterar os contratos compartilhados de Fold/Pills.
2. `src/lib/pioneer-school/task-settings.ts`: acrescentar somente helpers puros de filtragem/identificação de outras partes necessários à janela, preservando sortAvailableStudents e os critérios atuais de contagem.
3. `src/lib/pioneer-school/session-adjustments.test.ts` e novo teste de interação junto de SessionsTab: cobrir regras dos filtros e seleção/remoção/navegação.
4. `src/i18n/locales/pt.json`, `en.json`, `es.json`: textos novos com estrutura simétrica.
5. `src/lib/help/help-content.ts`: atualizar o tópico da Escola com os nomes reais dos controles, significado do visto, filtros, navegação, salvamento imediato e consequência da remoção. Manter o teste existente da Ajuda.
6. `roadmap.md`: acompanhar este pacote durante a execução e registrar somente pendências reais.

Dependências: dados atuais da turma + helpers de filtro → janela e navegação → traduções/Ajuda → testes.

Não há novos campos persistidos: nenhuma alteração de esquema ou tipos gerados é proposta. Reutilizar store.addParticipant e store.remove, que já usam atualização da tela, cópia local e fila de ações da Escola. Não reestruturar use-pioneer-schools, servidor, entrada ou sincronização geral para atender este ajuste.

## 8. Integridade e funcionamento sem internet
- Toda operação permanece vinculada à escola, turma e designação corretas. Filtros e navegação são apenas apresentação; não alteram cadastro, contagens, cartas ou respostas.
- Adicionar e remover continuam pelos caminhos existentes da Escola, inclusive sem internet. Guardado no aparelho não deve ser anunciado como sincronizado na nuvem.
- Em recusa real da gravação, mostrar o erro e não manter uma seleção como se estivesse confirmada; preservar busca, papel e janela para tentar novamente.
- Verificar adição seguida de remoção offline e envio posterior na ordem, sem ressuscitar participação removida.
- Links e aceites de participantes mantidos permanecem intactos. A remoção intencional afeta apenas o registro escolhido; não alterar relatos ou respostas de outros participantes silenciosamente.
- Não tocar em arquivos protegidos, versão, pacote Android, Bíblia, ferramentas do site ou links públicos neste trabalho.

## 9. Conferências antes da entrega
- Adicionar vários alunos com papéis distintos sem fechar a janela; atualizar cartão, visto e total imediatamente.
- Impedir duplicação por toque repetido; validar Outro sem descrição.
- Desfazer adição nova; cancelar e confirmar remoção anterior; proteger participante com convite enviado ou resposta recebida durante a abertura.
- Conferir que remover de uma parte não remove cadastro ou partes de outra sessão e não altera a resposta de terceiros.
- Navegar anterior/próxima com participantes diferentes, limites desativados e rascunhos manuais isolados.
- Testar cada filtro e busca: ancião, servo, homem sem privilégio, mulher, idoso no limite configurado, idade desconhecida, partes recusadas, aluno somente nesta parte e aluno em outras partes.
- Preservar Partes por aluno, destaque, ordem Pioneiros primeiro, ausência de telefone e Outra pessoa.
- Testar cartões recolhidos sem perda de campos e casos de lista vazia, nomes longos e instruções extensas.
- Conferir no navegador em celular de 393 px e computador, modos claro/escuro, teclado, Escape/Voltar e confirmação sobre a janela aberta.
- Simular nuvem com erro e modo avião; reabrir e sincronizar a cópia, sem alterar dados reais para os testes.
- Rodar testes específicos e suíte completa com no máximo dois trabalhadores; conferir a checagem de tipos vigente e resolver os erros antes da entrega.

A aprovação autoriza somente este ajuste. Não inclui gerar um AAB ou publicar o site automaticamente.
