# DIRETRIZES OBRIGATÓRIAS - FERRAMENTAS DO SITE (Conversor S-21 e Analisador)

Este arquivo vale só para as ferramentas do site. O aplicativo VisitaSC segue o `instructions.md`.

## 1. O que são
- Páginas avulsas em visitasc.com.br/ferramentas/S21_Export/ (Conversor S-21) e /ferramentas/Analisador/ (Analisador de congregações).
- Não têm login nem banco de dados e não usam a nuvem. Todo o processamento acontece no aparelho de quem usa.

## 2. Onde ficam
- O código fica só em `public/ferramentas/` e os testes só em `ferramentas-testes/`.
- Uma única rota do site entrega as páginas: `src/routes/ferramentas.$ferramenta.ts`. Ela só lê o HTML e nunca importa nada do app.

## 3. Proibido
- Alterar `src/` (salvo a rota acima), a versão do app, as notas de versão ("O que há de novo") ou a Ajuda do app. As regras 15 e 30 do `instructions.md` não se aplicam aqui.
- Colocar as ferramentas no APK/AAB ou no modo sem internet do app (`public/sw.js` ignora `/ferramentas/` e `build-app-shell.mjs` remove a pasta). O Analisador tem o seu próprio modo sem internet em `public/ferramentas/Analisador/sw.js`, limitado à pasta dele.
- Usar Bíblia ou qualquer dado do app.

## 4. Regras de trabalho (iguais às do app)
- Antes de qualquer mudança de tela, mostrar uma prévia: mockup ASCII simulando o celular, com referência visual iOS/One UI.
- Apresentar o plano completo em português e aguardar a aprovação antes de executar.
- Escopo cirúrgico: mexer só no que foi pedido, sem refatorar código que funciona.
- Nenhum botão pode ficar fora do campo de visão nem embaixo das barras do Android.
- Testar num celular simulado (393×687) antes de dizer que está pronto e informar o que não foi testado.
- Usar linguagem simples nas respostas, porque o usuário não é programador.

## 5. Validação obrigatória
- Rodar `bunx vitest run ferramentas-testes`. Isso inclui `isolamento.test.ts`, a trava que impede misturar as ferramentas com o app.
- Ao mudar uma regra de negócio, criar ou atualizar o teste correspondente.

## 6. Commits
- Cada ajuste das ferramentas vai num commit próprio, com o nome começando por "ferramentas:".

## 7. Regras de negócio combinadas
- **Ano do cartão:** vale o último ano escrito. "2025/2026", "25/26" e "25/6" valem 2026 (set/2025 a ago/2026). "2026/2027" vale 2027.
- **Horas:** contam para pioneiro regular e para pioneiro auxiliar nos meses marcados.
- **Hourglass:** no arquivo, o publicador comum que participou recebe 1 hora; na tela de conferência aparece "—".
- **Planilha Hourglass:**
  - o mês vai como data do Excel (yyyy-mm);
  - o pioneiro regular leva "Regular" na coluna pioneer;
  - as células vazias vão vazias de verdade;
  - a aba validation traz os 6 itens (Baptized Publisher, Regular Pioneer, Continuous Auxiliary Pioneer, Unbaptized Publisher, Student Only, Special Pioneer) e vem oculta.
- **Exportações:** Hourglass (.xlsx), TSWin (Active.xml) e Circuit Manager (.json) seguem exatamente os modelos enviados (mesmos campos, mesma ordem). Uma exportação nunca altera a outra.
- **Totais para conferência:** antes de gerar o arquivo, mostrar os totais de pioneiros regulares, anciãos e servos ministeriais.
- **Analisador:**
  - Período padrão de 6 meses. Ele pode atravessar dois anos de serviço, juntando os cartões da mesma pessoa. Também há o ano inteiro ou De/Até.
  - Pioneiros regulares são analisados à parte, não por grupo.
  - Os grupos aparecem em pílulas lado a lado.
  - Na importação de pastas, cada subpasta vira um grupo; pasta com "pioneiro" no nome vai para Pioneiros reg.
  - Um cartão pode ser atualizado importando o S-21 de novo.
  - As anotações ficam ligadas ao resumo de cada grupo, além das anotações gerais.
  - Tocar num nome abre o cartão mês a mês.

