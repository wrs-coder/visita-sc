# Conheça o Visita SC

## Situação

Plano guardado e execução adiada em 02/01/2027, a pedido de Wanderson, por preocupação com o orçamento de 19 créditos. Não iniciar nenhum dos pacotes sem novo pedido explícito.

## Objetivo e escolha aprovada

Criar uma apresentação ilustrada dos recursos do Visita SC, fácil de consultar, no estilo do guia da extensão.

- Botão permanente **Conheça o Visita SC** no painel lateral, imediatamente acima da versão/build.
- Convite discreto apenas no primeiro uso da apresentação, com **Conhecer** e **Agora não**; fechar também dispensa.
- Não abrir a apresentação completa automaticamente, não bloquear o aplicativo e não repetir o convite em atualizações.
- Todos os cartões disponíveis para o perfil continuam acessíveis pelo botão lateral.

## Orçamento e redução de escopo

Wanderson estabeleceu **19 créditos como teto desejado para executar os dois pacotes**. Planejar uma única execução dos dois pacotes, sem subagentes, geração de mídia, dependências novas ou rodadas de refinamento não solicitadas. As mensagens de planejamento também consomem créditos; não tratar 19 como uma estimativa garantida nem apresentar divisão fictícia por pacote.

Para reduzir o trabalho, entregar a coleção em uma janela ampla com rolagem, reutilizar as representações e instruções da Ajuda e retirar a nova página, busca, filtros, parâmetros na URL e navegação especial de retorno. Manter os cartões, o convite único, a seleção por perfil e os testes essenciais.

Consultar os créditos registrados desta execução antes de ampliar o trabalho. Não acrescentar extras. Se houver risco de ultrapassar o teto, parar sem iniciar o próximo bloco e informar o que ficou pendente; não declarar a entrega completa com verificações faltando. A cobrança não fornece uma reserva exata por tarefa nem garante interrupção dentro de uma execução: **somente um limite de uso com bloqueio configurado nas configurações do espaço fornece uma trava de cobrança**, no escopo e período disponíveis. Não alterar limites gerais sem autorização, nem prometer um teto técnico que o plano sozinho não impõe.

## Base conferida

- `SidebarSyncInfo` exibe versão/build e o relatório de sincronização; o menu de `_app.tsx` o coloca abaixo de Meu Perfil, tanto no computador quanto no menu do celular.
- A Ajuda em `/ajuda` já reúne explicações, pequenas representações das telas, busca e tópicos diferentes para superintendentes e anciãos.
- O guia da extensão combina ilustrações simplificadas e passos curtos.
- Há orientações iniciais do Perfil e guias das telas. A apresentação deve complementar esses guias, sem substituí-los ou aparecer por cima deles.

## Aparência e navegação

### Painel lateral

```text
┌──────────────────────────────┐
│ Meu Perfil                   │
│                              │
│ ◇ Conheça o Visita SC         │
│ ──────────────────────────── │
│ Versão … · Build …           │
│ Última sincronização …       │
└──────────────────────────────┘
```

O botão deve ter o mesmo tamanho e contraste das outras opções e aparecer acima da versão no menu do celular e do computador. Preservar o comportamento atual da seção recolhível; não reorganizar o painel nesta entrega.

### Convite discreto no Início

```text
┌──────────────────────────────┐
│ Conheça o Visita SC         × │
│ Descubra os recursos com     │
│ explicações ilustradas.      │
│ [Conhecer]     [Agora não]    │
└──────────────────────────────┘
```

Será um cartão dentro do Início, não uma janela que exige resposta. Aparecer apenas quando a sessão e o perfil estiverem definidos e nenhuma orientação inicial estiver em andamento. Para instalações existentes, considerar a primeira abertura elegível após esta novidade; para novas contas, depois das orientações iniciais. Registrar a apresentação do convite uma única vez por conta neste aparelho, sem aguardar que a pessoa clique. Reabrir a coleção pelo botão lateral nunca reativa o convite.

### Coleção de cartões

