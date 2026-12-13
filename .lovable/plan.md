# Importar os formatos anexados nas duas ferramentas

## Objetivo

Permitir que Conversor S-21 e Analisador leiam os formatos dos anexos, mantendo a leitura atual e sem alterar o Visita SC ou a versão Android. Uma entrega integrada, com verificações internas por tipo de arquivo. Cartões individuais em PDF, imagem e Excel entram nas duas ferramentas; S-88 e S-21 de totais em Excel entram somente no Analisador.

## O que foi confirmado nos anexos e no código

- António_Segunda_Ed.pdf tem duas páginas, 75 campos nas anotações de cada página e índice de formulário vazio. Os nomes terminam em `_1` e `_2`; os anos são 2026 e 2027. O leitor atual exige o nome exato sem esse sufixo e retorna um único cartão por arquivo.
- Moisés_Sebastião.pdf tem duas páginas com texto fixo, sem campos preenchíveis; Patricia_Domingos.pdf tem uma página no mesmo tipo. Seus dados e marcas estão no conteúdo da página.
- S-21.png é uma imagem legível do cartão de Mariquinha Neves Satumbo, ano 2026; exige reconhecimento de texto e das caixas marcadas.
- Grupo_01.xlsx tem uma aba `G 01`, com 30 blocos de cartões. Valores e datas estão nas células; caixas de seleção estão nos controles e nas descrições de objetos do Excel.
- S-88.xlsx tem uma aba `Assistências` com quatro quadros: fim de semana em cima e meio de semana embaixo, anos 2025/2026 e 2026/2027 lado a lado. Há médias de fórmula iguais a zero em meses sem número de reuniões nem assistência total.
- S-21-Totais.xlsx tem uma aba `Total` com três blocos: TOTAL DOS PUBLICADORES, TOTAL DOS PIONEIROS REGULARES e TOTAL DOS PIONEIROS AUXILIARES, ano 2025/2026. Quantidades aparecem nas observações (por exemplo, `126 PUBLICADORES`); estudos e horas estão em suas colunas. O identificador atual de totais aceita os nomes sem o prefixo `TOTAL DOS`, por isso precisa reconhecer esses títulos explicitamente.
- O Conversor usa PDF com campos como entrada; a biblioteca de Excel é usada na exportação. O Analisador tem entrada de PDF com campos e caminhos de JSON/XML. Não foi encontrado leitor de imagens nessas entradas.

## Implementação, em ordem

### 1. Leitor compartilhado, mantendo o caminho atual

1. Preservar a leitura dos PDFs comuns como primeira opção.
2. Acrescentar leitura por página e normalização apenas dos sufixos reconhecidos nos campos S-21, sem misturar páginas ou anos.
3. Retornar uma lista de cartões por arquivo; integrar essa lista nas duas ferramentas, inclusive importação em lote e pastas. Na troca de um cartão, pedir escolha quando houver vários candidatos.
4. Manter identificação por pessoa/ano, datas, grupos e regras de atualização existentes.

### 2. PDFs com texto fixo

1. Extrair texto e coordenadas de cada página e localizar cabeçalho, colunas e meses do S-21.
2. Ler marcas de participação, pioneiro auxiliar, sexo e privilégios pela posição, não pela sequência de texto extraída.
3. Separar os anos do Moisés e preservar os números da Patricia, inclusive as 56 horas de setembro, sem marcar pioneiro por dedução.
4. Se a estrutura não for reconhecida, tentar leitura visual com conferência; se continuar incerta, informar o motivo sem importar silenciosamente.

### 3. Excel com cartões

1. Ler todas as abas e identificar blocos pelos rótulos do S-21, não por uma única posição fixa.
2. Ler células, datas, anos e controles de caixa de seleção associados à posição do cartão. Comparar as representações disponíveis sem contar o mesmo controle duas vezes.
3. Separar cartões por pessoa/ano; manter vazios diferentes de zeros e ignorar linhas de total como relatórios mensais.
4. No Analisador, mostrar o destino dos cartões e permitir escolher o grupo; a aba pode sugerir o nome, mas não substituir grupos já existentes ao atualizar.
5. Não executar macros, links externos ou fórmulas; ler valores disponíveis e avisar quando faltar resultado necessário.

### 3.1. Excel de assistência S-88 e S-21 de totais — somente Analisador

1. Reconhecer os quadros do S-88 pelos cabeçalhos e anos, separando fim de semana de meio de semana e sem misturar os dois anos lado a lado.
2. Ler número de reuniões, assistência total e média disponível. Média zero de fórmula com os dois campos de origem vazios não significa mês informado. Preservar zero explícito quando houver informação de origem e mostrar inconsistências para conferência.
3. Ignorar linhas de resumo anual como registros mensais; preservar a regra atual de apresentação das médias, sem recalcular fórmulas do Excel.
4. Reconhecer os três títulos `TOTAL DOS ...` e extrair quantidades das observações, estudos e horas pelas colunas correspondentes. Não transformar totais em pessoas ou marcar privilégios pelos controles do modelo.
5. No Analisador, alimentar os blocos existentes de Assistência às reuniões e Conferência dos totais, guardando no Back-up. Reimportação atualiza o mesmo mês/categoria, sem somar em duplicidade nem apagar períodos ausentes no novo arquivo.
6. Não adicionar leitura, apresentação ou importação de S-88 e S-21 de totais em Excel ao Conversor. Esses leitores e sua integração ficam no Analisador, separados do leitor compartilhado de cartões individuais.
7. Incluir os dois arquivos na conferência antes de aplicar. Cancelar preserva cartões, assistência e totais existentes.

### 4. Imagens e PDFs digitalizados