### Analisador — regras combinadas (24/11/2026)
- Inativo: só quem está 6+ meses seguidos sem pregar terminando no último mês do período analisado. Pregou ("Part.") nesse mês → nunca inativo. A palavra "inativo" (ou pasta "Inativos") só gera aviso no cartão. No cartão da pessoa há a opção manual "Não está inativo" (salva com a análise). Fica no grupo "Inativos", fora dos grupos de campo, e volta ao grupo de origem ao recalcular.
- Perigo de ficar inativo: 4 ou 5 meses seguidos sem pregar até o último mês do período (alerta, continua no grupo).
- Datas de qualquer formato (inclusive por extenso) viram dd/mm/aaaa; data não entendida vira aviso.
- Resumos só mudam ao tocar "Aplicar mudanças" ou "Recalcular dados". Tudo fica guardado no aparelho; só "Limpar tudo" apaga.
- Meta dos pioneiros mostra os meses abaixo de 50 h com horas e observação.

- Analisador: alerta "Possíveis pioneiros regulares" para quem não é PR nem inativo e tem mês com 35 h ≤ horas < 50 h; a decisão (marcar PR / potencial / ignorar) fica salva e vira anotação do superintendente. A aba Inativos mostra só os cards "Inativos Batizados" e "Inativos Não Batizados", sem Totais mensais.

- Datas (Conversor S-21 e Analisador): mesma regra — aceita dd/mm/aaaa, sem separador, por extenso e aaaa-mm-dd; ano com 2 dígitos maior que o ano atual vira 19xx; tela usa campo livre dd/mm/aaaa com aviso ⚠ quando não entendida.
- Analisador (25/11/2026): o último mês avaliado é sempre o mês anterior ao mês atual do aparelho (o mês da visita ainda não tem relatórios); vale para inativos, perigo de ficar inativo, irregulares e totais. A pílula "6 meses" cobre os 6 meses antes do mês atual (ajustável em "Outro"). Meta 600 h: ano completo + PR desde setembro + menos de 600 h → "(Ano anterior faltou: X h)" com os meses abaixo de 50 h. Arquivo Circuit Manager reutiliza `S21.toCircuit` com `groupOf` opcional para grupos de campo.
- Analisador — início do PR: primeiro mês com horas no cartão marcado "Pioneiro regular" sem tique de auxiliar e sem observação de especial/missionário (só pioneiros e missionários relatam horas); meses com 0 h depois do início contam. O alerta "(Ano anterior faltou)" do ano encerrado também aparece no card do ano seguinte.

### Analisador — regras combinadas (29/11/2026)
- "Potenciais designações" (em cada grupo e no Geral) tem pílulas Pioneiros / Servos / Anciãos. Regras fixas: PR = as do alerta de possível PR; Servo = batizado, 18+, masculino, sem designação, não inativo; Ancião = servo ministerial, masculino. Filtros adicionais (idade, anos de batismo, P.A., dirige estudos com a regra do Resumo, "Outro" só anotação) valem para todos os grupos e ficam salvos com a análise. Data que falta nunca exclui: aparece "sem data".
- Antes de concluir a importação, cartões de anos diferentes com a mesma data de nascimento preenchida e nomes parecidos abrem a conferência "Vincular cartões". O usuário escolhe os pares e o nome a manter, ou mantém separados. Unir só padroniza o nome: IDs, anos, meses e grupos não mudam. Ferramentas › Unir publicadores reabre essa conferência para cartões já importados.
- S-88 e S-21 de totais (nome do cartão "Publicadores", "Pioneiros auxiliares", "Pioneiros regulares") não viram pessoas: ficam guardados à parte. No S-88 em PDF a reunião de cada quadro vem do título impresso acima dele ("fim de semana" / "meio de semana" ou "Reunião de semana"), porque a ordem muda conforme o modelo; só quando o título não puder ser lido vale o padrão antigo (em cima fim de semana, embaixo meio de semana). Nunca fixar a ordem no código (15/12/2026). Assistência e Conferência dos totais aparecem só no Geral, no período analisado.

