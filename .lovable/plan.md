# Ajustes nos links de confirmação da Escola

## Objetivo
Simplificar os dois links públicos da Escola e acrescentar a confirmação obrigatória dos demais participantes somente para quem faz o papel Pioneiro. Preservar dados, cartas, links já enviados, PINs e aceites individuais.

## 1. Link da designação da sessão de treino
- Retirar da página pública os campos Tempo, Cena e Instruções. Eles continuam disponíveis ao superintendente e nas cartas.
- Manter dia, local, unidade, designação, observações e participantes.
- Antes de aceitar, quem tem o papel Pioneiro deve responder “Todos os participantes aceitaram a designação?” com Sim ou Não, sem opção marcada por padrão.
- Ao escolher Não, mostrar os demais participantes da mesma designação com caixas de seleção e exigir pelo menos um nome.
- Publicador, Morador e Outro continuam aceitando sem essa pergunta.
- A pergunta se aplica ao aceite; a recusa da própria designação continua com o motivo existente.
- Se não houver outros participantes, mostrar uma orientação e permitir responder Sim, sem criar nomes fictícios.
- Registrar o aviso junto da resposta de cada Pioneiro. Não transformar o relato em recusa oficial de outra pessoa nem alterar sua resposta individual.
- Mostrar ao superintendente, na sessão de treino, quem informou o aviso e quais nomes foram indicados. Se houver vários Pioneiros, conservar os relatos separadamente.
- Ao liberar uma nova resposta, limpar também o relato daquela pessoa. Aceites anteriores continuam válidos, sem obrigar todos a responder novamente.

### Esboço no celular
```text
┌─────────────────────────────────────┐
│              Visita SC              │
│ Escola do Serviço de Pioneiro       │
│ Nome do participante                │
│ Você participa como: Pioneiro       │
│                                     │
│ Dia: ...                            │
│ Local: ...                          │
│ Unidade: ...                        │
│ Designação: ...                     │
│ Observações: ...                    │
│ Participantes: ...                  │
│                                     │
│ Todos os participantes aceitaram    │
│ a designação? (obrigatório)          │
│       ( ) Sim      ( ) Não          │
│                                     │
│ Se Não: quem não aceitou?            │
│ [ ] Nome — Congregação              │
│ [ ] Nome — Congregação              │
│                                     │
│       [ Aceitar designação ]        │
│       [ Recusar designação ]        │
└─────────────────────────────────────┘
```
Os nomes do esboço são ilustrativos. A página usará os participantes reais; a lista condicional manterá as escolhas enquanto a pessoa revisa a resposta.

## 2. Link de convite para estar na escola
- Retirar somente dessa página: instrutores, horários de segunda a sexta, sábado, almoço, intervalos e entrega do livro.
- Manter nome do aluno, congregação, período completo e local.
- Mostrar cada data com dia da semana, dia, mês por extenso e ano, usando as datas reais da turma. Exemplo: “segunda-feira, 21 de junho de 2027 — Sábado, 26 de junho de 2027”.
- Preservar telefone obrigatório ou Não tenho, hospedagem opcional, nome pelo qual deseja ser chamado e motivos de recusa.

## 3. Formato do livro em um toque
- Manter Impresso e Digital e acrescentar “Quero os dois formatos”.
- A nova caixa marca os dois formatos em um toque; marcar os dois separadamente também ativa essa caixa.
- Desmarcar um formato individual desativa a caixa dos dois; desmarcar a caixa dos dois limpa ambos.
- Continuar exigindo pelo menos um formato e gravando os valores já usados: print, digital ou both. Não alterar respostas já salvas.

### Esboço no celular
```text
┌─────────────────────────────────────┐
│              Visita SC              │
│ Escola do Serviço de Pioneiro       │
│ Nome do aluno                       │
│ Congregação                         │
│                                     │
│ Data: segunda-feira, 21 de junho     │
│ de 2027 — Sábado, 26 de junho        │
│ de 2027                             │
│ Local: ...                          │
│                                     │
│ Telefone (obrigatório)               │
│ [                                 ] │
│ [ ] Não tenho                       │
│                                     │
│ Formato do livro (obrigatório)       │
│ [ ] Impresso      [ ] Digital        │
│ [ ] Quero os dois formatos           │
│                                     │
│ [ ] Preciso de hospedagem (opcional) │
│ Como quer ser chamado (opcional)     │
│ [                                 ] │
│          [ Confirmar presença ]     │
│          [ Não poderei ir ]          │
└─────────────────────────────────────┘
```
Preservar os rótulos reais dos botões existentes, a apresentação compacta iOS/One UI, as cores do aplicativo e áreas confortáveis de toque.

