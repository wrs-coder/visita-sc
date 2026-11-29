# Build de Produção Android (APK / AAB assinado para Play Store)

Este guia cobre **gerar a keystore**, **compilar o AAB assinado** e a **checklist da Play Console**.

> Pré-requisito: `npm install`, `npm run cap:install` e `npm run cap:add:android` já executados (veja `CAPACITOR.md`). A pasta `android/` já está versionada neste repositório.

---

## 0. Package Name atual

O aplicativo usa o Package Name próprio **`com.waorodrigues.visitasc`**.

> O antigo `app.lovable.visitasc` pertence ao namespace compartilhado da plataforma
> e já estava registrado na Play por outra chave de assinatura — por isso a Play
> Console pedia "comprovar a propriedade de uma chave de assinatura". Com o ID
> próprio, esse bloqueio deixa de existir e **qualquer keystore sua** passa a ser a
> chave de upload oficial deste app.

---

## 1. Gerar a keystore (apenas uma vez na vida do app)

⚠️ **CRÍTICO**: guarde o arquivo `.keystore` + as senhas em local seguro (gerenciador de senhas + backup offline). Se perder, com Play App Signing ativo ainda é possível solicitar a redefinição da chave de upload — mas faça dois backups mesmo assim.

> Um fingerprint SHA-256 identifica publicamente um certificado, mas **não contém a
> chave privada** e não permite recriar a keystore. O snippet exclusivo exibido pela
> Play Console também não substitui a keystore, o alias ou as senhas. Nunca coloque
> esses valores em `keystore.properties`.

```bash
npm run android:keystore
```

Gera `android/app/visita-sc-release.keystore`. O comando pede:

- Senha do keystore (anote!)
- Nome, organização, cidade, etc.
- Senha da chave (pode ser a mesma do keystore)

Como este é um Package Name novo e ainda não publicado, **não existe fingerprint
prévio a igualar**: a primeira keystore usada no primeiro AAB define a chave de
upload registrada pelo Google.


---

## 2. Criar o `android/keystore.properties` — OBRIGATÓRIO

> ⚠️ **Esta é a causa nº 1 de rejeição na Play Console.** Sem este arquivo, o Gradle antes gerava um AAB assinado com a **chave de debug**, e a Play recusava com *"O APK enviado tem uma assinatura diferente"*. Hoje o build de release **falha imediatamente** com uma mensagem explicativa quando o arquivo não existe.

Use o exemplo em `android-signing/keystore.properties.example`:

```properties
storeFile=visita-sc-release.keystore
storePassword=SUA_SENHA_DO_KEYSTORE
keyAlias=visita-sc
keyPassword=SUA_SENHA_DA_CHAVE
```

- `storeFile` é relativo a `android/app/` — coloque o `.keystore` nessa pasta.
- Esse arquivo e os `.keystore` já estão no `android/.gitignore` — **nunca commite**.
- `storePassword` e `keyPassword` são as senhas reais escolhidas ao gerar a chave;
  não use fingerprint SHA-256 nem snippet da Play Console nesses campos.

---

## 3. Assinatura no Gradle — já configurada ✅

Não é necessário editar nada. O `android/app/build.gradle` já:

- carrega `android/keystore.properties` no topo;
- define `signingConfigs { release { ... } }`;
- aplica `signingConfig signingConfigs.release` no `buildTypes.release`;
- **bloqueia** `assembleRelease` / `bundleRelease` com erro claro se `keystore.properties` estiver ausente (guarda `gradle.taskGraph.whenReady` no fim do arquivo);
- mantém `minifyEnabled false` de propósito, para evitar regressões de R8/ProGuard nesta submissão.

Builds de **debug** continuam funcionando sem keystore, para quem clonar o repositório.

O snippet em `android-signing/build.gradle.snippet` fica apenas como referência histórica.

---

## 4. Modo de carregamento do app

O `capacitor.config.ts` usa `webDir: "dist-app"` e **não possui `server.url`**.
Assim, a interface roda localmente no aparelho; apenas as chamadas de dados usam
os domínios publicados escolhidos dinamicamente.

