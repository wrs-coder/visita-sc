# Modo sem internet: "Nenhuma visita agendada"

## O que já foi conferido
- Desde 15/11 as partes que guardam os dados no aparelho (cópia local, aquecimento offline, leitura local primeiro) não foram alteradas.
- Em 25/11 a tela Início teve 19 linhas mudadas (Companhia/Campo) e em 28/11 uma peça da compilação foi atualizada (2.28.0). Ainda não confirmei se alguma delas afeta o uso sem internet.
- A mensagem "Nenhuma visita agendada" vem da lista de próximas visitas do Início, ou seja: a tela abriu, mas não achou as visitas na cópia do aparelho.

## Passos
1. Reproduzir: entrar com a conta, sincronizar, desligar a internet (simulado) e reabrir Início, Programa da visita e Esboços, em celular e tablet.
2. Conferir se a cópia local das visitas existe e se a consulta sem internet chega nela (cópia vazia, consulta que espera a rede, filtro novo do Início ou conta/semana errada).
3. Corrigir só a causa encontrada, sem mudar telas nem dados salvos.
4. Teste guardião: "com a cópia do aparelho preenchida e sem rede, o Início mostra as visitas".
5. Repetir a reprodução depois da correção; se a correção precisar de nova versão Android, preparar 6.0.3 (versionCode 52).

## Sem mudanças visuais
Nenhuma tela muda, por isso não há esboço.

## Detalhes técnicos
- Arquivos a revisar: src/lib/local-first-fetch.ts, mirror-tables.ts, offline-prefetch.ts, local-db, src/routes/_app.dashboard.tsx (diff de 1c3a8058), UpcomingVisitsDialog.tsx.
- Playwright com context.set_offline(True) após sincronizar; ler IndexedDB do espelho.
