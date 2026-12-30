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

## Por que o Ctrl+F5 funciona e o botão não

- **Ctrl+F5:** não pergunta nada. Baixa a página de novo direto do site.
- **Botão hoje:** primeiro pergunta "qual é o número da versão?". Só baixa a página se o número for maior. Se a resposta vier atrasada, ele desiste sem baixar nada.

O botão consegue fazer praticamente o mesmo que o Ctrl+F5, e essa passa a ser a regra.

## O que muda

### 1. O botão passa a agir como o Ctrl+F5
- A cada toque, baixa a página direto do site, **sem depender do número da versão**.
- Antes de trocar, guarda a análise e confirma que o site respondeu. Se não conseguir guardar, ou se estiver sem internet, não troca nada e avisa.
- Depois apaga só a cópia antiga do programa e abre a página nova. As análises nunca são apagadas.
- Ao voltar, mostra a versão que veio do site: "✓ Atualizado · Versão 63", ou "✓ Baixado do site agora · Versão 62" quando não havia outra.
- Se a versão for a mesma, continua procurando sozinho por até 3 minutos, para o caso de você ter acabado de publicar. Se achar outra nesse tempo, mostra a faixa **Atualizar**.

### 2. O aviso aparece sozinho
- Procura a cada 5 minutos com a tela aberta e visível.
- Procura ao voltar para a aba, no máximo uma vez por minuto, e quando a internet voltar.
- Com análise aberta, só mostra a faixa e nunca recarrega sozinho. Com a tela vazia, continua atualizando sozinho, como hoje.
- Sem internet ou com sinal fraco, tudo continua funcionando com a cópia guardada.

### 3. Proteção contra repetição
- O botão recarrega uma vez por toque.
- A atualização automática da tela vazia tenta no máximo 2 vezes por versão, para nunca ficar recarregando sem parar.

## Prévia no celular

Logo após tocar:
```text
┌──────────────────────────────┐
│ Ferramentas                  │
│ ┌──────────────────────────┐ │
│ │ ⬇ Buscar atualização     │ │
│ │ Baixando do site…        │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Voltou com versão nova:
```text
┌──────────────────────────────┐
│ ✓ Atualizado · Versão 63     │
├──────────────────────────────┤
│ Central · Jun a Nov 2026     │
└──────────────────────────────┘
```

Voltou com a mesma versão:
```text
┌──────────────────────────────┐
│ ✓ Baixado do site agora ·    │
│   Versão 62                  │
├──────────────────────────────┤
│ Central · Jun a Nov 2026     │
└──────────────────────────────┘
```

Sem internet:
```text
│ ⬇ Buscar atualização         │
│ ⚠ Sem internet agora. Nada   │
│   foi alterado               │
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
1. Número atrasado e página nova: um toque no botão já traz a versão nova.
2. Página e número atrasados e depois atualizados: a faixa aparece sozinha.
3. Tela aberta e parada: o aviso aparece sozinho.
4. Voltar para a aba 2 minutos depois: procura de novo.
5. Sem internet e sinal fraco: nada trava e nada se perde.
6. Página antiga insistente: não entra em repetição.
   Falha ao guardar a análise: não recarrega.
7. Análise aberta com alterações: tudo continua lá depois de atualizar.

Os testes serão em tamanho de computador e de celular, além de todos os testes das ferramentas. A prova final depende de duas publicações: a 62 leva o botão novo, e a publicação seguinte mostra se ele a encontra no seu navegador.

## Detalhes técnicos
- `index.html`, toque no botão: `fetch(PAGE?probe=<hora>, no-store)` com limite de tempo; resposta válida (contém `var BUILD=`) → `flush()` → `clean()` → `location.replace(PAGE?u=<hora>)`, sem comparar números. Hoje `flush()` ignora falhas; no toque, a falha precisa impedir a troca.
- A consulta usa `fetch` comum e `PATHS` contém o endereço da página, então o `sw.js` precisa deixar `?probe=` ir direto à rede, sem responder com a cópia guardada nem acumular cópias.
- Aviso automático: maior número entre `version.json` e a página publicada. Intervalo mínimo de 60 s, `setInterval` de 5 min só com a aba visível, evento `online` e, depois do toque, novas consultas em 10, 20, 40, 80 e 180 s. Um único ciclo por vez.
- Contador de tentativas automáticas por versão em `sessionStorage`, com limite de 2.
- Versão 62 em `index.html`, `sw.js`, `app.js`, `analyzer.js`, `style.css` e `version.json`; corrigir o texto inicial fixo "Versão 56" do botão.
- Atualizar os testes em `analisador-pauta-s21-atualizacao.test.ts` e a regra em `instructions-ferramentas.md`. Commit iniciado por `ferramentas:`.
