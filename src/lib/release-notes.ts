// Novidades separadas por versão. A primeira é a atual; as demais formam o histórico.
// A cada release: acrescentar uma nova entrada no topo e atualizar RELEASE_NOTES_VERSION.
/** A quem a novidade afeta. Ausente = todos. */
export type ReleaseAudience = "super" | "elder" | "wife" | "all";
export type ReleaseSection = { title: string; items: string[]; audience?: ReleaseAudience[] };
export type ReleaseEntry = { version: string; subtitle?: string; sections: ReleaseSection[] };

// Novidades da 5.0.4 (histórico).
const OLD_SECTIONS: ReleaseSection[] = [
  {
    title: "Esboços e anotações com mais espaço",
    items: [
      "Ao escrever, a barra do topo vira uma linha única com voltar, modo, salvar e mais opções.",
      "Ferramentas de texto recolhidas: abra só quando precisar; o app lembra sua escolha.",
      "Oração, Território e Ajudantes começam recolhidos, com botão rápido para abrir.",
      "A palavra \"Conteúdo\" saiu: o campo mostra \"Escreva aqui…\" até você começar.",
      "Botão 📖 flutuante com os versículos encontrados; arraste para onde preferir.",
    ],
  },
  {
    title: "Espaço da esposa",
    items: [
      "Anotações e Estudo pessoal com tela limpa, linha única no topo e botão 📖.",
      "Pastas em pílulas deslizantes, busca na lupa e datas como \"há 2 dias\".",
      "Leitura da Bíblia com pílula \"Pontos altos\" e progresso compacto.",
      "Configurações reorganizadas, com o backup em destaque.",
    ],
  },
  {
    title: "Circuito e idioma",
    items: [
      "O app abre no idioma do celular (Português, Inglês ou Espanhol); a escolha feita no app sempre vale.",
      "Aba do circuito mais limpa: o card repetido com o nome do circuito saiu.",
      "Pílula \"Circuito\" com duas partes: Congregações e Anciãos do circuito.",
      "Calendário do mês no estilo agenda, com visitas e eventos.",
      "Notas privadas numa linha só: congregação, + Novo e lupa.",
    ],
  },
  {
    title: "Corpo de Anciãos",
    items: [
      "Aba Anciãos em pílulas: Perguntas do SC, Pastoreio, Encorajamento, Recomendações e Assuntos locais.",
      "Checklist agora fica dentro da aba Anciãos, em Perguntas do SC.",
      "Pastoreio com pílulas de dia e horário: um dia por vez e aviso de quantos pastoreios restam.",
      "Botão para trocar o dia ou horário do pastoreio sem perder o que foi escrito.",
      "Card \"Acesso Restrito\" recolhido e mais discreto.",
    ],
  },
  {
    title: "Programa da visita",
    items: [
      "Transporte com pílulas de dia: veja só os carros daquele dia.",
      "Resumo da semana liberado para os anciãos da congregação, só para leitura.",
      "\"Programação geral\" no Resumo da semana: escolha as partes do PDF e inclua as observações do superintendente.",
      "Botões de relatório nas abas agora são um ícone discreto.",
      "Sem internet, os anciãos abrem direto no Painel com todas as informações.",
    ],
  },
  {
    title: "Modelos e pacotes",
    items: [
      "Pacotes de modelos guardados na nuvem: não se perdem ao trocar de celular.",
      "Alterações feitas sem internet sobem sozinhas quando a conexão volta.",
      "Terça e Segunda opcionais em cada seção, com aviso amigável ao ocultar.",
      "Aba Reuniões com pílulas e botão \"Salvar modelo\" embaixo.",
    ],
  },
  {
    title: "Discursos e cronômetro",
    items: [
      "Tempo por tópico: horário previsto em cada parte do discurso.",
      "Toque na pílula para concluir o tópico e ver se está adiantado ou atrasado.",
      "Pílula de tempo acompanha a rolagem, com tamanho, opacidade e posição ajustáveis.",
      "Botão do relógio transforma subtítulos com tempo, como \"(4 min)\", em tópicos.",
      "Aviso de esquecimento mostra o tempo escolhido e permite descontar o tempo já falado.",
      "Cronômetro esquecido ligado pausa sozinho; opção de som nos avisos.",
    ],
  },
  {
    title: "Esboços",
    items: [
      "Rascunho salvo automaticamente, com opção de recuperar depois.",
      "Botão Sincronizar nos detalhes da tela cheia.",
    ],
  },
  {
    title: "Painel",
    items: [
      "Aba Agenda com faixa de dias para ver qualquer dia da semana.",
      "Recados da esposa agora num ícone no topo, com contador.",
      "Botão voltar do celular navega entre telas em vez de fechar o app.",
    ],
  },
  {
    title: "Sem internet",
    items: [
      "Dados guardados por 30 dias no aparelho, sem telas vazias.",
      "Aviso da idade dos dados e das alterações aguardando envio.",
      "Lista \"Não enviados\" com Tentar novamente ou Descartar.",
      "Alterações aparecem na tela na hora.",
      "Aviso quando o acesso sem internet (PIN) estiver perto de vencer.",
      "Fim do falso aviso de \"Sessão expirada\".",
    ],
  },
];

export const RELEASE_NOTES_VERSION = "7.5.0";

/**
 * Aviso automático "O que há de novo", respeitando o público da versão atual.
 * O texto continua em Configurações → Ver novidades e no aviso de atualização.
 * Troque para true para voltar a abrir sozinho na primeira abertura após atualizar.
 */
export const WHATS_NEW_AUTO_SHOW = true;

