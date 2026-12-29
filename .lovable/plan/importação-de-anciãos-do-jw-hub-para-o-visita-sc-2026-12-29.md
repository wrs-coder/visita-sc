# Importação de anciãos do JW Hub para o Visita SC

## Objetivo

Criar uma extensão exclusiva do Visita SC para Chrome e Edge no computador. O superintendente entra no próprio JW Hub, carrega a lista de anciãos, aciona a extensão e gera um arquivo para conferir e importar no Visita SC.

Um único pacote, com uma etapa inicial de viabilidade. Não criar integração oficial, não pedir senha do JW Hub e não prometer leitura comprovada antes do teste na página real.

## O que foi confirmado

- As capturas mostram registros com nome, e-mail, congregação e identificação de ancião, além do contador “Mostrando: 75 de 119” e do botão “Carregar mais 44”.
- Wanderson explicou que o primeiro carregamento mostra até 75 pessoas e cada toque em “Carregar mais” acrescenta até 75. O total varia por circuito.
- O Visita SC já lê contatos em CSV/TXT por `elder-list-import.ts`, agrupa por congregação e apresenta uma conferência em `ElderListImportDialog.tsx` antes de salvar.
- A conferência existente distingue novos, existentes e ausentes. A remoção de ausentes é uma escolha separada.
- O leitor atual tem um limite de 60 anciãos por congregação; esse limite não é o tamanho do circuito. Este plano não o altera e a nova leitura deve avisar, nunca truncar silenciosamente.
- As imagens e o PDF não comprovam a estrutura interna da página nem as condições de uso do JW Hub.

## 1. Verificar a viabilidade antes da integração

1. Verificar as condições de uso aplicáveis ao JW Hub por fontes oficiais acessíveis. Se não for possível confirmar a autorização para esse uso, informar a pendência; não contornar bloqueios ou restrições.
2. Obter uma amostra sanitizada da estrutura dos registros e do contador, sem senha, cookies, dados de sessão ou dados pessoais. Orientar Wanderson em passos curtos; não pedir o HTML completo autenticado.
3. Confirmar como reconhecer nome, e-mail, congregação, designação e contagem sem misturar dados de registros diferentes.
4. Confirmar se registros recolhidos continuam disponíveis na página e se todos os lotes permanecem acessíveis depois de carregar a lista completa.
5. Se for necessário, realizar um teste local da extensão no computador de Wanderson. A sessão dele não será enviada nem usada pelo agente.

Se a página não permitir uma leitura confiável, parar esta integração e apresentar a limitação antes de propor outro caminho. Não entregar um leitor baseado apenas em suposições sobre as capturas.

## 2. Extensão exclusiva, acionada pelo usuário

- Instalação manual inicial no Chrome ou Edge; publicação em loja fica fora do pacote.
- Leitura somente depois de o usuário clicar na extensão e autorizar a ação na página correta do JW Hub.
- Nenhum acesso a senhas, cookies, tokens ou histórico de navegação. Nenhuma chamada às interfaces privadas do JW Hub e nenhum envio automático de pessoas à nuvem.
- O usuário mantém o filtro de anciãos e toca em “Carregar mais” no próprio JW Hub até completar a lista. A extensão não automatiza esses cliques nesta primeira versão.
- Reconhecimento independente do texto português “Carregar mais”: usar a estrutura do controle e os números do contador, após confirmação na página real. Apoiar os idiomas disponíveis no JW Hub sem depender apenas de uma lista de traduções; se a estrutura ou a contagem não puder ser reconhecida, bloquear a exportação com aviso. Validar português, inglês e espanhol e qualquer outro idioma com amostra disponível; não anunciar compatibilidade universal sem teste.
- A orientação da extensão usa o rótulo real do botão encontrado na página, quando reconhecido com segurança.
- Contagem dinâmica: não fixar 75 nem 119 como total permitido. Comparar carregados, total informado na tela e registros realmente lidos.
- Bloquear a geração do arquivo se a lista estiver incompleta, a contagem não puder ser confirmada ou houver ambiguidade estrutural.
- Se faltar identificação em algum registro, mostrar a quantidade e permitir conferir; nunca inventar nome, usuário ou congregação.
- Ler apenas nome completo, usuário derivado do e-mail do JW Hub e congregação com seu número, quando presente. Normalizar nomes no formato “Sobrenome, Nomes” para “Nomes Sobrenome”: exemplo fictício “Silva, João Carlos” → “João Carlos Silva”. Preservar acentos e nomes compostos; nomes já em ordem direta ficam intactos. Nomes ambíguos devem poder ser corrigidos na conferência, sem adivinhar qual palavra é o primeiro nome. Ignorar foto, telefone, idade, cônjuge e outras designações pessoais.
- Deduplicar pelo usuário dentro da congregação. Conflitos entre congregações devem ser apresentados para conferência, não resolvidos automaticamente.
- Gerar um arquivo local específico e versionado, sem URLs privadas do circuito. O usuário escolhe quando levá-lo ao Visita SC.

