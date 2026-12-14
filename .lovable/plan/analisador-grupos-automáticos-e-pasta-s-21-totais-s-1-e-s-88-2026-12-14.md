# Analisador — grupos automáticos e pasta "S-21 Totais, S-1 e S-88"

Pacote único, somente no Analisador (`public/ferramentas/Analisador/`). O Visita SC, o Conversor S-21 e a versão Android não são alterados.

## O que encontrei hoje

- Toda análise nova já nasce com uma pasta fixa chamada "Grupo 1".
- Essa pasta só some em um caso estreito: quando a importação cria grupos novos e ela está vazia e sem anotação.
- O nome da pasta importada só é considerado "o mesmo grupo" se for idêntico. "Grupo 01" e "Grupo 1" são tratados como grupos diferentes.
- Os S-21 de totais e o S-88 são guardados à parte, mas só aparecem como tabela de leitura; não há como abrir nem corrigir.
- Dos S-21 de totais, hoje só é aproveitado o número que está no início da observação (ex.: "126 PUBLICADORES"). Qualquer outro jeito de escrever fica em branco. O texto original da observação não é guardado.
- Em "Totais mensais", Publicadores mostra só Estudos e Irregulares. A coluna Total soma os meses, então a mesma pessoa irregular em 3 meses conta 3.

Ainda não reproduzi o caso exato das duas pastas "Grupo 1". O primeiro passo da execução é reproduzir com os seus arquivos de exemplo e registrar a causa em teste antes de corrigir.

## 1. Pasta "Grupo 1" só quando for necessária

- Análise nova começa sem nenhuma pasta de grupo.
- A pasta "Grupo 1" passa a ser criada somente quando entram cartões que não vieram divididos por grupo (arquivos soltos, ou arquivo de dados sem grupo).
- Quando os cartões já vêm em pastas, nenhuma pasta automática é criada.
- Na importação, nomes equivalentes caem na mesma pasta: "Grupo 1", "Grupo 01", "GRUPO  1". A tela de conferência continua mostrando "(já existe)" ou "(novo grupo)" antes de importar.
- Análises e Back-ups antigos: a pasta automática vazia (sem cartões, sem anotação, sem dirigente, sem encerramento) deixa de aparecer. Pasta com qualquer conteúdo nunca é removida.
- O botão de criar grupo manualmente continua igual.

```text
 Antes                      Depois
┌──────────────────────┐   ┌──────────────────────┐
│ Geral  Grupo 1       │   │ Geral  Grupo 1       │
│ Grupo 1  Grupo 2     │   │ Grupo 2  Pioneiros   │
│ Pioneiros            │   │                      │
└──────────────────────┘   └──────────────────────┘
```

## 2. Pasta base "S-21 Totais, S-1 e S-88"

Em vez de editar dentro dos cards, o Analisador ganha uma pasta própria, ao lado de Geral, dos grupos e de Pioneiros. Ela aparece sempre, mesmo vazia, e nunca conta como grupo nem cria pessoas.

```text
┌────────────────────────────────┐
│ Geral  Grupo 1  Grupo 2        │
│ Pioneiros  [S-21 Totais, S-1   │
│             e S-88]            │
├────────────────────────────────┤
│ 📊 S-21 de totais      3 de 3 ›│
│    Publicadores · Auxiliares · │
│    Regulares · 2025/2026       │
│ 🌐 S-1 (jwhub)      12 meses  ›│
│    nov/25 a out/26             │
│ 🏛️ S-88 (assistência)  2 anos ›│
│ ⚠ 2 observações para decidir   │
│ [＋ Importar]  [＋ Digitar]     │
└────────────────────────────────┘
```

Ao tocar em um documento, ele abre como o cartão S-21 das pessoas (gaveta de baixo no celular, painel lateral no computador), para ver e editar:

```text
┌────────────────────────────────┐
│ S-21 de totais · 2025/2026  ✕  │
│ (Publicad.)(Auxiliares)(Regul.)│
│ Mês   Relat.  Estudos  Horas   │
│ Set   [126]   [ 88 ]   —       │
│ Out   [   ]   [ 91 ]   —       │
│  Obs: "AT 130 (124)"           │
│  Qual número conta? (130)(124) │
│        [Cancelar] [Salvar]     │
└────────────────────────────────┘
```

