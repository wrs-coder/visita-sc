// Conteúdo da tela de Ajuda. Cada passo cita rótulos reais do app pela chave
// de tradução (labelKey), então o texto acompanha o nome do botão na tela.
// O teste help-content.test.ts garante que rotas e chaves existem.

import { isNativeApp } from "@/lib/whatsapp-open";

export type HelpStep = {
  /** Texto antes do rótulo. */
  before: string;
  /** Chave de tradução do rótulo real exibido no app (entre aspas). */
  labelKey?: string;
  /** Texto depois do rótulo. */
  after?: string;
  /** Passo só do site (computador): não aparece no aplicativo Android. */
  webOnly?: true;
};

export type HelpTopic = {
  id: string;
  title: string;
  icon: "lock" | "calendar" | "week" | "book" | "event" | "report" | "faq" | "profile" | "dashboard" | "templates" | "outline";
  /** Tela real aberta pelo botão "Abrir esta tela". */
  route: string;
  /** Miniatura desenhada com as peças reais do app. */
  preview?: "circuit-pills" | "pin-card" | "visit-pills" | "reading-pills" | "event-pills" | "backup-card" | "profile-pills" | "dashboard-pills" | "templates-pills" | "outline-pills" | "notes-tabs";
  steps: HelpStep[];
  /** Palavras extras para a busca. */
  keywords?: string[];
};

