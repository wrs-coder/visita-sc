# Visita SC · Listas do JW Hub

Extensão manual para Chrome e Edge, separada do Visita SC e do Android.

## Instalar

No Visita SC, em **Congregações → Lista de anciãos**, toque em **Extensão JW Hub · baixar e instalar** para abrir o guia ilustrado e baixar o ZIP. Se preferir, siga manualmente:

1. Descompacte o arquivo `VisitaSC_JwHub-v….zip` (o número é a versão) em uma pasta.
2. Abra `chrome://extensions` no Chrome ou `edge://extensions` no Edge.
3. Ative o **Modo do desenvolvedor**.
4. Toque em **Carregar sem compactação** e escolha a pasta descompactada.

## Atualizar

1. Baixe o novo ZIP pelo guia e descompacte em uma pasta nova.
2. Na tela de extensões, remova a versão antiga.
3. Toque em **Carregar sem compactação** e escolha a pasta nova.
4. Confira se o cartão mostra o novo número de versão.

## Usar

1. Entre no JW Hub normalmente. A senha é digitada somente no JW Hub.
2. Abra a lista de pessoas e aplique o filtro desejado (Ancião, Servo ministerial, Pioneiro regular ou Petição A-2), para o circuito inteiro ou para as congregações escolhidas.
3. Toque em **Carregar mais** no próprio JW Hub até carregar todos. A extensão não clica por você.
4. Abra a extensão: ela confere a página sozinha. **Conferir novamente** repete a leitura.
5. Confira a linha **Filtros ativos** e, em **Esta lista é de**, confirme o tipo. A extensão lê as pílulas dos filtros, o contador e os três botões rápidos; só sugere o tipo quando há um único filtro de tipo. Os selos de cada pessoa não bloqueiam nada.
6. Toque em **Arquivo para o Visita SC** (só anciãos, para o acesso por código) ou **Arquivo para o Analisador** (os quatro tipos).
7. No Visita SC: **Congregações → Lista de anciãos → Importar arquivo**. No Analisador: importe o arquivo na tela inicial e abra **Conferência com o JW Hub**.

## Escola de Pioneiros — Excel (.xlsx)

1. No JW Hub, aplique **Pioneiro regular** e carregue toda a lista.
2. Na extensão, selecione **Escola de Pioneiros**. Só então são lidos idade, datas e contatos.
3. Informe a **Data da próxima escola** e confira os totais.
4. Toque em **Baixar Excel (.xlsx)**. O arquivo tem **Resumo**, **Aptos** e **Conferir**, ordenados por congregação e nome, com colunas dimensionadas e filtros nas listas.

- Precisa completar 5 anos desde a última escola até a próxima; o campo vazio significa que nunca cursou.
- Precisa completar 1 ano de pioneiro até a escola **ou** ter começado até 30 de setembro do ano anterior.
- Idade é estimada a partir da idade decimal do JW Hub e da data da leitura. Menores de 18 ficam em **Conferir** (somente com os pais); idade estimada entre 18 e 19 também fica em **Conferir**, sem inventar nascimento.
- Datas ausentes ou não reconhecidas vão para **Conferir**, com o motivo; data conhecida que não atende exclui a pessoa, mesmo que outro campo esteja ausente.
- Quem não atende não entra no Excel: nem nome, congregação ou contatos. Só a quantidade aparece no Resumo.
- O Excel da Escola inclui telefone e e-mail, como autorizado para comunicação. Nenhum contato é enviado para a nuvem nem guardado pela extensão ao fechá-la.
- **Arquivo para o Visita SC (.json)** gera a lista específica para importar em Grandes Eventos → Escola do Serviço de Pioneiro, com a prévia de conferência antes de salvar.
- Sexo e designação da congregação acompanham a lista: ancião e servo são homens; o Visita SC sugere a marca pelo primeiro nome quando o JW Hub não a informa. Você pode corrigir a marca na ficha.

## Limites e privacidade

- A leitura usa os cartões que já estão na página. Registros que ainda não foram carregados não podem ser inventados.
- Arquivo do Visita SC: nome, usuário derivado do e-mail do JW Hub e congregação. Arquivo do Analisador: nome, congregação e designações (ancião e servo pelos selos; pioneiro regular pelo campo “Modalidades”). Nesses dois arquivos, fotos, telefones, idade, cônjuge e outras informações ficam de fora. O Excel da Escola é uma exportação separada.
- Não lê senha, cookies, tokens ou histórico; não chama interfaces privadas e não envia dados para a nuvem.
- A exportação é bloqueada se a lista estiver incompleta, se faltar nome ou congregação ou se a contagem não conferir. O arquivo do Visita SC também exige usuário em todas as pessoas e o filtro “Ancião” ativo (sem filtro nenhum ele fica bloqueado).
- O tipo da lista é o que você confirma na janela. Se o filtro da página estiver errado, o arquivo também estará: confira antes de aplicar.
- O arquivo contém dados pessoais. Guarde-o com cuidado e não o compartilhe publicamente.
- A validação final em Chrome e Edge deve ser feita na página real pelo superintendente. A estrutura pode mudar; nesse caso a leitura deve falhar com aviso, não gerar um arquivo vazio.
- A extensão fica fora do aplicativo Android: nem o ZIP nem o botão de instalação aparecem nele.

Formatos: `visita-sc-jwhub-elders` versão 1 (Visita SC) e `visita-sc-jwhub-list` versão 2 (Analisador; a versão 1 continua aceita). Nenhum contém o endereço privado do circuito.
