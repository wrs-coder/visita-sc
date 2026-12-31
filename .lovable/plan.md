# Ajustes das Sessões de treino da Escola de Pioneiros

## Objetivo

Reunir os ajustes pedidos: ensaio por turma em Detalhes da escola, alunos já designados destacados no fim das listas, participantes alinhados na carta, um único botão Exportar e edição dos textos da carta para todas as turmas da mesma escola.

Preservar designações oficiais, participantes, respostas, links, PINs, importações e funcionamento sem internet. Não alterar a extensão, outras áreas do aplicativo nem publicar o site neste trabalho.

## 1. Ensaio por turma

- Retirar data, horário, local e observações de Ensaio de Editar designação.
- Colocar um bloco recolhível Ensaio em Detalhes da escola, referente à turma selecionada na aba.
- Um ensaio vale para todas as designações dessa turma, no PDF e na mensagem de WhatsApp.
- Manter a Nota após a assinatura na carta oficial; não modificar cena, instruções ou outros dados oficiais para inserir o ensaio.
- Alterar somente ensaio não marca os convites gerais dos alunos para reenvio e não redefine respostas.
- Nova turma começa com ensaio vazio, mantendo a cópia atual de local, Instrutor 1 e horários da escola.
- Antes de transferir ensaios antigos, conferir os valores existentes na nuvem e nas cópias locais. Se houver um único conjunto por turma, oferecê-lo como preenchimento inicial. Se houver ensaios diferentes, mostrar os conjuntos para o usuário escolher; não escolher por data nem apagar os demais silenciosamente. Preservar os campos antigos como legado até a resolução.

```text
+-------------------------------------+
| [Turma 1] [Turma 2]                  |
| v Detalhes da escola                |
| Nome / período / local / instrutores|
| Horários da escola                  |
|                                     |
| v Ensaio desta turma                |
| Data                 Horário        |
| [__/__/____]         [__:__]         |
| Local                               |
| [                                 ] |
| Observações                         |
| [                                 ] |
| Vale para as designações da Turma 1. |
|                            [Salvar] |
+-------------------------------------+
```

## 2. Alunos já designados

- Aplicar a mesma ordenação em Partes fixo, Partes flutuante e Adicionar participante: primeiro quem não tem parte, depois quem já tem, mantendo o critério atual de quantidade e nome dentro do grupo.
- Além do contador, destacar suavemente o fundo e o nome dos alunos já designados, usando as cores existentes do aplicativo e contraste legível nos modos claro e escuro.
- Manter quantidade, dia, número, papel e congregação visíveis em Partes por aluno, tanto fixo quanto flutuante. Cor não será a única indicação.
- Em Adicionar participante, indicar 📵 com a descrição “Sem telefone” quando o aluno declarar não possuir telefone ou não tiver número preenchido; não confundir com número preenchido mas inválido. A indicação não impede escolher o aluno.
- O aluno já designado continua disponível para outras sessões; não criar bloqueio por ter parte.
- Manter os critérios existentes para recusas e para quem já está na sessão aberta.

```text
+-------------------------------------+
| Adicionar participante              |
| [Buscar aluno...                  ] |
| (0) Ana Silva               [ST]  + |
|     Congregação Centro · Sem parte  |
| (0) João Costa                    + |
|     Sem parte                       |
| ----------------------------------- |
| (1) Carlos Lima                   + |
|     Segunda · 1 · Pioneiro          |
| (2) Maria Souza                   + |
|     Terça · 3 · Morador             |
+-------------------------------------+
```

As duas últimas linhas recebem o destaque suave. [ST] representa o indicador 📵 “Sem telefone” no aplicativo; os nomes do esboço são apenas exemplos.

## 3. Participante(s) na carta

Usar a imagem enviada apenas como referência, sem copiar seus nomes como dados reais.

