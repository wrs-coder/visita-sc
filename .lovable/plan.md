# S-303 na Pauta e janelas transparentes do Analisador

## O que muda para você

O Analisador passa a ler o S-303, guarda só o texto e o redesenha bem próximo do formulário, como já acontece com os cartões S-21. O PDF nunca vai para a Pauta. Na Pauta, o S-303 aparece como mais uma pílula do cartão **Progresso das visitas**.

## Os quatro anexos

| Anexo | O que é | Como será lido |
|---|---|---|
| S-303_T.pdf | Formulário oficial preenchido | Direto dos campos |
| S-303.pdf | PDF gerado pelo navegador | Pelo texto e pela posição; mantém os links azuis |
| S-303_CM.pdf | PDF do outro programa (campos e texto misturados) | Campos em cima, texto pela posição |
| S-303_impressãopdfoficial.pdf | "Imprimir em PDF": só desenho, sem texto | Reconhecimento de texto no próprio aparelho |

Testei o quarto com um reconhecedor de texto: o corpo saiu quase perfeito, mas com pequenas trocas ("00" virou "DO", "irmãos(ãs)" virou "irmãos(ãàs)"). Por isso, **tudo passa por uma tela de conferência editável** antes de entrar, com aviso mais forte nesse modelo.

## Telas

**1. Analisador: conferir ao importar** (mesmo botão de importar de hoje)

```text
┌──────────────────────────────────┐
│ Conferir S-303                 ✕ │
│ ⚠ Lido de imagem. Confira tudo.  │
│                                  │
│ Nº da congregação   [20820     ] │
│ Datas da visita     [00 set …  ] │
│ Congregação         [Alegria…  ] │
│ Cidade  [TSle    ]  Estado [BA ] │
│ Sup. de circuito    [Wanderson…] │
│ Nº do circuito      [IBCE-1    ] │
│                                  │
│ Espírito da congregação          │
│ ┌──────────────────────────────┐ │
│ │ Foi excelente testemunhar    │ │
│ │ como a congregação tem…      │ │
│ └──────────────────────────────┘ │
│ [ Cancelar ]       [ Importar ]  │
└──────────────────────────────────┘
```

**2. Analisador: Enviar para a Pauta**

```text
┌──────────────────────────────────┐
│ 🔄 Enviar para a Pauta           │
│ ☐ Incluir cartão Potenciais      │
│   designações                    │
│ ☑ Incluir S-303 da última visita │
│   Alegria na fé · 00 set 2020    │
│   Ver ou corrigir · Trocar       │
│ ⬇ Baixar arquivo .visitasc       │
│ 📡 Enviar sem fio ›              │
│ 📲 Compartilhar neste aparelho › │
│           Cancelar               │
└──────────────────────────────────┘
Sem S-303 importado: ☐ desativado,
com o botão "＋ Importar S-303".
```

**3. Pauta: pílula nova no mesmo cartão**

```text
┌──────────────────────────────────┐
│ 📊 Progresso das visitas       ⌄ │
│ (Resumo)(Gráficos)(Tabela)(S-303)│
└──────────────────────────────────┘
```

**4. Pauta: S-303 aberto no celular**

```text
┌──────────────────────────────────┐
│ ‹             S-303        4/4 › │
│ RELATÓRIO SOBRE A VISITA DO      │
│ SUPERINTENDENTE DE CIRCUITO À    │
│ CONGREGAÇÃO                      │
│ Número da congregação:           │
│ 20820___________________________ │
│ Datas em que visitou:            │
│ 00 set 2020 - 00 set 2020_______ │
│ Nome da congregação:             │
│ Alegria na fé___________________ │
│ Cidade: TSle____   Estado: BA___ │
│ Sup. de circuito: Wanderson R.__ │
│ Número do circuito: IBCE-1______ │
│ ════════════════════════════════ │
│ Descreva brevemente o espírito   │
│ da congregação…                  │
│                                  │
│ Foi excelente testemunhar como   │
│ a congregação tem demonstrado…   │
│                                  │
│ * w21 julho pp. 2-7 | Recupere…  │
│                                  │
│ (Antes de terminar a visita…)    │
│ S-303-T 1/25                     │
└──────────────────────────────────┘
```

No computador e no tablet, os campos ficam lado a lado, como na folha original. Nos modos escuros, as cores acompanham o app.

## Correção: janelas transparentes do Analisador

**Causa confirmada:** essas janelas não têm fundo próprio; cada parte precisa trazer o seu. Algumas partes ficaram sem, e a página aparece por trás. Medi todas as janelas do Analisador nos temas claro e escuro. O problema está em duas:

- **Enviar para a Pauta:** a opção "Incluir cartão Potenciais designações".
- **Consideração especial:** os anos, o texto explicativo e a área dos botões Cancelar e Aplicar.