Não adicione um `server.url`: isso voltaria a fazer o APK depender de uma página
remota para abrir. O uso sem internet continua coberto pelos dados e arquivos
locais do aplicativo.

---

## 5. Gerar o APK ou o AAB assinado

Versão preparada neste repositório: **6.1.0** (`versionCode 52`). Novidades
exclusivas para o SC: Pauta com Analisador e Ponte Rápida, cartões S-21 na
Pauta, recolher/expandir em todos os modos e correção do uso sem internet.
O empacotamento remove as ferramentas do site e bloqueia APK/AAB se encontrar
resíduos delas nos arquivos finais. A versão está preparada no código; gerar,
assinar e enviar o AAB à Play Console continuam sendo etapas separadas.

```bash
# AAB (formato exigido pela Play Store)
npm run android:release:aab
# → android/app/build/outputs/bundle/release/app-release.aab

# APK (instalação direta / testes)
npm run android:release:apk
# → android/app/build/outputs/apk/release/app-release.apk
```

---

## 5.1. Conferir a assinatura ANTES de subir 🔍

```bash
npm run android:verify:signature
```

O comando lê o AAB (ou o APK, se o AAB não existir), imprime o **SHA-256** do certificado e falha se detectar a chave de debug.

No **primeiro** envio deste Package Name não há fingerprint prévio para comparar:
basta que o artefato **não** esteja assinado com a chave de debug. O SHA-256 impresso
passa a ser o **Certificado da chave de upload** registrado pelo Google — anote-o.

Nos envios seguintes, o fingerprint precisa bater com o que aparece em
**Play Console → Configuração → Integridade do app → Certificado da chave de upload**.
Se não bater, você usou outra keystore — corrija o `keystore.properties` e gere de novo.


Envie o `.aab` em **Play Console → Produção (ou Teste interno) → Criar nova versão**.

---

## 5.2. Chave de upload × chave de distribuição (Play App Signing)

Com a **Assinatura de apps do Google Play ativada** existem **duas** chaves distintas:

| Chave | Quem detém | Para que serve |
|---|---|---|
| **Chave de upload** | Você (`visita-sc-release.keystore`) | Assinar o AAB que você envia à Play |
| **Chave de distribuição** | Google | Assinar o APK que chega ao aparelho do usuário |

Consequências práticas:

- O SHA-256 do seu AAB **não é** o SHA-256 do app instalado no celular.
- **Perder a chave de upload não é fatal**: em Play Console → Integridade do app →
  *Solicitar redefinição da chave de upload*, o Google registra uma nova. O app,
  o Package Name (`com.waorodrigues.visitasc`), as avaliações e os usuários são preservados.
- Perder a chave de distribuição seria fatal — mas ela está com o Google.

### App Links precisam dos DOIS fingerprints

`public/.well-known/assetlinks.json` contém os fingerprints das chaves de upload
e distribuição atualmente registradas.

Preencha em duas etapas:

1. Após gerar o primeiro AAB, rode `npm run android:verify:signature` e copie o
   SHA-256 impresso (chave de **upload**).
2. Após a primeira publicação, copie em
   **Play Console → Configuração → Integridade do app → Certificado de assinatura do app**
   o SHA-256 da **chave de distribuição** do Google.

```json
"sha256_cert_fingerprints": [
  "<SHA-256 da sua chave de upload>",
  "<SHA-256 da chave de distribuicao do Google>"
]
```

Sem isso, `visitasc.com.br` e `visita-sc.lovable.app` **não abrirão dentro do app**.
Não coloque textos de placeholder no array: qualquer valor inválido reprova o arquivo inteiro.

---

## 6. Versionamento (toda nova publicação)

Incremente em `android/app/build.gradle`:

```gradle
defaultConfig {
    versionCode 2        // +1 a cada upload na Play (atual: 1)
    versionName "4.0.1"  // visível ao usuário (atual: 4.0.0)
}
```