1. Fazer reconhecimento local do texto e localizar grade/caixas do cartão, sem enviar dados a serviços externos.
2. Usar o reconhecimento visual somente quando não houver campos ou texto confiáveis.
3. Mostrar progresso e permitir cancelar a leitura. Processar em sequência com limites de tamanho, páginas e resolução para proteger o celular.
4. Mostrar campos duvidosos com o recorte original para correção; não transformar dúvida em não participação, zero ou privilégio.
5. Os arquivos de reconhecimento precisam ser baixados antes do primeiro uso sem internet. Guardar os recursos necessários no modo sem internet próprio das ferramentas, sem incluir nada no APK/AAB.
6. Validar a viabilidade e precisão do reconhecimento local no anexo antes de considerar a função pronta. Não prometer leitura perfeita de fotos borradas ou manuscritas.

### 5. Conferência e integração

- Ampliar os seletores e mensagens para PDF, PNG/JPG e XLSX de cartões individuais nas duas ferramentas. S-88 e S-21 de totais em Excel são exclusivos do Analisador.
- Reutilizar a conferência do Analisador; acrescentar no Conversor uma conferência dos novos formatos antes de juntá-los à lista.
- Mostrar origem, página/aba, pessoa, ano e alertas. Permitir corrigir dúvidas, excluir candidatos e cancelar sem alterar o trabalho atual.
- Manter a recuperação antes de aplicar alterações no Analisador.
- Preservar exportações Hourglass, TSWin e Circuit Manager e o envio atual para a Pauta.

## Prévia de celular — referência iOS / One UI

Janela simples, com identificação no topo, conteúdo rolável e confirmação sempre visível. No computador, documento e dados podem aparecer lado a lado; no celular, o original abre por botão.

```text
┌────────────────────────────────┐
│ Conferir importação          ✕ │
│ [Novos] [Atualizados] [Alertas]  │
│ António · página 1 de 2       ⌃ │
│ Ano de serviço: 2026            │
│ Nome e datas                 ⌄ │
│ Relatórios mensais           ⌄ │
│ [Ver documento original]       │
│                                │
│ ⚠ Campos a conferir            │
│ Março · Pioneiro auxiliar       │
│ [Marcado / Não marcado     ▾]   │
│                                │
├────────────────────────────────┤
│ [Cancelar]       [Confirmar]    │
└────────────────────────────────┘
```

A indicação de dúvida é um exemplo de estado da tela, não uma afirmação de que o campo de março do António é ilegível.

## Segurança e preservação

- Seguir instructions.md e instructions-ferramentas.md; mudanças restritas às ferramentas e seus testes.
- Nenhum novo servidor, login ou envio externo de documentos.
- Não incorporar documentos pessoais aos arquivos públicos do site ou ao repositório; usar amostras sintéticas nos testes mantidos.
- Limites de descompactação e validação de XML no XLSX; rejeitar estruturas perigosas.
- Não mudar cálculos, classificações, formatos de exportação ou dados antigos para acomodar os leitores novos.

## Detalhes técnicos

- Novo módulo de leitura compartilhado de cartões individuais sob public/ferramentas/S21_Export/, sem dependências de src/. Leitores de S-88 e S-21 de totais em Excel ficam sob public/ferramentas/Analisador/ e não são carregados pelo Conversor.
- converter.js mantém a normalização de cartões; novos leitores convertem para o mesmo formato de entrada.
- app.js e index.html das duas ferramentas recebem integração e conferência; estilos apenas onde necessário.
- Recursos de extração de PDF e reconhecimento de imagem carregados apenas quando usados, com versões compatíveis de biblioteca e worker.
- Analisador/sw.js e atualização dos recursos próprios das ferramentas preservam o isolamento offline. Nenhuma mudança no service worker do Visita SC.
- Testes em ferramentas-testes/ e regras de arquitetura registradas nos arquivos de instruções aplicáveis.

## Critérios de conclusão

1. António e Moisés produzem dois cartões cada, sem misturar 2026 com 2027; Patricia produz um.
2. Conferir os 30 blocos da planilha e suas caixas com os valores originais; não presumir 30 pessoas distintas.
3. Conferir a imagem de Mariquinha campo por campo, incluindo os meses marcados e os estudos, com dúvidas expostas.
4. PDFs tradicionais e o caso Abílio continuam com os mesmos resultados.
5. Cancelamento preserva o trabalho; repetição não duplica cartões no Analisador; troca de PDF com várias páginas exige escolha.
6. Somente no Analisador, S-88: conferir setembro de 2025 (fim de semana: 3 reuniões, 595 de assistência; meio de semana: 3 e 514) e setembro de 2026 (3 e 732; 3 e 585). Meses posteriores vazios não entram como assistência zero só pela fórmula da média.
7. Somente no Analisador, S-21 de totais: conferir setembro de 2025 — publicadores: 126 e 88 estudos; pioneiros regulares: 21, 90 estudos e 919 horas; auxiliares: 26, 47 estudos e 422 horas. Junho dos auxiliares mantém estudos em branco, 2 pessoas e 76 horas.
8. Conferir arquivos corrompidos, estrutura não reconhecida, campos vazios, zeros, múltiplas páginas e anos.
9. Rodar testes das ferramentas, isolamento e checagem de tipos; testar as duas telas em 393×687 e 1280×1800, incluindo confirmação e exportações.
10. Conferir leitura local após baixar os recursos necessários, sem rede e com sinal sem resposta; informar limitações do teste e do reconhecimento visual.

## Fora do escopo

S-88 e S-21 de totais em Excel no Conversor; leitura universal de qualquer planilha, interpretação livre de qualquer documento, garantia de precisão em manuscritos, envio para IA externa, alterações do app Visita SC e nova versão Play Store.
