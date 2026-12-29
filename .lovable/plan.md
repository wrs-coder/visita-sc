# Guia fácil para instalar a extensão do JW Hub

## Objetivo

Deixar a instalação manual da extensão mais simples para quem não entende de tecnologia, sem publicar em loja e sem mudar a leitura do JW Hub, a importação de anciãos ou o aplicativo Android.

O usuário terá, dentro do Visita SC, um botão para baixar o ZIP e uma janela com instruções curtas, imagens ilustrativas e botões para copiar os endereços do Chrome e do Edge.

## O que foi confirmado

- O pacote `public/extensoes/visita-sc-jwhub.zip` já existe e tem cerca de 7,5 KB.
- A instalação atual exige descompactar o ZIP, abrir `chrome://extensions` ou `edge://extensions`, ativar o modo de desenvolvedor e usar “Carregar sem compactação”.
- Em Congregações → Lista de anciãos já existem “Importar arquivo” e “À mão”, mas não há um botão para baixar a extensão ou abrir um guia de instalação.
- A Ajuda já explica como usar a extensão depois de instalada, mas ainda não orienta todo o processo de instalação.
- O ZIP e a pasta `extensoes` já são removidos do pacote Android pelos scripts atuais.

## 1. Um atalho visível na Lista de anciãos

Abaixo dos botões “Importar arquivo” e “À mão”, acrescentar um único botão de largura inteira: **“Extensão JW Hub · baixar e instalar”**.

Esse botão abre o guia. Ele não seleciona arquivo, não altera a lista de anciãos e não inicia nenhuma gravação. “Importar arquivo”, “À mão”, a aprovação e a conferência das congregações continuam como estão.

```text
┌────────────────────────────────┐
│ Lista de anciãos (12)          │
│                                │
│ [ Importar arquivo ] [ À mão ] │
│                                │
│ [ 🧩 Extensão JW Hub ·         │
│       baixar e instalar ]      │
└────────────────────────────────┘
```

## 2. Janela com o passo a passo ilustrado

Criar uma janela com rolagem, título **“Instalar a extensão no computador”** e um aviso logo no começo: **“A instalação é feita no Chrome ou Edge do computador, não no celular.”**

Conteúdo, nesta ordem:

1. **Baixe o arquivo.** Botão principal “Baixar extensão (ZIP)”. O download busca o arquivo e salva um Blob, evitando o link direto que falha na prévia. Se falhar, mostrar uma mensagem simples para tentar novamente com internet; não mostrar sucesso falso.
2. **Descompacte o ZIP.** Explicar “Extrair tudo” ou “Descompactar” em uma frase, com uma ilustração local.
3. **Abra a tela de extensões.** Dois botões: “Copiar endereço do Chrome” e “Copiar endereço do Edge”. Os endereços `chrome://extensions` e `edge://extensions` serão copiados, não abertos como links, porque o navegador pode bloquear essa navegação. Confirmar a cópia com um aviso curto.
4. **Ative o Modo do desenvolvedor.** Imagem destacando a chave no canto superior.
5. **Carregue a pasta descompactada.** Imagem destacando “Carregar sem compactação”; reforçar que deve escolher a pasta, não o ZIP.
6. **Depois de instalar.** Resumo em três passos: abrir a lista de anciãos no JW Hub e usar “Carregar mais” até completar; abrir a extensão e gerar o arquivo; voltar ao Visita SC e usar “Importar arquivo”.

As imagens serão ilustrações locais pequenas, com números e destaques, sem nomes, e-mails ou outros dados reais. Não serão necessárias capturas da sessão do JW Hub.

### Prévia da janela no celular

```text
┌────────────────────────────────┐
│ Instalar no computador       × │
│ Chrome ou Edge · não no celular│
│                                │
│ [ ⬇ Baixar extensão (ZIP) ]    │
│                                │
│ 1  Descompacte o arquivo       │
│    ┌────────────────────┐      │
│    │ ZIP → Extrair tudo │      │
│    └────────────────────┘      │
│                                │
│ 2  Abra as extensões           │
│    [ Copiar Chrome ]           │
│    [ Copiar Edge ]             │
│                                │
│ 3  Ative o Modo desenvolvedor  │
│ 4  Carregue a pasta extraída   │
│                                │
│ Depois: JW Hub → Gerar arquivo │
│ → Importar arquivo no Visita SC│
│                                │
│ [ Entendi ]                    │
└────────────────────────────────┘
```

A janela poderá rolar; o desenho acima resume o conteúdo, não representa todos os elementos visíveis ao mesmo tempo.

## 3. Textos e documentação

- Traduzir os novos rótulos em português, inglês e espanhol.
- Atualizar a Ajuda para apontar o novo botão e explicar a instalação com os mesmos rótulos da tela.
- Atualizar o README da extensão para mencionar o guia dentro do Visita SC, mantendo as instruções manuais como alternativa.
- Manter a extensão na versão 1.0.0, pois seu código e seu formato de arquivo não mudam.

## Detalhes técnicos e arquivos envolvidos

- Novo `src/components/congregations/JwHubExtensionGuideDialog.tsx`: janela, download, cópia dos endereços e estados de sucesso/erro.
- `src/components/congregations/ElderAllowList.tsx`: somente o atalho e a abertura da janela.
- Novas ilustrações locais em uma pasta de guia, separadas do ZIP; somente a extensão e o ZIP continuam fora do Android.
- `src/i18n/locales/pt.json`, `en.json` e `es.json`: textos novos.
- `src/lib/help/help-content.ts`: passo atualizado com rótulos reais.
- `extension/visita-sc-jwhub/README.md`: referência ao guia.
- Novo teste de interface ao lado dos testes de Congregações, cobrindo abertura, download, falha de download e cópia dos endereços.

Não alterar `reader-core.js`, o formato `.json`, `elder-list-import.ts`, a conferência de importação, funções de gravação, tabelas, regras de acesso, versão do Android ou scripts de empacotamento. Ao final, verificar novamente que o ZIP não entra em `dist-app`.

## Conferência obrigatória

- Abrir o guia em celular e computador; conferir rolagem, imagens, textos e botões sem desalinhamento.
- Baixar o ZIP com sucesso e conferir que o arquivo continua válido.
- Simular falha de rede no download: aparece aviso e nenhuma tela trava.
- Copiar os dois endereços e confirmar o aviso de cópia.
- Abrir e fechar o guia sem alterar a lista de anciãos, aprovações ou congregações.
- Manter “Importar arquivo” e “À mão” funcionando como antes.
- Rodar os testes novos, a suíte existente e a checagem de tipos; conferir o build e a ausência do ZIP no pacote Android.

A validação da leitura na página real do JW Hub continua sendo uma pendência separada; este pacote não declara que ela foi concluída.

## Fora deste pacote

- Publicação nas lojas do Chrome ou Edge.
- Instalação automática, leitura automática de “Carregar mais” ou envio direto da extensão para o Visita SC.
- Importação de PDF e qualquer mudança na leitura ou nos dados importados.
