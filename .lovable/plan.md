# Faixa preta "Visita SC" no topo do aplicativo Android

## O que encontrei

- A faixa é a barra de título do próprio Android, não uma tela do Visita SC. Por isso aparece igual em todas as telas e acessos.
- Ela surgiu com um dos três ajustes de conformidade da Play Store (exibição de ponta a ponta). Esse ajuste monta a janela do aplicativo um instante **antes** de o aplicativo trocar o visual de abertura pelo visual definitivo. O visual de abertura, no Android 12 ou mais novo, traz barra de título; o definitivo não traz.
- Li os arquivos do projeto Android e a ordem está exatamente assim. Não tenho como ligar um aparelho aqui, então a causa é a mais provável pela leitura do código, e a confirmação final é o seu teste no A72.
- Nada no site ou nas telas do aplicativo está errado: é só a "moldura" nativa.

```text
 Hoje (com defeito)            Depois da correção
┌──────────────────────┐      ┌──────────────────────┐
│ 22:07      ▪ ▪ ▪ 80% │      │ 22:07      ▪ ▪ ▪ 80% │
├──────────────────────┤      ├──────────────────────┤
│ Visita SC            │ ←    │ Início        🔔  ⋮  │
├──────────────────────┤ sai  │                      │
│ Início        🔔  ⋮  │      │  (telas como antes)  │
│                      │      │                      │
└──────────────────────┘      └──────────────────────┘
```

## O que será feito

1. O aplicativo passa a aplicar o visual definitivo (sem barra de título) antes de montar a janela de ponta a ponta.
2. Reforço: o visual de abertura também passa a declarar "sem barra de título", para o defeito não voltar se a ordem mudar no futuro.
3. A exibição de ponta a ponta exigida pelo Android 15 continua ligada; os outros dois ajustes da Play Store não mudam.
4. Versão continua 7.1.0 (61), porque ainda não foi enviada à Play Store.

## Como conferir (ação sua)

- `git pull`, gerar de novo pelo Android Studio e abrir no A72: a faixa preta some em todas as telas.
- Conferir de passagem: relógio e bateria visíveis no Início, teclado nos Esboços, tela cheia de leitura e modo escuro.
- Se a faixa continuar, me envie uma captura de tela: o passo seguinte é trocar o momento em que a ponta a ponta é ligada.

## O que não muda

- Site, Analisador, Conversor, banco de dados e todas as telas do aplicativo.

## Ordem de publicação escolhida

1. Gerar e enviar a 7.1.0 (61) já com esta correção à Play Store.
2. Esperar a aprovação do Google, sem criar prazo de tolerância e sem mudar o servidor para aceitar o acesso antigo só pelo código.
3. Depois da aprovação, publicar o site: assim a identificação dos anciãos e o Analisador 41 chegam juntos, sem deixar o aplicativo antigo entrar sem identificação.
4. Até essa publicação, o site continua na versão atual; por isso o teste com o código 0000 pode continuar entrando direto e o Analisador 41 ainda não aparece para os usuários.

## Detalhes técnicos

- `MainActivity.java`: `setTheme(R.style.AppTheme_NoActionBar)` antes de `EdgeToEdge.enable(this)` (hoje `EdgeToEdge.enable` cria o DecorView ainda com `AppTheme.NoActionBarLaunch`, cujo pai `Theme.SplashScreen` em API 31+ deriva de `Theme.DeviceDefault.DayNight`, com ActionBar; o `setTheme` do `BridgeActivity` chega tarde).
- `values/styles.xml`: `windowActionBar=false`, `windowNoTitle=true` e os equivalentes `android:` em `AppTheme.NoActionBarLaunch`.
