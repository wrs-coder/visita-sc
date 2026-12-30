# Plano — "Buscar atualização" e aviso de nova versão (Analisador 62)

## O que eu conferi

Sua reclamação procede. Comparei os seus toques no botão, registrados pelo site, com a hora da publicação:

| Hora (UTC) | O que aconteceu |
|---|---|
| 17:07:18 | Você abriu o Analisador (versão 60) |
| 17:12:45 | A versão 61 foi publicada |
| 17:13:16 a 17:13:31 | Você tocou 13 vezes no botão, que respondeu "Você já está na versão mais recente (60)" |
| 17:14:47 | Consultei o site e ele já respondia 61 |

**Defeito 1 — O botão confia em uma única resposta.** De 32 a 46 segundos depois da publicação, o número recebido ainda era o antigo. O botão tratou essa resposta como certeza e não procurou de novo. O mais provável é que o site leve alguns instantes para entregar a versão nova em todo lugar. Ainda não consegui provar isso, por isso o plano não depende só dessa explicação.

**Defeito 2 — O aviso quase nunca tem chance de aparecer.** Este está confirmado no código e no teste:
- o Analisador só procura versão nova ao abrir ou ao voltar para a aba;
- se já procurou nos últimos 10 minutos, não procura de novo;
- com a tela aberta e parada, nunca procura.

No teste, publiquei uma versão simulada, voltei para a aba e o Analisador não fez nenhuma consulta ao site.

**O que já funciona:** com o site respondendo 61, uma tela na versão 60 atualizou corretamente com um toque. A troca funciona; o que falha é descobrir a versão nova.

## O que muda

### 1. O botão procura em dois lugares
- Consulta o número da versão e também a própria página publicada, e vale o maior número. Se um responder atrasado, o outro corrige.
- Se os dois ainda mostrarem a mesma versão, continua procurando sozinho por até 3 minutos, sem travar a tela.
- Ao achar a versão nova depois do seu toque, guarda a análise e atualiza. Se houver uma janela aberta ou um campo em uso, mostra a faixa com **Atualizar**, para não interromper você.
- A mensagem deixa de afirmar o que não sabe: mostra o que o site respondeu e a hora.

### 2. O aviso aparece sozinho
- Procura a cada 5 minutos com a tela aberta e visível.
- Procura ao voltar para a aba, no máximo uma vez por minuto, e quando a internet voltar.
- Com análise aberta, só mostra a faixa e nunca recarrega sozinho. Com a tela vazia, continua atualizando sozinho, como hoje.
- Sem internet ou com sinal fraco, tudo continua funcionando com a cópia guardada.

### 3. Se a troca não acontecer
- Se o site ainda entregar a página antiga, a análise continua guardada e o Analisador volta a procurar, em vez de só pedir Ctrl+F5.
- No máximo 2 tentativas automáticas por versão, para nunca ficar recarregando sem parar.

## Prévia no celular

Logo após tocar:
```text
┌──────────────────────────────┐
│ Ferramentas                  │
│ ┌──────────────────────────┐ │
│ │ ⬇ Buscar atualização     │ │
│ │ Procurando…              │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

O site ainda responde a mesma versão:
```text
│ ⬇ Buscar atualização         │
│ Versão 62 · conferido 18:13  │
│ Procurando por mais 3 min…   │
```

Terminou de procurar, sem novidade:
```text
│ ⬇ Buscar atualização         │
│ ✓ Versão 62 é a mais recente │
│ no site · conferido 18:16    │
```

Aviso automático, com análise aberta:
```text
┌──────────────────────────────┐
│ ⟳ Nova versão (63)           │
│   disponível.    [Atualizar] │
├──────────────────────────────┤
│ Central · Jun a Nov 2026     │
└──────────────────────────────┘
```

## O que não muda
- Análises, cartões, Back-up, relatórios, PDF e Pauta.
- O modo sem internet do Analisador.
- O Conversor S-21, o aplicativo Visita SC e o Android.

## Como vou conferir
1. Número atrasado e página nova: o botão acha a versão nova.
2. Os dois atrasados e depois atualizados: atualiza sem novo toque.
3. Tela aberta e parada: o aviso aparece sozinho.
4. Voltar para a aba 2 minutos depois: procura de novo.
5. Sem internet e sinal fraco: nada trava e nada se perde.
6. Página antiga insistente: não entra em repetição.
7. Análise aberta com alterações: tudo continua lá depois de atualizar.

Os testes serão em tamanho de computador e de celular, além de todos os testes das ferramentas. A prova final depende de duas publicações: a 62 leva o botão novo, e a publicação seguinte mostra se ele a encontra no seu navegador.

## Detalhes técnicos
- `public/ferramentas/Analisador/index.html`: `remote()` passa a consultar em paralelo `version.json?t=` e `PAGE?v=<hora>` (lendo `var BUILD=`), ambos com `no-store` e limite de tempo, usando o maior número válido.
- A leitura da página usa `fetch` comum, que o `sw.js` deixa passar para a rede por não ser navegação. A lista `PATHS` contém o endereço da página, então o `sw.js` precisa ignorar essa consulta para não responder com a cópia guardada nem acumular cópias.
- `check()`: intervalo mínimo de 60 s, `setInterval` de 5 min só com a aba visível, evento `online`, e novas consultas após o toque em 10, 20, 40, 80 e 180 s. Um único ciclo por vez.
- Contador de tentativas por versão em `sessionStorage`, com limite de 2.
- Versão 62 em `index.html`, `sw.js`, `app.js`, `analyzer.js`, `style.css` e `version.json`; corrigir o texto inicial fixo "Versão 56" do botão.
- Atualizar os testes em `analisador-pauta-s21-atualizacao.test.ts` e a regra em `instructions-ferramentas.md`. Commit iniciado por `ferramentas:`.