### Exceção aprovada (29/11/2026) — Ponte Rápida
- Só quando o usuário toca "📡 Enviar sem fio", o Analisador envia um pacote **criptografado no próprio aparelho** para `/api/public/drop` do Visita SC (no máximo 10 min, uma leitura, apagado ao receber). Fora disso nada sai do aparelho. O formato fica igual em `app.js` e `src/lib/transfer-drop.ts`; mudar um exige mudar o outro.

### Analisador — Progresso (30/11/2026)
- Botão "⚖️ Progresso" (entre "Nova análise" e "Enviar para a Pauta") compara a visita aberta (entra sozinha, selo "Atual") com até 5 visitas anteriores lidas de arquivos "Salvar análise (.json)": no máximo 6, em ordem de data. Só os números calculados (`visitMetrics`) ficam guardados na análise (`progress`), nunca os cartões antigos.
- Cores: crescer é verde, exceto Irregulares e Inativos, em que diminuir é verde. A porcentagem compara a primeira com a última visita; base zero mostra "—".
- Não existe arquivo separado: com 2+ visitas, "Enviar para a Pauta" inclui a seção "progress" (Resumo, Gráficos, Tabela) no mesmo .visitasc, e o superintendente escolhe ao importar no Visita SC.

### Analisador — Progresso com períodos sugeridos (12/12/2026)
- Sem Back-up, o Progresso sugere sozinho até 5 visitas anteriores a partir dos próprios cartões: blocos do tamanho do período atual, andando para trás, sem sobreposição (selo "Sugerida"). Só sugere bloco com relatório em pelo menos metade dos meses; meses faltando mostram aviso.
- O usuário pode ajustar "De / Até", remover ou tocar "Sugerir de novo". Período invertido ou que encosta em outra visita não é aceito. Só os períodos ficam salvos (`progressAuto`); os números são sempre recalculados dos cartões.
- Back-up (.json) vence a sugestão que encostar no mesmo período. Nos períodos sugeridos entram só os cartões até o ano de serviço daquele período, e as confirmações manuais e "Não está inativo" não se aplicam. Limite total continua em 6 visitas.

### Analisador — assistência e totais do .json (08/12/2026)
- O .json (Hourglass / Circuit Manager) também alimenta "Assistência às reuniões (S-88)" (bloco `attendance`) e "Conferência dos totais", no mesmo formato guardado pelos PDFs (desde 28/12/2026 os totais são somados dos próprios relatórios pelo mês trabalhado; o bloco `monthlyTotals` só é usado quando o arquivo não traz relatórios individuais). Meses zerados são ignorados. A conferência antes de importar mostra "DADOS RECONHECIDOS". O Active.xml do TSWin não traz esses blocos.

### Analisador — navegação e alerta no cartão S-21 (09/12/2026)
- No topo fixo do cartão S-21 ficam as setas `‹ N de M ›` (seguem a ordem da lista de onde o cartão foi aberto, sem fechar a janela) e o botão `⚠️` (Alerta), que grava `• Nome: observação` nas anotações do grupo da pessoa (ou Pioneiros/Geral), preservando o que já estava escrito.

- Leitura de PDF (Conversor S-21 e Analisador, 13/12/2026): `S21.readFields` lê primeiro o índice do formulário; se o nome do cartão não vier dali, lê os campos direto nas anotações de cada folha (PDFs regravados por outros programas trazem o índice vazio). O cartão comum continua lido como antes.

### Analisador — Pacote 2 (13/12/2026)
- Importação mostra novos, atualizados (diferenças), iguais e arquivos não lidos; só a confirmação aplica alterações, após a cópia de recuperação. Cancelar preserva a análise.
- Cobertura distingue participação, zero escrito, mês em branco e falta do cartão do ano; vazio não vira zero nem muda as classificações.
- Roteiro escolhido no cartão: A conferir, Conversar na visita ou Conferido, com observação opcional. Vai no Back-up; remover não apaga o cartão nem muda relatórios ou anotações.
- Progresso mostra diferença absoluta junto ao percentual e cobertura/duração/pessoas quando disponíveis. Dados antigos sem detalhes mostram indisponibilidade; os cálculos e o envio para a Pauta permanecem compatíveis.
- Alterar situação, filtro ou mês não recolhe a seção que o usuário abriu.

