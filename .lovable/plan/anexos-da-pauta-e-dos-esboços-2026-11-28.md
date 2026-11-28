# Anexos da Pauta e dos Esboços

O plano anterior (modo sem internet) foi deixado de lado, como você pediu.

## O que encontrei
- **Erro "l.destroy is not a function":** ao fechar um PDF, o app tenta "desligar" o leitor de PDF de um jeito que a versão nova do leitor não aceita mais. Por isso aparece "Algo deu errado".
- **Dois balões nos Esboços em tela cheia:** a tela cheia mostra o seu balão de anexos **e** o balão flutuante do modo esboço, que continua por trás. Ao tocar, a folha de anexos abre **atrás** da tela cheia: nada aparece e o app parece travar.
- **Pauta:** os anexos sempre ficam abertos e não mostram quantos são.

## (01) Pauta — anexos recolhíveis com contador
Leitura e tela cheia (recolhido por padrão, toque para abrir):

```text
┌─────────────────────────────┐
│ 3. Assuntos locais          │
│ Texto do tópico com espaço  │
│ confortável entre linhas.   │
│                             │
│ ┌─────────────────────────┐ │
│ │ 📎 Anexos (3)         ▸ │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
        toque em "Anexos"
┌─────────────────────────────┐
│ ┌─────────────────────────┐ │
│ │ 📎 Anexos (3)         ▾ │ │
│ ├─────────────────────────┤ │
│ │ 📄 Carta da filial    › │ │
│ │ 🖼 Foto do quadro     › │ │
│ │ 🔗 jw.org/...         › │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```
- Aberto/recolhido fica lembrado só no aparelho, por tópico.
- No modo Montar (edição) continua tudo como hoje.

## (02) Pauta — fechar anexo sem erro
- Fechar ou minimizar um PDF/foto não mostra mais "Algo deu errado". Abrir de novo continua na mesma página.

## (03) Pauta — Leitura e tela cheia mais elegantes
```text
┌─────────────────────────────┐
│ ✕   ▶ 00:12:40   ⏸         │
├─────────────────────────────┤
│        Fil. 2:3,4           │
│  Nova Jacareí · Sáb 19:30   │
│                             │
│  Oração inicial   João      │
│  Oração final     Pedro     │
│  Ata              Marcos    │
│                             │
│ ┌─────────────────────────┐ │
│ │ 1  Recomendações        │ │
│ │                         │ │
│ │ 1.1 Carlos Silva        │ │
│ │     Família · Grupo 3   │ │
│ │ ─────────────────────── │ │
│ │ 1.2 Ana Souza           │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ 2  Links          🔗    │ │
│ │ ○ Vídeo da reunião    › │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```
- Orações e ata em linhas de "rótulo / nome" em vez de uma frase corrida.
- Cada tópico num cartão com número em destaque, espaçamento regular, links e ícones alinhados à direita com seta ›.
- Mesmos textos e dados; só muda a arrumação.

## (04) Esboços — tela cheia com anexos a um toque
- **Sem balões** na tela cheia (o balão fica só nos modos edição e esboço).
- Logo abaixo do título, uma faixa de miniaturas que abre com um toque:

```text
┌─────────────────────────────┐
│ 📄 Discurso da visita    ✕  │
│ −  100%  +                  │
├─────────────────────────────┤
│ 📎 ┌────┐ ┌────┐ ┌────────┐ │
│    │ 🖼 │ │ 📄 │ │🔗 link │ │
│    └────┘ └────┘ └────────┘ │
├─────────────────────────────┤
│ 1. Introdução               │
│    Texto do esboço...       │
└─────────────────────────────┘
```
- Foto/PDF/vídeo/link abrem por cima da tela cheia, e ao fechar volta ao ponto onde estava.

## (05) Esboços — título automático e "x" menor
- Ao escolher uma foto ou vídeo, o campo **Tema/Título** já vem preenchido com o nome do arquivo (sem ".jpg", ".mp4", e com "_" virando espaço). Você pode apagar ou mudar antes de salvar. Se já tiver escrito algo, não é trocado.
- O "x" das miniaturas fica menor e mais discreto, no canto, sem perder a facilidade de tocar:

```text
 hoje            depois
┌──────(✕)     ┌──────┐·
│  🖼   │       │  🖼  ⓧ   (pequeno, no canto)
└──────┘       └──────┘
 Foto           Foto
```

## O que não muda
Conteúdo da pauta, respostas dos anciãos, envio, cronômetros, anexos salvos e o modo edição dos esboços.

## Detalhes técnicos
- `AttachmentViewer.tsx`: guardar o `loadingTask` do pdf.js 6 e chamar `loadingTask.destroy()` (com checagem `typeof === "function"` e try/catch) em vez de `doc.destroy()`.
- `AgendaAttachments.tsx`: cabeçalho recolhível (`<details>`/Collapsible) com contador quando `editable=false`; estado em localStorage por visita+cartão.
- `ElderAgendaFullscreen.tsx` e modo Leitura em `ElderAgendaView.tsx`: só classes Tailwind/tokens (grid rótulo/valor, cartões `rounded-2xl`, `space-y`), sem mudar dados.
- `OutlinesWorkspace.tsx`: não renderizar o `OutlineAttachmentsBar floating` enquanto `fullscreen` está ativo; em `FullscreenOutline` trocar o balão por faixa de miniaturas (novo modo `strip` no `OutlineAttachmentsBar`) e garantir lightbox/folha com z-index acima de `z-[100]`.
- `AttachmentAddDialog.tsx`: no `onChange` do arquivo, se o Tema estiver vazio, preencher com `fileBaseName(file.name).slice(0,60)`.
- `OutlineAttachmentsBar.tsx`: botão remover com círculo visual de 16px (ícone 10px) e área de toque de 32px transparente.
- Testes: título vindo do nome do arquivo sem sobrescrever o já digitado; fechar visualizador sem erro; tela cheia do esboço sem balão; contador de anexos. Conferência com Playwright em 393×687.