```text
ANTES                     DEPOIS
┌────────────────────┐    ┌────────────────────┐
│ Consideração esp.  │    │ Consideração esp.  │
├────────────────────┤    ├────────────────────┤
 ☐ Ano 2026 ░página░      │ ☐ Ano de serviço   │
 ☐ Ano 2027 ░atrás░░      │   2026             │
 Vale apenas… ░░░░░░      │ ☐ Ano de serviço   │
 ░░░░░░░░░░░░░░░░░░░      │   2027             │
 [Cancelar][Aplicar]      │ Vale apenas…       │
                          │ [Cancelar][Aplicar]│
                          └────────────────────┘
```

As duas ganham o mesmo fundo sólido das outras janelas. A nova opção do S-303 já nasce assim. As funções dos botões não mudam.

## Como o S-303 vai funcionar

- **Peso:** só texto, cerca de 2 a 3 KB. Os PDFs enviados têm de 50 a 340 KB.
- **Uma visita só:** o Analisador guarda um S-303. Importar outro pergunta antes de trocar. Ele entra no Back-up, funciona sem internet depois de preparado o leitor de imagens e sai em "Limpar tudo".
- **Congregação diferente:** se o nome do S-303 não combinar com o da análise, aparece um aviso, sem bloquear. Você decide.
- **Sem Progresso:** com menos de duas visitas comparadas, o S-303 vai sozinho num cartão **S-303 da última visita**, no mesmo tópico sugerido.
- **Ao importar na Pauta:** a pílula S-303 pode ser desmarcada ou movida, como as outras.
- **Números:** nenhum cartão, total ou classificação do Analisador muda.
- **Quem vê:** os anciãos, como o restante do cartão. O próprio formulário pede que todos os anciãos o leiam. Ocultar o cartão esconde o Progresso e o S-303 juntos.
- **PDF da Pauta:** continua listando só os nomes das partes ("ver no app"), sem imprimir o texto do S-303.

## Ordem de execução (dois pacotes)

**Pacote 1: Analisador.** Correção das janelas transparentes, leitura dos quatro modelos, conferência, opção ao enviar, Back-up e atualização da cópia sem internet.

**Pacote 2: Visita SC.** Pílula e formulário S-303 na Pauta, Ajuda atualizada e testes.

**Publicação:** no site vale assim que você publicar. No Android, o desenho de formulário chega no próximo AAB. No 7.5, o S-303 aparece como texto simples; se o superintendente salvar a Pauta pelo 7.5, aquele S-303 pode ficar só em texto simples até ser importado de novo.

## Detalhes técnicos

- Novo `public/ferramentas/Analisador/s303-reader.js`, com funções puras para campos, texto por posição e texto reconhecido. Identificação pelo título e por "S-303", antes dos leitores de A-2, S-1 e cartões.
- `S-303_T.pdf`: campos `900_1` a `900_8`. Quebra simples é junção de linha; quebra dupla é parágrafo. `S-303_CM.pdf`: `AcroFormField_0` a `_6`, mais corpo por posição.
- Ajuste pequeno e opcional no leitor compartilhado (`document-reader.js`) para entregar páginas sem texto ao gancho do S-303. Sem o gancho, o Conversor S-21 continua igual.
- Estado opcional `state.s303`, limpo ao abrir, incluído em `snapshot`, `noData` e recuperação. Corpo limitado a 5.000 caracteres: acima disso a conferência avisa, sem cortar em silêncio.
- `pauta-export.js`: página "S-303" na seção `progress`, com bloco `{ t: "text", title, text, s303: {...} }`. O `text` garante a leitura nas versões antigas.
- `analysis-import.ts`: valida `s303` em texto puro com limites. Links só `https` de `jw.org` e `wol.jw.org`.
- Novo `S303Official.tsx`, irmão de `S21Official.tsx`, chamado pelo bloco de texto em `AnalysisCard.tsx`. Cores só pelos tokens existentes; links por `external-link.ts`.
- `style.css`: fundo `var(--card)` em `.pautaopt` e nas partes de `#considerationDlg`, com cantos e divisórias iguais aos de `.mitem`.
- Versão 62 → 63 em todos os pontos do Analisador e a mesma versão nos scripts compartilhados da cópia sem internet das duas ferramentas.
- Sem alteração de banco, permissões ou importação de S-21.

**Testes:** nenhuma parte das janelas sem fundo nos temas claro e escuro, os quatro modelos com dados fictícios, troca e cancelamento, congregação diferente, Back-up antigo e novo, envio com e sem Progresso, arquivo `.visitasc` antigo, salvar e reabrir a Pauta, copiar o cartão para outro tópico, isolamento do Conversor e conferência em celular (393×687) e computador. Os testes não usam os seus PDFs reais no projeto.

## Ideia opcional (fora deste plano)

Tornar os textos bíblicos do S-303 tocáveis, abrindo na Bíblia já importada no aparelho.