- Cada participante ocupa uma linha organizada: selo do papel, nome, congregação, telefone e botão/link WhatsApp na mesma linha-base.
- Selo discreto, com contorno suave e cantos arredondados, sem caixa pesada.
- Todos os Pioneiros aparecem primeiro, inclusive quando há mais de um; dentro desse grupo e entre os demais, seguir a ordem salva pelo usuário.
- Remover as letras a., b., c. ao lado dos nomes, na tela e na carta.
- Reservar largura para o botão, sem sobrepor telefone ou nome. O link será clicável no PDF e só aparecerá com telefone válido.
- Usar toda a largura útil da área de participantes, sem empilhar selo, nome e contatos como blocos separados.
- Para dados excepcionalmente longos, quebrar dentro da respectiva coluna, mantendo a linha do participante como uma unidade; não cortar nomes, sobrepor campos ou reduzir a letra até ficar ilegível. Não mudar a orientação oficial da carta apenas para forçar uma linha.
- Na prévia estreita do celular, permitir visualizar a carta com zoom/rolagem, sem forçar os dados a caberem na largura do telefone.

```text
Participante(s):
[Pioneiro] Nome do aluno | Congregação | Telefone | [WhatsApp]
[Pioneiro] Nome do aluno | Congregação | Telefone | [WhatsApp]
[Morador ] Nome do aluno | Congregação | Telefone | [WhatsApp]
```

## 4. Um botão Exportar

Na aba Sessões de treino, substituir os dois botões por Exportar, que abre:

- Lista das sessões: PDF, Word (DOCX) ou Excel (XLSX), mantendo as opções de abrangência existentes.
- Designações: manter seleção de Todos, Somente Pioneiros ou participantes individuais e a geração das cartas em PDF.

Não confundir lista em Word/Excel com cartas de designação: a mudança reúne acessos, não inventa formatos novos para as cartas. A escolha dos destinatários não remove os demais participantes da carta. Manter estado de geração, impedir cliques repetidos e preservar avisos de falha.

```text
+-------------------------------------+
| Sessões de treino                   |
| [Exportar v] [Importar designações]  |
| [Editar carta] [Lembrar pendentes]   |
|                                     |
| + Exportar -----------------------+ |
| | Lista das sessões                | |
| |   PDF / Word / Excel             | |
| | Cartas de designação             | |
| |   Escolher destinatários         | |
| +---------------------------------+ |
| v Partes                        8/30|
| v Designação 1                      |
+-------------------------------------+
```

## 5. Textos da carta compartilhados pela escola

Adicionar Editar carta na aba Sessões de treino, com aviso claro: “Vale para todas as turmas desta escola”.

- Editar Introdução, Encerramento, Despedida e Assinatura em um modelo próprio das designações dessa escola.
- Reutilizar os recursos dos Modelos de carta: negrito, itálico, destaque, marcadores, espaçamento, ajustes gerais de página e prévia. A assinatura deve também poder ser editada sem alterar o perfil do superintendente.
- Compartilhar essas configurações por todas as turmas da mesma escola; não aplicar automaticamente em outras escolas nem no convite geral dos alunos.
- Começar com os textos hoje usados nas designações, aproveitando assinatura existente quando disponível. Não substituir a introdução da designação pelo texto de convite da escola.
- Preservar conteúdo oficial, sequência dos campos, botão de confirmação e Nota do ensaio após a assinatura.
- Campos de informação usam uma única família de fonte e tamanho-base uniforme. Rótulos podem ter negrito e os selos um tamanho adequado, mas não haverá fontes diferentes por campo nem redução isolada que misture tamanhos.
- A formatação escolhida nos textos livres não será aplicada automaticamente aos dados oficiais. Texto colado será normalizado para a mesma família de fonte.
- Prévia usa a mesma geração da carta real. Texto longo poderá gerar outra página, com aviso, sem excluir instruções ou assinatura.
- Salvar com indicação de progresso, mantendo rascunho ao recolher ou cancelar; configurações ficam disponíveis sem internet e sincronizam pelo fluxo da escola.
- Alterações valem para novas prévias e arquivos gerados; PDFs já enviados não mudam automaticamente.

