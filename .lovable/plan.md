# Conheça o Visita SC

## Objetivo e escolha aprovada

Criar uma apresentação ilustrada dos recursos do Visita SC, fácil de consultar, no estilo do guia da extensão.

- Botão permanente **Conheça o Visita SC** no painel lateral, imediatamente acima da versão/build.
- Convite discreto apenas no primeiro uso da apresentação, com **Conhecer** e **Agora não**; fechar também dispensa.
- Não abrir a apresentação completa automaticamente, não bloquear o aplicativo e não repetir o convite em atualizações.
- Todos os cartões disponíveis para o perfil continuam acessíveis pelo botão lateral.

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

O botão deve ter o mesmo tamanho e contraste das outras opções. Manter o acesso e a versão visíveis mesmo quando a seção de modelos estiver recolhida, sem mudar as demais opções.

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
│ [Buscar um recurso…]          │
│ [Todos] [Visita] [Pessoal] →   │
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

- Abrir uma tela dedicada, confortável no celular e no computador; uma coluna no celular e duas no computador.
- Cartões com desenho simplificado fiel à tela, título e explicação curta. Não usar capturas com informações pessoais, imagens genéricas nem telas de recursos inexistentes.
- Sem avanço automático: a pessoa rola e escolhe o que quer conhecer.
- Busca por título e palavras associadas ao recurso; filtros por assunto, somente quando houver cartões correspondentes.
- **Como usar** abre a explicação correspondente na Ajuda. Voltar preserva a busca, o filtro e a posição na coleção.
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

A Ajuda continua sendo a fonte das instruções detalhadas. Completar somente as explicações necessárias para cartões sem tópico correspondente, sem duplicar um manual inteiro. A Bíblia continua dependendo da importação privada do EPUB da TNM; não incluir texto bíblico nas ilustrações.

## Entrega em dois pacotes

### Pacote 1 — Coleção e explicações

- Mapear os assuntos e preparar textos e ilustrações.
- Criar a tela de cartões, busca e filtros.
- Reutilizar as instruções e seleção por perfil da Ajuda; acrescentar acesso direto ao tópico correspondente.
- Preparar navegação de volta sem perder a posição na coleção.

### Pacote 2 — Acesso, convite e conferência

- Colocar o botão acima da versão no painel lateral do celular e do computador.
- Acrescentar o convite único no Início e integrá-lo à prioridade dos guias existentes.
- Conferir os perfis, temas, navegação e leitura no celular e computador.
- Validar testes e a verificação de tipos antes de concluir.

## Detalhes técnicos

- Nova tela autenticada dentro de `src/routes`, por exemplo `/conheca`, seguindo a estrutura atual e com título e descrição próprios.
- Catálogo de apresentação em `src/lib`, com identificador, assunto, título, descrição curta, ilustração, públicos permitidos e referência ao tópico de Ajuda. Manter instruções detalhadas no catálogo de Ajuda.
- Ilustrações estáticas leves, no estilo das representações já usadas no guia da extensão e na Ajuda; sem geração de imagens de telas fictícias.
- Adicionar seleção de tópico à URL da Ajuda com validação dos identificadores e filtragem por perfil. Busca e filtros da coleção também ficam na URL, com restauração de rolagem ao voltar.
- A marca de convite já apresentado é somente estado visual local, por conta e aparelho; nenhuma tabela ou sincronização nova. Se o armazenamento não estiver disponível, manter o botão e não criar um convite repetitivo.
- Não iniciar pedidos de sincronização a partir do botão, do convite ou de `SidebarSyncInfo`.
- Carregar as ilustrações e a coleção quando necessário, sem atrasar o Início. Reutilizar os tokens de cores e controles existentes.
- Preservar autenticação, permissões, dados, guias atuais, arquivos importados e versão do aplicativo. Sem alterações no Analisador ou no guia da extensão nesta entrega.

## Critérios de aceitação

- O convite aparece uma vez por conta e aparelho, não volta após dispensar, recarregar ou atualizar e não abre sobre outro guia.
- Tanto Conhecer quanto o botão lateral abrem a coleção; Agora não e fechar não abrem nada.
- O botão permanece acessível acima da versão no celular e computador, inclusive com a seção recolhida.
- Superintendente e ancião veem somente cartões do respectivo acesso.
- Busca aceita acentos ou ausência deles; filtros e retorno preservam a consulta.
- Como usar abre o tópico certo, sem permitir que a seleção exponha assuntos de outro perfil.
- Todas as ilustrações e explicações correspondem a recursos reais; não há nomes ou dados confidenciais.
- Sem cortes laterais, fundos transparentes ou textos ilegíveis nos dois temas.
- Testes pequenos para convite único, armazenamento indisponível, prioridade dos guias, públicos, busca e validação do tópico da Ajuda.
- Testes no navegador a 393 px e 1280×1800, nos temas claro e escuro, e verificação de tipos registrada após a última alteração. Testar a consulta sem rede numa cópia já preparada, sem prometer teste em Android físico.

## Fora do escopo

- Nova embalagem Android/AAB, vídeos, mudanças nas funções dos recursos apresentados ou novos menus para convidados.
- O site recebe a novidade após publicar; o aplicativo Android instalado recebe os novos cartões quando houver uma próxima versão empacotada.
