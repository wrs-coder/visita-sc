# Visita SC 7.5.0: Escola de Pioneiros pronta para a Play Store

## Sobre o número

Subir para **7.5.0** faz sentido. O site publicado ainda está na 7.2.0, então quem atualizar vai da 7.2 direto para a 7.5 e recebe a Escola inteira de uma vez. O código interno do Android passa de 66 para **67**.

Tudo em um só pacote. Não mudam: alunos, turmas, designações, respostas, links, PINs, importações, funcionamento sem internet, a extensão (continua 1.6.0) e as ferramentas do site.

## 1. Versão 7.5.0 no aplicativo e no servidor

- Atualizar juntos: aplicativo, tela de entrada, Android, aviso de nova versão do servidor e novidades.
- Atualizar também o guia de geração do AAB, que ainda cita a 7.1.0.

## 2. Acesso guiado da Escola

- Abre uma vez por aparelho, na primeira vez que o superintendente abre uma escola. Pode ser pulado.
- Destaca o item real da tela, no mesmo cartão dos outros guias, e não aparece por cima do guia de Grandes Eventos.
- Em Ajuda, "Rever os guias das telas" ganha o botão **Escola de Pioneiros**, que leva direto a Grandes Eventos. Se ainda não houver escola, mostra só como criar a primeira.

```text
+-------------------------------------+
| Turma 1   Turma 2   + Turma         |
| > Detalhes da escola                |
| [ Convidados ]  [ Sessões ]         |
| (( Importar alunos ))  + Adicionar  |
|                                     |
| +---------------------------------+ |
| | PASSO 3 DE 5                    | |
| | Importe os alunos               | |
| | Traga a lista do JW Hub pela    | |
| | extensão, Excel ou Word.        | |
| | Pular        [Voltar] [Próximo] | |
| +---------------------------------+ |
+-------------------------------------+
```

Passos: (1) turmas; (2) detalhes, modelo de carta e ensaio; (3) importar alunos; (4) enviar convites e acompanhar confirmações; (5) sessões de treino, participantes, Editar carta e Exportar.

## 3. Importar alunos direto do JW Hub

A janela Importar alunos ganha uma explicação recolhível e o mesmo botão da extensão que existe em Congregações. No guia de instalação aberto por aqui, o último passo fala da Escola, e não da lista de anciãos.

```text
+-------------------------------------+
| Importar alunos                   X |
| Nada é gravado antes de conferir.   |
|                                     |
| v Como trazer do JW Hub             |
|  1 No computador, abra o JW Hub e   |
|    filtre por Pioneiro regular.     |
|  2 Use Carregar mais até completar. |
|  3 Abra a extensão e escolha        |
|    Visita SC > Escola de Pioneiros. |
|  4 Informe a data da escola e baixe |
|    Arquivo para o Visita SC (.json) |
|  5 Volte aqui e escolha o arquivo.  |
|                                     |
| [ Extensão JW Hub: baixar/instalar ]|
| [        Escolher arquivo          ]|
+-------------------------------------+
```

No celular aparece mais uma linha: passe o arquivo do computador para o celular. Ele tem telefones e e-mails, então envie só para você mesmo. Também será possível importar no computador, na mesma conta, e os alunos aparecem no celular.

## 4. Recursos da extensão também no Android

- O botão, o guia de instalação e a Ajuda da extensão passam a aparecer no Android, em Congregações, Lista de anciãos e Importar alunos.
- O ZIP da extensão entra no pacote (cerca de 0,4 MB), então o guia abre sem internet. No celular, baixar abre o compartilhamento para enviar o ZIP ao computador.
- "Importar de arquivo", em Congregações, passa a aceitar no Android o arquivo .json da extensão, como no site.
- A extensão continua sendo instalada e usada no Chrome ou Edge do computador; ela não roda no celular.
- Analisador e Conversor S-21 continuam fora do pacote.

**Atenção:** até hoje isso ficava só no site por receio de bloqueio do Google. O aplicativo não executa a extensão, só guarda e compartilha o ZIP, mas não posso garantir a decisão do Google. Se preferir cautela, dá para mostrar o guia no Android sem o ZIP, com o link do site: basta pedir antes de aprovar.

## 5. Ajuda

Completar o tema "Escola do Serviço de Pioneiro" com criar a escola, trazer os alunos do JW Hub passo a passo, passar o arquivo ao celular e rever o guia. Os passos da extensão deixam de ficar ocultos no Android.

## 6. Card "O que há de novo", só para o superintendente

Anciãos e esposas não veem o card da 7.5.0. As versões 7.3.x continuam no histórico, com o público de cada uma.

