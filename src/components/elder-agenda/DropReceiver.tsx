// Ponte Rápida: receber do Analisador pelo código de 6 dígitos (digitado ou lido do QR Code).
// A câmera só é usada quando o aparelho tem leitor de QR (BarcodeDetector); senão, digita-se o código.
import { describeError } from "@/lib/error-messages";
import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiOrigin, isNativeApp } from "@/lib/api-origin";
import { normalizeDropCode, receiveDrop } from "@/lib/transfer-drop";

type Detector = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export function DropReceiver({ onText, initialCode = "" }: { onText: (text: string) => void; initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [scan, setScan] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const canScan = typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;

  const go = async (raw: string) => {
    setErr(""); setBusy(true);
    try {
      const r = await receiveDrop(raw, isNativeApp() ? getApiOrigin() : "");
      if (r.kind !== "visitasc") throw new Error("Este código é de uma análise completa. No Analisador, escolha “Para a Pauta”.");
      onText(r.text);
    } catch (e) { setErr(describeError(e, "Não foi possível receber.")); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    if (!scan) return;
    let stream: MediaStream | null = null, stop = false;
    const Ctor = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    const det = new Ctor({ formats: ["qr_code"] });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stop || !video.current) return;
        video.current.srcObject = stream; await video.current.play();
        while (!stop && video.current) {
          const found = await det.detect(video.current).catch(() => []);
          const c = found.map((f) => normalizeDropCode(f.rawValue)).find(Boolean);
          if (c) { setScan(false); setCode(c); void go(c); return; }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch { setErr("Não foi possível usar a câmera. Digite o código."); setScan(false); }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan]);

  return (
    <div className="space-y-2 rounded-2xl border bg-muted/30 p-3 text-left">
      <p className="flex items-center gap-2 text-sm font-medium"><Radio className="h-4 w-4 text-primary" />Receber sem fio</p>
      <p className="text-xs text-muted-foreground">No Analisador: Back-up › Enviar sem fio › Para a Pauta. Precisa de internet.</p>
      {scan ? <video ref={video} playsInline muted className="aspect-square w-full rounded-xl bg-black object-cover" /> : null}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input inputMode="numeric" autoComplete="off" aria-label="Código de 6 números" placeholder="000 000" maxLength={7}
          className="h-11 min-w-0 rounded-xl border bg-background px-3 text-center text-lg tracking-[0.3em]"
          value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ""))} />
        <Button className="h-11" disabled={busy || !normalizeDropCode(code)} onClick={() => void go(code)}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Receber
        </Button>
      </div>
      {canScan ? (
        <Button variant="outline" className="w-full" onClick={() => setScan((v) => !v)}>
          <Camera className="h-4 w-4" />{scan ? "Fechar câmera" : "Ler QR Code"}
        </Button>
      ) : null}
      {err ? <p role="alert" className="text-xs text-destructive">{err}</p> : null}
    </div>
  );
}
