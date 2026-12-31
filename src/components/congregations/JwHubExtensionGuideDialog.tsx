import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Check, ChevronDown, Copy, Download, Loader2, Puzzle, RefreshCw, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { shareLink } from "@/components/circuit/TimerMirrorSheet";
import { saveBlob } from "@/lib/share";
import { isNativeApp } from "@/lib/whatsapp-open";
// O número vem do próprio manifesto da extensão: nome do arquivo, selo e guia nunca se desencontram.
import { version as EXTENSION_VERSION } from "../../../extension/visita-sc-jwhub/manifest.json";
import { DeveloperModeIllustration, ExtractIllustration, LoadUnpackedIllustration } from "./jwhub-guide/Illustrations";

const ZIP_URL = `/extensoes/visita-sc-jwhub.zip?v=${EXTENSION_VERSION}`;
const ZIP_NAME = `VisitaSC_JwHub-v${EXTENSION_VERSION}.zip`;
/** No Android o ZIP não vai no pacote nem é baixado: o guia manda abrir o site no computador. */
const SITE_URL = "https://visitasc.com.br";
type LoadState = "loading" | "ready" | "error";
type Browser = "chrome" | "edge" | "site";

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy failed");
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{number}</span>
        <h3 className="pt-0.5 text-sm font-semibold">{title}</h3>
      </div>
      <div className="ml-10 space-y-3">{children}</div>
    </section>
  );
}

