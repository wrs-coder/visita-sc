# Ponte Rápida (QR Code / código) e "Abrir direto" — Analisador e Visita SC

O arquivo `.visitasc` e o "Abrir análise salva" (arquivo .json) continuam iguais. A Ponte Rápida e o compartilhamento são opções a mais.

## O que muda para você

1. **Analisador no computador → Visita SC no celular/tablet** (Pauta)
2. **Analisador no computador → Analisador no celular** (novo: "Abrir análise salva" também recebe sem fio)
3. **Mesmo aparelho**: botão "Compartilhar / Abrir no app" com a folha nativa do sistema

## Mockups

```text
 COMPUTADOR — Analisador               CELULAR — Analisador
┌───────────────────────────────┐     ┌───────────────────────────┐
│ 📤 Back-up            ▾       │     │ 📁 Nova análise      ▾    │
│  ├ ⬇ Arquivo Circuit Manager  │     │  ├ 📂 Abrir análise salva │
│  ├ 💾 Salvar análise          │     │  │   ├ Escolher arquivo   │
│  └ 📡 Enviar sem fio          │     │  │   └ 📡 Receber sem fio │
│     ├ Análise completa        │     │  ├ 📁 Importar pastas     │
│     └ Para a Pauta .visitasc  │     │  └ ⬆ Arquivo .json/.xml   │
└───────────────────────────────┘     └───────────────────────────┘

 COMPUTADOR (tela de envio)            CELULAR — Visita SC › Pauta
┌───────────────────────────────┐     ┌───────────────────────────┐
│ 📡 Enviar sem fio          ✕  │     │ Preparar pauta            │
│   ┌───────────┐               │     │ [ Importar .visitasc ]    │
│   │ █▀▀█ ▀█▀  │  ou digite:   │     │ [ 📡 Receber sem fio ]    │
│   │ █▄▄█ ▄▀▄  │   749 182     │     ├───────────────────────────┤
│   └───────────┘               │     │  📷 Aponte para o QR Code │
│ Válido por 10 min · 1 uso     │     │  ┌─────────────────────┐  │
│ ● Aguardando o celular…       │     │  │      [câmera]       │  │
│ ✅ Recebido! (some sozinho)   │     │  └─────────────────────┘  │
└───────────────────────────────┘     │  ou código: [___ ___]     │
                                      │        [ Receber ]        │
                                      └───────────────────────────┘
```

Depois de receber, segue exatamente o fluxo que já existe (escolher seções, tópico e vincular recomendados na Pauta; ou abrir a análise no Analisador).

## Segurança

- Os dados são **criptografados no computador** antes de sair; o servidor só guarda um pacote ilegível.
- QR Code: a chave vai dentro do QR, nunca chega ao servidor.
- Código de 6 dígitos: pacote apaga após **1 leitura**, **10 minutos** ou **5 tentativas erradas**.
- Sem internet nos dois aparelhos, a Ponte não funciona — aí usa-se o arquivo, como hoje.

## Pontos de atenção

- **Play Store:** a câmera no Android exige a permissão de câmera e nova versão (6.0.3). Digitar o código funciona sem câmera. No site/iPad (PWA) funciona após publicar.
- **Isolamento:** o Analisador continua fora do APK; só o "receptor" e um ponto de troca temporário entram no Visita SC.

## Detalhes técnicos

- Tabela `transfer_drops` (id, code_hash, ciphertext, kind 'visitasc'|'analise', attempts, expires_at, created_at); RLS fechado, acesso só por rotas do servidor.
- Rotas públicas `src/routes/api/public/drop.ts`: POST cria (limite de tamanho ~2 MB, rate limit por IP), GET por id+code apaga após entregar; limpeza de expirados na própria rota.
- Criptografia AES-GCM (WebCrypto). QR = `https://visitasc.com.br/r#<id>.<chave>`. Código: chave derivada do código com PBKDF2 + salt; força bruta barrada pelo limite de tentativas no servidor.
- Analisador (`public/ferramentas/Analisador`): itens novos nos menus Back-up e Nova análise, gerador de QR embutido local, leitor com `BarcodeDetector` e fallback leve; `navigator.share({files})` para mesmo aparelho; bump de cache v15→v16; testes guardiões das ferramentas mantidos.
- Visita SC: botão "Receber sem fio" no modo Preparar da Pauta reutilizando `analysis-import.ts` (mesma validação); diálogo próprio (sem caixas do navegador); permissão CAMERA no AndroidManifest.
- Testes: expiração, uso único, limite de tentativas, payload adulterado rejeitado.