### Prévia da extensão

Janela compacta com hierarquia simples, medidas uniformes e estados claros, inspirada em iOS/One UI. Exemplo ilustrativo, não resultado real de leitura:

```text
+----------------------------------+
| Visita SC · Lista de anciãos      |
+----------------------------------+
| JW Hub                           |
| Carregados: 75 de 119             |
|                                  |
| A lista está incompleta.          |
| Use "Carregar mais" no JW Hub.    |
|                                  |
| [ Conferir novamente ]           |
| [ Gerar arquivo ]  indisponível  |
+----------------------------------+
```

Depois da leitura completa:

```text
+----------------------------------+
| Visita SC · Lista de anciãos      |
+----------------------------------+
| Carregados: 119 de 119            |
| Lista completa                   |
|                                  |
| Nome, usuário e congregação      |
| serão incluídos no arquivo.      |
|                                  |
| [ Gerar arquivo ]                |
| Nenhum dado é enviado agora.     |
+----------------------------------+
```

O exemplo 119 não define limite. O total real vem da página aberta.

## 3. Importação no Visita SC

- Ampliar “Importar arquivo” em Congregações para aceitar o arquivo da extensão, mantendo CSV/TXT antigo e cadastro à mão.
- Alimentar a lista prévia de anciãos de cada congregação para o controle de acesso por código, não apenas exibir os nomes numa prévia ou criar contatos separados. Gravar nome completo com primeiro nome na frente e usuário do JW Hub no fluxo existente.
- Usar a conferência existente de congregações e não selecionar uma correspondência ambígua.
- Congregação do arquivo que ainda não existe no Visita SC (decisão de Wanderson: criar após conferir): a conferência oferece “Criar esta congregação” ao lado de “Escolher uma já cadastrada” e “Ignorar”. Nada é criado sem essa escolha explícita, congregação por congregação.
- A criação usa o mesmo cadastro já existente (`createCongregation`), no circuito escolhido, apenas com o nome e o número vindos do arquivo. Endereço, horários e demais campos ficam vazios para preencher depois; nenhum dado é inventado.
- Antes de oferecer a criação, comparar nome e número com as congregações cadastradas (inclusive inativas) e sugerir a correspondência provável, para não duplicar por diferença de acento ou abreviação.
- Ordem ao salvar: criar as congregações escolhidas e, só depois, gravar a lista de anciãos de cada uma. Se uma criação falhar, as demais continuam, a lista daquela congregação não é gravada e o resultado mostra o que foi salvo e o que ficou pendente.
- Conferido no banco: hoje não há trava de quantidade de congregações ativas, então o circuito inteiro pode ser criado numa única importação.
- Mostrar contagem de registros válidos, avisos e diferenças antes de salvar.
- Manter desmarcadas as opções de remover ausentes e desconectar. Nada é apagado ou desconectado pela simples leitura do arquivo.
- Salvar apenas pelo fluxo existente do superintendente, respeitando o circuito escolhido e as permissões atuais.
- A lista importada participa das regras atuais de identificação e aprovação por código; não cria contas, códigos novos ou aparelhos conectados. A escolha “Exigir minha aprovação mesmo para quem está na lista” continua valendo.
- Não afirmar que o arquivo prova a identidade do ancião ou constitui autenticação oficial do JW Hub. Preservar as regras atuais de acesso por código e aprovação.

### Prévia no celular

A conferência reaproveita a tela existente; apenas identificação da origem e avisos necessários são acrescentados.

```text
+----------------------------------+
| Importar lista de anciãos      X  |
+----------------------------------+
| Origem: extensão Visita SC        |
| 12 congregações · 119 anciãos     |
|                                  |
| [v] Central (nº 12345)           |
|     [ Central             v ]    |
|     8 novos · 2 já na lista      |
|                                  |
| [v] Jardim das Flores  ● Nova    |
|     ( ) Escolher cadastrada      |
|     (•) Criar esta congregação   |
|     ( ) Ignorar                  |
|     9 anciãos serão incluídos    |
|                                  |
| [ ] Remover quem não veio        |
|                                  |
| [ Criar 1 e salvar as listas ]   |
+----------------------------------+
```

Nomes e números acima são fictícios. Congregação nova só é criada com “Criar esta congregação” marcado; o botão final informa quantas serão criadas.

## 4. Sem internet e segurança dos dados

- O JW Hub precisa estar acessível para carregar pessoas ainda não exibidas; a extensão não consegue obter registros que não chegaram à página.
- A leitura do arquivo e a conferência no Visita SC devem ocorrer no aparelho, sem depender de uma consulta ao JW Hub.
- Verificar como o salvamento atual da lista trata sinal fraco e indisponibilidade da Lovable Cloud antes de reutilizá-lo. Se depender da nuvem, preservar o arquivo e a conferência e explicar o estado real, sem anunciar sucesso antes de salvar.
- Se faltar fila local neste caminho, propor a adaptação somente para essa gravação, sem alterar arquivos protegidos de entrada ou sincronização. Nada guardado anteriormente pode desaparecer por falha de rede.
- O arquivo contém dados pessoais: avisar para guardá-lo com cuidado e não compartilhá-lo publicamente.
- Não enviar capturas, PDF ou página autenticada a serviços externos para desenvolver o leitor.