### Novos formatos de documentos (13/12/2026)
- Cartões individuais: PDF preenchível por página (inclusive campos com sufixos), PDF com texto fixo, Excel (.xlsx) com controles de caixa e imagens PNG/JPG. A leitura atual vem primeiro; os caminhos por posição/imagem/Excel exigem conferência dos dados e marcações antes de aplicar. Cancelar não altera o trabalho.
- PDFs com várias páginas retornam cartões separados por pessoa/ano. Na troca de um cartão, o ano identifica o candidato; se houver ambiguidade, usar importação com conferência e excluir os candidatos indesejados.
- Só o Analisador importa S-88 e S-21 de totais em Excel, nas áreas de assistência e conferência já existentes; nunca viram pessoas. Ano e lados do S-88 ficam separados. Média zero por fórmula sem dados de origem não vira mês informado; zero explícito é preservado.
- Planilhas com cartões vazios não geram pessoas; intervalos de ano incomuns mostram aviso, sem correção por suposição. Não executar macros, fórmulas ou vínculos externos.
- Imagens usam reconhecimento no aparelho e conferência obrigatória de todos os campos e caixas. “Preparar leitura de imagens sem internet” baixa apenas os recursos do leitor, nunca os documentos. Cada ferramenta tem cópia sem internet com escopo próprio, fora do Visita SC e do Android.

### Analisador — pasta de grupo automática e pasta "S-21 Totais, S-1 e S-88" (14/12/2026)
- Análise nova começa sem pasta de grupo. "Grupo N" só é criado quando entram cartões sem grupo e não existe nenhuma pasta; a pasta automática antiga (id g1, "Grupo 1") some apenas se estiver totalmente vazia.
- Nomes de grupo equivalentes são o mesmo grupo: zeros à esquerda e espaços não contam ("Grupo 01" = "Grupo 1"). "+ Grupo" nunca repete um nome.
- A pasta base "S-21 Totais, S-1 e S-88" aparece sempre, fora dos grupos; nela se vê, digita e corrige o S-21 de totais, o S-1 e o S-88. Campo vazio continua vazio, zero só quando digitado; só recalcula ao Salvar. Os cards do Geral apenas mostram o resultado.
- Observação do S-21 de totais: aceita "Relatórios: N", "Rel. N", "Relataram N", "Ativos N", "AT N", "N publicadores", "(N)", "[N]" ou só "N"; médias e horas ("Média: 16h39") são ignoradas. Com mais de um número possível o Analisador nunca escolhe: pergunta "Qual número conta?", deixa o mês em branco até a resposta e lembra a escolha para a mesma observação.
- "Pioneiros regulares e especiais" é cartão de totais de pioneiros regulares (nunca pessoa), também recusado no Conversor.
- S-1 (PDF de texto do jwhub) é lido só no Analisador, guardado à parte (`s1` no Back-up), nunca substitui o S-21 de totais e nunca tem o ano deslocado. O Conversor recusa o arquivo.
- "Conferência dos totais" compara S-21 de totais × S-1 × soma dos cartões, e a assistência de fim de semana S-88 × S-1; fonte ausente mostra "—" e não vira diferença.
- "Totais mensais": Publicadores tem a linha "Relataram"; na coluna Total, Irregulares e Pioneiros auxiliares contam cada pessoa uma vez (os meses não mudam); vale também para PDF e .visitasc.
- Destaque do período (14/12/2026): os meses do período escolhido têm faixa e fundo discretos; os demais ficam mais suaves, mas continuam visíveis e editáveis. A mesma identificação vale para grupos, cartões, pasta de documentos, totais, assistência e conferência, sem alterar cálculos ou dados.
- Navegação dos grupos (16/12/2026): pílulas em uma linha horizontal deslizante; selecionar centraliza a pílula sem rolar a página. “Grupos ▾” abre a lista rápida com os mesmos grupos, Geral, Pioneiros e documentos. Fechar não altera a seleção; trocar de grupo não altera cartões, cálculos ou dados guardados.