```text
┌──────────────────────────────┐
│ Conheça o Visita SC         × │
│ Principais recursos          │
│ Role para conhecer           │
│                              │
│ ┌──────────────────────────┐ │
│ │ Ilustração da Agenda     │ │
│ │ Sua semana organizada    │ │
│ │ Veja os compromissos e   │ │
│ │ acompanhe sua visita.    │ │
│ │ [Como usar]              │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Ilustração de Esboços    │ │
│ │ Prepare e apresente      │ │
│ │ [Como usar]              │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

- Abrir uma janela ampla com rolagem, confortável no celular e no computador; uma coluna no celular e duas no computador. Sem criar outra página.
- Cartões com desenho simplificado fiel à tela, título e explicação curta. Não usar capturas com informações pessoais, imagens genéricas nem telas de recursos inexistentes.
- Sem avanço automático: a pessoa rola e escolhe o que quer conhecer.
- Sem busca ou filtros nesta entrega: agrupar os cartões visualmente por assunto.
- **Como usar** expande as instruções no próprio cartão, reutilizadas da Ajuda; fechar a explicação mantém a coleção aberta. Oferecer o acesso à tela real quando já houver um destino válido no tópico.
- Ilustrações leves, com descrição acessível, preparadas para temas claro e escuro e sem depender de downloads para serem vistas no aplicativo instalado.

## Conteúdo

Mapear os recursos e organizar a coleção por assunto, evitando um cartão para cada botão. Cobrir, com cartões próprios ou explicações dentro de cada assunto:

1. Início, Agenda e resumo da semana.
2. Circuito, Itinerário, Congregações e Cronograma.
3. Modelos e preparação da visita.
4. Programa da visita: reuniões, campo, refeições, transporte, companhia e pastoreios conforme o acesso.
5. Pauta dos anciãos, assuntos, cartões do Analisador e controle do tempo.
6. Esboços: organização, edição, importação e apresentação.
7. Estudo e Anotações, leitura bíblica e ferramentas pessoais.
8. Notas privadas e relatórios da visita.
9. Grandes Eventos: designações, convites, cartas e confirmação.
10. Escola do Serviço de Pioneiro.
11. Analisador: importação, resumos, S-21, S-303 e envio para a Pauta; extensão JW Hub e ferramentas relacionadas.
12. Perfil, acesso, aparelhos, sincronização, uso sem internet e Backup.

Antes de redigir cada cartão, confirmar rótulos, disponibilidade e funcionamento na tela correspondente. A coleção completa é para o superintendente; anciãos veem somente os assuntos disponíveis para seu perfil, sem cartões que prometam acesso às ferramentas exclusivas do superintendente. Esta entrega usa o painel lateral das contas existentes; não cria novos menus nos acessos por convite.

A Ajuda continua sendo a fonte das instruções detalhadas. Reutilizar seus textos e desenhos; acrescentar somente cartões curtos para lacunas confirmadas, sem reescrever um manual ou criar uma ilustração exclusiva para cada subrecurso. A Bíblia continua dependendo da importação privada do EPUB da TNM; não incluir texto bíblico nas ilustrações.

## Entrega em dois pacotes

### Pacote 1 — Coleção e explicações

- Mapear os assuntos e preparar textos e ilustrações.
- Criar a janela de cartões com rolagem, sem busca ou filtros.
- Reutilizar as instruções, pequenas representações de telas e seleção por perfil da Ajuda; expandir Como usar dentro do cartão.
- Usar poucos modelos de ilustração simplificada, adaptados aos assuntos, sem geração de imagens ou capturas novas.

### Pacote 2 — Acesso, convite e conferência

- Colocar o botão acima da versão no painel lateral do celular e do computador.
- Acrescentar o convite único no Início e integrá-lo à prioridade dos guias existentes.
- Conferir os perfis, temas, navegação e leitura no celular e computador.
- Validar testes e a verificação de tipos antes de concluir.

## Detalhes técnicos

- Coleção em um Dialog existente, integrado ao layout autenticado; sem criar `/conheca` ou modificar a navegação da Ajuda.
- Catálogo mínimo de apresentação que referencia os tópicos e públicos da Ajuda, com título, descrição curta e modelo de ilustração. Manter instruções detalhadas no catálogo de Ajuda; extrair apenas os renderizadores compartilhados necessários.
- Ilustrações estáticas leves, no estilo das representações já usadas no guia da extensão e na Ajuda; sem geração de imagens de telas fictícias.
- Detalhe expandido é estado de apresentação da janela. Nenhuma mudança de URL, busca ou restauração especial de navegação.
- A marca de convite já apresentado é somente estado visual local, por conta e aparelho; nenhuma tabela ou sincronização nova. Se o armazenamento não estiver disponível, manter o botão e não criar um convite repetitivo.
- Não iniciar pedidos de sincronização a partir do botão, do convite ou de `SidebarSyncInfo`.
- Carregar as ilustrações e a coleção quando necessário, sem atrasar o Início. Reutilizar os tokens de cores e controles existentes.
- Preservar autenticação, permissões, dados, guias atuais, arquivos importados e versão do aplicativo. Sem alterações no Analisador ou no guia da extensão nesta entrega.

## Critérios de aceitação

- O convite aparece uma vez por conta e aparelho, não volta após dispensar, recarregar ou atualizar e não abre sobre outro guia.
- Tanto Conhecer quanto o botão lateral abrem a coleção; Agora não e fechar não abrem nada.
- O botão aparece imediatamente acima da versão no celular e computador, respeitando o recolhimento atual da seção.
- Superintendente e ancião veem somente cartões do respectivo acesso.
- Como usar expande as instruções certas sem sair da coleção nem expor assuntos de outro perfil.
- Todas as ilustrações e explicações correspondem a recursos reais; não há nomes ou dados confidenciais.
- Sem cortes laterais, fundos transparentes ou textos ilegíveis nos dois temas.
- Testes pequenos para convite único, armazenamento indisponível, prioridade dos guias e seleção por público. Executar os testes da Ajuda e os novos testes; ampliar somente se as mudanças atingirem outros fluxos.
- Testes no navegador a 393 px e 1280×1800, nos temas claro e escuro, e verificação de tipos registrada após a última alteração. Testar a consulta sem rede numa cópia já preparada, sem prometer teste em Android físico.

## Fora do escopo

- Nova embalagem Android/AAB, vídeos, imagens geradas, novas capturas, busca e filtros, nova página, reestruturação do painel, mudanças nas funções dos recursos apresentados ou novos menus para convidados.
- O site recebe a novidade após publicar; o aplicativo Android instalado recebe os novos cartões quando houver uma próxima versão empacotada.