- S-21 de totais: 12 meses do ano de serviço, com Relataram, Estudos e Horas (Horas não aparece para Publicadores).
- S-88: Fim de semana e Meio de semana, com Reuniões, Total e Média; a média é recalculada quando Reuniões e Total são preenchidos.
- S-1: um quadro por mês (veja o item 5).
- Campo vazio continua vazio; zero só quando digitado.
- É possível digitar tudo à mão, sem importar arquivo.
- Só recalcula ao Salvar; Cancelar não muda nada. "Guardado" só aparece depois que a gravação no aparelho termina.
- Vai no Back-up; Back-ups antigos abrem normalmente.
- Os cards "Conferência dos totais" e "Assistência às reuniões (S-88)" continuam no Geral, só para mostrar o resultado, com um atalho "Abrir pasta".

## 3. Totais mensais

- Publicadores ganha a linha "Relataram", acima de Estudos e Irregulares.
- Na coluna Total, "Irregulares" e "Pioneiros auxiliares" passam a contar cada pessoa uma única vez no período.
- As colunas dos meses não mudam. Horas e Estudos continuam somando.
- Uma linha curta abaixo da tabela explica a contagem.
- A mesma regra vale para o PDF, as exportações e o resumo enviado ao Visita SC, que usam essa mesma tabela.

```text
┌────────────────────────────────┐
│ Totais mensais — Geral         │
│              Set Out Nov Total │
│ PUBLICADORES                   │
│ Relataram     98  96  99       │
│ Estudos       88  91  85  264  │
│ Irregulares    4   5   3    6  │
│ GERAL                          │
│ P. auxiliares 26  12   9   31  │
│ Irregulares    4   5   3    6  │
│ Total: cada pessoa conta 1 vez │
└────────────────────────────────┘
```

## 4. Ler quantos relataram na coluna Observações

Formas reconhecidas, sem diferenciar maiúsculas, acentos ou pontuação:

- "Relatórios 126", "Relataram: 126", "Rel. 126", "Rel 126"
- "Ativos 126", "AT 126", "AT: 126"
- "126 publicadores", "126 pioneiros"
- "Relatórios: 32;  Média: 16h39" (vale o 32; a média de horas é ignorada)
- só o número: "126"
- entre parênteses ou colchetes: "(126)", "[126]"

Quando a observação tem mais de um número possível, o Analisador não escolhe sozinho: ele alerta e pergunta qual deve ser contabilizado.

```text
┌────────────────────────────────┐
│ ⚠ Qual número conta?           │
│ Publicadores · Out 2025        │
│ Obs: "AT 130 (124) 2 novos"    │
│  (130)   (124)   (2)           │
│  (Nenhum — deixar em branco)   │
└────────────────────────────────┘
```

- O alerta aparece na conferência antes de importar e fica na pasta base até ser resolvido.
- Enquanto não houver escolha, o mês fica em branco na conferência; nunca é inventado um número.
- A escolha é guardada e reimportar o mesmo arquivo com a mesma observação não pergunta de novo.
- O texto original da observação passa a ser guardado junto do mês, apenas para consulta.
- Totais importados antes desta mudança não guardaram a observação: para aproveitá-la, reimporte o arquivo ou preencha na edição.

## 5. S-1 do jwhub (totais enviados à filial)

Analisei o anexo: é um PDF de texto com 6 páginas, da congregação MAYÉ-MAYÉ 01, com 12 meses (nov/2025 a out/2026). Cada mês traz: publicadores ativos, média de assistência do fim de semana e, para Publicadores, Pioneiros auxiliares e Pioneiros regulares, número de relatórios, horas e estudos. Exemplo de out/2026: 200 ativos, assistência 326, publicadores 159 relatórios e 366 estudos, auxiliares 14/395 h/61, regulares 20/1076 h/99.

- O Analisador passa a reconhecer esse PDF e guardá-lo à parte, como S-1, na pasta base. Não vira pessoa e não substitui o S-21 de totais.
- Os rótulos são reconhecidos em inglês e em português, pois o site muda conforme o idioma.
- "Conferência dos totais" passa a comparar três fontes, mês a mês:

```text
┌────────────────────────────────┐
│ Conferência dos totais         │
│ Out 2026      S-21  S-1  Soma  │
│ Publ. relat.   159  159  157 ⚠ │
│ Publ. estudos  366  366  366 ✓ │
│ Aux. horas     395  395  395 ✓ │
│ Assist. fim sem. (S-88 × S-1)  │
│                326  326      ✓ │
└────────────────────────────────┘
```

- Coluna sem documento importado mostra "—"; a conferência funciona com qualquer combinação das fontes.
- A média de fim de semana do S-1 é comparada com a do S-88. "Publicadores ativos" fica visível na pasta, só para consulta.
- Somente no Analisador; o Conversor recusa esse arquivo como cartão individual.

## 6. S-21 de totais em PDF com dois anos (anexos novos)

