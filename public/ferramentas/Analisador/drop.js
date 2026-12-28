// Analisador — Ponte Rápida (enviar/receber sem fio) e compartilhar no aparelho — mesmo formato de src/lib/transfer-drop.ts.
// O pacote é criptografado aqui; abrir a análise recebida continua no app.js (host.openReceived).
(function (root) {
  root.AnalisadorDrop = function (host) {
    var $ = host.$, esc = host.esc, say = host.say, sheetOpen = host.sheetOpen, download = host.download, slug = host.slug, today = host.today;
    var DROP_IT = 200000, dropTimer = null, dropPayload = host.dropPayload;
    function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
    function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
    function dropCode(raw) { var m = String(raw || "").match(/(\d{3})\D?(\d{3})(?!.*\d{3}\D?\d{3})/); return m ? m[1] + m[2] : null; }
    async function dropLookup(code) { var h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("visitasc-drop|" + code))); return Array.from(h, function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
    async function dropKey(code, salt) { var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: DROP_IT, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
    async function sendDrop(kind) {
      var text = dropPayload(kind);
      for (var tries = 0; tries < 3; tries++) {
        var n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000, code = String(n).padStart(6, "0");
        var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
        var ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await dropKey(code, salt), new TextEncoder().encode(text)));
        var r = await fetch("/api/public/drop", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lookup: await dropLookup(code), kind: kind, salt: b64(salt), iv: b64(iv), data: b64(ct) }) });
        if (r.status === 409) continue;
        if (r.status === 413) throw new Error("A análise é grande demais para enviar sem fio. Use o arquivo.");
        if (r.status === 429) throw new Error("Muitos envios seguidos. Aguarde um pouco.");
        if (!r.ok) throw new Error("Não foi possível enviar agora.");
        return code;
      }
      throw new Error("Não foi possível gerar um código. Tente de novo.");
    }
    async function receiveDrop(raw) {
      var code = dropCode(raw); if (!code) throw new Error("Digite os 6 números do código.");
      var r; try { r = await fetch("/api/public/drop?l=" + (await dropLookup(code)), { cache: "no-store" }); } catch (e) { throw new Error("Sem conexão. A Ponte Rápida precisa de internet; use o arquivo."); }
      if (r.status === 429) throw new Error("Muitas tentativas erradas. Aguarde 10 minutos.");
      if (r.status === 404) throw new Error("Código não encontrado ou expirado. Gere um novo.");
      if (!r.ok) throw new Error("Não foi possível receber agora.");
      var box = await r.json();
      try { var pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, await dropKey(code, unb64(box.salt)), unb64(box.data)); return { kind: box.kind, text: new TextDecoder().decode(pt) }; }
      catch (e) { throw new Error("O pacote recebido está danificado."); }
    }
    function openDropSend(kind) {
      if (!host.state.cards.length) { say("Adicione cartões antes de enviar."); return; }
      sheetOpen(kind === "analise" ? "📡 Enviar cópia sem fio" : "📡 Enviar sem fio", '<p class="muted small">O pacote é criptografado neste aparelho; o servidor não consegue ler. Vale 10 minutos e uma única leitura.</p>' +
        (kind ? "" : '<div class="sheetlist"><button class="mitem" type="button" data-dropk="visitasc">Para a Pauta (Visita SC)<small>Seções e recomendações escolhidas em “Enviar para a Pauta”</small></button>' +
        '<button class="mitem" type="button" data-dropk="analise">Análise completa<small>Abrir no Analisador de outro aparelho</small></button></div>'));
      if (kind) startDropSend(kind);
    }
    $("dropOut").addEventListener("click", function () { openDropSend(); });
    $("backupDropOut").addEventListener("click", function () { openDropSend("analise"); });
    $("sheetBody").addEventListener("click", async function (e) {
      var b = e.target.closest("[data-dropk]"); if (!b) return;
      await startDropSend(b.dataset.dropk);
    });
    async function startDropSend(kind) {
      $("sheetBody").innerHTML = '<p class="muted">Criptografando e enviando…</p>';
      try {
        var code = await sendDrop(kind), shown = code.slice(0, 3) + " " + code.slice(3);
        var url = kind === "visitasc" ? "https://visitasc.com.br/pauta-ancioes?receber=" + code : location.origin + "/ferramentas/Analisador/?receber=" + code;
        var svg = await window.QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
        var end = Date.now() + 600000;
        $("sheetBody").innerHTML = '<div class="dropbox"><div class="dropqr">' + svg + '</div><p class="muted small">ou digite no ' + (kind === "visitasc" ? "Visita SC (Pauta › Preparar › Importar do Analisador)" : "Analisador (Nova análise › Receber sem fio)") + ':</p>' +
          '<p class="dropcode">' + shown + '</p><p class="muted small" id="dropLeft"></p></div>';
        var tick = function () { var s = Math.max(0, Math.round((end - Date.now()) / 1000)); var el = $("dropLeft"); if (!el) return clearInterval(dropTimer); el.textContent = s ? "Válido por " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " · uma única leitura" : "Expirado. Feche e gere outro."; if (!s) clearInterval(dropTimer); };
        tick(); dropTimer = setInterval(tick, 1000);
      } catch (err) { $("sheetBody").innerHTML = '<p class="muted">' + esc(err.message || "Não foi possível enviar.") + '</p>'; }
    }
    $("shareOut").addEventListener("click", function () {
      if (!host.state.cards.length) { say("Adicione cartões antes de compartilhar."); return; }
      sheetOpen("📲 Compartilhar neste aparelho", '<div class="sheetlist"><button class="mitem" type="button" data-sharek="visitasc">Para a Pauta (Visita SC)<small>Arquivo .visitasc</small></button><button class="mitem" type="button" data-sharek="analise">Análise completa<small>Arquivo .json</small></button></div>');
    });
    $("sheetBody").addEventListener("click", async function (e) {
      var b = e.target.closest("[data-sharek]"); if (!b) return;
      var kind = b.dataset.sharek, name = (kind === "visitasc" ? "pauta-" : "analise-") + slug(host.state.congregation) + "-" + today() + (kind === "visitasc" ? ".visitasc" : ".json");
      var file = new File([dropPayload(kind)], name, { type: "application/json" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); $("sheet").close(); return; }
      } catch (err) { if (err && err.name === "AbortError") return; }
      download(file, name, "application/json"); $("sheet").close(); say("Este aparelho não tem o menu de compartilhar; o arquivo foi baixado.");
    });
    var camStream = null, camStop = false;
    function dropStopCam() { camStop = true; if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; }
    function openReceive(pre) {
      var canScan = "BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
      sheetOpen("📡 Receber sem fio", '<p class="muted small">No outro aparelho: Back-up › Enviar cópia sem fio. Precisa de internet.</p>' +
        '<video id="dropCam" playsinline muted hidden class="dropcam"></video>' +
        '<div class="droprow"><input id="dropInCode" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="Código de 6 números" value="' + esc(pre || "") + '"><button class="btn" id="dropGo" type="button">Receber</button></div>' +
        (canScan ? '<button class="btn ghost" id="dropScan" type="button">📷 Ler QR Code</button>' : "") + '<p class="muted small" id="dropErr" role="alert"></p>');
    }
    async function doReceive(raw) {
      var go = $("dropGo"); if (go) go.disabled = true; $("dropErr").textContent = "Recebendo…";
      try {
        var r = await receiveDrop(raw);
        if (r.kind !== "analise") throw new Error("Este código é para a Pauta do Visita SC, não para o Analisador.");
        var d = JSON.parse(r.text);
        host.openReceived(d);
      } catch (err) { if ($("dropErr")) $("dropErr").textContent = err.message || "Não foi possível receber."; }
      finally { if (go) go.disabled = false; }
    }
    $("dropIn").addEventListener("click", function () { openReceive(""); });
    $("sheetBody").addEventListener("click", async function (e) {
      if (e.target.closest("#dropGo")) { doReceive($("dropInCode").value); return; }
      if (!e.target.closest("#dropScan")) return;
      var v = $("dropCam"); if (!v.hidden) { dropStopCam(); v.hidden = true; return; }
      try {
        camStop = false; camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        v.srcObject = camStream; v.hidden = false; await v.play();
        var det = new window.BarcodeDetector({ formats: ["qr_code"] });
        while (!camStop) {
          var f = await det.detect(v).catch(function () { return []; });
          var c = f.map(function (x) { return dropCode(x.rawValue); }).filter(Boolean)[0];
          if (c) { dropStopCam(); v.hidden = true; $("dropInCode").value = c; doReceive(c); return; }
          await new Promise(function (res) { setTimeout(res, 250); });
        }
      } catch (err) { dropStopCam(); v.hidden = true; $("dropErr").textContent = "Não foi possível usar a câmera. Digite o código."; }
    });
    (function () { var m = /[?&]receber=(\d{6})/.exec(location.search); if (m) setTimeout(function () { openReceive(m[1]); }, 300); })();
    return { dropCode: dropCode, sendDrop: sendDrop, receiveDrop: receiveDrop, stop: function () { clearInterval(dropTimer); dropStopCam(); }, stopTimer: function () { clearInterval(dropTimer); } };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
