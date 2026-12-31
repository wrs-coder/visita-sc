# Regras da extensão

- A extensão do JW Hub fica isolada em `extension/visita-sc-jwhub/`, usa somente a aba ativa após ação do usuário e gera um arquivo local; seu ZIP público fica fora do APK/AAB, porque a leitura pertence ao computador e não ao Android.
- A extensão confia no filtro aplicado pelo usuário (não exige selo por pessoa) e o tipo da lista é confirmado na janela; o arquivo do Visita SC (anciãos, com usuário) mantém o formato v1 e o do Analisador leva só nome e congregação, porque selos grudados bloquearam listas válidas e o Analisador não precisa de e-mail.
- No aplicativo Android o botão, o guia e a Ajuda da extensão aparecem, mas nunca oferecem nem buscam o ZIP: o passo 1 mostra o endereço do site (passos webOnly/appOnly na Ajuda), porque o usuário preferiu cautela com a Play Store.
- Os filtros são lidos pela estrutura real (ptrn-pills .pill__text, contador e os três botões rápidos por posição, ligado = bg-p100) e as designações por pessoa vêm de cada selo e do campo Modalidades; nada disso bloqueia a leitura, só o arquivo do Visita SC exige o filtro Ancião, porque rótulos mudam de idioma e uma lista sem filtro liberaria acesso a quem não é ancião.
- A versão da extensão vem só do `manifest.json` (o guia do site a lê para o nome do ZIP, o selo e o endereço do download), porque um número repetido se desencontra e entrega cópia antiga.