- **Escola do Serviço de Pioneiro:** turmas, convites por link ou PIN e confirmações em Circuito > Grandes Eventos.
- **Alunos direto do JW Hub:** importe o arquivo da extensão, Excel ou Word e confira antes de salvar.
- **Sessões de treino:** designações, participantes em ordem, ensaio por turma, cartas e listas em PDF, Word e Excel.
- **Confirmações e avisos:** a Escola se atualiza em todos os aparelhos; ative em Meu Perfil os avisos de aceites e pedidos de acesso.
- **Extensão JW Hub no aplicativo:** baixe e envie ao computador, com o passo a passo.
- **Guia e Ajuda:** acesso guiado da Escola na primeira abertura.

## 7. Texto da Play Store (442 caracteres, limite de 500)

```text
Novidades para o superintendente de circuito:
• Escola do Serviço de Pioneiro: turmas, convites e confirmações.
• Importação de alunos do JW Hub pela extensão de computador, Excel ou Word.
• Sessões de treino com ensaio, cartas e listas em PDF, Word e Excel.
• Avisos de novas confirmações e pedidos de acesso, com o app aberto.
• Escola atualizada em todos os seus aparelhos e disponível sem internet.
• Guia passo a passo e Ajuda da Escola.
```

## 8. Conferência

- Testes: versão igual em todos os lugares; card visível só ao superintendente; guia uma vez por aparelho, sem sobrepor outro; Ajuda igual no site e no Android; pacote aceita somente o ZIP da extensão e ainda bloqueia as ferramentas; importação do .json no Android.
- Telas de computador e de celular simulado: guia, Importar alunos, instalação da extensão e Ajuda, com internet, sem internet e com servidor indisponível.
- Gerar as telas do pacote Android e conferir o ZIP e a versão dentro dele.

## 9. Ordem para postar

O aplicativo 7.5.0 usa funções da Escola que ainda não existem no site publicado (7.2.0). Publicar o site também faz o aplicativo antigo avisar que há versão nova. Por isso:

1. Gerar e assinar o AAB 7.5.0 no seu computador e enviá-lo à Play Console com a **publicação gerenciada** ligada, para nada sair sozinho após a aprovação.
2. Com a versão aprovada, publicar o site.
3. Logo em seguida, liberar a versão na Play Store.

Se o Google precisar testar a Escola durante a análise, o site terá de ser publicado antes. Nesse caso, o aviso de nova versão pode aparecer enquanto a Play Store ainda não a oferece; "Agora não" dispensa até o dia seguinte.

Este plano deixa a versão pronta no código. Assinar o AAB, enviar à Play Store e publicar o site ficam com você. O teste no Android físico (guia, compartilhar o ZIP, avisos e WhatsApp) também.

## Detalhes técnicos

- Versão: `package.json`, `src/lib/app-update-check.ts` (`APP_VERSION`, `APP_VERSION_CODE`), `LoginForm.tsx`, `android/app/build.gradle` (67 / 7.5.0), `src/routes/api/public/version.ts`, `release-notes.ts`, `release-notes.test.ts`, `ANDROID_RELEASE.md`. `MIN_SUPPORTED_APP_VERSION` não muda. Itens das novidades com até 200 caracteres, limite do aviso de atualização.
- Guia: novo id `pioneerSchool` em `screen-guide.ts`; `data-guide` nos itens reais de `PioneerSchools`, `ClassDetails`, `StudentsTab` e no botão Novo evento; `busy()` de `ScreenGuide.tsx` passa a considerar `[data-testid="screen-guide"]`; botão em `_app.ajuda.tsx`. "Visto" fica só no `localStorage`.
- Extensão: `JwHubExtensionGuideDialog` recebe `purpose: "elders" | "school"` (padrão `elders`), que troca só o passo 6; retirar os bloqueios `isNativeApp()` ligados à extensão em `_app.congregacoes.tsx` e `ElderAllowList.tsx`; retirar `webOnly` dos passos na Ajuda. Usa o `saveBlob` existente, que já compartilha no Android.
- Pacote: `build-app-shell.mjs` deixa de apagar `extensoes`; ele e `check-shell-fresh.mjs` passam a aceitar exatamente `extensoes/visita-sc-jwhub.zip` e recusar qualquer outro arquivo dessa pasta. O nome do ZIP continua vindo do `manifest.json`.
- Textos novos em pt, en e es. Testes que hoje exigem a extensão oculta no Android são invertidos.
- Atualizar `extension/AGENTS.md`, que hoje manda esconder a extensão no Android, e `roadmap.md`.
- Sem mudança no banco de dados.
