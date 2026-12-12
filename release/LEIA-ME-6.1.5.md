# Visita SC 6.1.5 (57) — preparação para a Play Store

Este pacote contém o código completo da interface, funções do servidor, projeto Android, scripts de empacotamento, migrações existentes e testes. As ferramentas do site permanecem em public/ferramentas e são removidas pelo empacotamento Android. Não contém dados dos usuários, senhas, dependências instaladas nem chave de assinatura.

## Ordem de publicação

1. Publicar este projeto no Lovable: a interface do site e as funções do servidor precisam corresponder à versão do Android. As colunas dos recursos/campos e a tabela de reuniões já foram conferidas na Lovable Cloud; não reaplique migrações no ambiente existente.
2. No computador, extrair o ZIP para uma pasta nova, fora do OneDrive, sem substituir metadados de outro repositório. Instalar as dependências com `bun install --frozen-lockfile` (ou `npm ci` com o arquivo de dependências incluído). Instalar a ferramenta de empacotamento, se ainda faltar: `bun add --dev @capacitor/cli@8`. Não executar cap:add:android: o projeto Android já está incluído.
3. Manter a configuração pública VITE_* utilizada pelo seu projeto para a conexão com a Lovable Cloud. Arquivos .env e credenciais não são incluídos por segurança; reutilize sua configuração local existente. Nunca coloque chaves privadas no código ou em variáveis VITE_*.
4. Ter Android Studio, SDK Android e JDK compatíveis com o projeto/Capacitor instalados. Usar a mesma chave de upload da versão publicada. Recuperar o arquivo de assinatura e android/keystore.properties do seu computador; não gerar outra chave para esta atualização.
5. Executar `bun run test -- --maxWorkers=2` e a conferência de tipos do projeto.
6. Executar `bun run android:release:aab` (no Windows, usar o terminal Git Bash para o script `sh gradlew`). Esse comando reconstrói as telas, confere a versão/isolamento, sincroniza os plugins e gera o AAB assinado.
7. Executar `bun run android:verify:signature`. Conferir o certificado com a chave de upload registrada na Play Console.
8. O arquivo final será android/app/build/outputs/bundle/release/app-release.aab. Testar em faixa interna antes de promover para produção: atualização sobre a versão anterior, dados já baixados sem internet e com rede fraca, reunião/boia fora do app, recursos liberados e entrada de anciãos.
9. Colar o conteúdo de play-store-6.1.5.txt nas notas da Play Store (468 caracteres, sem a quebra final).

## Novidades do aplicativo

As notas da 6.1.5 consolidam as mudanças desde a 6.1.1: proteção offline e sessão após reinício; fila da semana e avisos; sincronização ao vivo; recursos e exceções por visita; campos dos modelos; Pauta e calendário no Resumo; reuniões sincronizadas e excluídas na terça; oradores; boia com A−/A+; versículos nas anotações; apoio e última sincronização. São filtradas pelo público tanto na janela atual/histórico quanto no aviso de atualização. O Analisador não entra nessas notas nem no APK/AAB.

## Limites desta entrega

O ZIP não é um AAB assinado. A assinatura e o envio à Play Store exigem a chave de upload que está no computador do proprietário. A publicação do site/servidor também é uma ação separada. Não foi feito teste físico de atualização pela Play Store, reinício do celular ou sobreposição nativa Android nesta preparação. Nenhuma configuração de sincronização, sessão, dados de visitas ou Bíblia foi reescrita para preparar esta versão.
