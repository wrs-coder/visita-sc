# Extensão JW Hub 1.4.1: reconhecer "Nenhum(a)"

## O que está errado
O JW Hub escreve **Nenhum(a)**, com o "(a)" no final. A versão 1.4.0 só reconhece "Nenhum" e "Nenhuma", então trata "Nenhum(a)" como uma data ilegível e manda a pessoa para **Conferir**. Repeti a regra com o seu texto exato:

```text
Texto no JW Hub    Hoje (1.4.0)    Depois (1.4.1)
Nenhum             Apto            Apto
Nenhum(a)          Conferir        Apto
```

## O que muda
1. **"Nenhum(a)" passa a contar como "Nunca cursou".** O mesmo vale para variações como "Nenhum/a", "Ninguno(a)" e textos com ponto final.
2. **Telefone e e-mail com "Nenhum(a)"** ficam em branco no Excel, para esse texto não virar contato.
3. **Início como pioneiro com "Nenhum(a)"** continua em **Conferir**, mas com o motivo certo: "não informado".
4. A versão sobe para **1.4.1** e o download passa a ser `VisitaSC_JwHub-v1.4.1.zip`.

## O que não muda
- Quem fez a escola há menos de 5 anos, ou não cumpre o tempo de pioneiro, continua fora da lista.
- Quem tem "Nenhum(a)" mas outro ponto pendente, como idade abaixo de 19 anos, continua em **Conferir** por esse outro motivo.
- Cores, colunas e abas do Excel, arquivos do Visita SC e do Analisador, e o aplicativo Android.

## Como vou conferir
- Teste automático com o trecho que você enviou, `<span>Nenhum(a)</span>`, lido de um cartão até o Excel: a pessoa precisa aparecer em **Aptos** com "Nunca cursou".
- Testes que já existem da extensão, para garantir que nada mudou.
- Conferência do arquivo de download, para confirmar que leva a versão 1.4.1.

## Depois de pronto
Publicar o site, baixar a 1.4.1 pelo botão **Extensão JW Hub**, trocar a pasta antiga e tocar em **Recarregar**. O teste final na página real do JW Hub fica com você.

## Detalhes técnicos
- `extension/visita-sc-jwhub/pioneer-school.js`: normalizar o texto antes da comparação (remover sufixo `(a)`, `(o)`, `/a`, `(as)` e pontuação final) em uma única função, usada por `evaluate`, pela coluna da última escola, pelo início como pioneiro, pelo telefone e pelo e-mail.
- `src/lib/jwhub-pioneer-school.test.ts`: novos casos.
- `extension/visita-sc-jwhub/manifest.json`: versão 1.4.1; reconstruir o ZIP público.
- Sem mudança em banco de dados.