Mantenha o `version` do `package.json` alinhado ao `versionName`.


---

## 7. Conformidade já aplicada no projeto

- `targetSdkVersion 36` e `compileSdkVersion 36` (`android/variables.gradle`) — acima do mínimo exigido pela Play.
- `android:allowBackup="false"`, `android:fullBackupContent="false"` e `data_extraction_rules.xml` excluindo todos os domínios — nenhum dado do app entra em backup na nuvem ou transferência entre aparelhos.
- `android:usesCleartextTraffic="false"` explícito.
- Sem `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE`: backups, modelos e anexos usam o diretório privado via `@capacitor/filesystem` e o seletor do sistema via `@capacitor/share`. Única permissão declarada: `INTERNET`.
- Política de privacidade pública em **https://visitasc.com.br/politica-privacidade** (PT/EN/ES).

---

## Checklist Play Console

- [ ] Keystore gerada e com backup seguro em 2 locais (+ senhas no gerenciador)
- [ ] `android/keystore.properties` criado localmente
- [ ] `versionCode` incrementado e `versionName` atualizado
- [ ] AAB gerado com `npm run android:release:aab`
- [ ] **Assinatura conferida com `npm run android:verify:signature`** (SHA-256 igual ao da chave de upload na Play Console)
- [ ] Após a 1ª publicação: SHA-256 da chave de distribuição adicionado ao `public/.well-known/assetlinks.json`
- [ ] URL da política de privacidade preenchida na ficha do app
- [ ] Formulário de **Segurança dos dados (Data Safety)** preenchido:
      coleta de e-mail/nome/telefone para funcionamento do app, dados
      criptografados em trânsito, usuário pode solicitar exclusão
- [ ] Ícone 512x512 PNG
- [ ] Feature graphic 1024x500
- [ ] Screenshots (mínimo 2 de celular)
- [ ] Descrição curta e completa da loja
- [ ] Classificação de conteúdo respondida
- [ ] Público-alvo definido (não direcionado a crianças)

## Versão 4.1.0 — app 100% local com endereço de dados dinâmico

A partir da 4.1.0 o aplicativo instalado não abre mais um site remoto: os
arquivos ficam dentro do aparelho (casca local) e apenas as chamadas de dados
vão para os domínios publicados.

### Como empacotar

> **Passo a passo rápido (GitHub + VS Code, APK de teste):**
> 1. No VS Code, terminal na pasta do projeto: `git pull` (traz o código mais recente do GitHub).
> 2. `npm install` (só se o package.json mudou).
> 3. `npm run android:build` (refaz as telas, confere o carimbo e sincroniza o Android).
> 4. `cd android` e `gradlew.bat assembleDebug` (Windows) ou `./gradlew assembleDebug` (Mac/Linux).
> 5. Instale `android/app/build/outputs/apk/debug/app-debug.apk` e confira em Configurações → "Sobre este app" a versão e a data de hoje.
> Não existe o comando `npm run build:app`.

> **Atenção:** `npx cap copy android` e `npx cap update android` sozinhos **não refazem as telas**.
> Eles copiam o que já estiver em `dist-app/`, e o APK sai com o número novo e telas antigas.
> Use `npm run android:copy` (ou os comandos `android:release:*`). O comando confere o carimbo
> `dist-app/build-info.json` (versão + data) e para se as telas forem antigas. No aparelho,
> Configurações → "Sobre este app" mostra "Telas: versão · data".

```bash
npm run android:copy         # refaz as telas, confere e roda cap copy + cap update (depois: Android Studio)
npm run app:package          # build + gera a casca local em dist-app/
npm run android:release:apk  # APK de teste interno
npm run android:release:aab  # AAB para a Play Store
```

`npm run app:package` roda `npm run build` e depois `npm run app:shell`, que:

1. localiza a saída do cliente entre `dist/client`, `.output/public` e
   `dist/public` e usa **a mais recente** (evita empacotar uma build antiga);