const RAW_TOPICS: HelpTopic[] = [
  {
    id: "private-notes",
    title: "Notas Privadas",
    icon: "lock",
    route: "/notas",
    preview: "notes-tabs",
    keywords: ["notas", "privadas", "confidencial", "pastoreio", "s-303", "oradores", "recomendados", "peticoes"],
    steps: [
      { before: "No menu lateral, toque em ", labelKey: "sidebar.privateNotes", after: "." },
      { before: "Elas ficam na congregação ativa (a do Início) e são ", labelKey: "notes.subtitle", after: "." },
      { before: "As notas ficam em 6 categorias: ", labelKey: "notes.categories.free.label", after: ", “Pastoreio”, “S-303”, “Oradores”, “Recomendados” e “Petições”." },
      { before: "Para trocar de categoria, toque no nome da categoria acima da lista. Abre o painel ", labelKey: "notes.panel.title", after: " com quantas notas há em cada uma; toque numa e o painel se fecha." },
      { before: "Toque em ", labelKey: "notes.newButton", after: " e escolha direto o tipo: “Nova nota livre”, “Nova visita de pastoreio”, “Novo registro S-303”, “Novo orador”, “Novo recomendado” ou “Nova petição”." },
      { before: "Em “Pastoreio”, preencha ", labelKey: "notes.pastoral.dateLabel", after: ", “Acompanhante”, “Nome dos envolvidos” e “Informações adicionais”." },
      { before: "Em “S-303”, registre ", labelKey: "notes.structured.s303.positivos", after: ", “Pontos para encorajar (Atos 11:23)” e “Pontos preocupantes (Tito 1:5)”." },
      { before: "Use ", labelKey: "notes.filters.search", after: " e as datas “De” e “Até” para filtrar." },
      { before: "Para exportar, marque as notas (ou, em ⋯ no topo, “Selecionar desta categoria”) e toque em ", labelKey: "notes.export.pdf", after: " ou “WhatsApp”, também em ⋯. O PDF sai como “Notas Privadas — Confidencial”." },
      { before: "Sem internet, a nota é criada no aparelho e enviada depois. Ao encerrar uma visita, as Notas Privadas são preservadas." },
    ],
  },

  {
    id: "meeting-timer",
    title: "Controle de tempo da reunião",
    icon: "event",
    route: "/dashboard",
    keywords: ["reuniao", "apostila", "cronometro", "tempo", "meio de semana", "conselho", "boia"],
    steps: [
      { before: "No topo do app, toque no botão ⏱ para abrir o Controle de tempo da reunião." },
      { before: "Toque em “Importar” e escolha a apostila (.zip ou .rtf) baixada no celular." },
      { before: "Na semana da visita, os oradores, o conselho, o presidente e a oração final aparecem sozinhos." },
      { before: "As reuniões aparecem em todos os aparelhos da sua conta. Sem internet, a reunião fica “Guardada neste aparelho” e sobe sozinha depois. O tempo marcado fica só no aparelho que está cronometrando." },
      { before: "Cada reunião é apagada sozinha na terça-feira seguinte à semana dela, junto com a visita." },
      { before: "Em “Oradores”, a lista “Partes e oradores” mostra o que já está preenchido (presidente, oração e superintendente vêm do Programa da visita) e os nomes colados entram só nas partes sem orador." },
      { before: "Ao minimizar, fica uma boia com o tempo e os botões iniciar, pausar, anterior e próxima. Ela continua em qualquer tela do app, pode ser arrastada para qualquer lugar, “A−” e “A+” mudam o tamanho e o ✕ esconde." },
      { before: "Fora do Visita SC aparece uma boia só, com os mesmos botões, esteja a reunião minimizada ou em tela cheia. Para isso, permita “Sobrepor a outros apps”." },
      { before: "O relatório de tempo sai com o nome da semana (ex.: “Relatório de Tempo - Semana de 14 a 20 de dezembro”) e, na semana da visita, com a congregação. A lista ", labelKey: "meeting.byParticipants", after: " mostra o desvio de cada participante." },
    ],
  },
  {
    id: "board-program",
    title: "Quadro de anúncios",
    icon: "report",
    route: "/dashboard",
    keywords: ["quadro", "anuncios", "pdf", "programa", "campo", "reunioes especiais"],
    steps: [
      { before: "No Início, no cartão da visita, toque em ⋮ e depois em “Quadro de anúncios”." },
      { before: "Escolha o modelo Completo (com designados) ou Simplificado (temas e cânticos)." },
      { before: "Ligue ou desligue as frases do topo e do rodapé e o Serviço de campo detalhado." },
      { before: "O PDF sai sempre em uma folha, com os horários e locais da Agenda." },
    ],
  },
  {
    id: "elder-agenda-sc",
    title: "Pauta da reunião com os anciãos",
    icon: "templates",
    route: "/pauta-ancioes",
    keywords: ["pauta", "anciaos", "reuniao", "modelo", "prazo", "s-303", "fontes de materia"],
    steps: [
      { before: "Abra pelo Início, aba “Anciãos”, ou pela pílula “Pauta” do Programa da visita." },
      { before: "No topo da pauta há três modos: “Montar” cria tópicos e cartões, “Preparar” é onde você escreve, cola links e anexa, e “Leitura” mostra a pauta pronta. Use “Atualizar pauta” para trazer o que os anciãos enviaram." },
      { before: "Os cartões importados do Analisador mostram o nome de cada seção em Montar. Em Importar do Analisador, o campo ", labelKey: "agendaAnalysis.importTitle", after: " permite escolher o nome antes de importar; ao reimportar a mesma seção, o nome salvo vem preenchido. Isso não muda os dados nem cria outra seção por causa do nome." },
      { before: "Em Preparar e Montar, toque no lápis do cartão para ", labelKey: "agendaAnalysis.editTitle", after: ". Salvar altera só o nome e mantém páginas, números e S-21. Sem conexão, fica guardado no aparelho. O título também aparece no PDF; os anciãos recebem a alteração depois de Enviar pauta para os anciãos." },
      { before: "Nos cartões vindos do Analisador, todo card com nomes abre a lista, e cada nome, tanto nos cards quanto nas listas abaixo deles, abre o cartão S-21 da pessoa, só para leitura. Use “Voltar” para retornar. Vale para até 300 pessoas da congregação; para análises já importadas, use “Enviar para a Pauta” no Analisador e importe de novo." },
      { before: "Em cada cartão, toque no selo para escolher quem edita (Todos ou C.Serviço) ou deixe oculto, só para você." },
      { before: "Defina o “Prazo para os anciãos preencherem” no cartão das orações." },
      { before: "Em “Fontes de matéria”, cada publicação ou vídeo tem seu nome e seu link." },
      { before: "Em “Assunto local”, cada assunto lançado pelos anciãos tem o próprio cartão numerado (4.1, 4.2…) com o campo ", labelKey: "agendaLocal.item", after: ". O campo “Anotações gerais” continua acima. Tudo aparece na Tela cheia e no PDF." },
      { before: "Para um assunto local ter cartões só dele, entre em “Montar” e, em ", labelKey: "agendaLocal.perItem", after: ", toque em “Informações dos anciãos” ou “Resposta do SC” no assunto desejado. Tocar de novo retira o cartão. Se o assunto for apagado, os cartões dele voltam a ser cartões do tópico." },
      { before: "Em “Fontes de matéria”, no modo Preparar, toque no nome “Anotações” para trocar por outro título. Em “Informações do SC”, o “Tema / Assunto” aceita negrito, cores e listas." },
      { before: "A linha com os números dos tópicos mostra onde você está. Toque em ", labelKey: "agendaNav.open", after: " para ver a lista completa, ir direto a um tópico e marcar o que já foi tratado (a marca fica só neste aparelho)." },
      { before: "Ao lado de “Tela cheia”, o botão de setas faz ", labelKey: "agendaNav.collapseAll", after: " (ou abre tudo de novo). Na Leitura, cartão sem nada escrito some; os campos só seus viram uma linha com lápis. Respostas dos anciãos que chegaram desde a última vez aparecem como novas." },
      { before: "Na “Tela cheia”, toque em ", labelKey: "agendaNav.oneTopic", after: " para ver um tópico por tela, com barra de progresso; deslize para os lados ou use Anterior e Próximo." },
      { before: "Em “Modelos”, salve sua pauta para as próximas visitas; ela sincroniza com seus aparelhos." },
      { before: "Use “Tela cheia” na reunião e exporte o PDF em um dos três estilos." },
      { before: "A Pauta tem um só relógio, guiado pelos tópicos. Na Leitura, toque no botão ", labelKey: "agendaClock.toggle", after: " (ao lado de “Tela cheia”) para mostrá-lo; na Tela cheia ele aparece sempre." },
      { before: "Na faixa ", labelKey: "agendaClock.meeting", after: " ficam o tempo total, a hora de início, o fim previsto e o atraso ou adiantamento. O total começa a contar no primeiro play e segue o horário real." },
      { before: "Abaixo ficam o título do tópico, os comandos (anterior, play, tempo, zerar e próximo) e o próximo tópico. Toque no tempo para alternar entre regressiva e cronômetro; ele fica âmbar no último minuto e vermelho ao passar." },
      { before: "Abra “Tempos dos tópicos” e desmarque o que não deve entrar no tempo total, como uma oração. ", labelKey: "agendaClock.resetMeeting", after: " apaga os tempos e a hora de início." },
      { before: "Na engrenagem do relógio (", labelKey: "agendaClock.settings", after: "), escolha Fixo ou Flutuante, as cores, o tamanho, o som ao fim do tópico e se a tela fica acesa. No modo Flutuante, arraste o cartão para onde preferir; a seta abre o relógio completo." },
      { before: "Ao lado do tempo total, ", labelKey: "agendaClock.pauseMeeting", after: " congela o total e o tópico atual, e a pausa não conta como atraso. Ao retomar, o fim previsto antigo aparece riscado e o novo ao lado." },
      { before: "", labelKey: "agendaClock.endMeeting", after: " para a contagem e deixa o resumo na tela até zerar. Os dois botões pedem confirmação." },
      { before: "Em Montar, “Esboço da reunião” cria um tópico com o tema e as observações da aba Reunião › Anciãos e Servos. Ele fica fora do relógio, mas soma nos horários e no PDF da pauta." },
      { before: "Com ", labelKey: "agendaClock.send", after: " ligado, os anciãos com a Pauta aberta e internet acompanham o seu relógio, sem poder comandar. Sem sinal, cada aparelho continua contando sozinho." },
      { before: "Com ", labelKey: "agendaClock.autoNext", after: " ligado, marcar o tópico atual como tratado no Roteiro passa o relógio para o próximo." },
      { before: "Na Tela cheia, se o relógio ficar parado por 1 minuto aparece ", labelKey: "agendaClock.forgotTitle", after: " com as opções de iniciar agora ou descontar o tempo já passado." },
      { before: "Na Tela cheia, a parte dos tópicos recolhe sozinha ao dar play e reabre nos últimos 30 segundos. Ao abrir com ", labelKey: "agendaClock.expandTopic", after: ", ela recolhe de novo após 10 segundos; o tempo geral fica sempre visível." },
      { before: "Toque no “?” ao lado de “Tela cheia” para ", labelKey: "agendaGuide.redo", after: ": três passos sobre anexar, importar do Analisador e enviar aos anciãos." },
      { before: "Em Leitura e Tela cheia, toque em ", labelKey: "agendaPresentation.attachments", after: " para expandir ou recolher a lista. O número indica quantos anexos existem naquele cartão. Toque no nome para abrir; fechar ou minimizar mantém a pauta no ponto onde estava." },
      { before: "Em “Informações adicionais dos anciãos”, cada item do checklist é respondido com Sim, Não ou Em parte." },
      { before: "Ao finalizar a visita, a pauta e os anexos enviados são apagados junto com os outros dados da visita." },
    ],
  },

  {
    id: "security",
    title: "Entrada e segurança",
    icon: "lock",
    route: "/perfil",
    preview: "pin-card",
    keywords: ["pin", "digital", "biometria", "offline", "sem internet", "senha"],
    steps: [
      { before: "Abra o menu lateral e toque em ", labelKey: "sidebar.myProfile", after: "." },
      { before: "Toque na aba ", labelKey: "profile.tabFeatures", after: "." },
      { before: "No cartão ", labelKey: "offlinePin.manageTitle", after: ", toque em “Criar PIN” (é preciso estar com internet nessa primeira vez)." },
      { before: "Digite e repita o PIN de 6 dígitos. Sua senha não fica guardada no aparelho." },
      { before: "Para entrar mais rápido, ative ", labelKey: "offlinePin.useBiometric", after: ". O PIN continua valendo." },
      { before: "Sem internet, a tela de entrada mostra ", labelKey: "offlinePin.title", after: ": use o PIN ou a digital." },
      { before: "O acesso sem internet vale por 30 dias. Cada entrada com internet renova o prazo." },
    ],
  },
  {
    id: "dashboard",
    title: "Painel inicial",
    icon: "dashboard",
    route: "/dashboard",
    preview: "dashboard-pills",
    keywords: ["painel", "inicio", "agenda", "hoje", "pastoreio", "recados", "cartoes"],
    steps: [
      { before: "Na primeira abertura, três passos curtos mostram as telas deslizáveis, a faixa de dias e o botão de sincronizar. Para ver de novo, abra a Ajuda e use ", labelKey: "screenGuide.redoTitle", after: ". O mesmo vale para Esboços e Estudo e Anotações." },
      { before: "O Painel abre ao entrar no aplicativo. No menu lateral ele se chama ", labelKey: "sidebar.home", after: "." },
      { before: "Ele tem 4 telas: ", labelKey: "dashboard.pager.tabAgenda", after: ", “Esboços”, “Visita” e “Pastoreio”. Deslize para o lado ou toque no nome da tela." },
      { before: "Em ", labelKey: "dashboard.pager.tabAgenda", after: ", as pílulas dos dias mostram os compromissos de cada dia. “Voltar para hoje” volta ao dia atual." },
      { before: "Em ", labelKey: "dashboard.pager.tabOutlines", after: ", ficam as notas de “Considerações da Semana” e “Esboços da Semana”, prontas para abrir." },
      { before: "Em ", labelKey: "dashboard.pager.tabVisit", after: ", aparecem as reuniões, refeições e transporte da semana da visita ativa." },
      { before: "Em ", labelKey: "dashboard.pager.tabPastoral", after: ", ficam os pastoreios e encorajamento agendados, as recomendações, assuntos locais e o checklist da congregação." },
      { before: "O ícone de ", labelKey: "dashboard.couple.title", after: " no topo mostra as mensagens da sua esposa." },
      { before: "Visita com a semana já passada mostra “Finalizar agora”. Ao confirmar o fim, ela sai do Painel na hora, mesmo sem internet." },
      { before: "Os cartões podem ser recolhidos e expandidos. Se algo ficou guardado sem internet, toque em ↻ no topo para enviar." },
    ],
  },
  {
    id: "circuit",
    title: "Circuito e visitas",
    icon: "calendar",
    route: "/configuracoes",
    preview: "circuit-pills",
    keywords: ["itinerario", "visita", "congregacao", "calendario", "importar", "ics", "csv"],
    steps: [
      { before: "No topo da área do circuito ficam as pílulas ", labelKey: "sidebar.itinerary", after: " e “Circuito”." },
      { before: "Em ", labelKey: "sidebar.itinerary", after: ", toque em “Nova visita” para cadastrar a semana de uma congregação." },
      { before: "Para trazer o itinerário de outro aplicativo, toque em “+ Nova visita” → “Importar de arquivo” e escolha um arquivo .ics ou .csv. Você revisa tudo antes de salvar." },
      { before: "Na pílula “Circuito” ficam as congregações, os anciãos do circuito e os Grandes Eventos." },
      { before: "Em Congregações, o botão “+ Nova” oferece “Criar nova” ou “Importar de arquivo” (lista do JW.org .csv, Word .docx ou Excel .xlsx). Você confere a lista, desmarca o que não é congregação e pode trocar o código de 5 números antes de criar. Nomes muito parecidos com uma congregação sua (ex.: “Jd. Alvorada” e “Jardim Alvorada”) aparecem como “Parecida com uma sua”: escolha Substituir nome, Manter como está ou Criar como nova. Substituir troca só o nome — o código de acesso não muda." },
      { before: "No Itinerário, o botão “Exportar” exporta as visitas e as semanas sem visita, na ordem, em PDF (lista ou calendário com os 6 meses numa folha), Word ou Excel, escolhendo 1º Semestre (set–fev), 2º Semestre (mar–ago), ano de serviço, tudo ou um período personalizado, para enviar aos anciãos. As observações das semanas sem visita aparecem junto (ex.: “Semana de pioneiro - Assembleia”). Quando a mesma semana tem visita e eventos, todos aparecem empilhados no calendário. Visitas do tipo “Visita SCS” saem com a marca “· SCS” ao lado da congregação. Para corrigir uma semana sem visita, toque no lápis do cartão. Em “Visita SCS”, o telefone do substituto aceita qualquer formato (também de outros países) e há um campo opcional para o e-mail do JW Hub; os anciãos veem esses contatos no painel com o pedido de falar com ele sobre a programação. Códigos de acesso e telefones não entram no arquivo." },
      { before: "O número da congregação, entre parênteses, pode ser mantido no nome ou retirado com a chave “Manter número da congregação”." },
      { before: "Toque em “Exportar” para gerar um Word com todas as congregações e seus códigos de acesso." },
      { before: "Abra uma congregação para ver ", labelKey: "guestAccess.sc.title", after: ": cada ancião que entrou com o código aparece com nome, último nome, usuário do JW Hub, aparelhos e último uso. Só você vê essa lista." },
      { before: "Um ancião novo só entra depois da sua aprovação: o pedido aparece em “Aguardando aprovação”. Confira o nome e o usuário do JW Hub e toque em ", labelKey: "guestAccess.sc.approve", after: " ou “Recusar”. O Início mostra um aviso quando há pedido, e a tela só verifica isso ao ser aberta." },
      { before: "Para não depender da sua internet, monte a ", labelKey: "guestAccess.list.title", after: " da congregação: toque em “Importar arquivo” e escolha o arquivo .csv de contatos baixado do JW Hub ou o arquivo .json da extensão Visita SC, ou use “À mão”. O arquivo é lido só no aparelho e o app guarda apenas nome completo e usuário. Quem está na lista e informa um dos nomes dele entra aprovado na hora." },
      { before: "Para instalar a extensão no computador, toque em ", labelKey: "guestAccess.list.extensionGuide.button", after: " no topo de Congregações (ou na Lista de anciãos). O guia baixa o ZIP e mostra como descompactar, copiar chrome://extensions ou edge://extensions, ativar o Modo do desenvolvedor e usar “Carregar sem compactação”. A instalação não é feita no celular.", webOnly: true },
      { before: "O arquivo da extensão vem com o número da versão no nome (por exemplo, VisitaSC_JwHub-v1.3.0.zip). Para trocar uma versão antiga, abra no mesmo guia ", labelKey: "guestAccess.list.extensionGuide.updateTitle", after: " e siga os passos: baixar em pasta nova, remover a antiga, carregar a nova e conferir o número no cartão da extensão.", webOnly: true },
      { before: "No computador, a extensão Visita SC lê a lista que já está aberta e filtrada no JW Hub. Use “Carregar mais” no próprio JW Hub até completar e abra a extensão: ela confere sozinha. Confirme em “Esta lista é de” (Anciãos, Servos ministeriais, Pioneiros regulares ou Petição A-2) e toque em “Arquivo para o Visita SC” (só anciãos) ou “Arquivo para o Analisador”. Ela não pede senha nem envia a lista para a nuvem.", webOnly: true },
      { before: "Se uma congregação do arquivo ainda não existe, escolha “Criar esta congregação”, “Escolher cadastrada” ou “Ignorar”. Nada é criado sem a sua escolha; se a nuvem falhar, a conferência permanece aberta para tentar de novo sem repetir as congregações já criadas." },
      { before: "Se preferir aprovar todos, ligue ", labelKey: "guestAccess.list.strict", after: " naquela congregação. Quando um pedido não confere com a lista, aparece “Parece ser…”: toque em “Vincular” e escolha qual usuário vale, para a pessoa não ficar duplicada." },
      { before: "Não reconheceu alguém? Toque em ", labelKey: "guestAccess.sc.disconnect", after: ": o ancião sai de todos os aparelhos, a programação guardada é apagada e o usuário dele fica bloqueado. Ele vê o aviso e pode exportar as próprias anotações e esboços em Word." },
      { before: "Para deixar o ancião voltar, toque em ", labelKey: "guestAccess.sc.unblock", after: " na lista de bloqueados, ou digite o usuário dele em “Liberar um usuário”. “Remover” tira só um aparelho de quem tem mais de um. O aplicativo não confere o usuário no JW Hub: para impedir de vez quem tem o código, troque o código no lápis da congregação e avise só os anciãos." },
      { before: "A senha extra dos assuntos dos anciãos não existe mais: a identificação e a lista de aparelhos fazem esse controle." },
      { before: "O ícone de calendário, ao lado do nome do circuito, abre o mês inteiro." },
    ],
  },
  {
    id: "visit-templates",
    title: "Modelos de visita",
    icon: "templates",
    route: "/modelos",
    preview: "templates-pills",
    keywords: ["modelo", "programacao", "estudos", "refeicoes", "transporte", "pacote", "checklist", "duplicar", "exportar"],
    steps: [
      { before: "No menu lateral, abra ", labelKey: "sidebar.visitTemplates", after: ": é a sua programação pessoal, usada para preencher cada visita." },
      { before: "Escolha um modelo numerado no topo ou toque em ", labelKey: "templates.newTemplate", after: ". Você pode renomear, duplicar e exportar." },
      { before: "Ao salvar um modelo usado por visitas agendadas, o app pergunta se deve aplicá-lo nelas. Com “Sim”, mostra o que muda, o que fica e o que será descartado; antes de aplicar você pode tocar em ", labelKey: "visitUpdate.export.button", after: ". Se responder “Não”, a visita mostra o aviso “Modelo alterado — Atualizar” para aplicar depois." },
      { before: "Preencha as partes ", labelKey: "templates.program.studiesTitle", after: ", “Refeições” e “Transporte”, dia por dia." },
      { before: "Toque em ", labelKey: "templates.program.saveTemplate", after: " para guardar." },
      { before: "Em ", labelKey: "sidebar.baseTemplates", after: " ficam os outros modelos: checklist, reuniões de campo e reunião e discurso." },
      { before: "Os pacotes de visita juntam vários modelos para preencher uma visita nova de uma vez." },
      { before: "Ao cadastrar uma visita, escolha os modelos. Se uma visita ficar sem modelos, o aplicativo avisa uma vez por dia." },
      { before: "Em cada modelo (programação, reunião e discurso, programa dos anciãos e checklist), abra ", labelKey: "visitFeatures.requestedTitle", after: " e marque só os campos que você quer pedir aos anciãos. Sem mexer, todos aparecem. Os campos com cadeado são sempre pedidos." },
      { before: "O que você desmarcar some para os anciãos, mas nada é apagado: você continua vendo, com o aviso ", labelKey: "visitFeatures.hiddenFromElders", after: ". A escolha vale também para as visitas que já usam o modelo." },
    ],
  },
  {
    id: "visit-week",
    title: "Semana da visita",
    icon: "week",
    route: "/programa-visita",
    preview: "visit-pills",
    keywords: ["anciaos", "estudos", "revisitas", "reunioes", "refeicoes", "transporte", "checklist", "programa", "whatsapp", "confirmar", "confirmacao", "designacao"],
    steps: [
      { before: "No menu lateral, na seção ", labelKey: "sidebar.sectionVisita", after: ", abra o programa da visita." },
      { before: "No topo ficam as pílulas “Anciãos”, “Companhia (Ministério)”, “Reuniões”, “Refeições” e “Transporte”. Toque em uma para trocar de parte." },
      { before: "O que você vê na Agenda do Início é o mesmo que aparece em ", labelKey: "sidebar.weekSummary", after: " e nos PDFs: local, acompanhante e quem ele acompanha, telefone e observações." },
      { before: "Em “Estudo e Anotações”, ao abrir uma anotação o topo tem só ícones: ← volta, 📖/✏️ troca entre ler e escrever, ⤢ abre a ", labelKey: "guestWs.fullscreen", after: ", 💾 salva e ⋯ traz exportar e apagar. Na tela cheia, A− e A+ ficam ao lado do título, em uma única linha. A pasta fica logo abaixo do título." },
      { before: "O título da anotação quebra em quantas linhas precisar. Com o cursor no título, a barra de ferramentas age nele (tamanho, negrito, cor). A seta ao lado do título serve para ", labelKey: "guestWs.titleCollapse", after: " em uma linha ou expandir de novo." },
      { before: "O app volta sempre para a última pílula que você abriu." },
      { before: "Ao lado de cada telefone de Refeições, Transporte e Companhia há o botão do WhatsApp. Toque nele para abrir ", labelKey: "waConfirm.ui.title", after: ": a mensagem já vem pronta, com a saudação da hora, os dados da designação e a assinatura do casal. Escolha “Irmão” ou “Irmã”, ajuste o texto se quiser e toque em “Abrir WhatsApp”." },
      { before: "Para avisar várias pessoas, toque em ", labelKey: "waConfirm.ui.many", after: " no topo da parte, marque quem recebe e toque em Enviar. O app abre a conversa de cada pessoa, uma por vez; você envia no WhatsApp, volta e toca em “Próximo”. O WhatsApp não permite envio automático." },
      { before: "No aplicativo instalado, se a conversa não abrir, toque em ", labelKey: "waConfirm.ui.tryOther", after: ": o app tenta abrir o WhatsApp por outro caminho. “Copiar” continua disponível para colar a mensagem." },
      { before: "O mesmo botão aparece no Início (cartões do dia e Agenda) e no Resumo da Semana. A marca “enviado” é só um lembrete neste aparelho." },
      { before: "Não usa algum recurso, como o Transporte? Em Meu Perfil, na aba ", labelKey: "profile.tabFeatures", after: ", abra “Recursos da semana da visita” e desligue o recurso inteiro ou só uma parte dele. Ele some para você e para os anciãos, e nada é apagado." },
      { before: "Para uma exceção em uma só visita, toque em ", labelKey: "visitFeatures.thisVisit", after: " acima das pílulas e ligue ou desligue o recurso só naquela visita." },
      { before: "Os quadros podem ser recolhidos e expandidos; o que você digitou não se perde." },
      { before: "Em Pastoreio, o superintendente pode ligar Editar e tocar no lápis ", labelKey: "elderProgram.editSlot", after: " para escolher outro dia da semana e horário, mesmo fora das opções do modelo. Toque em Salvar dados para confirmar ou Cancelar para manter o horário atual. Isso muda somente esse pastoreio nesta visita; modelos e compromissos já enviados ao Cronograma não mudam. Se o horário estiver ocupado, confirme o conflito ou escolha outro." },
      { before: "No menu lateral, ", labelKey: "sidebar.weekSummary", after: " mostra a semana inteira em uma tela." },
    ],
  },
  {
    id: "outlines",
    title: "Esboços",
    icon: "outline",
    route: "/consideracoes-campo",
    preview: "outline-pills",
    keywords: ["esboco", "discurso", "consideracao", "campo", "pasta", "topico", "tempo", "cronometro", "word", "docx", "anexo", "foto", "video", "nuvem", "editar detalhes", "alca", "recentes", "limpar", "distracoes", "barra", "ferramentas", "localizar", "substituir", "palavras", "recuo", "marca-texto"],
    steps: [
      { before: "No menu lateral, abra ", labelKey: "sidebar.personalOutlines", after: "." },
      { before: "No topo, escolha o tipo: ", labelKey: "personalOutlines.typePicker.field", after: " ou “Esboço”." },
      { before: "Ao editar, a tela fica limpa, sem distrações: título, explicação e “Esboços recentes” somem. O Tema e os demais campos ficam em “Editar detalhes”, que abre numa janela." },
      { before: "No modo edição, o topo tem só ícones: ← volta para as pastas, 📖 abre o ", labelKey: "fieldConsiderations.outlineMode", after: ", ✏️ abre “Editar detalhes”, ⤢ deixa em tela cheia, ⋯ traz exportar, nuvem e excluir, e 💾 salva. Segure um ícone para ver o nome." },
      { before: "Abaixo do texto há uma alça: arraste para aumentar a área de escrita, sem limite e sem atrapalhar a rolagem. Dois toques voltam ao tamanho normal." },
      { before: "O balão com as fotos e vídeos do esboço aparece só com o esboço aberto: ao voltar para as pastas ele some e reaparece quando você abre o esboço de novo." },
      { before: "Em “Esboços recentes”, o botão ", labelKey: "personalOutlines.recentClear", after: " apaga o histórico de uma vez (os esboços continuam guardados)." },
      { before: "Organize tudo em pastas com ", labelKey: "personalOutlines.folders.new", after: ". As pastas “Considerações da Semana” e “Esboços da Semana” são fixas e aparecem no Painel." },
      { before: "Para mudar uma nota de lugar, use ", labelKey: "personalOutlines.folders.cut", after: " e depois “Colar aqui” na pasta de destino." },
      { before: "No editor, o botão “Tópico” cria uma parte do esboço que pode ser recolhida e expandida. Use ", labelKey: "personalOutlines.topics.collapseAll", after: " para ver só os títulos." },
      { before: "Cada tópico pode ter seus minutos. Durante o discurso, a pílula de tempo mostra o horário previsto e você marca os tópicos concluídos." },
      { before: "Em ", labelKey: "personalOutlines.topicTime.settings", after: " você muda tamanho, opacidade e posição da pílula." },
      { before: "O ", labelKey: "personalOutlines.timer.label", after: " conta o tempo do discurso, em contagem crescente ou regressiva." },
      { before: "“Modo foco” e ", labelKey: "personalOutlines.fullscreen.enter", after: " deixam só o texto na tela. Na tela cheia com cronômetro, a seta abre em duas etapas: primeiro zoom do texto, botão (i), desvio, pílula e tópicos; depois iniciar, zerar e tamanho do relógio. O toque seguinte recolhe tudo. Dois pontinhos indicam os níveis sem cobrir o texto. O (i) fica logo após aumentar a letra e o único fechar fica no alto. Tocar em Término inicia o cronômetro; enquanto conta, pede confirmação antes de pausar. Nos discursos, o tema fica no (i), sem repetição no topo." },
      { before: "Ao escrever, a citação bíblica vira link no próprio texto. Ao terminar com espaço ou ponto, o versículo abre num balão no topo da tela; você continua digitando e pode abrir vários. Cada balão só fecha no ✕. Em ⋯ → Ferramentas dá para desligar “Abrir versículo ao digitar”." },
      { before: "Textos bíblicos escritos no esboço viram atalhos que abrem a sua Bíblia importada. Em “Provérbios 22:11; 23:1”, o 23:1 também abre Provérbios." },
      { before: "No balão do texto bíblico: arraste pelo topo para mover; “Aa” mostra uma régua (para cima aumenta a letra, para baixo diminui); os três pontinhos trazem Copiar, Inserir no esboço, Destacar seleção, Aparência, Limpar destaques e “Mais opções” (capítulo inteiro e navegação). Dois toques no título fecham o balão." },
      { before: "Para destacar, selecione uma palavra ou trecho: aparecem bolinhas coloridas logo abaixo. Toque num trecho já destacado para trocar a cor ou apagar. Ao rolar o texto, as bolinhas somem." },
      { before: "Em “Anexos do esboço”, junte fotos e vídeos. Eles ficam só neste aparelho. Ao escolher um arquivo, o campo Tema/Título vem preenchido com seu nome, sem extensão; você pode mudar antes de adicionar. Um título já digitado é preservado. O pequeno × no canto da miniatura remove o anexo." },
      { before: "Na Tela cheia do esboço, inclusive pelo Início, os anexos aparecem em miniaturas abaixo do topo: toque uma vez para abrir. Ao fechar a foto ou vídeo, você volta ao mesmo ponto do esboço. Os balões ficam apenas nos modos edição e esboço." },
      { before: "Na Tela cheia, toque em “Mídias” para recolher ou mostrar as miniaturas e deixar o texto ocupar a tela toda. O aparelho lembra a sua escolha." },
      { before: "A barra do editor fica embaixo, como no Samsung Notes: com o teclado aberto, ela sobe colada nele. Cada botão abre a sua faixa baixa: “Aa” (", labelKey: "personalOutlines.editor.toolbar.styleTray", after: "), “12▾” (tamanho), “T” com cor embaixo (cor da fonte), “T” no quadrado (cor do fundo), alinhamento, listas e fonte. Tocar de novo no botão, ou no ✕, fecha a faixa." },
      { before: "“⋯” abre ", labelKey: "personalOutlines.editor.toolbar.more", after: " em páginas de duas linhas: arraste para o lado para ver Texto, Estilo e cor, Parágrafo, Inserir e Ferramentas. Em Ferramentas, “Personalizar barra” escolhe quais botões ficam na barra fixa." },
      { before: "Para esconder a barra, toque em “⋯” e depois em ", labelKey: "personalOutlines.editor.toolbar.hideBar", after: ". Para trazê-la de volta, toque em “Aa Ferramentas” no rodapé." },
      { before: "Para escolher os botões da linha fixa, toque em “⋯” e depois em ", labelKey: "personalOutlines.editor.toolbar.customize", after: ". A escolha vale para a sua conta neste aparelho." },
      { before: "A formatação escolhida na barra fica ligada, como no Word: sem texto selecionado, vale para tudo o que for escrito depois, inclusive depois do Enter, e o botão fica aceso. Só desliga quando você toca de novo no botão, escolhe “Padrão” ou usa “Limpar formatação”. Com texto selecionado, vale só para o trecho. Depois de um Título ou Subtítulo, a linha seguinte volta a “Texto normal”." },
      { before: "O marca-texto da barra usa a última cor escolhida. Segure o botão para trocar a cor. O botão de recuo alterna entre normal, 1ª linha e deslocado, como no Word." },
      { before: "Em ", labelKey: "personalOutlines.editor.toolbar.search", after: ", a busca acha a palavra com ou sem acento. Se a troca atingir um texto bíblico, o app pergunta antes de trocar." },
      { before: "Embaixo do texto aparecem as palavras e o tempo de fala estimado (130 palavras por minuto). Selecione um trecho para ver só o tempo dele." },
      { before: "Ao colar do Word, os recuos (inclusive o deslocado), o negrito e o marca-texto são mantidos. Você também pode importar e exportar em Word, uma nota ou a pasta inteira. Ao importar um Word, a primeira linha com texto vira o Tema." },
      { before: "O botão “Salvar” grava no aparelho na hora. Com internet, o esboço vai para a ", labelKey: "personalOutlines.cloud.button", after: "." },
      { before: "Para usar o mesmo esboço em outro aparelho: nos três pontinhos do esboço ou da pasta, toque em “Enviar para a nuvem” no primeiro aparelho e em “Receber da nuvem” no outro. Receber da pasta também traz esboços e subpastas que ainda não existem no aparelho. No celular, arraste o esboço para a esquerda (enviar) ou para a direita (receber)." },
      { before: "Ao abrir os Esboços sem Bíblia no aparelho, aparece o aviso ", labelKey: "bibleInvite.title", after: ": baixe a Tradução do Novo Mundo em EPUB (não é o arquivo JWPUB) e toque em “Importar Bíblia agora”. “Usarei sem a Bíblia” não avisa mais; o ✕ lembra só no dia seguinte." },
    ],
  },
  {
    id: "bible",
    title: "Bíblia e anotações",
    icon: "book",
    route: "/estudo-pessoal",
    preview: "reading-pills",
    keywords: ["esboco", "discurso", "biblia", "leitura", "pontos altos", "anotacoes", "familia", "reuniao", "dias", "word", "docx"],
    steps: [
      { before: "No menu lateral, abra ", labelKey: "sidebar.studyNotes", after: "." },
      { before: "Na aba ", labelKey: "studyPersonal.bible", after: ", escolha a leitura: “Pessoal”, “Família” ou “Reunião”. Cada uma tem seu próprio progresso." },
      { before: "Em “Meta de leitura”, a opção “Dias” define livros para cada dia da semana. Use “Marcar capítulos lidos” para atualizar a programação." },
      { before: "Toque em “Continuar” para abrir o próximo capítulo não lido." },
      { before: "No topo do leitor ficam “✎ Ponto alto”, “Aa” (letra, cor, brilho e áudio) e “Lido”: com círculo vazio o capítulo ainda não foi marcado; verde com ✓ significa já lido (toque de novo para desmarcar). O topo mostra o livro, o capítulo e os versículos (ex.: Gên. 1:1-31). Ao selecionar um trecho, palavra ou versículo aparece uma pílula logo ao lado com as cores, ⭐ (Ponto alto) e 📝 (Anotar); tocar de novo na mesma cor remove o destaque. Se a pílula não aparecer, use a barra de baixo, que também tem o botão de apagar." },
      { before: "Marque pontos altos “Para comentar” e abra o “Modo comentário” na reunião." },
      { before: "Use o filtro dos pontos altos e das anotações para ver uma leitura só ou todas juntas." },
      { before: "Você pode trazer as anotações do JW Library escolhendo o arquivo de backup (.jwlibrary). Elas ficam separadas dos seus pontos altos." },
      { before: "A Bíblia usada é só a que você importou (EPUB). Sem ela, a leitura não mostra o texto." },
    ],
  },
  {
    id: "big-events",
    title: "Grandes Eventos",
    icon: "event",
    route: "/congregacoes",
    preview: "event-pills",
    keywords: ["assembleia", "congresso", "orador", "convite", "carta", "pdf", "word", "link", "pin", "rtf", "importar oradores", "excel", "xlsx", "csv", "programa oficial", "negrito", "fonte", "margem", "layout", "pagina"],
    steps: [
      { before: "Abra a área do circuito, toque na pílula ", labelKey: "circuit.pillCircuit", after: " e desça até " },
      { before: "Seção ", labelKey: "circuit.sectionEvents", after: ": use “Novo evento” ou “Importar programa” (arquivo .rtf, .etim, .json ou .csv)." },
      { before: "Cada orador recebe um link curto (podendo ter um PIN) para confirmar a designação, e a confirmação aparece na hora para o superintendente." },
      { before: "Na pílula “Modelos de carta” você prepara o papel timbrado; cada evento escolhe o seu modelo." },
      { before: "Toque em “Exportar”: o Word traz a lista das designações para conferir; o PDF gera uma carta por designação, com link ativo." },
      { before: "Se a carta não couber em uma página, o app reduz espaços e fonte e avisa quando não for possível." },
      { before: "No modelo de carta, cada caixa de texto tem uma barra de ferramentas: negrito, itálico, marcador, destaque, tamanho da letra e espaçamento." },
      { before: "Em “Layout da carta”, escolha “Automático” (o app ajusta para caber em 1 página) ou “Manual” (você define letra, margens e espaçamento). O contador mostra quantas páginas a carta terá." },
      { before: "Para preencher os oradores de uma vez, toque no “...” do evento e em “Importar oradores”. Aceita o PDF do programa oficial, Word, Excel ou CSV: o app liga cada orador e congregação ao discurso pelo número do esboço." },
      { before: "Antes de aplicar, revise a lista: desmarque o que não quiser. Partes já confirmadas não são trocadas, e as do SC ou do Rep. da filial são ignoradas." },
      { before: "Ao trocar o orador de uma designação que já tinha convite, o app gera um novo link ou PIN e a confirmação volta para “aguardando”, porque o convite antigo era do orador anterior." },
      { before: "Se uma parte importada ficou sem tempo, digite os minutos direto no cartão, no lugar do aviso “Falta inserir o tempo”." },
      { before: "No “...” de cada designação ficam Editar, Novo link, PIN do convite, Novo PIN e “Informar próximo orador” (já marcado no Simpósio e na Série de discursos, menos no último orador)." },
      { before: "Ao importar .rtf, cada orador recebe 1 minuto a menos que o intervalo. No horário automático, tempos terminados em 4 ou 9 ganham 1 minuto de transição." },
    ],
  },
  {
    id: "event-timer",
    title: "Controle de tempo do evento",
    icon: "event",
    route: "/congregacoes",
    keywords: ["cronometro", "temporizador", "regressivo", "tempo", "atrasado", "adiantado", "sino", "relatorio", "espelhar", "tablet", "tv", "qr code", "wifi", "tribuna", "mini tempo", "flutuar", "janelinha", "picture"],
    steps: [
      { before: "Abra o evento em Grandes Eventos e toque em “Controle de tempo”. Funciona sem internet." },
      { before: "Toque no relógio grande de uma parte para iniciar ou parar. Você pode escolher qualquer parte, fora de ordem." },
      { before: "Dois toques no relógio perguntam se deseja zerar o tempo daquela parte." },
      { before: "O sino mostra se a parte começou no horário (verde) ou atrasada (vermelho), pela hora do celular. No topo aparece se o programa está atrasado ou adiantado." },
      { before: "No “...” do topo escolha Regressivo ou Cronômetro, veja ou exporte o relatório em PDF. No “...” de cada parte: Editar, Reiniciar e Alterar tempo." },
      { before: "No fim da lista, toque em “Concluir evento”. No Android, o tempo continua visível sobre outros apps." },
      { before: "Para mostrar só o relógio num tablet ou TV, toque no “...” do topo e em ", labelKey: "timerMirror.menu", after: ". Em “Internet”, o tablet lê o QR Code; em “Rede local” (só no app Android), os dois aparelhos usam o mesmo Wi‑Fi do salão, mesmo sem internet." },
      { before: "No aparelho da tribuna aparece a parte que você iniciar: verde, amarelo faltando 2 min, vermelho faltando 1 min e “Seu tempo terminou” quando passar, com a previsão de término e, no simpósio, o próximo orador." },
      { before: "O relógio da tribuna abre em tela cheia (se o navegador pedir, toque uma vez na tela). Ele conta sozinho: se o sinal cair, continua contando e mostra “Sem sinal”." },
      { before: "Ao lado do nome de cada orador há o botão ", labelKey: "timerMirror.mini", after: ": envie o QR Code ou o link só para aquele orador. Ele vê apenas o tempo do próprio discurso, que começa junto com o seu cronômetro." },
      { before: "Na tela do orador, o botão ", labelKey: "timerMirror.float", after: " deixa uma janelinha com o tempo sobre o aplicativo do esboço. Em “Tamanho da janelinha” escolha Pequena, Média ou Grande." },
    ],
  },
  {
    id: "reports-backup",
    title: "Relatórios e backup",
    icon: "report",
    route: "/perfil",
    preview: "backup-card",
    keywords: ["relatorio", "pdf", "imprimir", "backup", "restaurar", "zip", "copia"],
    steps: [
      { before: "No Início, no cartão da visita, abra o menu de ações e toque em ", labelKey: "dashboard.executiveReport", after: "." },
      { before: "No relatório, use ", labelKey: "report.print", after: " para guardar em PDF." },
      { before: "Os arquivos exportados têm nomes fáceis de achar, como “Programação da visita - Central.pdf”, “Pauta da reunião de anciãos - Central.pdf” e “Quadro de anúncios - Semana de 14 a 20 de dezembro.pdf”." },
      { before: "Para backup, abra ", labelKey: "sidebar.myProfile", after: " e procure " },
      { before: "O cartão ", labelKey: "profile.backupSection", after: "." },
      { before: "Toque em ", labelKey: "profile.generateBackup", after: " para salvar um arquivo .zip com todos os seus dados." },
      { before: "Para recuperar em outro aparelho, use ", labelKey: "profile.restoreBackup", after: "." },
    ],
  },
  {
    id: "profile",
    title: "Meu Perfil",
    icon: "profile",
    route: "/perfil",
    preview: "profile-pills",
    keywords: ["perfil", "esposa", "convite", "senha", "usuario", "email", "idioma", "lembretes", "tela cheia", "imersivo", "sincronizacao", "apoie", "aparelhos", "desconectar", "circuitos", "excluir conta", "excluir circuito"],
    steps: [
      { before: "Abra o menu lateral e toque em ", labelKey: "sidebar.myProfile", after: ". No alto ficam três abas; o app lembra a última que você abriu." },
      { before: "Aba ", labelKey: "profile.tabPersonal", after: ":" },
      { before: "Em ", labelKey: "profile.circuit", after: ", toque no lápis para escrever ou corrigir o nome do circuito que você serve." },
      { before: "Para a transição entre circuitos, ou quando você serve em dois ao mesmo tempo, toque em ", labelKey: "account.circuits.add", after: ". Com dois ou mais circuitos, a bolinha ao lado do nome escolhe o circuito ativo neste aparelho, e um seletor com o nome do circuito aparece no topo do aplicativo." },
      { before: "Congregações, visitas, cronograma e Grandes Eventos mostram só o circuito ativo. Modelos, pacotes de visita, esboços e anotações valem para todos. Na lista de visitas, uma bandeira avisa as semanas ocupadas em outro circuito; toque nela para trocar de circuito." },
      { before: "Em ", labelKey: "profile.wifeAccess.title", after: ", gere o código de convite e envie para sua esposa. Com ele, ela entra no aplicativo e usa o próprio espaço de estudo e anotações, separado do seu." },
      { before: "Em ", labelKey: "profile.personalData", after: ", confira e atualize seu nome e telefone." },
      { before: "O campo ", labelKey: "profile.phoneWhatsapp", after: " é o contato que vai nas confirmações por WhatsApp enviadas pelos anciãos. O seu nome e o nome da esposa (em Acesso da esposa) formam a assinatura das suas mensagens." },
      { before: "Em ", labelKey: "profile.usernameSection.title", after: ", escolha o nome que você pode usar para entrar." },
      { before: "Em ", labelKey: "profile.email", after: ", veja o e-mail da sua conta." },
      { before: "Em ", labelKey: "profile.changePassword", after: ", digite a nova senha e confirme." },
      { before: "Aba ", labelKey: "profile.tabFeatures", after: ":" },
      { before: "Em ", labelKey: "bibleManager.manage", after: ", importe ou troque o arquivo EPUB da Tradução do Novo Mundo. A Bíblia fica no aparelho e funciona sem internet. Baixe a Bíblia no site jw.org." },
      { before: "Se algum versículo aparecer com palavras coladas (comum em poesia, como Salmos e Provérbios), importe de novo o mesmo arquivo EPUB: a nova leitura separa as linhas corretamente." },
      { before: "Em ", labelKey: "offlinePin.manageTitle", after: ", configure o PIN e a biometria para entrar sem internet." },
      { before: "Em ", labelKey: "sync.title", after: ", veja se seus dados já foram enviados para a nuvem." },
      { before: "Aba ", labelKey: "profile.tabSettings", after: ":" },
      { before: "Em “Lembretes de eventos”, ligue os avisos da agenda e escolha a antecedência, um segundo aviso, a antecedência por tipo, o resumo do dia e o horário de silêncio." },
      { before: "Em “Companhia”, você sempre é avisado das suas; a chave “Lembrar também as da esposa” (no acesso dela, “as do superintendente”) inclui as do cônjuge." },
      { before: "Em ", labelKey: "profile.language", after: ", escolha o idioma do aplicativo. Se você não escolher, ele segue o idioma do celular." },
      { before: "Em ", labelKey: "profile.immersiveTitle", after: ", ative “Tela cheia na leitura e no esboço” para esconder a barra de hora e bateria. Para vê-la de novo, puxe do topo." },
      { before: "Em ", labelKey: "account.devices.title", after: ", veja em quais aparelhos a sua conta está aberta e quando cada um foi usado. “Desconectar” encerra a conta só naquele aparelho. O botão Sair do menu também encerra a conta apenas no aparelho em uso." },
      { before: "Em ", labelKey: "profile.backupSection", after: ", toque em “Gerar arquivo de backup” para salvar uma cópia dos seus dados, ou em “Restaurar backup” para recuperar uma cópia salva." },
      { before: "No fim da aba fica a ", labelKey: "account.danger.title", after: ". “Excluir circuito” apaga as congregações, as visitas e as contas dos anciãos daquele circuito; modelos, esboços e anotações pessoais continuam. “Excluir minha conta” apaga tudo, de todos os circuitos. Nos dois casos a tela mostra o que será apagado, oferece o Back-up e pede a senha e a confirmação por escrito. Precisa de internet e não tem como desfazer." },
      { before: "No topo da tela, ", labelKey: "support.title", after: " abre e recolhe com um toque e mostra como ajudar a manter o aplicativo. O botão Apoiar fica no menu, ao lado de Escuro e Preto, e na extremidade direita da linha da data no acesso do corpo de anciãos. Depois de Meu Perfil, o menu mostra a versão e a última sincronização geral registrada neste aparelho (com aviso se houve pendências), sem consultar a nuvem." },
    ],
  },
  {
    id: "faq",
    title: "Perguntas frequentes",
    icon: "faq",
    route: "/dashboard",
    keywords: ["duvida", "offline", "internet", "sincronizar", "atualizar", "perdi"],
    steps: [
      { before: "Funciona sem internet? Sim. Tudo é salvo no aparelho e enviado quando a conexão voltar." },
      { before: "E se a nuvem estiver fora do ar? O app continua abrindo com tudo o que já está no aparelho. No topo aparece ", labelKey: "cloudStatus.title", after: "; toque nela para ver quantas mudanças esperam envio ou em “Tentar agora”." },
      { before: "Apareceu ", labelKey: "cloudStatus.needsCloudTitle", after: "? Algumas ações (cadastrar ancião, senhas, convites, aplicar modelos, enviar anexo da pauta) só funcionam com a nuvem no ar. Nada do que está guardado se perde." },
      { before: "Na semana da visita, o programa dos anciãos, a pauta e os recados podem ser preenchidos mesmo com a nuvem fora: aparece “Guardado neste aparelho” e a mudança sobe sozinha depois. Se o servidor não aceitar alguma (por exemplo, o prazo da pauta terminou), o topo mostra ", labelKey: "actionQueue.refusedTitle_other", after: " com o motivo e o texto para copiar." },
      { before: "Reiniciei o aparelho e a sincronização parou? O app volta a sincronizar sozinho quando há sinal. Se aparecer ", labelKey: "syncPaused.title", after: ", toque em “Entrar de novo” e confirme a senha; nada é apagado." },
      { before: "Salvei sem internet, perdi? Não. A mensagem “salvo no aparelho” indica que está guardado e será sincronizado depois." },
      { before: "Troquei de celular: entre com sua conta; para dados só do aparelho, use ", labelKey: "profile.restoreBackup", after: "." },
      { before: "Como procurar uma tela? Nesta Ajuda, toque em “Ir para uma tela ou ação”." },
      { before: "Os anciãos veem tudo? Não. Eles só veem a visita da própria congregação." },
    ],
  },
];