```text
+-------------------------------------+
| < Editar carta                      |
| Todas as turmas desta escola        |
|                                     |
| v Introdução                        |
| [N] [I] [Destaque] [Lista] [Espaço]   |
| [Texto de abertura...             ] |
| v Encerramento                      |
| [Texto final...                   ] |
| v Assinatura                        |
| Despedida                           |
| [Seu irmão,                       ] |
| Nome                                |
| [Nome do superintendente          ] |
| v Aparência                         |
| Letra uniforme / página / espaços   |
| [Prévia]                 [Salvar]   |
+-------------------------------------+
```

## 6. Corrigir o menu de opções do participante

- Reproduzir o toque nos três pontinhos no celular simulado, incluindo menu que abre acima por falta de espaço, toque curto e toque mantido. Só então confirmar a causa.
- O primeiro toque deve apenas abrir o menu; nenhuma ação deve executar ao soltar o mesmo toque. Uma opção exige um novo toque deliberado.
- Preservar funcionamento com mouse e teclado, fechamento ao tocar fora e confirmação das ações destrutivas.
- Tratar no controle específico da escola, sem alterar globalmente todos os menus do aplicativo. Conferir também os menus de alunos e da escola que usam o mesmo padrão.

## 7. Recolher a escola pelo cabeçalho

- Tocar no nome da escola, logo abaixo de Voltar aos eventos, deve recolher ou expandir seu conteúdo.
- Separar a escola selecionada do estado de recolhimento. Recolher não volta à lista nem exibe outras escolas abaixo.
- Manter turma, aba, rascunhos e campos montados; ocultar somente a apresentação. Tocar novamente restaura o conteúdo.

```text
+-------------------------------------+
| < Voltar aos eventos                |
| > Escola do Serviço de Pioneiro  ... |
|   2 turmas · 30 alunos              |
+-------------------------------------+
```

## 8. Reordenar os participantes

- Acrescentar Reordenar participantes em cada designação, abrindo uma janela compacta com controles Subir e Descer, adequados ao toque e ao teclado.
- Pioneiros permanecem no primeiro grupo. Permitir reordenar entre os Pioneiros e entre os demais participantes, sem permitir que outro papel passe à frente de um Pioneiro.
- Salvar a ordem da designação, refletindo-a na tela, nas cartas individuais e em lote, na prévia e na lista exportada. A escolha de destinatários não muda essa ordem.
- Não exibir letras ao lado dos nomes. Não mudar papéis, respostas, links nem dados de contato.
- Salvar de forma consistente e manter a ordem na fila sem internet, sem aplicar uma ordem parcial se o envio falhar.

```text
+-------------------------------------+
| Reordenar participantes             |
| Pioneiros primeiro                  |
|                                     |
| [Pioneiro] Ana Silva       [^] [v]   |
| [Pioneiro] Carlos Lima     [^] [v]   |
| ----------------------------------- |
| [Morador] Maria Souza      [^] [v]   |
| [Publicador] João Costa    [^] [v]   |
|                                     |
| [Cancelar]                 [Salvar] |
+-------------------------------------+
```

## Detalhes técnicos

### Estado confirmado no código

O ensaio é lido de TaskRow no PDF e na mensagem; EditTask contém seus campos. SessionsTab mostra botões separados para lista e designações. A carta desenha selo, nome e contatos em chamadas separadas, deslocando a posição vertical. A abertura e o texto de confirmação são fixos no gerador; despedida e assinatura vêm do modelo. Os modelos existentes possuem ferramentas de marcação e ajustes de página que poderão ser reutilizados. PioneerSchools substitui o estado open pela igualdade com a escola selecionada, impedindo o recolhimento. As linhas de participantes exibem letras e o cadastro já possui sort_order; PartesList não mostra a congregação. A causa da execução involuntária do menu ainda precisa ser reproduzida.

### Dados e dependências

