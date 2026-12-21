import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { getGuestSnapshot } from "@/lib/guest.functions";
import { guestLogin } from "@/lib/guest-login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";
import { useEffect } from "react";
import { TermsAcceptance } from "@/components/auth/TermsAcceptance";
import { hasAcceptedCurrentTerms } from "@/lib/terms-acceptance";

export const Route = createFileRoute("/visitante/")({ component: Page });

function Page() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const fn = useServerFn(getGuestSnapshot);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [alreadyAccepted, setAlreadyAccepted] = useState(false);
  useEffect(() => { const ok = hasAcceptedCurrentTerms(); setAlreadyAccepted(ok); if (ok) setAccepted(true); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) { toast.error("Marque que leu e aceita os Termos de Uso."); return; }
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,12}\*?$/.test(c)) { toast.error(t("guest.invalidCode")); return; }
    setBusy(true);
    const res = await guestLogin(c, fn as never);
    setBusy(false);
    if (res === "invalid") { toast.error(t("guest.invalidCode")); return; }
    if (res === "network") { toast.error(t("login.connectionError")); return; }
    if (res === "blocked") { nav({ to: "/visitante/desconectado" }); return; }
    if (res === "pending") { nav({ to: "/visitante/aguardando", search: { c } }); return; }
    if (res === "revoked") toast.warning(t("guestAccess.revoked"), { duration: 10000 });
    if (res === "identify" || res === "revoked") { nav({ to: "/visitante/identificar", search: { c } }); return; }
    nav({ to: "/visitante/painel" });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-primary-soft/40 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center text-primary-foreground mb-6">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-4 overflow-hidden">
            <Logo className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{t("guest.loginTitle")}</h1>
          <p className="text-sm text-primary-foreground/80 mt-1">{t("guest.loginSubtitle")}</p>
        </div>
        <Card className="shadow-elevated border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Eye className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-semibold text-lg leading-tight">{t("guest.readOnly")}</h2>
                <p className="text-xs text-muted-foreground">{t("guest.enterCode")}</p>
              </div>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label htmlFor="code">{t("guest.code")}</Label>
                <Input id="code" className="mt-1 font-mono uppercase tracking-widest" maxLength={13}
                  value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t("guest.codePlaceholder")} />
              </div>
              {!alreadyAccepted && <TermsAcceptance checked={accepted} onChange={setAccepted} />}
              <Button type="submit" className="w-full h-11" disabled={busy || !accepted}>
                <Eye className="mr-2 h-4 w-4" /> {t("guest.access")}
              </Button>
            </form>
          </CardContent>
        </Card>
        <Link to="/" className="mt-4 w-full text-sm text-primary-foreground/90 hover:text-primary-foreground inline-flex items-center justify-center gap-2 py-2">
          <ArrowLeft className="h-4 w-4" /> {t("guest.backToLogin")}
        </Link>
      </div>
    </div>
  );
}
