# Regras da extensão

- A extensão do JW Hub fica isolada em `extension/visita-sc-jwhub/`, usa somente a aba ativa após ação do usuário e gera um arquivo local; seu ZIP público fica fora do APK/AAB, porque a leitura pertence ao computador e não ao Android.
- A extensão confia no filtro aplicado pelo usuário (não exige selo por pessoa) e o tipo da lista é confirmado na janela; o arquivo do Visita SC (anciãos, com usuário) mantém o formato v1 e o do Analisador leva só nome e congregação, porque selos grudados bloquearam listas válidas e o Analisador não precisa de e-mail.
- O botão, o guia e a Ajuda da extensão ficam escondidos no aplicativo Android (isNativeApp / passos webOnly), porque a extensão é só do computador.