export const HELP_ORDER = ["profile", "visit-templates", "circuit", "dashboard", "outlines", "big-events", "bible", "private-notes", "visit-week", "meeting-timer", "board-program", "elder-agenda-sc", "reports-backup", "security", "faq"];

export const HELP_TOPICS: HelpTopic[] = HELP_ORDER.map((id) => RAW_TOPICS.find((t) => t.id === id)!).filter(Boolean);

/** Temas do Corpo de Anciãos: só telas que o ancião acessa. */
export const ELDER_HELP_TOPICS: HelpTopic[] = [
  {
    id: "elder-dashboard",
    title: "Painel inicial",
    icon: "dashboard",
    route: "/dashboard",
    keywords: ["painel", "agenda", "hoje", "semana", "visita"],
    steps: [
      { before: "O Painel abre ao entrar e mostra a semana da visita do superintendente à sua congregação." },
      { before: "Em ", labelKey: "dashboard.pager.tabAgenda", after: ", toque nos dias para ver cada compromisso já com todos os dados preenchidos: telefone, acompanhante, local, orações, temas e observações. As “Informações adicionais do superintendente” ficam recolhidas; toque no título para abrir." },
      { before: "Deslize para o lado para ver as outras telas do painel." },
    ],
  },
  {
    id: "elder-program",
    title: "Programa da visita",
    icon: "week",
    route: "/programa-visita",
    keywords: ["refeicoes", "transporte", "campo", "reunioes", "programa", "whatsapp", "confirmar", "confirmacao", "designacao"],
    steps: [
      { before: "No menu lateral, abra o programa da visita." },
      { before: "Use as pílulas do topo para preencher refeições, saídas de campo, transporte e reuniões." },
      { before: "Aparecem só os recursos e os campos que o superintendente de circuito pediu para esta visita." },
      { before: "Ao lado de cada telefone preenchido há o botão do WhatsApp. Toque nele para abrir ", labelKey: "waConfirm.ui.title", after: ": a mensagem de confirmação já vem pronta, com os dados da designação e o contato do superintendente. Escolha “Irmão” ou “Irmã”, ajuste se quiser e toque em “Abrir WhatsApp”." },
      { before: "No aplicativo instalado, se a conversa não abrir, toque em ", labelKey: "waConfirm.ui.tryOther", after: ": o app tenta abrir o WhatsApp por outro caminho. “Copiar” continua disponível para colar a mensagem." },
      { before: "Para confirmar com várias pessoas, toque em ", labelKey: "waConfirm.ui.many", after: ", marque quem recebe e envie um por vez: o app abre cada conversa com o texto pronto." },
      { before: "Os quadros podem ser recolhidos e expandidos; o que você digitou não se perde." },
      { before: "Sem internet, tudo fica salvo no aparelho e é enviado depois." },
    ],
  },
  {
    id: "elder-pastoral",
    title: "Perguntas e pastoreio",
    icon: "event",
    route: "/programa-visita",
    keywords: ["perguntas", "pastoreio", "encorajamento", "recomendacoes", "assuntos locais"],
    steps: [
      { before: "Na pílula “Anciãos” ficam Perguntas do SC, Pastoreio, Encorajamento, Recomendações e Assuntos locais." },
      { before: "Responda as perguntas e indique as famílias para pastoreio antes da semana da visita." },
      { before: "Recomendações e assuntos locais são vistos só pelo superintendente e pelo corpo de anciãos." },
    ],
  },
  {
    id: "elder-summary",
    title: "Resumo e PDF",
    icon: "report",
    route: "/resumo-semana",
    keywords: ["resumo", "pdf", "imprimir", "compartilhar"],
    steps: [
      { before: "No menu lateral, ", labelKey: "sidebar.weekSummary", after: " mostra a semana inteira em uma tela." },
      { before: "Gere o PDF para imprimir ou enviar aos irmãos." },
      { before: "Companhia, reuniões de campo e refeições mostram os mesmos detalhes do Início, inclusive quem o acompanhante acompanha, o local e as observações, também no PDF." },
      { before: "A aba Pauta mostra a pauta exatamente como os anciãos recebem, com os botões deles (por exemplo “Inserir informações sobre o assunto”) em demonstração: nada é gravado por ali. O ícone de calendário, ao lado dos três pontinhos, abre ", labelKey: "guest.scheduleSheetTitle", after: "." },
    ],
  },
  {
    id: "elder-agenda",
    title: "Pauta da reunião com os anciãos",
    icon: "templates",
    route: "/dashboard",
    keywords: ["pauta", "reuniao", "anciaos", "pdf", "prazo"],
    steps: [
      { before: "No Início, abra a aba “Anciãos” (ou a pílula “Pauta” no Programa da visita)." },
      { before: "Preencha os cartões que o superintendente liberou para você e toque em salvar." },
      { before: "Em “Assunto local”, cada assunto tem o próprio cartão numerado, com o campo ", labelKey: "agendaLocal.item", after: " só daquele assunto." },
      { before: "Quando o superintendente pedir informações sobre um assunto local, o cartão “Informações adicionais dos anciãos” aparece dentro daquele assunto; a “Resposta do SC” também." },
      { before: "A linha com os números dos tópicos mostra onde você está. Toque em ", labelKey: "agendaNav.open", after: " para ver a lista completa e ir direto a um tópico." },
      { before: "Na “Tela cheia”, toque em ", labelKey: "agendaNav.oneTopic", after: " para ver um tópico por tela; deslize para os lados para trocar." },
      { before: "No checklist de “Informações adicionais dos anciãos”, escolha Sim, Não ou Em parte em cada item." },
      { before: "Quando o superintendente inicia o relógio da reunião e você está com internet, ele aparece na sua Pauta com a mensagem ", labelKey: "agendaClock.live", after: ". Você só acompanha; sem sinal, o relógio continua contando no seu aparelho." },
      { before: "Na engrenagem do relógio, escolha Fixo ou Flutuante, as cores, o tamanho e o som. Toque no tempo para alternar entre regressiva e cronômetro." },
      { before: "Toque no “?” ao lado de “Tela cheia” para ", labelKey: "agendaGuide.redo", after: ": anexos, dados da congregação e onde inserir suas informações." },
      { before: "Depois do prazo, a pauta fica só para leitura e abre mesmo sem internet." },
      { before: "Toque no botão de PDF para exportar no modelo escolhido pelo superintendente." },
    ],
  },
  {
    id: "elder-notebook",
    title: "Anotações e Esboços",
    icon: "outline",
    route: "/caderno",
    keywords: ["anotacao", "anotacoes", "esboco", "esbocos", "discurso", "caderno", "aparelho", "exportar", "importar", "word", "formatacao", "negrito", "tamanho"],
    steps: [
      { before: "No menu lateral, abra ", labelKey: "guestWs.myNotebook", after: ". No acesso pelo código da congregação, use as opções “Anotações” e “Esboços” no topo, ao lado da Semana da Visita." },
      { before: "Tudo fica guardado só neste aparelho: nada é enviado nem sincronizado. O selo ", labelKey: "guestWs.onDevice", after: " lembra isso." },
      { before: "“Anotações” é a área simples, com pastas e cores. “Esboços” é a tela completa de esboços: pastas e subpastas, tópicos que recolhem com os minutos de cada um, cronômetro do discurso, tela cheia para ler, fotos e vídeos anexados." },
      { before: "Em “Esboços”, toque em “Novo” e escolha a pasta. A primeira pasta já vem criada; crie outras em “Novo”. O aviso ", labelKey: "elderOutlines.onDevice", after: " fica no topo da lista." },
      { before: "Para abrir um esboço em outro aparelho: nos três pontinhos do esboço, toque em ", labelKey: "personalOutlines.folders.exportNote", after: " e envie o arquivo. A pasta inteira também pode ser exportada. Fotos e vídeos anexados não vão no arquivo." },
      { before: "No outro aparelho, em “Novo”, toque em ", labelKey: "personalOutlines.folders.import", after: " e escolha o arquivo. Um arquivo do Word (.docx) também pode ser importado." },
      { before: "Um esboço excluído fica 30 dias em ", labelKey: "elderOutlines.trash", after: ", dentro de “Novo”, e pode ser restaurado." },
      { before: "A formatação escolhida na barra fica ligada, como no Word: vale para o que for escrito depois, inclusive depois do Enter, até você desligar." },
      { before: "Em “Anotações”, o título quebra em quantas linhas precisar. Com o cursor no título, a barra de ferramentas age nele (tamanho, negrito, cor). A seta ao lado serve para ", labelKey: "guestWs.titleCollapse", after: " em uma linha ou expandir de novo." },
      { before: "Na conta de ancião, as pastas das “Anotações” ficam na própria linha: toque em + para criar e em ⋯ para renomear ou apagar a pasta aberta. Não há mais botão de configurações ali." },
      { before: "Ao abrir “Esboços” sem Bíblia no aparelho, aparece o aviso ", labelKey: "bibleInvite.title", after: ". Baixe a Tradução do Novo Mundo em EPUB (não é o arquivo JWPUB) e toque em “Importar Bíblia agora”. “Farei o download da Bíblia” abre o site e o aviso volta na próxima vez; “Usarei sem a Bíblia” não avisa mais; o ✕ lembra só no dia seguinte." },
      { before: "Para importar a Bíblia depois, abra Meu Perfil, aba ", labelKey: "profile.tabFeatures", after: ", e toque em “Gerenciar Bíblias”. No acesso pelo código, use o menu ⋮ do topo." },
      { before: "Antes de desinstalar o aplicativo ou limpar os dados, exporte os esboços e faça a cópia das anotações: em Meu Perfil, aba “Configurações”, toque em ", labelKey: "profile.personalBackupOpen", after: " (no acesso pelo código, menu ⋮ do topo). Sem isso, o que está só neste aparelho se perde." },
    ],
  },
  {
    id: "elder-security",
    title: "Entrada e segurança",
    icon: "lock",
    route: "/perfil",
    keywords: ["pin", "digital", "biometria", "offline", "sem internet"],
    steps: [
      { before: "Abra o menu lateral e toque em ", labelKey: "sidebar.myProfile", after: "." },
      { before: "No cartão ", labelKey: "offlinePin.manageTitle", after: ", crie um PIN (com internet na primeira vez)." },
      { before: "Sem internet, entre com o PIN ou a digital, por exemplo no Salão do Reino." },
      { before: "No primeiro acesso da conta, o aplicativo abre Meu Perfil com o acesso guiado: nome completo, e-mail pessoal e as abas do Programa da visita. Para repetir, toque em ", labelKey: "guide.redo", after: " no topo desta Ajuda." },
      { before: "Quem já tinha conta vê esse guia uma vez depois de atualizar, só se faltar o nome completo ou o e-mail pessoal: ele abre direto no que falta e depois mostra as abas do Programa da visita. Com o cadastro completo, não aparece." },
      { before: "O Início e a tela de Anotações e Esboços mostram, na primeira abertura, três passos curtos sobre a tela. Para ver de novo, use ", labelKey: "screenGuide.redoTitle", after: " no topo desta Ajuda. No acesso pelo código, abra o menu ⋮ e toque em “Ver o acesso guiado”." },
      { before: "O campo ", labelKey: "profile.emailLabel", after: " serve só para recuperar a senha. Use um e-mail pessoal: os da organização (@jwpub, @bethel) não são aceitos e o do trabalho não é recomendado. A troca só vale depois de abrir o link recebido." },
      { before: "Na aba ", labelKey: "profile.tabSettings", after: ", o cartão “Aparelhos conectados” mostra onde a sua conta está aberta. “Desconectar” encerra a conta só naquele aparelho, e o botão Sair encerra apenas no aparelho em uso." },
    ],
  },
  {
    id: "elder-faq",
    title: "Perguntas frequentes",
    icon: "faq",
    route: "/dashboard",
    keywords: ["duvida", "offline", "internet"],
    steps: [
      { before: "Funciona sem internet? Sim. O que você salvar é enviado quando a conexão voltar." },
      { before: "E se a nuvem estiver fora do ar? O app continua mostrando o que já está no aparelho e avisa no topo com ", labelKey: "cloudStatus.title", after: "." },
      { before: "Vejo outras congregações? Não. O acesso mostra só a visita da sua congregação." },
      { before: "Entrando pelo código da congregação, o app pede uma vez ", labelKey: "guestAccess.identify.firstName", after: ", “Último nome” e “Nome de usuário do JW Hub”. Os três são obrigatórios e só o superintendente de circuito vê. Nunca digite a senha do JW Hub." },
      { before: "Depois de confirmar os dados aparece a tela “Aguardando aprovação”. Avise o superintendente de circuito e, quando ele aprovar, toque em ", labelKey: "guestAccess.pending.check", after: ". A tela não verifica sozinha." },
      { before: "Não lembra o usuário do JW Hub? Peça ajuda ao coordenador do corpo de anciãos ou ao superintendente de circuito; sem ele não é possível entrar." },
      { before: "Para usar um segundo aparelho, abra o menu ⋮ no aparelho que já entra e toque em ", labelKey: "guestAccess.otherDevice", after: ". Aparece um código de 6 dígitos (vale 5 minutos, uma vez só) e um QR Code. No outro aparelho, digite o código da congregação e toque em “Já tenho acesso em outro aparelho”. Cada ancião usa até 3 aparelhos." },
      { before: "Se o superintendente de circuito desconectar o seu acesso, aparece a tela ", labelKey: "guestAccess.blocked.title", after: ": nela você exporta as suas anotações e esboços em Word. Para voltar a entrar, peça a ele que libere o seu usuário." },
      { before: "A senha extra de Pastoreios, Assuntos locais e Pauta não é mais pedida." },
    ],
  },
];

/** Temas exibidos na Ajuda conforme o perfil. */
export function helpTopicsFor(role: string | null | undefined, native: boolean = isNativeApp()): HelpTopic[] {
  const topics = role === "elder" ? ELDER_HELP_TOPICS : HELP_TOPICS;
  if (!native) return topics;
  return topics.map((topic) => topic.steps.some((step) => step.webOnly) ? { ...topic, steps: topic.steps.filter((step) => !step.webOnly) } : topic);
}


export function normalizeHelp(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Filtra temas pelo título, passos (já traduzidos) e palavras-chave. */
export function searchHelp(
  topics: HelpTopic[],
  query: string,
  translate: (key: string) => string,
): HelpTopic[] {
  const q = normalizeHelp(query);
  if (!q) return topics;
  return topics.filter((tp) => {
    const hay = [
      tp.title,
      ...(tp.keywords ?? []),
      ...tp.steps.map((s) => `${s.before} ${s.labelKey ? translate(s.labelKey) : ""} ${s.after ?? ""}`),
    ].join(" ");
    return normalizeHelp(hay).includes(q);
  });
}

/** Evento que abre a busca geral (telas e ações) a partir da tela de Ajuda. */
export const OPEN_PALETTE_EVENT = "visitasc:open-command-palette";