### Analisador — Petição A-2 e cards compactos (18/12/2026)
- A lista da Petição A-2 vem do PDF “Registros de pessoa” do JW Hub filtrado por “Petição para Fazer Mais no Serviço”; leitura só no aparelho, só no Analisador. Importar confirma antes de substituir a lista anterior, sem alterar pessoas ou relatórios.
- Nome igual em ordem diferente e sem acentos liga ao S-21; nomes parecidos só se há uma única correspondência. Ambiguidades e nomes sem cartão aparecem no Geral para escolher a pessoa. A lista e as escolhas vão no Back-up; nova lista substitui a anterior, e remover a lista não apaga cartões.
- Card Petição A-2 em Geral/grupos/pioneiros: total de pessoas vinculadas nessa área, com subtítulo de Anciãos, Servos ministeriais e Pioneiros regulares (uma pessoa pode ter mais de uma designação; o total não duplica). Designações vêm dos S-21, nunca são reescritas pelo PDF A-2. Selo nos cartões; nomes não vinculados não entram nas contagens.
- Card Pioneiros regulares no Geral reutiliza a pasta Pioneiros regulares e mostra Anciãos/Servos no subtítulo.
- Cards duplos Anciãos/Servos, P.A./Sem estudos, Batizados/Não batizados e Novos batizados/Novos publicadores ocupam uma só coluna da grade, com as duas informações empilhadas, separador horizontal e dois toques independentes. As metades de P.A. e Sem estudos mostram o total e o subtítulo com quantos são Anciãos e Servos ministeriais, lido das listas já calculadas. A organização é só visual; os PDFs, a Pauta e os cálculos existentes não mudam (19/12/2026).

### Pioneiros especiais, missionários e PDFs protegidos (20/12/2026)
- Cartão marcado "Pioneiro especial" ou "Missionário em campo" é sempre pessoa, nunca documento de totais. Na importação vai para a pasta Pioneiros regulares e conta no card "Pioneiros regulares" (com a indicação no nome).
- Os números dos S-21 dessas pessoas ficam fora dos totais do grupo, dos cards e da congregação: Totais mensais, Conferência dos totais, médias, listas calculadas (irregulares, dirigem estudos, pioneiros auxiliares), PDF e Pauta. O cartão continua visível e editável, com "Não entra nos totais". O Conversor exporta essas pessoas como antes.
- PDF protegido (Conversor e Analisador): com proteção de edição/cópia é lido direto pelo segundo leitor, que decifra o arquivo; se o arquivo exige senha para abrir, a ferramenta pede a senha na hora (fica só na memória da página). Sem a senha o arquivo vai para "Não lidos" com essa explicação.

### Analisador — consideração especial e cartão compacto (26/12/2026)
- Consideração especial é por ano de serviço e só para pioneiros regulares: o ano marcado sai de “Abaixo da média” e “Não completaram 600 h no ano anterior”, sem alterar horas, relatórios ou totais; o outro ano mantém sua própria avaliação. A marca vai no Back-up e é preservada ao reimportar o mesmo ano.
- Cartão S-21: Contínua/Por página no topo; período e anos acessíveis sem fechar o cartão. Notas “Para os anciãos” usam a mesma anotação do grupo com o nome da pessoa; “Pessoal” usa o roteiro privado (fora da Pauta). Confirmar situação é recolhível no cartão; Consideração especial fica abaixo da recomendação, sempre identificando o ano. Dados e troca de PDF ficam na gaveta lateral.