## Detalhes técnicos e arquivos envolvidos

Os nomes novos são propostas. Confirmar a estrutura do projeto e os guias antes de implementar.

- Novo diretório dedicado `extension/visita-sc-jwhub/`: Manifest V3, janela, leitura da página, testes com amostras fictícias e instruções de instalação. Permissões mínimas de aba ativa e execução da leitura, sem permissão de cookies ou acesso permanente a todos os sites.
- Novo arquivo de intercâmbio com identificador, versão, contagens, avisos e lista mínima de pessoas. Validar tamanho, campos e limites; aceitar dados como texto, nunca executar conteúdo do arquivo.
- `src/lib/elder-list-import.ts`: leitor adicional separado, normalizado para `ElderListImport`; preservar o leitor CSV existente.
- `src/lib/elder-list.test.ts` e testes novos do leitor: compatibilidade e regras de importação.
- `src/routes/_app.congregacoes.tsx`: permitir a seleção do novo arquivo no controle existente.
- `src/components/congregations/ElderListImportDialog.tsx`: origem e avisos, apenas se necessários.
- `src/i18n/locales/pt.json`, `en.json`, `es.json`: textos do app.
- `src/lib/help/help-content.ts`: instruções reais de instalar, carregar a lista, gerar arquivo e importar.
- `AGENTS.md`: registrar o isolamento e o formato da nova extensão. Empacotamento e download serão definidos após confirmar os scripts existentes, garantindo que extensão e ZIP não entrem no APK/AAB.

Dependências: estrutura confirmada da página → leitor da extensão → formato validado → leitor do Visita SC → conferência e salvamento existente.

Nenhuma mudança de tabela está prevista; a criação de congregações reutiliza `createCongregation`. Verificar o salvamento atual antes de declarar que nenhuma adaptação de persistência será necessária. Não alterar Analisador, Conversor, entrada da conta, Bíblia, regras de visitas ou números da versão Android neste pacote.

## Conferência obrigatória

- Lotes de 75: 75/119 bloqueado; 119/119 completo; circuitos de 150 e de mais de 150 exigem todos os lotes. Total desconhecido ou divergente bloqueia exportação.
- Botão e contador em português, inglês e espanhol, além das amostras de outros idiomas disponíveis; texto desconhecido não pode causar falsa confirmação de lista completa.
- Nomes com vírgula, nomes compostos, acentos, nomes em ordem direta e nomes ambíguos; nome final com primeiro nome na frente.
- Após salvar e reabrir Congregações, conferir a lista prévia e um pedido por código usando nome e usuário importados, tanto com aprovação obrigatória quanto sem ela.
- Lista com filtros incorretos, sem anciãos, com duplicados, registros incompletos, nomes compostos e conflito de congregações.
- Falha ao reconhecer a página gera aviso, não arquivo vazio apresentado como sucesso.
- Arquivo adulterado, versão desconhecida, acima dos limites ou com conteúdo executável é recusado sem mudar a lista atual.
- CSV antigo, cadastro à mão e regras atuais de aprovação permanecem funcionando.
- Congregação nova: criar, escolher uma cadastrada e ignorar; nome parecido com uma existente sugere a correspondência em vez de duplicar; falha ao criar uma não impede as outras nem grava lista sem congregação; após salvar, a congregação aparece em Congregações com a lista prévia preenchida.
- Importar e cancelar não altera dados; importar duas vezes não duplica; ausentes não são removidos sem escolha explícita.
- Testar a conferência no computador e celular, mais falha de rede no salvamento com preservação dos dados.
- Rodar os testes relevantes, checagem de tipos conforme o projeto e verificação de que os arquivos da extensão não entram no Android.
- Testar leitura na página real com Wanderson em Chrome e Edge antes de dizer que ambos funcionam. Testes com amostras não substituem essa validação.

## Pendências para a execução

- Confirmação das condições de uso aplicáveis.
- Amostra sanitizada da estrutura da página ou teste local autorizado, necessária para provar a leitura.
- Validação final no computador de Wanderson, pois o agente não tem acesso à sessão autenticada do JW Hub.

A aprovação autoriza executar as etapas viáveis; não elimina essas pendências nem autoriza contornar proteções do JW Hub.

## Fora deste pacote

- Leitura automática de novos lotes, sincronização contínua com o JW Hub e importação sem confirmação.
- Publicação da extensão nas lojas.
- Importação do PDF, telefones, fotos, informações familiares ou outras categorias de pessoas.