export const RELEASE_HISTORY: ReleaseEntry[] = [
  { version: "7.5.0", subtitle: "Escola do Serviço de Pioneiro completa no aplicativo.", sections: [
    { title: "Escola do Serviço de Pioneiro", audience: ["super"], items: ["Em Circuito → Grandes Eventos, crie turmas, envie convites por link ou PIN e acompanhe as confirmações."] },
    { title: "Alunos direto do JW Hub", audience: ["super"], items: ["Importe o arquivo da extensão, Excel ou Word e confira antes de salvar. A janela Importar alunos explica cada passo."] },
    { title: "Sessões de treino", audience: ["super"], items: ["Designações com participantes em ordem, ensaio por turma, cartas editáveis e listas em PDF, Word e Excel."] },
    { title: "Confirmações e avisos", audience: ["super"], items: ["A Escola se atualiza em todos os seus aparelhos. Em Meu Perfil, ative os avisos de novos aceites e pedidos de acesso."] },
    { title: "Extensão JW Hub", audience: ["super"], items: ["O guia agora aparece também no aplicativo e mostra como baixar a extensão pelo site, no computador."] },
    { title: "Guia e Ajuda da Escola", audience: ["super"], items: ["Um acesso guiado abre na primeira vez que você entra na Escola. Para rever, use a Ajuda."] },
  ] },
  { version: "7.3.3", subtitle: "Escola sincronizada e avisos no Perfil.", sections: [
    { title: "Confirmações e pedidos de acesso", audience: ["super"], items: ["Em Meu Perfil → Notificações, ative novos aceites de Grandes Eventos e Escola e novos pedidos de acesso de anciãos por código, em cada aparelho.", "Receba avisos com o app aberto e ao abrir com internet, sem repetir no mesmo aparelho. Os lembretes da agenda continuam independentes.", "A Escola abre com os dados do aparelho e atualiza silenciosamente suas confirmações ao abrir ou retornar com internet."] }
  ] },
  { version: "7.3.2", subtitle: "Sessões de treino e cartas da escola.", sections: [
    {title:"Escola do Serviço de Pioneiro",audience:["super"],items:["Ensaio em Detalhes da escola, por turma; edite os textos da carta uma vez para todas as turmas da escola.","Participantes alinhados, sem letras e com Pioneiros primeiro; reordene com setas e use Exportar para listas ou designações.","Alunos já designados ficam destacados no fim; Partes mostra congregação e Adicionar participante indica quem não tem telefone.","Cabeçalho da escola recolhe sem sair do evento; o primeiro toque nos três pontinhos só abre as opções."]}
  ]},
  { version: "7.3.1", subtitle: "Listas da escola, cartas e acesso por aparelho.", sections: [
    {title:"Escola e Grandes Eventos",audience:["super"],items:["Exporte convidados e sessões em PDF, Word e Excel; escolha cartas de todos, só Pioneiros ou participantes individuais.","Guarde o ensaio: Nota após assinatura, selos de papel e Pioneiros primeiro na lista. Revise PDF e mensagem para WhatsApp.","Reutilize timbre e escolha Entrega do livro na caixa ou como tópico. Criar mostra andamento; um evento por vez com Voltar aos eventos."]},
    {title:"Segundo aparelho dos anciãos",audience:["super","elder"],items:["Identificação no segundo aparelho pede aprovação, inclusive para quem está na lista; primeiro continua funcionando. QR/código permanece, limite de três aprovados.","Nomes cadastrados e da lista da congregação ficam disponíveis nas designações de reuniões; digitação manual continua."]},
    {title:"Títulos e companhia",audience:["super","elder","wife"],items:["Enter cria nova linha no título das anotações, mantendo a formatação.","O campo de estudos se chama Nome do Companheiro(a), sem mudar os dados."]},
  ] },
  {
    version: "7.3.0",
    subtitle: "Escola do Serviço de Pioneiro: turmas, convites e sessões de treino.",
    sections: [
      { title: "Escola do Serviço de Pioneiro", audience: ["super"], items: [
        "Em Circuito → Grandes Eventos → Novo evento, escolha Escola do Serviço de Pioneiro. Crie várias turmas; a próxima copia local, Instrutor 1 e horários da anterior.",
        "Importe alunos pelo arquivo próprio da extensão do JW Hub, Excel ou Word. Confira antes de aplicar: a lista fica por congregação, com marcas de irmão, ancião, servo, idoso e família.",
        "Selecione um ou vários alunos para mover entre turmas ou marcar como família. Quem já respondeu precisa confirmar de novo quando muda de turma.",
        "No modelo de carta, ligue Convite para Escola de Pioneiro. Exporte os PDFs por congregação em ZIP, com o quadro de datas, instrutores, horários e entrega do livro.",
        "Envie link único com PIN ou link pessoal. O aluno confirma com telefone (ou não tenho), formato do livro e, se desejar, hospedagem e como quer ser chamado; também pode recusar.",
        "O bloqueio de PIN errado é por aparelho, durante 15 minutos. Os demais alunos continuam entrando; muitas tentativas em vários aparelhos ativam a proteção contra ataque.",
        "As listas abrem sem internet depois de baixadas. Mudanças feitas sem conexão ficam no aparelho para enviar depois. A escola é apagada 30 dias após a última turma.",
      ] },
      { title: "Sessões de treino da escola", audience: ["super"], items: [
        "Cada turma começa com as 18 designações do arquivo enviado: dia, unidade, tempo, cena e instruções. Edite o que precisar; a próxima turma aproveita suas edições.",
        "Importe um ZIP ou arquivos DOCX para atualizar as designações, conferindo as diferenças antes de aplicar. Participantes e respostas são mantidos.",
        "Adicione pioneiro, publicador, morador ou outro participante em cada designação. Cada pessoa recebe seu próprio convite para confirmar ou recusar.",
        "Use Partes para conferir dia e papel de cada aluno, fixo ou numa janela flutuante. Quem recusou ou saiu da turma aparece como Precisa substituir.",
      ] },
    ],
  },
  {
    version: "7.2.0",
    subtitle: "Pauta com relógio único, e-mail de recuperação, lembretes do casal e acessos guiados.",
    sections: [
      {
        title: "E-mail para recuperar a senha", audience: ["super", "elder"],
        items: [
          "Em Meu Perfil, use um e-mail pessoal: endereços @jwpub e @bethel não são aceitos, porque não recebem e-mails externos.",
          "Depois de confirmar o e-mail pelo link recebido, “Esqueci minha senha” passa a encontrá-lo e envia o código de 6 dígitos.",
          "No cadastro do ancião há o campo “E-mail pessoal (opcional)”: quem preenche já pode recuperar a senha sozinho; quem deixa em branco entra como antes.",
          "O link de confirmação abre a tela de entrada com o aviso “E-mail confirmado!”; ao entrar, o e-mail é gravado sozinho.",
        ],
      },
      {
        title: "Tela cheia e modelo de Reuniões", audience: ["super"],
        items: [
          "Na tela cheia aberta pelo Início, o balão de versículo volta a rolar: ela agora é a mesma tela cheia da aba Esboços.",
          "Ao escolher o modelo “Reuniões e discursos” numa visita ainda sem reuniões, os temas e horários são criados e aparecem no aviso antes de aplicar.",
        ],
      },
      {
        title: "Guia inteligente em Meu Perfil", audience: ["elder"],
        items: [
          "O guia leva a conta da comissão direto ao que falta: nome completo ou e-mail pessoal. Com os dois preenchidos, não abre sozinho; o endereço interno automático não conta como e-mail pessoal.",
          "Depois de salvar o que faltava em Meu Perfil, segue para o Programa da visita. O e-mail continua opcional; é possível pular e refazer o guia pela Ajuda.",
        ],
      },
      {
        title: "Relógio único na Pauta", audience: ["super", "elder"],
        items: [
          "A Pauta agora tem um só relógio, guiado pelos tópicos. No topo, a faixa “Reunião” mostra o tempo total, a hora de início, o fim previsto e o atraso ou adiantamento.",
          "O tempo total começa no primeiro play e soma só os tópicos marcados em “Tempos dos tópicos”.",
          "Toque no tempo para alternar entre regressiva (“faltam”) e cronômetro. O tempo fica âmbar faltando 2 minutos (ou metade do tempo nos tópicos de até 3 minutos) e vermelho só ao passar do tempo.",
          "Na tela cheia, a parte dos tópicos recolhe sozinha ao dar play e reabre nos últimos 30 segundos; o tempo geral fica sempre visível. Use a seta para abrir ou recolher quando quiser.",
          "Na engrenagem do relógio, escolha Fixo ou Flutuante, as cores, o tamanho e o som ao fim de cada tópico. As escolhas ficam só no aparelho.",
        ],
      },
      {
        title: "Pausar ou encerrar a reunião", audience: ["super"],
        items: [
          "Ao lado do tempo total há os botões de pausar e de encerrar a reunião, os dois com confirmação. A pausa não conta como atraso.",
          "Ao retomar, o fim previsto é recalculado pelo que falta: o horário antigo aparece riscado e o novo ao lado. Depois de encerrar, o resumo fica na tela até você tocar em “Zerar”.",
        ],
      },
      {
        title: "Tópico “Esboço da reunião”", audience: ["super"],
        items: [
          "Em Montar, “Esboço da reunião” cria um tópico com o tema e as observações da aba Reunião › Anciãos e Servos. O texto continua editável e “Puxar da aba Reunião” atualiza quando quiser.",
          "Esse tópico fica fora do relógio e do tempo total, mas aparece na pauta e soma nos horários e no PDF.",
        ],
      },
      {
        title: "Lembretes de companhia do casal", audience: ["super", "wife"],
        items: [
          "Em “Lembretes de eventos”, cada um é avisado das suas companhias. A chave em “Companhia” escolhe receber também as do cônjuge; ela começa desligada.",
          "Companhia sem indicação de quem é acompanhado continua avisando os dois.",
        ],
      },
      {
        title: "Relógio da reunião para todos", audience: ["super"],
        items: [
          "Com “Enviar aos anciãos” ligado, quem estiver com a Pauta aberta e com internet acompanha o seu relógio. Só você comanda; sem sinal, cada aparelho continua contando sozinho.",
          "Marcar o tópico atual como tratado passa o relógio para o próximo, e a tela fica acesa enquanto o tempo conta. Na tela cheia, o aplicativo lembra se você esquecer de iniciar.",
          "No Resumo da Semana, a aba Pauta mostra os botões dos anciãos, como “Inserir informações sobre o assunto”, em demonstração.",
        ],
      },
      {
        title: "Acesso guiado da Pauta", audience: ["super", "elder"],
        items: [
          "Na primeira vez que abrir a Pauta, o aplicativo mostra em poucos passos os anexos, os dados vindos do Analisador e onde inserir informações. Toque no “?” da Pauta para ver de novo.",
        ],
      },
      {
        title: "Convite para importar a Bíblia", audience: ["super", "elder"],
        items: [
          "Ao abrir Esboços sem Bíblia no aparelho, um aviso explica como baixar a Tradução do Novo Mundo em EPUB (não é o arquivo JWPUB) e abre a importação de sempre.",
          "“Farei o download da Bíblia” abre o site e o aviso volta na próxima vez; “Usarei sem a Bíblia” não avisa mais; o ✕ lembra só no dia seguinte.",
        ],
      },
      {
        title: "Anotações mais limpas", audience: ["elder"],
        items: [
          "O botão de configurações saiu das Anotações da conta: as pastas continuam na própria linha, com + e ⋯.",
          "A Bíblia e o “Backup e Dados das anotações” agora ficam em Meu Perfil.",
        ],
      },
      {
        title: "Avisos no seu idioma", audience: ["super", "elder", "wife"],
        items: [
          "Os avisos de erro aparecem no idioma escolhido no aplicativo, em frases simples, sem textos técnicos em inglês.",
        ],
      },
      {
        title: "Títulos dos cartões importados", audience: ["super"],
        items: [
          "Em Montar, os cartões do Analisador mostram o título real, como Resumo dos grupos e Progresso das visitas, facilitando organizar a ordem.",
          "Edite o Título na pauta durante a importação ou pelo lápis em Preparar e Montar, sem alterar os dados. Os anciãos recebem o título depois de enviar a pauta.",
          "Todo card com nomes abre a lista, e cada nome abre o cartão S-21 da pessoa, como no Analisador, para até 300 pessoas. Reenvie a análise para a Pauta para ganhar os novos toques.",
        ],
      },
      {
        title: "Resumo do Analisador na Pauta", audience: ["super", "elder"],
        items: [
          "Os resumos do Analisador chegam à Pauta com os mesmos cartões duplos e individuais, subtítulos e totais. Em Pioneiros regulares, Irregulares e Inativos não aparecem.",
          "Potenciais designações é um único cartão inteligente: na capa mostra o total e as três contagens; ao abrir, mantém as pílulas, os filtros e as listas. Ele só entra no arquivo quando você marcar essa opção no Analisador.",
          "Ao abrir um S-21, use “S-21 anterior” e “Próximo S-21” para percorrer a lista sem fechar o cartão. Os dados continuam somente para leitura.",
        ],
      },
      {
        title: "Acessos guiados nas telas", audience: ["super", "elder", "wife"],
        items: [
          "Guias no Início, no Painel dos anciãos por código e em Esboços/Estudo/Caderno aparecem uma vez por aparelho, com passos conforme o seu acesso.",
          "O superintendente também tem guias em Itinerário, Congregações e Grandes Eventos: importar o itinerário, código de acesso, aprovar ou desconectar aparelhos, tipo de link dos oradores e controle de tempo.",
          "É possível pular e rever em Ajuda → Rever os guias das telas. No acesso por código, use o menu ⋮ → Ver o acesso guiado.",
        ],
      },
    ],
  },
  {
    version: "7.1.0",
    subtitle: "Confirmação por WhatsApp, acesso dos anciãos identificado e título das Anotações.",
    sections: [
      {
        title: "Confirmação por WhatsApp", audience: ["super", "elder", "wife"],
        items: [
          "Ao lado de cada telefone (Refeições, Transporte, Companhia, Resumo da Semana e Início) há um botão do WhatsApp que abre a conversa com a mensagem de confirmação pronta: dia, horário, observações e contato.",
          "Antes de enviar, escolha “Irmão” ou “Irmã”, corrija o número e o código do país, se precisar. Funciona com telefones de qualquer país.",
          "“Vários” confirma muitas designações em sequência, por exemplo todos os almoços: o app abre uma conversa por vez e marca quem já recebeu.",
        ],
      },
      {
        title: "Mensagens com a sua assinatura", audience: ["super", "wife"],
        items: [
          "As mensagens do superintendente e da esposa são pessoais: saudação pela hora do dia, agradecimento e assinatura do casal.",
        ],
      },
      {
        title: "Seu telefone nas confirmações", audience: ["super"],
        items: [
          "Em Meu Perfil, preencha “Telefone (WhatsApp)”: ele vai como contato nas confirmações enviadas pelos anciãos.",
        ],
      },
      {
        title: "Acesso pelo código com identificação", audience: ["elder"],
        items: [
          "Ao entrar com o código da congregação, informe uma vez nome, último nome e nome de usuário do JW Hub. Os três são obrigatórios e só o superintendente de circuito vê. Nunca digite a senha do JW Hub.",
          "Segundo aparelho: no aparelho que já entra, menu ⋮ → “Entrar em outro aparelho” mostra um código de 6 dígitos e um QR Code. Cada ancião usa até 3 aparelhos.",
          "Depois de confirmar os dados, o pedido aguarda a aprovação do superintendente de circuito. Avise-o e toque em “Verificar agora” quando ele aprovar. Quem já tinha acesso continua entrando.",
          "A senha extra de Pastoreios, Assuntos locais e Pauta não é mais pedida.",
        ],
      },
      {
        title: "Informações completas da semana", audience: ["super", "elder", "wife"],
        items: [
          "As reuniões de meio de semana, fim de semana e com os pioneiros mostram todos os dados preenchidos: presidente, temas, cânticos, orações, local e as informações adicionais do superintendente, em “Hoje” e no Resumo da Semana.",
          "Reunião de campo, transporte e companhia também aparecem por completo. A aba “Estudos” agora se chama “Companhia”.",
          "No Início (Agenda, Hoje e aba Visita) cada compromisso já aparece aberto, com telefone, acompanhante, local e observações, sem precisar tocar em “Mais detalhes”.",
          "As “Informações adicionais do superintendente” começam recolhidas em todas as telas: toque no título para abrir.",
          "Quando falta algo que foi pedido aos anciãos, o cartão mostra só um aviso discreto: “Algumas informações ainda não foram fornecidas pelos anciãos”.",
          "WhatsApp no aplicativo: se a conversa não abrir, toque em “Não abriu? Tentar de outro modo”.",
        ],
      },
      {
        title: "Acessos por código em Congregações", audience: ["super"],
        items: [
          "Cada congregação mostra quem entrou com o código: nome, usuário do JW Hub, aparelhos e último uso.",
          "Novo ancião só entra depois da sua aprovação: o pedido aparece em “Aguardando aprovação”, com “Aprovar”, “Recusar” e “Aprovar todos”. Um aviso no Início e um número na pílula Congregações mostram quando há pedido.",
          "Lista de anciãos: importe o arquivo de contatos do JW Hub (ou digite à mão) e quem estiver na lista entra aprovado na hora, mesmo com você sem internet. Só nome e usuário são guardados. Se preferir, ligue “Exigir minha aprovação mesmo para quem está na lista” na congregação.",
          "Pedido diferente da lista mostra “Parece ser…” com o botão “Vincular”, para a pessoa não ficar duplicada.",
          "“Desconectar” tira o ancião de todos os aparelhos e bloqueia o usuário dele. Ele recebe o aviso e pode exportar as próprias anotações e esboços em Word. Para voltar, toque em “Liberar” na lista de bloqueados.",
          "Com esse controle, a senha extra dos assuntos dos anciãos deixou de existir.",
        ],
      },
      {
        title: "Modelos atualizados chegam às visitas", audience: ["super"],
        items: [
          "Ao salvar um modelo usado por visitas agendadas, o app pergunta se deve aplicá-lo nelas. Com “Sim”, mostra os dados afetados antes de aplicar e, depois, a confirmação do que mudou.",
          "A visita passa a seguir o modelo novo. O que já foi preenchido em campos que continuam no modelo é mantido; o que saiu do modelo é descartado. Antes, você pode exportar em Word o que os anciãos já preencheram.",
          "Trocar a data ou os modelos de uma visita no Itinerário mostra o mesmo alerta, e tudo o que está marcado acompanha a nova semana.",
          "Respondeu “Não”? A visita mostra o aviso “Modelo alterado — Atualizar” no Itinerário e em Programa da visita.",
        ],
      },
      {
        title: "Título das Anotações", audience: ["super", "elder", "wife"],
        items: [
          "O título quebra em quantas linhas precisar, pode ser formatado pela barra de ferramentas (tamanho, negrito, cor) e tem uma seta para recolher ou expandir.",
        ],
      },
    ],
  },
  {
    version: "7.0.0",
    subtitle: "Esboços e Anotações para os anciãos e formatação que permanece.",
    sections: [
      {
        title: "Formatação que permanece", audience: ["super", "elder", "wife"],
        items: [
          "Nas anotações e esboços, o que você escolhe na caixa de ferramentas (tamanho, fonte, cores, negrito, itálico, sublinhado e os demais) fica ligado para tudo o que for escrito depois, como no Word.",
          "A escolha continua depois do Enter e só desliga quando você toca de novo no botão ou escolhe “Padrão”. O botão fica aceso enquanto a formatação está ligada.",
        ],
      },
      {
        title: "Anotações e Esboços para os anciãos", audience: ["elder"],
        items: [
          "No acesso do corpo de anciãos, o topo ganhou “Anotações” e “Esboços” ao lado da Semana da Visita. Quem tem conta encontra “Anotações e Esboços” no menu.",
          "“Esboços” é uma tela completa, própria dos anciãos: pastas e subpastas, tópicos com minutos, cronômetro do discurso, tela cheia, fotos e vídeos anexados e lixeira.",
          "Tudo fica guardado só no seu aparelho, sem nuvem. Use “Exportar” para levar o esboço ou a pasta, com a formatação, a outro aparelho, e “Importar” para abrir lá (também aceita Word).",
        ],
      },
    ],
  },
  {
    version: "6.2.0",
    subtitle: "Conta, aparelhos conectados e mais de um circuito.",
    sections: [
      {
        title: "Sair só deste aparelho", audience: ["super", "elder"],
        items: [
          "O botão Sair encerra a conta apenas no aparelho em que foi tocado. Os outros aparelhos continuam conectados e não pedem a senha de novo.",
        ],
      },
      {
        title: "Aparelhos conectados", audience: ["super", "elder"],
        items: [
          "Em Meu Perfil → Configurações, “Aparelhos conectados” mostra onde a sua conta está aberta e quando cada aparelho foi usado.",
          "“Desconectar” encerra a conta só naquele aparelho; “Desconectar todos os outros” deixa a conta aberta apenas no aparelho em uso.",
        ],
      },
      {
        title: "Mais de um circuito", audience: ["super"],
        items: [
          "Em Meu Perfil → Dados pessoais, “Adicionar circuito” cria um segundo circuito, para a transição ou quando você serve em dois ao mesmo tempo.",
          "Com dois ou mais circuitos aparece um seletor no topo. Congregações, itinerário, cronograma e Grandes Eventos mostram só o circuito ativo, lembrado em cada aparelho.",
          "Modelos, pacotes de visita, esboços e anotações continuam os mesmos para todos os circuitos.",
          "O Itinerário e o calendário do mês avisam, com uma bandeira, as semanas ocupadas nos outros circuitos; tocar no aviso troca de circuito.",
          "Com um circuito só, nada muda.",
        ],
      },
      {
        title: "Itinerário e congregações", audience: ["super"],
        items: [
          "Não há mais limite de congregações ativas.",
          "Visitas marcadas como “Visita SCS” não entram no lembrete de visita sem modelos: quem envia a programação é o substituto.",
        ],
      },
      {
        title: "Pauta: cartões por assunto local", audience: ["super", "elder"],
        items: [
          "Em “Assunto local”, cada assunto pode ter os seus próprios cartões “Informações adicionais dos anciãos” e “Resposta do SC”. O superintendente liga cada um no modo Montar, em “Cartões por assunto”.",
          "Os anciãos respondem dentro do assunto certo, e a resposta do superintendente aparece junto dele na tela, na Tela cheia e no PDF.",
        ],
      },
      {
        title: "Pauta: títulos e formatação", audience: ["super"],
        items: [
          "Em “Fontes de matéria”, o nome “Anotações” pode ser trocado por outro título ou frase.",
          "Em “Informações do SC”, o “Tema / Assunto” aceita a mesma formatação das anotações.",
        ],
      },
      {
        title: "Pauta mais fácil de acompanhar", audience: ["super", "elder"],
        items: [
          "Uma linha com os números dos tópicos mostra onde você está; o botão “Roteiro” abre a lista completa, com minutos e respostas, e permite marcar o que já foi tratado.",
          "“Abrir tudo” e “Recolher tudo” ficam ao lado de “Tela cheia”. Cartão sem nada escrito não ocupa mais espaço na leitura.",
          "Na Tela cheia, “Um tópico por vez” mostra um tópico por tela, com barra de progresso; deslize para os lados ou use Anterior e Próximo.",
        ],
      },
      {
        title: "Pauta: respostas novas", audience: ["super"],
        items: [
          "As respostas dos anciãos que chegaram depois da última vez que você abriu a pauta aparecem marcadas como novas.",
        ],
      },
      {
        title: "Excluir circuito ou conta", audience: ["super"],
        items: [
          "Em Meu Perfil → Configurações, a “Zona de exclusão” permite excluir um circuito (suas congregações, visitas e contas de anciãos) ou a conta inteira.",
          "Antes de apagar, a tela mostra quantas congregações e anciãos saem, oferece o Back-up e pede a senha e a confirmação por escrito. Não tem como desfazer.",
        ],
      },
    ],
  },
  {
    version: "6.1.6",
    subtitle: "Correções e ajustes pedidos no uso do dia a dia.",
    sections: [
      {
        title: "Controle de tempo: uma boia só", audience: ["super"],
        items: [
          "Fora do Visita SC aparece apenas uma boia do tempo, com anterior, iniciar/pausar, próxima, A− e A+, esteja a reunião minimizada ou em tela cheia.",
          "O relatório de tempo sai com o nome da semana, por exemplo “Relatório de Tempo - Semana de 14 a 20 de dezembro”, e com a congregação na semana da visita.",
          "No relatório, “Por ancião” passou a “Por participantes”.",
        ],
      },
      {
        title: "Pauta: cada assunto local com as suas anotações", audience: ["super", "elder"],
        items: [
          "Em “Assunto local”, cada assunto tem o próprio cartão numerado (4.1, 4.2…), com quem indicou, fontes e anotações próprias.",
          "As anotações de cada assunto aparecem também na Tela cheia e no PDF. A anotação que já existia continua acima, em “Anotações gerais”.",
        ],
      },
      {
        title: "Arquivos e relatórios mais fáceis de ler", audience: ["super", "elder"],
        items: [
          "Os arquivos exportados têm nomes claros, como “Programação da visita - Central.pdf” e “Pauta da reunião de anciãos - Central.pdf”.",
          "Resumos e relatórios mostram o texto da tela no lugar de códigos: “Almoço” e “Esposa do S.C Substituto”, por exemplo.",
        ],
      },
      {
        title: "Esboços mais limpos", audience: ["super"],
        items: [
          "O balão de fotos e vídeos some ao sair do esboço e volta quando você abre o esboço de novo.",
          "A faixa “Consultas recentes” saiu dos Esboços e da tela cheia do Início.",
          "Na Tela cheia, toque em “Mídias” para recolher as miniaturas e deixar o texto ocupar a tela toda; o aparelho lembra a escolha.",
        ],
      },
      {
        title: "Mesmos detalhes em todos os lugares", audience: ["super", "elder"],
        items: [
          "O Resumo da semana e os PDFs mostram os mesmos detalhes da Agenda do Início: local, acompanhante, quem ele acompanha, telefone e observações.",
          "Reuniões de campo mostram também o local da reunião, e as refeições trazem telefone e observações no PDF.",
        ],
      },
      {
        title: "Anotações com a tela mais limpa", audience: ["super", "wife"],
        items: [
          "Ao abrir uma anotação, o topo tem só ícones: voltar, ler ou escrever, tela cheia, salvar e mais opções.",
          "A pasta da anotação fica logo abaixo do título, e a Tela cheia tem A− e A+ para o tamanho da letra.",
          "Suas anotações continuam só neste aparelho e abrem como antes.",
        ],
      },
    ],
  },
  {
    version: "6.1.5",
    subtitle: "Atualizações do Visita SC desde a versão 6.1.1.",
    sections: [
      {
        title: "Mais segurança no uso sem internet", audience: ["super", "elder"],
        items: [
          "As telas usam primeiro os dados já guardados no aparelho, inclusive com sinal fraco ou quando a nuvem está indisponível.",
          "A sessão guardada permite continuar usando o app após reiniciar o aparelho, sem depender da confirmação da nuvem.",
          "Avisos mostram quando a nuvem está indisponível ou a sincronização está parada, sem apagar suas informações.",
          "Os dados precisam ter sido baixados neste aparelho; anexos ainda não baixados e o primeiro acesso continuam precisando de internet.",
        ],
      },
      {
        title: "Gravações da semana protegidas", audience: ["super", "elder"],
        items: [
          "Programa dos anciãos, Pauta, recados do casal e remoções de compromissos têm proteção para guardar alterações no aparelho quando a nuvem falha.",
          "O selo ‘Guardado neste aparelho’ identifica o que ainda aguarda envio; alterações recusadas ficam preservadas com o motivo e opção de tentar novamente.",
          "A sincronização avisa sobre pouco espaço disponível no aparelho.",
        ],
      },
      {
        title: "Sincronização entre aparelhos", audience: ["super"],
        items: [
          "A sincronização ao vivo recebe avisos de alterações reais da conta, sem baixar tudo ao abrir o app ou voltar para ele.",
          "Um aparelho que estava fechado ou sem internet pode atualizar suas cópias pelo botão Sincronizar.",
          "A Sincronização offline do Perfil prepara uma cópia mais completa e as telas da visita atual e da próxima visita.",
          "O menu lateral mostra a versão e a Última sincronização geral registrada, sem iniciar novas consultas.",
        ],
      },
      {
        title: "Recursos da visita à sua escolha", audience: ["super"],
        items: [
          "Em Meu Perfil → Recursos do aplicativo, escolha quais recursos ou partes da semana da visita usar, como Transporte e Refeições.",
          "Use Recursos desta visita para abrir uma exceção naquela visita, ou Restaurar padrão para ligar tudo novamente.",
          "Desligar um recurso oculta suas informações, sem apagá-las; ao religar, elas reaparecem.",
        ],
      },
      {
        title: "O que os anciãos preenchem", audience: ["super"],
        items: [
          "Organize os campos pedidos em um único painel no topo dos modelos de Programação, Reuniões e discursos, Programa dos anciãos e Perguntas.",
          "O Campo continua com a seleção que já existia. Campos de identificação com cadeado permanecem obrigatórios.",
          "Modelos sem seleção continuam mostrando todos os campos. Ocultar nunca apaga informações já preenchidas.",
          "Exportar e importar o modelo de Reuniões e discursos também leva a escolha dos campos.",
        ],
      },
      {
        title: "Resumo da Semana: Pauta e calendário", audience: ["super"],
        items: [
          "A nova aba Pauta mostra a reunião com os anciãos como eles a recebem, somente para leitura, com atalho Editar pauta.",
          "Quando a pauta ainda não foi enviada, o Resumo avisa que os anciãos ainda não a receberam.",
          "O Cronograma abre pelo ícone de calendário ao lado dos três pontinhos, no lugar da antiga aba.",
        ],
      },
      {
        title: "Reuniões e oradores", audience: ["super"],
        items: [
          "Reuniões importadas ou criadas são sincronizadas entre os aparelhos da conta; o tempo do cronômetro continua em cada aparelho.",
          "As reuniões são excluídas automaticamente na terça-feira seguinte à semana delas, no aparelho e na nuvem; não são arquivadas.",
          "Oradores tem uma prévia única recolhível: a lista colada preenche só partes vazias e preserva nomes do Programa e do superintendente.",
          "Nomes digitados à mão só são substituídos quando você ativa essa opção.",
        ],
      },
      {
        title: "Cronômetro flutuante livre", audience: ["super"],
        items: [
          "A boia da reunião acompanha as outras telas do app, pode ser arrastada livremente e lembra a posição escolhida.",
          "Use A− e A+ para diminuir ou aumentar; os controles de tamanho também estão na boia externa do Android.",
          "O botão ✕ esconde a boia sem apagar a reunião.",
        ],
      },
      {
        title: "Versículos nas anotações", audience: ["super", "wife"],
        items: [
          "Ao terminar uma citação bíblica com espaço ou pontuação, ela vira link no texto e pode abrir automaticamente o versículo.",
          "Os balões aparecem no topo, sem fechar o teclado, e só fecham pelo ✕. Vários podem ficar abertos enquanto você escreve.",
          "A opção Abrir versículo ao digitar permite escolher o comportamento. O antigo balão com a lista de todas as citações foi retirado.",
          "A leitura usa somente a Bíblia que você importou por EPUB; nenhuma Bíblia vem embutida no app.",
        ],
      },
      {
        title: "Acesso dos anciãos mais focado", audience: ["elder"],
        items: [
          "As telas mostram os recursos e os campos liberados pelo superintendente para a visita.",
          "Informações ocultadas não são apagadas e voltam a aparecer quando o superintendente as libera novamente.",
          "O botão compacto ♥ Apoiar fica no extremo direito da linha da data da visita.",
        ],
      },
      {
        title: "Apoie o desenvolvedor", audience: ["super"],
        items: [
          "O convite de apoio fica no topo do Perfil, recolhível, e ao lado das opções de tema no menu lateral, sem repetição no rodapé.",
          "O coração tem destaque periódico; ao tocar, os efeitos param até o próximo ciclo, respeitando a opção de reduzir animações.",
          "O texto de contribuição foi atualizado: o Visita SC continua gratuito e sem anúncios, e qualquer apoio é voluntário.",
        ],
      },
    ],
  },
  {
    version: "6.1.0",
    subtitle: "Pauta integrada ao Analisador, Ponte Rápida sem fio e cartões S-21 na reunião com os anciãos.",
    sections: [
      {
        title: "Pauta com o Analisador", audience: ["super"],
        items: [
          "Traga a análise da congregação para a Pauta por arquivo (.visitasc) ou sem fio pela Ponte Rápida, com QR Code ou código de 6 dígitos.",
          "Os dados viajam protegidos, valem por 10 minutos e só podem ser recebidos uma vez.",
          "Vários cartões do Analisador ficam juntos em \"Análise da congregação\"; os anciãos veem só depois que a pauta é publicada, em modo leitura.",
        ],
      },
      {
        title: "Cartões S-21 na Pauta", audience: ["super"],
        items: [
          "Resumo dos grupos interativo: toque no grupo, veja a lista e abra o cartão S-21 oficial do publicador.",
        ],
      },
      {
        title: "Recolher e expandir", audience: ["super"],
        items: [
          "Recolha cartões, tópicos, o cabeçalho e a faixa de abas nos modos Leitura, Preparar, Montar e Tela cheia.",
          "Em Tela cheia, ao avançar, o tópico fechado abre sozinho.",
        ],
      },
      {
        title: "Mais estabilidade sem internet", audience: ["super"],
        items: [
          "Visitas e eventos guardados no aparelho não somem mais quando a sincronização é parcial.",
        ],
      },
    ],
  },
  {
    version: "6.0.2",
    sections: [
      {
        title: "Pastoreio flexível", audience: ["super"],
        items: [
          "Adicione horários personalizados e novas visitas de pastoreio direto na semana da visita, mantendo o seu modelo padrão intacto.",
        ],
      },
      {
        title: "Companhia e Serviço de campo", audience: ["super"],
        items: [
          "Agora com nova identificação \"Companhia (Ministério)\", escolha de modalidade (Estudo, Revisita, etc.), opção \"Outro\" com texto livre e modo completo de edição pelo SC na visita.",
        ],
      },
    ],
  },
  {
    version: "6.0.0",
    subtitle: "Controle de tempo da reunião, Quadro de anúncios e a nova Pauta da reunião com os anciãos.",
    sections: [
      {
        title: "Controle de tempo da reunião", audience: ["super"],
        items: [
          "Importe a apostila (.zip ou .rtf) e cronometre a reunião do meio de semana parte por parte.",
          "Conselho, oradores e a semana da visita já preenchidos; presidente e oração final entram sozinhos.",
          "Boia flutuante com o tempo e os botões iniciar, pausar, anterior e próxima, em três tamanhos.",
          "Exportar e importar programas, e minimizar sem perder a contagem.",
        ],
      },
      {
        title: "Quadro de anúncios em PDF", audience: ["super"],
        items: [
          "Dois modelos: Completo (com designados e pontilhados) e Simplificado (temas e cânticos).",
          "Sempre em uma folha, com horários de 24 h, leitura semanal da Bíblia e presidente no cabeçalho.",
          "Reuniões Especiais em tópico próprio e Serviço de campo com manhã/tarde, locais, territórios e orações.",
          "Frases de Isaías 54:13 e Lucas 2:10 opcionais; dados sempre iguais aos da Agenda.",
        ],
      },
      {
        title: "Pauta da reunião com os anciãos", audience: ["super"],
        items: [
          "Monte a pauta do seu jeito: tópicos numerados sozinhos e cartões à escolha, na ordem que quiser.",
          "Cartões: Informações do SC, Fontes de matéria, Informações adicionais dos anciãos (cada ancião preenche o seu, com checklist Sim / Não / Em parte e perguntas opcionais), Resposta do SC, Recomendações e Assunto local.",
          "Título e textos bíblicos editáveis; orações de recomendação e Ata opcionais.",
          "Cada cartão define quem edita (Todos ou C.Serviço) e pode ficar oculto, só para você.",
          "Recomendações com comentário e decisão Designar/Não designar; \"Não designar\" vira nota em Recomendados.",
          "Botão para trazer a S-303 da semana, anexos de foto e PDF (envio opcional) e tela cheia com cronômetro.",
          "Prazo para os anciãos preencherem; modelos sincronizados entre seus aparelhos e exportáveis.",
          "Ao Finalizar a visita, a pauta e os anexos dela também são apagados, na nuvem e no aparelho.",
          "PDF em três estilos; nas Fontes de matéria cada nome é o próprio link.",
        ],
      },
      {
        title: "Para os anciãos", audience: ["super", "elder"],
        items: [
          "A aba \"Pastoreio\" do Início agora se chama \"Anciãos\" e mostra a Pauta da reunião com os anciãos.",
          "A Pauta também está na pílula \"Pauta\" do Programa da visita, inclusive para quem entra pelo código do Corpo de anciãos.",
          "Em \"Informações adicionais dos anciãos\", toque em \"Inserir informações sobre o assunto\" para preencher o seu cartão; o checklist é respondido com Sim, Não ou Em parte, o nome é opcional e as respostas abrem em carrossel.",
          "Preencha os cartões liberados pelo superintendente até o prazo; depois a pauta fica só para leitura e abre sem internet.",
          "Exporte a pauta em PDF no modelo escolhido pelo superintendente; toque no nome de uma publicação ou vídeo para abri-lo.",
        ],
      },
      {
        title: "Melhorias gerais",
        items: [
          "\"Para comentar\" recolhível e só com as notas marcadas com estrela.",
          "Pastoreio: agendar e salvar em notas sem sair da tela; cronômetro flutuante no Modo Esboço.",
          "Fotos e vídeos sempre em tela cheia; Grandes Eventos apagados não voltam mais.",
        ],
      },
    ],
  },
  {
    version: "5.8.0",
    subtitle: "Editor estilo Samsung Notes, telas mais limpas, itinerário completo no calendário e nuvem reforçada.",
    sections: [
      {
        title: "Editor de esboços e anotações", audience: ["super"],
        items: [
          "Barra de ferramentas no rodapé, colada ao teclado: o texto continua visível enquanto você digita.",
          "Topo limpo com ícones: voltar, modo esboço, editar detalhes, tela cheia, mais opções e salvar.",
          "Estilo (Aa), tamanho, cor da fonte e marca-texto abrem faixas próprias com dezenas de cores.",
          "Mais ferramentas (⋯) em páginas de duas linhas: arraste para o lado para ver o próximo grupo.",
          "Barra personalizada: escolha quais ferramentas ficam fixas.",
          "Localizar e Substituir, com aviso antes de alterar citações bíblicas.",
          "Contador de palavras e tempo estimado do discurso (130 palavras por minuto).",
          "Recuo de primeira linha e recuo deslocado preservados ao importar e exportar Word.",
          "Toque no espaço vazio abaixo do texto para continuar escrevendo no fim da nota.",
        ],
      },
      {
        title: "Telas mais limpas", audience: ["super"],
        items: [
          "Os títulos das telas foram para a barra do topo, liberando espaço útil.",
          "Resumo da semana e Comunicação do casal sem textos repetidos; partilha reunida no menu do cartão.",
          "Congregações mostra \"Circuito\" no topo e o Cronograma mostra o nome do seu circuito.",
        ],
      },
      {
        title: "Notas privadas", audience: ["super"],
        items: [
          "Toque no nome da categoria para abrir o painel lateral com as 6 categorias e seus totais.",
          "\"+ Novo\" mostra as 6 categorias para escolher o tipo de nota.",
        ],
      },
      {
        title: "Grandes Eventos e modelos de carta", audience: ["super"],
        items: [
          "\"Baixar da nuvem\" e \"Enviar todos\" para eventos e modelos de carta, sem perder o que está no aparelho.",
          "A versão mais recente de cada modelo de carta é sempre protegida.",
          "Importação de oradores preenche Presidente e Oração, com revisão e troca das designações antes de concluir.",
          "Partilha do evento sem internet, com ou sem as designações dos oradores.",
        ],
      },
      {
        title: "Calendário e próximas visitas", audience: ["super"],
        items: [
          "Calendário do mês e \"Próximas visitas\" mostram todas as semanas do itinerário, com o nome de cada evento.",
        ],
      },
      {
        title: "Bíblia e balão bíblico", audience: ["super"],
        items: [
          "Primeiros capítulos de cada livro corrigidos: o \"Conteúdo do livro\" não aparece mais como versículos.",
          "Quantidade exata de versículos por capítulo reconhecida ao importar a Bíblia.",
          "Balão bíblico mais preciso em intervalos entre capítulos e citações com \"e\", com botão para tentar de novo.",
          "Meta Dias com um só botão \"Continuar\".",
        ],
      },
    ],
  },
  {
    version: "5.7.0",
    subtitle: "Edição especial — relógio na tribuna, oradores importados e esboços sem distrações.",
    sections: [
      {
        title: "Grandes Eventos", audience: ["super"],
        items: [
          "Espelhar relógio: envie a contagem para um celular, tablet ou TV na tribuna pelo QR Code (internet ou Wi‑Fi local do salão).",
          "Mini tempo do orador: janelinha flutuante para o orador ver o tempo enquanto consulta o esboço.",
          "Importar oradores: nomes e congregações do PDF, Word, Excel ou CSV do programa oficial do evento.",
          "Modelos de carta: agora temos a formatação manual do layout de página e a barra de ferramentas de texto.",
          "Troca de orador: gera novo link ou PIN automaticamente, por segurança.",
        ],
      },
      {
        title: "Esboços Pessoais", audience: ["super"],
        items: [
          "Modo sem distrações: tela limpa ao editar, com os detalhes numa janela.",
          "Voltar fácil: o botão \"⬅ Esboços\" retorna direto à escolha do tipo de criação.",
          "Alça de altura: aumente livremente a área de escrita, sem atrapalhar a rolagem.",
          "Tema automático: preenchido pela primeira linha do Word ou pelo nome do anexo.",
          "Limpar recentes: apague o histórico com um só toque.",
        ],
      },
      {
        title: "Sistema e Sincronização", audience: ["super"],
        items: [
          "Sincronização inteligente: o botão do topo sincroniza só a tela aberta, poupando dados e bateria.",
          "Sincronização completa em Meu Perfil, com rotina automática diária de madrugada.",
        ],
      },
    ],
  },
  {
    version: "5.6.0",
    sections: [
      {
        title: "Controle de tempo dos Grandes Eventos", audience: ["super"],
        items: [
          "Tela de foco no estilo do programa, com relógio digital grande em cada parte.",
          "Escolha entre Regressivo (temporizador) e Cronômetro no menu \"…\".",
          "Sino de pontualidade: compara a hora do celular com o horário do programa.",
          "Topo mostra se o programa está adiantado, atrasado ou no horário.",
          "Série de discursos e Simpósio: os discursos contam dentro do tempo do título.",
          "Toque duplo no relógio para zerar; \"Concluir evento\" no fim da lista.",
          "Relatório executivo de pontualidade em PDF e bolinha flutuante no Android.",
        ],
      },
      {
        title: "Programa do evento e convites", audience: ["super"],
        items: [
          "Tela do evento mais limpa: detalhes e resumo recolhidos, Exportar no menu \"…\".",
          "Partes sem orador ficam agrupadas e recolhidas.",
          "Tempo que falta pode ser digitado direto no cartão da parte.",
          "Importação .rtf coloca 1 minuto a menos nos discursos.",
          "Horário automático soma 1 minuto de transição após tempos de 9, 14, 19 min.",
          "PIN e Novo link agora ficam no \"…\" de cada designação.",
          "Cartas e PDFs sem informações repetidas e sem participações em Presidente/Oração.",
        ],
      },
      {
        title: "Visitas e Ajuda", audience: ["super"],
        items: [
          "\"Finalizar agora\" não volta a aparecer depois de confirmar o fim da visita.",
          "Vídeos tutoriais no YouTube direto na Ajuda.",
          "Botão X para fechar a Ajuda.",
        ],
      },
    ],
  },
  {
    version: "5.5.0",
    sections: [
      {
        title: "Modelos e Programa da Visita", audience: ["super", "elder"],
        items: [
          "Bloco \"A ser preenchido pelos Anciãos\" abre sozinho enquanto houver campos vazios, com destaque em vermelho nos pendentes.",
          "Reunião de campo: escolha quais campos solicitar aos anciãos (território, localização, dirigentes auxiliares e oração final).",
          "Botão \"Copiar para…\" replica local e dirigentes para outros dias e turnos, com atalho \"Marcar só os vazios\".",
          "Barra do topo igual em todas as abas, com a congregação e o aviso de salvamento.",
          "Anciãos podem adicionar novos assuntos locais no botão \"+ Adicionar\".",
        ],
      },
      {
        title: "Bíblia independente por aba", audience: ["super"],
        items: [
          "Em Meu perfil › Bíblia, escolha uma versão para Esboços e anotações e outra para a Leitura da Bíblia, sem trocar toda vez.",
        ],
      },
      {
        title: "Leitura da Bíblia", audience: ["super", "wife"],
        items: [
          "Reunião semanal: um botão por capítulo com todos os versículos (ex.: Gên 17:1-27) e marca de lido.",
          "Barra do livro mostra o capítulo atual e a porcentagem real do livro.",
          "Leitura atrasada contada por dia da semana: cada dia tem seu próprio ciclo de 7 dias e o dia atrasado fica em vermelho.",
          "O histórico de leitura agora vai junto no backup, sem falsos avisos ao restaurar.",
        ],
      },
    ],
  },
  {
    version: "5.4.0",
    sections: [
      {
        title: "Balão bíblico nos esboços e considerações", audience: ["super"],
        items: [
          "Mini regulador de fonte [Aa] para aumentar ou diminuir o texto rapidamente.",
          "Menu [⋯] organizado com copiar, inserir no esboço e destaques.",
          "Títulos longos usam o nome do livro abreviado para não cortar a referência.",
        ],
      },
      {
        title: "Citações encadeadas", audience: ["super"],
        items: [
          "Citações com ponto e vírgula (ex.: ; 5:12) reconhecem o mesmo livro bíblico automaticamente nos esboços e notas.",
        ],
      },
      {
        title: "Leitura da Bíblia e Estudo pessoal", audience: ["super", "wife"],
        items: [
          "Barra flutuante sobre os versículos com as bolinhas de destaque, ⭐ (Ponto alto) e 📝 (Anotar).",
          "Toque na mesma cor já destacada para remover o destaque.",
          "Ao salvar uma anotação ou ponto alto, você volta direto ao capítulo e versículo onde estava lendo.",
        ],
      },
    ],
  },
  {
    version: "5.3.0",
    sections: [
      {
        title: "Esboços na nuvem, um por um", audience: ["super"],
        items: [
          "No celular, arraste o esboço para a esquerda (verde) para enviar e para a direita (azul) para receber.",
          "Os três pontinhos de cada esboço e de cada pasta trazem \"Enviar para a nuvem\" e \"Receber da nuvem\".",
          "Receber agora traz esboços e subpastas novos criados no outro aparelho, sem duplicar.",
        ],
      },
      {
        title: "Aviso de pendências no menu", audience: ["super", "elder"],
        items: [
          "O balão amarelo (pendências, sem internet) saiu do topo e fica no menu lateral, ao lado do modo escuro.",
          "Um pontinho no botão do menu avisa quando há algo para enviar.",
        ],
      },
      {
        title: "Lembretes e painel offline", audience: ["super"],
        items: [
          "Cada bloco dos Lembretes pode ser recolhido ou expandido.",
          "\"Pronto para usar sem internet\" agora confere também o Painel da visita (reuniões e pastoreios).",
        ],
      },
    ],
  },
  {
    version: "5.2.0",
    sections: [
      {
        title: "Exportar o itinerário", audience: ["super"],
        items: [
          "Botão \"Exportar\" no Itinerário: PDF em Lista ou Calendário (6 meses numa folha), Word e Excel.",
          "Escolha 1º Semestre (set–fev), 2º Semestre (mar–ago) ou um período personalizado.",
          "Semanas sem visita aparecem com a observação (ex.: \"Semana de pioneiro - Assembleia\") e visitas SCS ganham a marca \"SCS\".",
          "Semanas sem visita agora podem ser editadas no lápis.",
          "\"+ Nova visita\" reúne Criar nova e Importar de arquivo.",
        ],
      },
      {
        title: "Congregações: importar e exportar", audience: ["super"],
        items: [
          "\"+ Nova\" → Importar de arquivo (CSV do JW.org, Word ou Excel), com revisão antes de criar.",
          "Códigos de acesso simples gerados na hora e número da congregação opcional.",
          "Nomes parecidos são reconhecidos: substitua só o nome, o código continua.",
          "Exportar gera um Word com todas as congregações e códigos.",
        ],
      },
      {
        title: "Contato do substituto (Visita SCS)", audience: ["super", "elder"],
        items: [
          "Telefone em qualquer formato, inclusive de outros países, e e-mail do JW Hub opcional.",
          "Os anciãos veem no painel com quem falar sobre a programação da visita, com toque para ligar ou enviar e-mail.",
        ],
      },
      {
        title: "Leitor da Bíblia renovado", audience: ["all"],
        items: [
          "Botão Aa🔊: tamanho e tipo de letra, cor de fundo, brilho, espaço entre linhas e ouvir o capítulo em áudio.",
          "\"✎ Ponto alto\" e \"Lido\" no topo; nomes longos de livros aparecem abreviados.",
          "\"Lido\" começa como círculo vazio e fica verde com ✓ ao marcar, para não confundir.",
          "Na leitura por dia, cada livro mostra em que dia da semana será lido.",
        ],
      },
      {
        title: "Espaço da esposa", audience: ["super", "wife"],
        items: [
          "O superintendente pode escrever o nome da esposa no Perfil, e ela é recebida pelo nome.",
        ],
      },
    ],
  },
  {
    version: "5.1.0",
    sections: [
      {
        title: "Textos bíblicos com um toque", audience: ["all"],
        items: [
          "Referências em azul abrem a Bíblia numa janela, sem sair da tela.",
          "Vale em Pontos altos, Notas Privadas, notas do JW Library, Para comentar e Modo comentário.",
        ],
      },
      {
        title: "Agenda do painel mais completa", audience: ["super", "elder"],
        items: [
          "Temas dos dois discursos do fim de semana, presidente, orações e território.",
          "Botão \"Mais detalhes\" para expandir e recolher as informações.",
          "Termos como \"sick\" ou \"grupo_de_campo\" agora aparecem em português.",
        ],
      },
      {
        title: "Cartas de Grandes Eventos", audience: ["super"],
        items: [
          "Cores da carta configuráveis: título, caixa da designação e informações.",
          "Grupos do modelo com expandir e recolher.",
          "No Word, uma linha separa cada convite.",
        ],
      },
      {
        title: "Leitura da Bíblia e lembretes", audience: ["all"],
        items: [
          "Lembrete com horário para a Leitura pessoal e a Leitura em família.",
          "Aviso vermelho quando a leitura do dia ainda não foi feita.",
          "Antecedência livre: minutos, horas, dias ou semanas.",
          "Leitura da Reunião: agora dá para digitar o capítulo.",
        ],
      },
      {
        title: "Ajuda e novidades por perfil", audience: ["all"],
        items: [
          "Botão de Ajuda no topo da tela.",
          "Ajuda própria para o Corpo de Anciãos.",
          "Cada novidade mostra a quem se aplica: SC, Anciãos, Esposa ou Todos.",
        ],
      },
      {
        title: "Tela e rolagem", audience: ["all"],
        items: [
          "Todas as telas e o menu lateral rolam além da última linha; nada fica sob a barra do Android.",
        ],
      },
    ],
  },
  {
    version: "5.0.9",
    subtitle: "Edição especial — reúne as novidades das versões 5.0.5 a 5.0.9.",
    sections: [
      {
        title: "Painel com mais espaço", audience: ["super", "elder"],
        items: [
          "O cabeçalho some ao rolar o painel para baixo e volta ao rolar para cima, como no iOS e na One UI.",
          "Perto do topo, ao digitar ou ao trocar de tela, ele fica sempre visível.",
        ],
      },
      {
        title: "Grandes Eventos do Circuito", audience: ["super"],
        items: [
          "Crie o evento, as partes e os oradores na pílula Circuito.",
          "Escolha um link com PIN para todos ou um link pessoal para cada orador.",
          "Importe o programa do .etim ou do Circuito Manager (.json e .csv), também em celulares que mostram o arquivo como \".bin\".",
        ],
      },
      {
        title: "Importações", audience: ["super"],
        items: [
          "Itinerário importado de arquivos .ics e .csv, com revisão antes de salvar.",
          "Notas e destaques do backup do JW Library em uma lista separada.",
          "Backups, modelos, DOCX e JSON também aceitos quando o celular os marca como \".bin\".",
        ],
      },
      {
        title: "Estudo e Anotações", audience: ["super"],
        items: [
          "Leitura da Bíblia, Pesquisas e Anotações reunidas em uma tela.",
          "Na leitura, \"Ponto alto\" e \"Concluído\" ficam no topo, ao lado do capítulo.",
          "O destaque não abre mais por acidente ao rolar o texto.",
        ],
      },
      {
        title: "Tela e uso diário", audience: ["all"],
        items: [
          "Painel com margens menores e cabeçalho que se esconde ao rolar para baixo.",
          "Botões sempre longe da barra do celular.",
          "Tela cheia na leitura, no esboço e no editor: puxe do topo para ver a barra do celular. Desligue em Perfil, em \"Sobre este app\".",
        ],
      },
      {
        title: "Salvar e exportar", audience: ["super", "wife"],
        items: [
          "Ao salvar um esboço sem internet, aparece \"Salvo no aparelho\", e não mais \"Erro\".",
          "Arquivos grandes são exportados sem falhar.",
          "Avisos claros quando falta espaço no aparelho.",
        ],
      },
      {
        title: "Termos de Uso", audience: ["all"],
        items: [
          "Texto novo e mais claro, com aceite também para quem entra por código de convite.",
        ],
      },
    ],
  },
  {
    version: "5.0.4",
    sections: OLD_SECTIONS,
  },
];