### Analisador — partes separadas e Totais mensais iguais (28/12/2026)
- PDFs (`pdf-export.js`), arquivo da Pauta (`pauta-export.js`) e envio sem fio/compartilhar (`drop.js`) ficam em arquivos próprios, carregados antes do `app.js`. Todo arquivo novo entra junto na página, na lista do modo sem internet (`sw.js`) e no número da versão.
- "Totais mensais" usa uma só regra na tela, nos PDFs e no arquivo da Pauta: Geral mostra todas as seções (inclusive Pioneiros regulares), grupo não mostra Pioneiros regulares, e a aba Pioneiros mostra só a deles.
- A opção "Incluir card Anciãos e servos sem estudos" vale só para os PDFs. O arquivo da Pauta leva sempre esse card; o superintendente escolhe o que usar ao importar no Visita SC.

### Analisador — cartões S-21 em toda a Pauta e Buscar atualização (28/12/2026)
- No arquivo da Pauta, todo card com lista leva os nomes e os cartões S-21, e os nomes das listas (resumo, Pioneiros regulares · meta 600 h, Potenciais designações) levam o cartão de cada pessoa. Limite: 300 pessoas da congregação inteira por seção, cada pessoa uma vez; além disso o nome continua na lista, sem cartão. O arquivo continua limitado a 3 MB. Na Pauta os cartões são só leitura.
- "Buscar atualização" mantém o menu Ferramentas aberto e responde no próprio botão. A regra atual está em "Buscar atualização e aviso de nova versão" (versão 62).

### Analisador — resumo igual na Pauta e Potenciais opcional (28/12/2026)
- O resumo do `.visitasc` usa a mesma montagem da tela: pares duplos Anciãos/Servos, Batizados/Não batizados, Novos batizados/Novos publicadores, P.A./Pioneiros regulares e Irregulares/Inativos, além dos cartões individuais, subtítulos e Petição A-2. Na página Pioneiros regulares, o par Irregulares/Inativos não entra no arquivo.
- “Anciãos e servos sem estudos” fica ligado ao cartão “Dirigem estudos” como uma segunda lista; não vira mais uma lista solta nem depende da preferência do PDF.
- Potenciais designações é um único cartão inteligente no resumo. Na capa mostra total e as três contagens; ao abrir, mantém as três pílulas, filtros e listas. A opção “Incluir cartão Potenciais designações” fica desmarcada por padrão e é a única forma de levar esse bloco ao `.visitasc`; sem ela o arquivo fica menor.
- A Pauta abre os mesmos pares e cartões individuais do resumo, os nomes continuam tocáveis e o S-21 tem “S-21 anterior”/“Próximo S-21” dentro da lista aberta. Arquivos antigos continuam aceitos. Versão do Analisador: 50.

### Analisador — regras próprias do arquivo do Hourglass (28/12/2026)
- Valem só para o `.json` (Hourglass / Circuit Manager), dentro de `fromCircuitJson`; PDFs S-21, S-88, Excel e TSWin não mudam.
- **Pioneiro regular:** situação de pioneiro no cadastro (Pioneiro regular, Pioneiro especial, Missionário em campo), valendo a partir do ano de serviço do primeiro mês marcado "Regular"/"Especial" (sem nenhuma marca no arquivo, vale em todos os anos), ou 3 ou mais meses seguidos marcados "Regular"/"Especial" (a sequência pode cruzar a virada do ano de serviço e vale para os dois anos). Todos os cartões da pessoa acompanham o cartão mais recente (uma pasta só por pessoa), e cada mês conta nos totais e na Meta anual · 600 h pela situação do seu cartão: os anos antes de começar contam como publicador ou P.A. e não entram na meta; os anos como pioneiro de quem parou continuam contando como pioneiro.
- **Marca solta:** 1 ou 2 meses marcados "Regular" sem a situação de pioneiro viram P.A. com as horas, a pessoa fica no grupo e sai um aviso para conferir no Hourglass.
- **0 minuto e sem estudos** = mês sem pregar (o Hourglass grava 1 minuto quando pregou).
- **Publicador sem nenhum relatório** entra com cartão em branco nos dois últimos anos de serviço do arquivo e a regra dos 6 meses o mostra como inativo; quem não é publicador continua de fora.
- **Totais mensais** pelo mês trabalhado, nunca pelo mês em que o relatório foi lançado.
- Os avisos aparecem em Pendências › "Avisos da importação", separados de "Arquivos não lidos". Análises já salvas não são recalculadas: a correção vale ao importar de novo. Versão do Analisador: 54.