1. Verificar schema, permissões e valores reais antes da mudança; planejar a transferência sem perda descrita no item 1.
2. Acrescentar quatro campos opcionais de ensaio em pioneer_school_classes e uma configuração opcional validada de carta em pioneer_schools, compartilhada pela escola. Sem novas tabelas e sem remoção dos campos antigos.
3. Atualizar write-schema.ts, model.ts, write.server.ts quando necessário e use-pioneer-schools.ts; manter gravações pelo fluxo validado e fila existentes, inclusive o espelho local.
4. Atualizar ClassDetails.tsx e SessionsTab.tsx para ensaio por turma e listas destacadas. Configurações de carta não acionam a marcação dos convites gerais como desatualizados.
5. Reutilizar LetterFormatting.tsx e letter-markup.ts em um editor específico da escola; manter ajustes das designações separados do convite existente. Não ampliar recursos globais além do necessário.
6. Atualizar task-letter.ts, letters.ts e invites.ts juntos: ensaio da turma e configuração de carta da escola em exportação individual, exportação em lote e compartilhamento.
7. Reorganizar ListExport.tsx e TaskRecipients.tsx para abrir pelos itens do único menu Exportar, preservando consumidores fora das sessões.
8. Rever session-import.ts para que ZIP/DOCX não sobrescrevam ensaio da turma nem textos da escola.
9. Atualizar PioneerSchools.tsx para separar seleção e recolhimento; manter a tela de um único evento.
10. Acrescentar gravação validada da reordenação ao módulo write.functions.ts/write.server.ts/write-schema.ts, reutilizando sort_order, com verificação de dono, designação e participantes e uma operação consistente. Ligar à fila existente pelo módulo da escola, sem alterar infraestrutura protegida. Aplicar a mesma ordenação em task-letter.ts e list-export.ts.
11. Atualizar traduções PT/EN/ES, Ajuda e notas da versão conforme instructions.md; manter o motor pdf-lib e as fontes existentes.

Nenhuma edição prevista em login, Bíblia, raiz das rotas, infraestrutura protegida de sincronização ou extensão. Se surgir necessidade de alterar arquivo protegido, solicitar autorização antes.

## Execução em até dois pacotes

1. Ensaio por turma, preservação dos dados antigos, destaque/ordenação dos alunos, congregação, indicação de telefone, correções do menu/recolhimento e reordenação dos participantes, com testes.
2. Editor compartilhado da carta, alinhamento dos participantes, Exportar unificado, Ajuda e conferência final.

## Verificações de aceite

- Três pontinhos abrem sem executar opção no mesmo toque; segundo toque executa somente a escolhida, também quando o menu abre acima.
- Cabeçalho recolhe/expande mantendo turma, aba e rascunhos, sem mostrar outros eventos.
- Reordenar dois Pioneiros e dois participantes de outros papéis, salvar e reabrir: mesma ordem na tela, lista e PDF, Pioneiros primeiro e sem letras.
- Sem telefone declarado e telefone vazio mostram 📵 em Adicionar participante; telefone válido não mostra.
- Partes fixo e flutuante mostram a congregação junto com nome e designações.
- Duas turmas com ensaios diferentes: PDF e mensagem de cada turma usam o ensaio correto; nova turma fica vazia.
- Alterar ensaio não muda resposta, link, PIN nem marca convite geral para reenvio.
- Transferência de valores antigos iguais, conflitantes e só locais não perde informações.
- Alunos sem parte primeiro e alunos designados depois nos três controles, incluindo pesquisa, remoção e recusa.
- Editar os textos em uma turma altera novas cartas de outra turma da mesma escola, sem alterar outra escola ou convites dos alunos.
- Importar ZIP/DOCX preserva textos, ensaio, participantes e respostas.
- Downloads reais de PDF, DOCX e XLSX da lista; cartas para todos, somente Pioneiros e seleção individual.
- PDF com vários Pioneiros, nomes longos, sem telefone e papel Outro: alinhamento, links e tipografia conferidos visualmente após renderizar suas páginas.
- Salvar/reabrir sem internet e com servidor indisponível, depois sincronizar sem duplicar ou perder rascunhos.
- Conferir computador e celular simulado, modos claro/escuro, testes relacionados e checagem de tipos conforme o projeto.
- Não publicar o aplicativo nem gerar APK/AAB automaticamente.