/** Novidades da versão atual (mantido para o aviso de atualização e o endpoint). */
export const RELEASE_NOTES: ReleaseSection[] = RELEASE_HISTORY[0].sections;

export const AUDIENCE_LABEL: Record<ReleaseAudience, string> = {
  super: "SC",
  elder: "Anciãos",
  wife: "Esposa",
  all: "Todos",
};

export function sectionAudience(s: ReleaseSection): ReleaseAudience[] {
  return s.audience && s.audience.length ? s.audience : ["all"];
}

/** O aviso automático só abre para o público das novidades atuais. */
export function hasReleaseForAudience(sections: ReleaseSection[], viewer: ReleaseAudience | null): boolean {
  if (!viewer) return false;
  return sections.some((section) => {
    const audience = sectionAudience(section);
    return audience.includes("all") || audience.includes(viewer);
  });
}

/** Separa as seções do perfil atual (primeiro) das de outros perfis. */
export function splitByAudience(
  sections: ReleaseSection[],
  viewer: ReleaseAudience | null,
): { mine: ReleaseSection[]; others: ReleaseSection[] } {
  if (!viewer || viewer === "all") return { mine: sections, others: [] };
  const mine: ReleaseSection[] = [];
  const others: ReleaseSection[] = [];
  for (const s of sections) {
    const a = sectionAudience(s);
    (a.includes("all") || a.includes(viewer) ? mine : others).push(s);
  }
  return { mine, others };
}

/** Resolve o público sem atribuir novidades de SC a quem entrou por convite. */
export function releaseViewer(role: string | null, guestCode: string | null): ReleaseAudience | null {
  if (role === "superintendent") return "super";
  if (role === "elder") return "elder";
  if (guestCode) return guestCode.trim().endsWith("*") ? "wife" : "elder";
  return null;
}

/** Só o público afetado vê as novidades, inclusive no histórico e no aviso da loja. */
export function releaseSectionsFor(sections: ReleaseSection[], viewer: ReleaseAudience | null): ReleaseSection[] {
  if (!viewer) return [];
  return splitByAudience(sections, viewer).mine;
}