### Analisador — inativos fora do resumo Geral (28/12/2026)
- Quem a regra dos 6 meses marca como inativo fica só no cartão e na aba Inativos: no resumo Geral não entra em Irregulares, Batizados, Não batizados nem nos demais cartões, igual aos grupos de campo e ao Progresso. Vale para qualquer origem dos cartões.
- Nos Totais mensais (tela, PDF e Pauta) a linha Irregulares não conta inativos; os meses em que a pessoa relatou continuam somando normalmente.
- Com "Não está inativo" a pessoa volta a contar em tudo. Versão do Analisador: 55.

### Analisador — resumo dos pioneiros regulares e texto dos batizados (28/12/2026, versão 56)
- O resumo "Pioneiros regulares" não mostra os cartões **Irregulares** nem **Inativos**, na tela, no PDF e no arquivo da Pauta (uma única lista: `RP_TILES`).
- O cartão de batizados chama-se **"Publicadores batizados Ativos"** na tela, no PDF e na Pauta. Nenhum cálculo mudou.

### Analisador — relatórios atrasados, irregulares e meta dos pioneiros (28/12/2026, versão 57)
- **Prazo do relatório (dia 20, pela data do aparelho), só para o mês anterior:** dias 1 a 5, quem está com o mês em branco não é atrasado nem irregular; dias 6 a 20 é **relatório atrasado**; do dia 21 em diante é irregular. Enquanto está no prazo, o mês em branco também não conta para Inativos, perigo de inatividade, "abaixo de 50 h" e meta de 600 h.
- **Totais já enviados fecham o prazo:** se o S-21 de totais ou o S-1 da pasta de documentos trazem o mês, vale irregular em qualquer dia. Totais somados dos relatórios do Hourglass (`calc`) não fecham o prazo.
- Resposta "não pregou" (Hourglass com 0 minuto, campo `answered`), observação ou qualquer dado no mês já é relatório: continua irregular.
- Não há cartão novo: a metade **Irregulares** do cartão duplo Irregulares + Inativos mostra "N relatórios atrasados" e a janela ganha a pílula "Relatórios atrasados (N)". Vale na tela, no PDF dos grupos e no arquivo da Pauta (lista ligada ao cartão). Os Totais mensais trazem uma nota com a quantidade. No S-21 o mês mostra "⏳ atrasado".
- **Geral → Irregulares** dos Totais mensais conta também o pioneiro (regular ou auxiliar) que não relatou, igual ao cartão; **Publicadores → Irregulares** continua só com publicadores.
- **Início do pioneiro regular:** meses em branco ou sem pregar antes da primeira hora contam como meses de pioneiro com 0 h (meta 600 h). O início só é adiado quando algum mês anterior mostra outra situação (pregou sem horas, P.A., especial/missionário); quem já era pioneiro regular no ano anterior começa em setembro. No Hourglass vale o primeiro mês marcado no ano do cartão (`rpSince`).
- **Horas de crédito do Hourglass** (`credithours`) somam na meta dos pioneiros e aparecem em separado ("inclui X h de crédito"); não entram nas horas dos Totais mensais.
- Pendências avisa "Sem cartão do ano de serviço AAAA/AAAA" quando a congregação já tem cartões do ano do fim do período e a pessoa não.
- A cópia guardada no aparelho leva a hora da gravação e ao abrir vale a mais recente; cópias antigas sem hora seguem a regra anterior. Arquivos de back-up não mudam.

