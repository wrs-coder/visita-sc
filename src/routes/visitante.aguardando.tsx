// Pedido de acesso do ancião aguardando a aprovação do superintendente de circuito.
// A tela nunca consulta o servidor sozinha: só no toque em "Verificar agora".
import { createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Hourglass, Loader2, Pencil, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/Logo";
import { getGuestSnapshot } from "@/lib/guest.functions";
import { checkGuestApproval } from "@/lib/guest-access.functions";
import { guestLogin, markGuestBlocked } from "@/lib/guest-login";
import {
  canCheckApproval, clearGuestAccess, clearPendingRequest, isElderCodeShape, readGuestAccess, readPendingRequest, savePendingRequest,
  type GuestAccess, type PendingRequest,
} from "@/lib/guest-access";

export const Route = createFileRoute("/visitante/aguardando")({
  validateSearch: (search: Record<string, unknown>): { c?: string } => {
    const c = typeof search["c"] === "string" || typeof search["c"] === "number" ? String(search["c"]).toUpperCase() : ""; // código só de números chega como número
    return c ? { c } : {};
  },
  head: () => ({ meta: [{ title: "Aguardando aprovação — Visita SC" }, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-6 text-center text-sm text-destructive">{error instanceof Error ? error.message : "Não foi possível abrir esta tela."}</p>
  ),
  notFoundComponent: () => <p className="p-6 text-center text-sm text-muted-foreground">Página não encontrada.</p>,
});

function Page() {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { c } = Route.useSearch();
  const code = c != null && isElderCodeShape(String(c)) ? String(c) : "";
  const fnCheck = useServerFn(checkGuestApproval);
  const fnSnap = useServerFn(getGuestSnapshot);
  const [access, setAccess] = useState<GuestAccess | null>(null);
  const [req, setReq] = useState<PendingRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const lastCheck = useRef<number | null>(null);
  const L = (k: string, d: string, o?: Record<string, unknown>) => t(`guestAccess.pending.${k}`, { defaultValue: d, ...o });

  useEffect(() => {
    if (!code) { void nav({ to: "/visitante" }); return; }
    const a = readGuestAccess(code);
    if (!a) { void nav({ to: "/visitante/identificar", search: { c: code } }); return; }
    setAccess(a);
    setReq(readPendingRequest(code));
  }, [code, nav]);

  const check = async () => {
    if (!access || busy) return;
    if (!canCheckApproval(lastCheck.current, Date.now())) { toast.info(L("wait", "Aguarde alguns segundos antes de verificar de novo.")); return; }
    lastCheck.current = Date.now();
    setBusy(true);
    try {
      const r = await fnCheck({ data: { inviteCode: code, deviceKey: access.key } });
      if (!r.ok) { toast.error(t("guestAccess.identify.invalid")); return; }
      if (r.status === "pending") { toast.info(L("still", "Ainda aguardando a aprovação do superintendente.")); return; }
      if (r.status === "blocked") { markGuestBlocked(code, r.congregationName); void nav({ to: "/visitante/desconectado" }); return; }
      if (r.status === "refused" || r.status === "revoked") {
        const next = { sentAt: req?.sentAt ?? new Date().toISOString(), congregationName: r.congregationName, refused: true };
        savePendingRequest(code, next); setReq(next);
        return;
      }
      // Aprovado: entra sem digitar de novo.
      clearPendingRequest(code);
      const res = await guestLogin(code, fnSnap as never);
      if (res === "ok") { toast.success(t("guestAccess.identify.welcome")); void nav({ to: "/visitante/painel" }); return; }
      toast.error(t("guestAccess.identify.network"));
    } catch {
      toast.error(t("guestAccess.identify.network"));
    } finally {
      setBusy(false);
    }
  };

  const fix = () => {
    // Pedido recusado: o registro já não existe; a identificação recomeça com os dados preenchidos.
    if (req?.refused) { clearPendingRequest(code); }
    void nav({ to: "/visitante/identificar", search: { c: code } });
  };
  const giveUp = () => { clearPendingRequest(code); clearGuestAccess(code); };

  const sent = (() => {
    if (!req?.sentAt) return "";
    try { return new Intl.DateTimeFormat(i18n.language, { dateStyle: "short", timeStyle: "short" }).format(new Date(req.sentAt)); } catch { return ""; }
  })();
  const refused = !!req?.refused;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-primary-soft/40 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center text-primary-foreground mb-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-3 overflow-hidden"><Logo className="h-10 w-10" /></div>
          <h1 className="text-2xl font-bold tracking-tight">{refused ? L("refusedTitle", "Pedido não aprovado") : L("title", "Aguardando aprovação")}</h1>
          <p className="text-sm text-primary-foreground/80 mt-1">{req?.congregationName ? L("subtitle", "Congregação {{name}}", { name: req.congregationName }) : t("guestAccess.identify.subtitle", { code })}</p>
        </div>
        <Card className="shadow-elevated border-0">
          <CardContent className="p-5 space-y-4">
            <div className="flex justify-center">
              {refused ? <ShieldX className="h-9 w-9 text-destructive" aria-hidden /> : <Hourglass className="h-9 w-9 text-primary" aria-hidden />}
            </div>
            <p className="text-center text-sm text-muted-foreground">
              {refused
                ? L("refusedBody", "O superintendente de circuito não aprovou este pedido. Confira os seus dados e peça de novo, ou fale com ele.")
                : L("body", "Seu pedido foi enviado ao superintendente de circuito. Avise-o e, depois que ele aprovar, toque em “Verificar agora”.")}
            </p>
            {access && (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg border bg-muted/40 p-3 text-sm">
                <dt className="text-muted-foreground">{t("guestAccess.identify.firstName")}</dt>
                <dd className="min-w-0 break-words font-medium">{`${access.firstName} ${access.lastName}`.trim()}</dd>
                <dt className="text-muted-foreground">JW Hub</dt>
                <dd className="min-w-0 break-all font-mono">{access.jwUsername}</dd>
                {sent && <><dt className="text-muted-foreground">{L("sent", "Enviado")}</dt><dd className="min-w-0 font-medium">{sent}</dd></>}
              </dl>
            )}
            {!refused && (
              <Button type="button" className="w-full h-11" disabled={busy || !access} onClick={() => void check()}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{L("check", "Verificar agora")}
              </Button>
            )}
            <Button type="button" variant={refused ? "default" : "ghost"} className="w-full h-11" disabled={busy} onClick={fix}>
              <Pencil className="mr-2 h-4 w-4" />{refused ? L("askAgain", "Corrigir os dados e pedir de novo") : L("fix", "Corrigir meus dados")}
            </Button>
            {!refused && <p className="text-center text-xs text-muted-foreground">{L("noAuto", "Esta tela não verifica sozinha: toque no botão quando o superintendente avisar que aprovou.")}</p>}
          </CardContent>
        </Card>
        <Link to="/visitante" onClick={refused ? giveUp : undefined} className="mt-4 w-full text-sm text-primary-foreground/90 hover:text-primary-foreground inline-flex items-center justify-center gap-2 py-2">
          <ArrowLeft className="h-4 w-4" /> {t("guestAccess.identify.back")}
        </Link>
      </div>
    </div>
  );
}
