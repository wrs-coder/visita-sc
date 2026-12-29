# Extensão JW Hub — confiar no filtro, servir ao Analisador e sair do Android

## O que encontrei

- **Foto 1 (60 de 119):** a extensão exigia o selo "Ancião" em cada pessoa e lia os selos grudados ("PioneiroAncião"), por isso quem tem dois selos ficou de fora.
- **Foto 2 ("Não foi possível ler esta página"):** é só o texto que a janela mostra ao abrir, antes de conferir. Engana e será trocado.
- **Android:** o arquivo ZIP não entra no aplicativo, mas o botão e o guia aparecem hoje também no Android.

## Pacote 1 — Extensão sem depender do selo + fora do Android

1. **O selo deixa de bloquear.** A extensão passa a confiar na lista que você filtrou. Continua bloqueando só o que protege os dados: lista incompleta ("Carregar mais"), pessoa sem nome ou congregação e, na lista de anciãos, pessoa sem usuário.
2. **Você confirma o tipo da lista na janela:** Anciãos, Servos ministeriais, Pioneiros regulares ou Petição A-2. Quando a extensão reconhecer o filtro ativo da página, ela já deixa marcado; se não reconhecer (outro idioma, por exemplo), você escolhe.
3. **Confere sozinha ao abrir** e mostra um texto claro enquanto lê.
4. **Dois destinos, dois botões:**
   - "Arquivo para o Visita SC" — só para Anciãos (nome, usuário e congregação), como hoje.
   - "Arquivo para o Analisador" — para os quatro tipos, só com **nome e congregação** (sem e-mail, telefone ou idade).
5. **Android:** o botão, o guia e o trecho da Ajuda sobre a extensão passam a aparecer **somente no site**. Um teste automático garante isso.

```text
┌──────────────────────────────┐
│ SC  Visita SC · JW Hub       │
│ ┌──────────────────────────┐ │
│ │ Lista completa           │ │
│ │ Carregados: 119 de 119   │ │
│ │ 10 congregações          │ │
│ └──────────────────────────┘ │
│ Esta lista é de:             │
│ (●) Anciãos                  │
│ ( ) Servos ministeriais      │
│ ( ) Pioneiros regulares      │
│ ( ) Petição A-2              │
│                              │
│ [ Arquivo para o Visita SC ] │
│ [ Arquivo para o Analisador ]│
│ [    Conferir novamente    ] │
└──────────────────────────────┘
```

## Pacote 2 — Conferência no Analisador

1. **Importar o arquivo da extensão** na mesma área de importação. Se o arquivo for do circuito inteiro, o Analisador pede a congregação (sugerindo a de nome/número igual).
2. **Conferência, sem alterar nada sozinho.** Um quadro "Conferência com o JW Hub" mostra, para cada tipo:
   - está no JW Hub, mas o cartão não está marcado;
   - está marcado no cartão, mas não está na lista do JW Hub;
   - nome do JW Hub sem cartão S-21.
3. **Aplicar só com a sua confirmação**, pessoa por pessoa ou todas, com Sim/Não como nas outras confirmações.
4. **Petição A-2:** o arquivo da extensão alimenta o mesmo cartão "Petição A-2" que hoje recebe o PDF; o PDF continua funcionando.
5. Horas, relatórios, totais e envio para a Pauta não mudam. Análises salvas abrem iguais.

```text
┌ Conferência com o JW Hub ─────────────┐
│ Anciãos        8 no JW Hub · 7 marcados│
│  ⚠ João Silva — não marcado  [Marcar] │
│ Servos         5 · 5  ✓               │
│ Pioneiros reg. 6 · 7                  │
│  ⚠ Ana Costa — não está no JW Hub     │
│ Petição A-2    3 · 1 sem cartão       │
└───────────────────────────────────────┘
```

## O que preciso de você

- Depois do Pacote 1: baixar o ZIP de novo, substituir a pasta e tocar em "Atualizar" na tela de extensões.
- Para o reconhecimento automático do filtro: um trecho ("Inspecionar") da pílula do filtro ativo ("Ancião ✕"). Sem ele, a escolha na janela já resolve.
- Se a Petição A-2 não aparecer como lista filtrada igual às outras, me avise: nesse caso preciso de um trecho de um registro com petição.

## Ideias opcionais

- Ler os quatro tipos de uma vez, sem filtro, pelos selos e "Modalidades" de cada pessoa (exige amostras da página e é mais frágil).

## Detalhes técnicos

- `extension/visita-sc-jwhub/reader-core.js`: remover o bloqueio `nonElders`; `readDocument` lê nome + congregação de todos os cartões e usuário quando houver; `detectFilter(doc)` devolve o tipo só quando há exatamente um filtro ativo reconhecido (pt/en/es), senão `null`; `buildExport(result, kind, target)` — `target: "visitasc"` mantém o formato `visita-sc-jwhub-elders` v1 (exige usuário em todos); `target: "analisador"` gera `visita-sc-jwhub-list` v1 `{ kind, groups:[{congregation, number, names[]}] }`.
- `popup.html/js`: leitura ao abrir, seletor de tipo, dois botões; manifest 1.1.0; regerar `public/extensoes/visita-sc-jwhub.zip`.
- Visita SC: `ElderAllowList.tsx` esconde botão/guia com `isNativeApp()`; `help-content.ts` marca o passo da extensão como só-web; `jwhub-elder-list.ts` inalterado (formato v1 preservado).
- Analisador (`public/ferramentas/Analisador/`, isolado): novo `jwhub-list.js` (parser estrito + comparação por nome normalizado, primeiro nome na frente ou "Sobrenome, Nome"), ligação em `import.js`/`app.js`; A-2 reutiliza a estrutura do `a2-reader.js`; versão 58 nos seis pontos e nas listas offline dos dois service workers.
- Testes: selos grudados não bloqueiam; lista incompleta bloqueia; arquivo do Analisador sem e-mail; botão ausente no Android; comparação (falta/sobra/sem cartão); aplicar só após confirmação; isolamento e inventário offline.
- `roadmap.md`, `instructions-ferramentas.md`, Ajuda e memória da extensão atualizados; validação na página real continua pendente.