Analisei `Publicadores.pdf`, `Pioneiros_auxiliares.pdf` e `Pioneiros_regulares_e_especiais.pdf`: cada um tem 2 páginas (anos de serviço 2026 e 2027), com estudos, horas e a observação no formato "Relatórios: 32;  Média: 16h39".

- As duas páginas são lidas como dois anos do mesmo documento de totais.
- O título "Pioneiros regulares e especiais" passa a ser reconhecido como totais de pioneiros regulares; hoje ele não é reconhecido.
- "Relatórios: N" vira o número de quem relatou.
- "Média: 16h39" é média de horas: é ignorada e não gera alerta.
- A linha de total do ano no rodapé é ignorada, para não virar um mês.
- Com o S-1 do mesmo período, a conferência mostra diferenças reais. Exemplo de out/2026: auxiliares 14 / 395 h / 61 nos dois; publicadores 166 e 379 no S-21 contra 159 e 366 no S-1.

## Detalhes técnicos

- `analyzer.js`: `countFromObs(text)` substitui `leadNum` em `totalsFromCard`, devolvendo `{ count, doubt }`; mês de totais ganha campos opcionais `note` e `doubt`. `monthlyTotals` devolve também `distinct { irregular, pubIrregular, aux }`. `TOTAL_SECTIONS.pub` ganha `pubReported`. Nova `sameGroupName` (número sem zeros à esquerda) usada por `groupByName`. Funções puras para montar e limpar as linhas do editor (12 meses do ano de serviço).
- Novo `Analisador/s1-reader.js`: lê o texto do PDF do jwhub (mês, ativos, assistência e os três blocos) para `state.s1["aaaa-mm"]`, campo opcional do Back-up. `totalsCheck` aceita `s1` e devolve as três colunas.
- `countFromObs` devolve `{ count, options }`; escolhas guardadas em `state.obsChoice` por tipo+mês+texto.
- Nova área `"docs"` nas pílulas, fora de `state.groups`, com os editores de totais, S-1 e S-88.
- `totalsKind` aceita "pioneiros regulares e especiais"; `countFromObs` descarta trechos de média e horas ("Média: 16h39", "32h") antes de procurar opções.
- `app.js`: `blank()` sem grupo inicial; grupo criado no momento de aplicar cartões sem grupo; limpeza da pasta automática vazia ao abrir análise/Back-up; editores na pasta base gravando em `state.totals` e `state.s88` no formato atual; `renderTotals` e os geradores de PDF/exportação usando `distinct`.
- `index.html`/`style.css`: botão nos dois cards, janela de edição, nota do Total; uma coluna no celular e painel lateral a partir de 640px.
- Versão dos arquivos `?v=33` e cache `analisador-v33`.
- Registro das regras em `instructions-ferramentas.md` e em `public/ferramentas/Analisador/AGENTS.md`.
- Nada em `src/`, `android/`, `package.json` ou no Conversor.

## Verificação

1. Reproduzir as duas pastas "Grupo 1" e registrar a causa em teste.
2. Testes novos em `ferramentas-testes/`: nomes de grupo equivalentes; pasta automática só com cartões soltos; cada forma de observação da lista acima, mais os casos duvidosos; Total com pessoas distintas; linha Relataram; edição preservando branco e zero; Back-up antigo abrindo igual.
3. Rodar todos os testes existentes do projeto.
4. Conferir no navegador em 393×687 e 1280×1800 com `Grupo 01.xlsx`, `S-88.xlsx` e `S-21-Totais.xlsx`: importar, editar, cancelar, salvar, editar sem internet, exportar e reabrir o Back-up.
5. S-1 do anexo: 12 meses lidos; out/2026 = 200, 326, 159/366, 14/395/61, 20/1076/99; nov/2025 = 176, 264, 134/306, 11/331/66, 19/981/124. Observação com vários números abre o alerta e fica em branco até a escolha.
6. Três PDFs de totais novos: dois anos cada; set/2025 = publicadores 106 relatórios e 211 estudos, auxiliares 32/118/533 h, regulares 26/145/1206 h; out/2026 = 166/379, 14/61/395 h, 20/99/1076 h; nenhum alerta por causa de "Média"; nenhum vira pessoa.
7. Conferir os valores já conhecidos: publicadores 126 e 88 estudos em set/2025; regulares 21/90/919 h; auxiliares 26/47/422 h; S-88 595 e 514.

## Fora do escopo

- Qualquer mudança no Visita SC, no Conversor S-21 ou no Android.
- Mudar as regras de quem é irregular, inativo ou pioneiro.
- Publicar o site (fica para depois da sua conferência).
