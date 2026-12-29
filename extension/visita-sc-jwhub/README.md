# Visita SC · Lista de anciãos

Extensão manual para Chrome e Edge, separada do Visita SC e do Android.

## Instalar

No Visita SC, em **Congregações → Lista de anciãos**, toque em **Extensão JW Hub · baixar e instalar** para abrir o guia ilustrado e baixar o ZIP. Se preferir, siga manualmente:

1. Descompacte o arquivo `visita-sc-jwhub.zip` em uma pasta.
2. Abra `chrome://extensions` no Chrome ou `edge://extensions` no Edge.
3. Ative o **Modo do desenvolvedor**.
4. Toque em **Carregar sem compactação** e escolha a pasta descompactada.

## Usar

1. Entre no JW Hub normalmente. A senha é digitada somente no JW Hub.
2. Abra a lista de pessoas da congregação e aplique o filtro de anciãos.
3. Toque em **Carregar mais** no próprio JW Hub até carregar todos. A extensão não clica por você.
4. Abra a extensão e toque em **Conferir novamente**.
5. Com a lista completa, toque em **Gerar arquivo**.
6. No Visita SC, abra **Congregações → Lista de anciãos → Importar arquivo**, escolha o arquivo e confira antes de salvar.

## Limites e privacidade

- A leitura usa os cartões que já estão na página. Registros que ainda não foram carregados não podem ser inventados.
- A extensão lê somente nome, usuário derivado do e-mail do JW Hub e congregação. Fotos, telefones, idade, cônjuge e outras informações ficam de fora.
- Não lê senha, cookies, tokens ou histórico; não chama interfaces privadas e não envia dados para a nuvem.
- A exportação é bloqueada se a lista estiver incompleta, se houver pessoas que não são anciãos, se faltar identificação ou se a contagem não conferir.
- O arquivo contém dados pessoais. Guarde-o com cuidado e não o compartilhe publicamente.
- A validação final em Chrome e Edge deve ser feita na página real pelo superintendente. A estrutura pode mudar; nesse caso a leitura deve falhar com aviso, não gerar um arquivo vazio.

O arquivo gerado usa o formato `visita-sc-jwhub-elders`, versão 1, e não contém o endereço privado do circuito.
