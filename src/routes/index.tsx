import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { LoginForm } from "@/components/auth/LoginForm";
import { readGuestSession } from "@/lib/guest-session";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { initialEmailConfirmReturn, markEmailConfirmPending, type EmailConfirmReturn } from "@/lib/email-confirm";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visita SC — Acesso ao programa de visitas" },
      { name: "description", content: "Acesse o Visita SC para consultar e organizar a programação das visitas de circuito." },
      { property: "og:title", content: "Visita SC — Acesso ao programa de visitas" },
      { property: "og:description", content: "Acesse o Visita SC para consultar e organizar a programação das visitas de circuito." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  const { loading, user, needsOnboarding, role } = useAuth();
  const [guestCode, setGuestCode] = useState<string | null | undefined>(undefined);

  // Retorno do link de confirmação de e-mail: aviso na entrada; a gravação conclui ao entrar.
  const [emailReturn, setEmailReturn] = useState<EmailConfirmReturn>("none");

  useEffect(() => {
    setGuestCode(readGuestSession()?.code ?? null);
    const ret = initialEmailConfirmReturn();
    if (ret === "none") return;
    if (ret === "confirmed") markEmailConfirmPending();
    setEmailReturn(ret);
    try { window.history.replaceState(null, "", window.location.pathname); } catch { /* endereço fica como está */ }
  }, []);

  if (loading || guestCode === undefined) return <FullLoader />;
  if (user) {
    if (needsOnboarding) return <Navigate to="/onboarding" />;
    // Superintendente e todo ancião cadastrado abrem no Painel (com ou sem internet).
    const goDashboard = role === "superintendent" || role === "elder";
    return <Navigate to={goDashboard ? "/dashboard" : "/cronograma"} />;
  }
  if (guestCode) return <Navigate to="/visitante/painel" />;
  return (
    <>
      {emailReturn !== "none" && <EmailReturnNotice kind={emailReturn} onClose={() => setEmailReturn("none")} />}
      <LoginForm />
    </>
  );
}

function EmailReturnNotice({ kind, onClose }: { kind: Exclude<EmailConfirmReturn, "none">; onClose: () => void }) {
  const { t } = useTranslation();
  const ok = kind === "confirmed";
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div className="fixed inset-x-0 top-0 z-50 flex justify-center p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <div role="status" className="grid w-full max-w-md grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-2xl border bg-card p-3 text-card-foreground shadow-elevated">
        <Icon className={ok ? "mt-0.5 h-5 w-5 shrink-0 text-primary" : "mt-0.5 h-5 w-5 shrink-0 text-destructive"} />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{t(ok ? "login.emailConfirmed" : "login.emailLinkExpired")}</p>
          <p className="text-xs text-muted-foreground">{t(ok ? "login.emailConfirmedDesc" : "login.emailLinkExpiredDesc")}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("login.emailNoticeClose")} className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function FullLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}