2. sobe a **build** com `wrangler dev` dentro de `dist/server` (nunca o
   `wrangler.jsonc` da raiz, que aponta para o código-fonte) e captura o HTML
   inicial de `/`, com tempo limite por tentativa e 2 minutos no total;
3. se o servidor local não subir (por exemplo, no Windows, onde `npx` é um
   `.cmd`), **monta a casca estaticamente** a partir dos arquivos já gerados:
   usa o manifesto do Vite ou, na falta dele, identifica o bundle de entrada
   pelo conteúdo (`hydrateRoot`) e escreve um `index.html` completo;
4. **valida** o HTML (precisa começar com `<!DOCTYPE html>`, ter
   `<script type="module">` e referenciar `assets/`). Se falhar, o comando
   aborta com erro — nada é empacotado;
5. troca o `import()` dinâmico da casca por `<script type="module" src>` e
   adiciona `modulepreload` dos chunks de primeiro nível (o WebView do
   Capacitor falha em `import()` e isso causava tela branca);
6. deixa todos os caminhos **relativos** (`./assets/...`) com `<base href="./">`
   e remove `sw.js`, `manifest.webmanifest` e o `<link rel="manifest">` — o
   cache offline do site não roda no aplicativo instalado;
7. **confere todos os arquivos**: cada `assets/*.js|css` citado na casca e nos
   chunks precisa existir em `dist-app/`. Se faltar algum, o script tenta
   recopiar de outra pasta de saída candidata e, se ainda faltar, aborta
   listando o que faltou;
8. escreve `dist-app/` (pasta usada pelo Capacitor via `webDir`) e apaga as
   pastas de saída antigas para a próxima build não se confundir.


> Dentro do aplicativo instalado o service worker **não** é registrado
> (`src/components/PwaRegister.tsx`) e caches `html-*`/`static-*` antigos são
> apagados na abertura. Isso impede que uma casca velha, guardada por uma
> versão anterior do APK, aponte para chunks que já não existem.


No Windows, Linux ou macOS, o processo é o mesmo e não exige passos manuais:
basta rodar `npm run android:release:apk` ou `npm run android:release:aab`.
Nunca copie arquivos manualmente para `dist-app/`.

> Nota: o prerender oficial de SPA shell do TanStack Start não é usado aqui —
> ele espera `dist/server/server.js`, que o preset Cloudflare não gera.


### Endereço de dados

`src/lib/api-origin.ts` escolhe em tempo de execução, nesta ordem:

1. o último endereço que funcionou (memorizado no aparelho);
2. `https://visitasc.com.br`;
3. `https://www.visitasc.com.br`;
4. `https://visita-sc.lovable.app`.

Se uma chamada falhar por rede, a camada de dados repete automaticamente na
próxima origem, sem recarregar o app e sem deslogar o usuário.

As origens autorizadas no servidor estão em `src/lib/cors.ts`. Ao adicionar um
novo domínio, inclua-o nos dois arquivos.

### Versões

- Consulte `android/app/build.gradle` para `versionName` e `versionCode` atuais.
- O campo `version` do `package.json` permanece alinhado ao `versionName`.

### Teste obrigatório antes do AAB

1. Instalar o APK de teste em um aparelho real.
2. Abrir o app em modo avião: a tela inicial deve carregar (dados em cache).
3. Reativar a internet: login, cronograma e esboços devem sincronizar.

---

## 8. Domínio principal vs. contingências do app

Quando `visitasc.com.br` está definido como domínio **principal**, os endereços
`www.visitasc.com.br` e `visita-sc.lovable.app` respondem **302** para ele —
inclusive em `/api/public/ping`. O redirecionamento não carrega autorização
CORS, então essas origens não funcionam como contingência dentro do APK/AAB.

- A partir da versão **4.1.5**, a sonda de conexão descarta automaticamente
  origens que redirecionam (`redirect: "manual"`).
- Recomendado: **remover o domínio principal** (Project Settings → Domains →
  ⋯ → *Unset as primary*) para que os três endereços respondam diretamente e o
  app tenha três contingências reais.