### Analisador — Conferência com o JW Hub (29/12/2026, versão 58)
- O arquivo da extensão Visita SC (formato `visita-sc-jwhub-list`: Anciãos, Servos ministeriais, Pioneiros regulares ou Petição A-2) entra por “Arquivo .json ou .xml”. Leitura estrita só no aparelho; leva apenas nome e congregação.
- Arquivo do circuito inteiro: o Analisador pede a congregação (sugere pelo número ou nome da análise) e guarda só os nomes dela. Arquivo lido sem ninguém da congregação = 0 no JW Hub; a Petição A-2 vazia mantém a lista atual.
- Cartão “Conferência com o JW Hub” só no resumo Geral da tela: no JW Hub sem marcação no cartão, marcado no cartão fora da lista, nome sem cartão S-21. Não entra em PDF nem na Pauta.
- Nada muda sozinho: “Marcar”/“Desmarcar” (ancião e servo) e “Marcar todos os que faltam” pedem confirmação e fazem cópia de recuperação; pioneiro regular é só aviso (ajuste no cartão S-21). Relatórios, horas e totais nunca mudam.
- A Petição A-2 da extensão alimenta o mesmo cartão do PDF, preservando vínculos manuais; o PDF continua aceito.

### Analisador — designações vindas do JW Hub (29/12/2026, versão 59)
- O arquivo da extensão (versão 2; a versão 1 continua aceita) traz, por pessoa, se é ancião, servo ministerial e/ou pioneiro regular. Vale para qualquer lista, inclusive Petição A-2 e Pioneiros regulares.
- Importar nunca cria cartão S-21: cada nome é ligado a um cartão existente pela regra da Petição A-2; o que não liga fica “sem cartão” para vincular à mão.
- Diferença entre o JW Hub e o cartão é só alerta (na conferência antes de confirmar, na lista da Petição A-2 e na Conferência com o JW Hub). “Marcar/Desmarcar” (ancião e servo) pede confirmação; pioneiro regular se ajusta no cartão. Lista sem designações não gera alerta.
- Contagens, relatórios, totais, PDF e Pauta não mudam.

### Analisador — início do pioneiro regular pelo JW Hub (30/12/2026, versão 61)
- O pioneiro regular sempre começa no dia 1: havendo a data de **Início como pioneiro regular** na lista do JW Hub, a meta (50 h por mês) conta a partir daquele próprio mês, no lugar da regra do cartão (inclusive `rpSince` do Hourglass).
- Começou antes do ano de serviço: ano inteiro, 600 h. Começou depois do fim daquele ano: não entra na meta daquele ano nem no aviso “Não completaram 600 h no ano anterior”.
- Sem data, sem lista ou sem ligação segura do nome com um cartão: continua a regra do cartão S-21.
- Vale igual na tela, em “Abaixo da média”, no ano anterior, no PDF e na Pauta (`pioneerGoals`). Horas, relatórios, Totais mensais, cartões S-21 e confirmações não mudam.

### Analisador — Buscar atualização e aviso de nova versão (30/12/2026, versão 62)
- O botão age como um Ctrl+F5: baixa a página e os arquivos direto do site a cada toque, **sem depender do número da versão**, porque logo após publicar o site ainda pode responder o número antigo.
- Ordem obrigatória: baixar tudo → guardar a análise → guardar a cópia nova → apagar a antiga → recarregar. Sem internet, sem conseguir guardar ou com o site ainda publicando (página e arquivos de números diferentes), nada muda e o botão diz o motivo.
- Ao voltar mostra "✓ Atualizado · Versão N" ou "✓ Baixado do site agora · Versão N" e segue procurando por até 3 minutos.
- O aviso procura sozinho ao abrir, a cada 5 minutos com a tela visível, ao voltar para a aba (no máximo 1 vez por minuto) e quando a internet volta; vale o maior número entre a página e `version.json`.
- Com análise ou janela aberta só mostra a faixa **Atualizar**. Com a tela vazia atualiza sozinho, no máximo 2 tentativas por versão.

### Analisador — S-303 da última visita (02/01/2027)
- Aceita o S-303 em quatro modelos: formulário oficial preenchido, PDF do navegador, PDF do Circuit Manager e "Imprimir em PDF" (lido como imagem no aparelho). Sempre passa por conferência editável; só o texto fica guardado, um S-303 por análise, e vai no Back-up.
- Em "Enviar para a Pauta", a opção "Incluir S-303 da última visita" coloca o relatório junto do Progresso das visitas; sem comparação, vai num cartão próprio. Nunca altera cartões, totais ou classificações.
- Congregação diferente da análise só avisa; texto vazio ou acima de 4.500 letras não é importado até corrigir.