/** `purpose` troca só o passo final: lista de anciãos ou alunos da Escola. */
export function JwHubExtensionGuideDialog({ onClose, purpose = "elders" }: { onClose: () => void; purpose?: "elders" | "school" }) {
  const { t } = useTranslation();
  const native = isNativeApp();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [zip, setZip] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [copied, setCopied] = useState<Browser | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoadState("loading");
    setZip(null);
    setSaveError(false);
    try {
      const response = await fetch(ZIP_URL, { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      if (!blob.size) throw new Error("empty file");
      setZip(blob);
      setLoadState("ready");
    } catch (error) {
      console.error("[Extensão JW Hub] preparar download:", error);
      setLoadState("error");
    }
  }, []);

  useEffect(() => { if (!native) void load(); }, [load, native]);

  const download = () => {
    if (!zip || saving) return;
    setSaving(true);
    setSaveError(false);
    // Chamado diretamente no toque, antes de qualquer await, para preservar a ativação do navegador.
    void saveBlob(zip, {
      filename: ZIP_NAME,
      mimeType: "application/zip",
      pickerTypes: [{ description: "ZIP", accept: { "application/zip": [".zip"] } }],
    }).catch((error: unknown) => {
      console.error("[Extensão JW Hub] salvar ZIP:", error);
      setSaveError(true);
    }).finally(() => setSaving(false));
  };

  const copyAddress = async (browser: Browser, address: string) => {
    setCopied(null);
    setCopyFailed(false);
    try {
      await copyText(address);
      setCopied(browser);
    } catch (error) {
      console.error("[Extensão JW Hub] copiar endereço:", error);
      setCopyFailed(true);
    }
  };

  const downloadLabel = saving
    ? t("guestAccess.list.extensionGuide.saving")
    : loadState === "loading"
      ? t("guestAccess.list.extensionGuide.preparing")
      : t("guestAccess.list.extensionGuide.download", { file: ZIP_NAME });

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="block max-h-[90dvh] max-w-lg overflow-y-auto p-5">
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle className="pr-8 text-xl">{t("guestAccess.list.extensionGuide.title")}</DialogTitle>
          <DialogDescription>{t("guestAccess.list.extensionGuide.subtitle")}</DialogDescription>
          {!native && (
            <p className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {t("guestAccess.list.extensionGuide.currentVersion", { version: EXTENSION_VERSION })}
            </p>
          )}
        </DialogHeader>

        <div className="mt-5 space-y-6">
          {native ? (
            <Step number={1} title={t("guestAccess.list.extensionGuide.siteTitle")}>
              <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.siteText")}</p>
              <p className="select-all break-all rounded-xl border bg-muted/30 px-3 py-2.5 text-center text-sm font-semibold">{SITE_URL}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" className="h-11 whitespace-normal rounded-full" onClick={() => void copyAddress("site", SITE_URL)}>
                  {copied === "site" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{t("guestAccess.list.extensionGuide.copyLink")}
                </Button>
                <Button type="button" className="h-11 whitespace-normal rounded-full" onClick={() => void shareLink(SITE_URL, t("guestAccess.list.extensionGuide.shortButton"))}>
                  <Share2 className="h-4 w-4" />{t("guestAccess.list.extensionGuide.sendLink")}
                </Button>
              </div>
              {copied === "site" && <p role="status" className="text-sm text-primary">{t("guestAccess.list.extensionGuide.linkCopied")}</p>}
              <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.siteWhere")}</p>
            </Step>
          ) : (
          <Step number={1} title={t("guestAccess.list.extensionGuide.step1Title")}>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.step1Text")}</p>
            <Button type="button" className="h-auto min-h-11 w-full whitespace-normal break-all rounded-full py-2" disabled={loadState !== "ready" || saving} onClick={download}>
              {saving || loadState === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {downloadLabel}
            </Button>
            {loadState === "error" && (
              <div className="space-y-2" role="alert">
                <p className="text-sm text-destructive">{t("guestAccess.list.extensionGuide.loadError")}</p>
                <Button type="button" variant="outline" className="h-10 rounded-full" onClick={() => void load()}>
                  <RefreshCw className="h-4 w-4" />{t("guestAccess.list.extensionGuide.retry")}
                </Button>
              </div>
            )}
            {saveError && <p role="alert" className="text-sm text-destructive">{t("guestAccess.list.extensionGuide.saveError")}</p>}
          </Step>
          )}

          <section className="rounded-xl border bg-muted/30">
            <button
              type="button"
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold"
              aria-expanded={updateOpen}
              aria-controls="jwhub-extension-update"
              onClick={() => setUpdateOpen((open) => !open)}
            >
              <RefreshCw className="h-4 w-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">{t("guestAccess.list.extensionGuide.updateTitle")}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${updateOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="jwhub-extension-update" hidden={!updateOpen} className="px-4 pb-4">
              <ol className="ml-4 list-decimal space-y-2 text-sm text-muted-foreground">
                <li>{t(native ? "guestAccess.list.extensionGuide.update1App" : "guestAccess.list.extensionGuide.update1")}</li>
                <li>{t("guestAccess.list.extensionGuide.update2")}</li>
                <li>{t("guestAccess.list.extensionGuide.update3")}</li>
                <li>{t("guestAccess.list.extensionGuide.update4")}</li>
                <li>{native ? t("guestAccess.list.extensionGuide.update5App") : t("guestAccess.list.extensionGuide.update5", { version: EXTENSION_VERSION })}</li>
              </ol>
              <p className="mt-3 text-xs text-muted-foreground">{t("guestAccess.list.extensionGuide.updateNote")}</p>
            </div>
          </section>

          <Step number={2} title={t("guestAccess.list.extensionGuide.step2Title")}>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.step2Text")}</p>
            <div className="rounded-xl border bg-muted/30 p-2 text-muted-foreground">
              <ExtractIllustration fileLabel={t("guestAccess.list.extensionGuide.fileLabel")} actionLabel={t("guestAccess.list.extensionGuide.extractLabel")} />
            </div>
          </Step>

          <Step number={3} title={t("guestAccess.list.extensionGuide.step3Title")}>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.step3Text")}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" className="h-11 whitespace-normal rounded-full" onClick={() => void copyAddress("chrome", "chrome://extensions")}>
                {copied === "chrome" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{t("guestAccess.list.extensionGuide.copyChrome")}
              </Button>
              <Button type="button" variant="outline" className="h-11 whitespace-normal rounded-full" onClick={() => void copyAddress("edge", "edge://extensions")}>
                {copied === "edge" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{t("guestAccess.list.extensionGuide.copyEdge")}
              </Button>
            </div>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p><code>chrome://extensions</code></p>
              <p><code>edge://extensions</code></p>
            </div>
            {copied && copied !== "site" && <p role="status" className="text-sm text-primary">{t("guestAccess.list.extensionGuide.copied")}</p>}
            {copyFailed && <p role="alert" className="text-sm text-destructive">{t("guestAccess.list.extensionGuide.copyFailed")}</p>}
          </Step>

          <Step number={4} title={t("guestAccess.list.extensionGuide.step4Title")}>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.step4Text")}</p>
            <div className="rounded-xl border bg-muted/30 p-2 text-muted-foreground">
              <DeveloperModeIllustration label={t("guestAccess.list.extensionGuide.developerLabel")} />
            </div>
          </Step>

          <Step number={5} title={t("guestAccess.list.extensionGuide.step5Title")}>
            <p className="text-sm text-muted-foreground">{t("guestAccess.list.extensionGuide.step5Text")}</p>
            <div className="rounded-xl border bg-muted/30 p-2 text-muted-foreground">
              <LoadUnpackedIllustration buttonLabel={t("guestAccess.list.extensionGuide.loadLabel")} folderLabel={t("guestAccess.list.extensionGuide.folderLabel")} />
            </div>
          </Step>

          <Step number={6} title={t("guestAccess.list.extensionGuide.step6Title")}>
            <ol className="ml-4 list-decimal space-y-2 text-sm text-muted-foreground">
              <li>{t(purpose === "school" ? "guestAccess.list.extensionGuide.school1" : "guestAccess.list.extensionGuide.after1")}</li>
              <li>{t(purpose === "school" ? "guestAccess.list.extensionGuide.school2" : "guestAccess.list.extensionGuide.after2")}</li>
              <li>{t(purpose === "school" ? "guestAccess.list.extensionGuide.school3" : "guestAccess.list.extensionGuide.after3")}</li>
            </ol>
            <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm text-muted-foreground">
              <Puzzle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{t("guestAccess.list.extensionGuide.privacy")}</span>
            </div>
          </Step>
        </div>

        <DialogFooter className="mt-5 border-t pt-4">
          <Button type="button" variant="outline" className="h-11 w-full rounded-full" onClick={onClose}>{t("guestAccess.list.extensionGuide.close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