## 4. Detalhes técnicos e arquivos envolvidos
A leitura confirmou que a tabela de participantes ainda não tem campos para o relato, que a resposta pública atual grava somente o aceite/recusa e que a consulta dos colegas exclui quem já recusou.

Ordem de implementação:
1. Migração aditiva em drizzle/migrations: incluir na tabela pioneer_school_participants um booleano anulável para a resposta sobre todos os participantes e uma lista de identificadores dos nomes indicados. Nulo representa ausência de relato, inclusive em respostas antigas. Preservar políticas e permissões existentes; conferir segurança antes de escrever.
2. Atualizar os tipos gerados pelo mecanismo do projeto, sem editar arquivos gerados manualmente.
3. src/lib/pioneer-school/confirm.functions.ts e confirm.server.ts: ampliar tipos e validação da resposta; fornecer identificadores dos colegas da própria designação, inclusive dos que já recusaram, para permitir selecioná-los; não expor telefones ou dados de outras designações. Validar no servidor o papel Pioneiro, a resposta obrigatória e os identificadores escolhidos, sem duplicatas, incluindo checagem de vínculo com a mesma designação. Preservar atualização condicional de pending e retorno da resposta realmente salva em acessos simultâneos.
4. src/lib/pioneer-school/write-schema.ts: aceitar os novos campos com limites e compatibilidade com cópias antigas.
5. src/routes/e.$code.tsx: simplificar as duas apresentações, formatar o período por extenso, acrescentar a seleção dos dois livros e o formulário condicional do Pioneiro.
6. src/components/circuit/pioneer-school/SessionsTab.tsx: mostrar o relato junto do Pioneiro e limpar os novos campos ao liberar outra resposta.
7. src/i18n/locales/pt.json, en.json e es.json: adicionar as mensagens e validações correspondentes.
8. src/lib/help/help-content.ts: explicar os links simplificados, a seleção dos dois formatos e a responsabilidade do Pioneiro.
9. Testes em src/lib/pioneer-school, junto dos existentes, para as novas regras e compatibilidade.

Dependência: campos persistidos → tipos e validações → resposta pública e cópia da escola → apresentação e Ajuda → testes.

## 5. Integridade e funcionamento sem internet
- Não alterar arquivos protegidos de entrada, Bíblia ou sincronização geral; não mudar versão, pacote Android ou ferramentas do site neste ajuste.
- A sincronização da Escola já lê todas as colunas da tabela de participantes; verificar que o novo relato chega à cópia local e permanece disponível ao superintendente sem internet, sem reestruturar esse fluxo.
- O link público continua precisando de internet para confirmar: sem conexão ou com erro da nuvem, mostrar o aviso existente e manter os campos preenchidos, sem anunciar aceite salvo.
- Preservar acesso por código pessoal e por PIN, isolamento por designação, bloqueios por aparelho, cartas existentes e respostas antigas.
- Não alterar o status de outro participante porque um Pioneiro informou que ele não aceitou.

## 6. Conferências antes da entrega
- Testar Pioneiro sem resposta, Sim, Não sem nomes e Não com nomes válidos; impedir identificadores de outra designação e o próprio nome.
- Testar que os demais papéis não precisam responder à pergunta e não podem gravar relatos em nome de Pioneiros.
- Confirmar que participantes já recusados podem aparecer na seleção, sem alterar seu aceite/recusa.
- Testar compatibilidade com respostas antigas, liberação para nova resposta e dois envios simultâneos.
- Testar Impresso, Digital e Quero os dois formatos, incluindo desmarcar e reabrir a resposta salva.
- Conferir datas completas com meses e anos diferentes, sem deslocamento de dia por fuso horário.
- Conferir os dois links no navegador em largura de celular e computador, os avisos no painel do superintendente e a preservação dos campos quando a nuvem falha.
- Executar os testes específicos e a suíte completa com no máximo dois trabalhadores; conferir a checagem de tipos vigente e corrigir todos os erros antes de entregar.

## Entrega
Um único pacote com os dois links ajustados, relato visível ao superintendente, Ajuda e testes. Publicar o site após a conferência para que os links já enviados recebam a nova apresentação.
