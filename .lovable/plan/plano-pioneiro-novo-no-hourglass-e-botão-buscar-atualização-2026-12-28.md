# Plano — Pioneiro novo no Hourglass e botão "Buscar atualização"

## 1. Pioneiro novo no arquivo do Hourglass sem atrapalhar a "Meta anual · 600 h"

### Sua observação procede

Conferi a regra da meta no código:

- A meta só olha os meses de cartões marcados como pioneiro regular.
- O início é o primeiro mês com horas que não seja de auxiliar.
- Se não achar nenhum mês assim no ano, ela assume que a pessoa começou em setembro.

O que acontece hoje (versão 53) com quem virou pioneiro há pouco tempo:

| Ano | Hoje | Problema |
|---|---|---|
| Ano em que começou | Início calculado certo (meses como publicador ou auxiliar não têm horas de pioneiro) | Nenhum na meta |
| Anos anteriores | O cartão inteiro fica como pioneiro regular; a meta assume início em setembro e cobra 600 h | Alerta falso de horas faltando no ano anterior, que também aparece no ano atual |
| Anos anteriores | Os meses contam em "Pioneiros regulares" nos totais | Contagem de pioneiros maior do que a real nos meses antigos |

### O que muda (somente no arquivo do Hourglass)

1. Quem tem a situação de pioneiro e tem meses marcados "Regular" ou "Especial": é pioneiro regular a partir do ano de serviço do primeiro mês marcado. Os cartões dos anos anteriores ficam com a situação de publicador (meses "Auxiliar" continuam P.A.).
2. Lugar dos cartões (seu ajuste): todos os cartões da pessoa, inclusive os dos anos anteriores, acompanham o cartão mais recente. Se o mais recente é de pioneiro regular, todos ficam em Pioneiros regulares e a pessoa aparece lá.
3. Contagem (seu ajuste): cada mês conta conforme a situação da pessoa naquele mês. Nos Totais mensais do Geral e na Conferência dos totais, os meses antigos entram como publicador ou P.A., e não como pioneiro regular.
4. No ano em que começou, a meta continua contando do primeiro mês com horas de pioneiro (ex.: começou em janeiro, meta de 400 h). Nos anos anteriores a pessoa não entra na meta.
5. Quem tem a situação de pioneiro e nenhum mês marcado no arquivo continua pioneiro em todos os anos, como hoje, porque não há como saber o início.
6. O mesmo vale ao contrário: quem deixou de ser pioneiro fica com todos os cartões no grupo de campo atual, e os anos como pioneiro continuam contando como pioneiro nos totais e na meta daqueles anos.

Ponto a confirmar ao aprovar: o resumo de um grupo de campo mostra só as pessoas que estão hoje naquele grupo. Os meses antigos de quem hoje é pioneiro aparecem nos Totais mensais do Geral, não no resumo do grupo de campo antigo, porque os cartões ficam em Pioneiros regulares como você pediu.

Sem mudança de tela nesta parte.

## 2. Botão "Buscar atualização"

### O que encontrei

- O site publicado está na versão 53 e a página é entregue sem guardar cópia no navegador.
- Simulei numa cópia local a troca da versão 52 para a 53 com o modo sem internet ligado: o botão respondeu "Nova versão 53 disponível", e a atualização só aconteceu depois do segundo toque, em "Atualizar agora". Com os dois toques, atualizou.
- Não consegui reproduzir no meu teste a falha que você vê. As causas prováveis são o segundo toque passar despercebido ou a cópia guardada no seu navegador ser recarregada no lugar da nova.

### O que muda

```text
+--------------------------------------+
| Ferramentas                          |
|  ...                                 |
|  ⬇ Buscar atualização                |
|     Procurando…                      |
|     ↓ (achou versão nova)            |
|     Atualizando para a versão 54…    |
|     ↓ (a página recarrega sozinha)   |
|     ✓ Atualizado · Versão 54         |
+--------------------------------------+
```

1. Um toque só: ao achar versão nova, "Buscar atualização" guarda a análise aberta e atualiza na hora, sem o segundo botão "Atualizar agora" (ele sai do menu).
2. Atualização reforçada: antes de recarregar, apaga a cópia guardada do programa e desliga o modo sem internet antigo, e abre a página pedindo a versão nova diretamente ao site (o mesmo efeito do Ctrl+F5). As análises guardadas nunca são apagadas.
3. Depois de recarregar, o botão mostra "✓ Atualizado · Versão N". Se ainda assim a versão antiga voltar, mostra um aviso claro com a instrução do Ctrl+F5, em vez de ficar em silêncio.
4. Sem internet ou já na última versão: respostas iguais às de hoje.
5. A faixa do alto da tela ("Nova versão disponível · Atualizar") continua existindo para a checagem automática e passa a usar a mesma atualização reforçada.

Importante: esta correção só vale depois que o seu navegador estiver na versão nova. Na primeira vez ainda será preciso um Ctrl+F5.

## O que não muda

- A regra da Meta anual · 600 h em si.
- As demais regras do Hourglass (3+ meses seguidos, marca solta virando P.A., 0 minuto, publicador sem relatório, totais pelo mês trabalhado).
- PDFs S-21, S-88, Excel, TSWin, Conversor, Visita SC e a versão do app.
- Análises já salvas: a correção do Hourglass vale ao importar o arquivo de novo.

## Detalhes técnicos

- `public/ferramentas/Analisador/analyzer.js`, em `fromCircuitJson`: com `rpStatus`, `r.rp = true` só quando `yearOfMonth(k) >= firstMarkYear` (ano do primeiro mês com `mark`), ou em todos os anos sem nenhuma marca. A pasta passa a ser decidida uma vez por pessoa pelo cartão mais recente (`rp` do último cartão), e todos os cartões dela vão para essa pasta; `monthlyTotals`, `pioneerYear` e `reportTotals` já usam a situação de cada cartão, então não mudam.
- `public/ferramentas/Analisador/index.html` (guarda de versão): clique manual com `n > BUILD` chama direto a atualização; `reload` passa a sempre usar o caminho reforçado (apagar caches `analisador-*`, `unregister` do service worker da ferramenta) e navegar com `location.replace(PAGE + "?u=" + n)`; marca em `sessionStorage` a versão pedida para mostrar "✓ Atualizado" ou o aviso de falha após o carregamento; remover `#updNow` e o ouvinte dele. `sw.js` já trata qualquer navegação pela página, então o `?u=` não cria cópia nova.
- Versão 54 nos seis pontos (`index.html`, `app.js`, `analyzer.js`, `style.css`, `sw.js`, `version.json`).
- Testes em `ferramentas-testes/`:
  - Hourglass: pioneiro com situação que começou em janeiro/2026 depois de um ano como publicador e auxiliar: cartão 2024/2025 com situação de publicador, todos os cartões na pasta de Pioneiros regulares, `pioneerYear` de 2026 com início em janeiro e meta de 400 h, `pioneerYear` de 2025 sem a pessoa, e totais dos meses antigos em publicador/P.A.; situação de pioneiro sem nenhuma marca continua pioneiro em todos os anos; ajustar o teste do ex-pioneiro para a pasta única.
  - Atualização: ajustar os testes que citam `#updNow` e conferir que o clique manual atualiza em um passo.
- Conferência: `bunx vitest run ferramentas-testes`; nova importação dos dois arquivos enviados numa cópia local; simulação 53 → 54 com o modo sem internet ligado, com e sem análise aberta, e abertura sem internet depois da atualização.
- Atualizar `instructions-ferramentas.md`, `AGENTS.md` do Analisador, `roadmap.md` e a memória das regras do Hourglass.
