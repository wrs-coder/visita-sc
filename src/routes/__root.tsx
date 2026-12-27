import { describeError } from "@/lib/error-messages";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/sonner";
import { AppDialogsHost } from "@/components/ui/app-dialogs";
import { supabase } from "@/integrations/supabase/client";
import { PwaRegister } from "@/components/PwaRegister";
import { AppOriginDiagnostics } from "@/components/AppOriginDiagnostics";
import { AppUpdatePrompt } from "@/components/AppUpdatePrompt";
import { WhatsNewDialog } from "@/components/WhatsNewDialog";
import { TermsUpdateDialog } from "@/components/auth/TermsUpdateDialog";
import { ChunkErrorBoundary } from "@/components/ChunkErrorBoundary";
import { armBootGuard, markAppMounted } from "@/lib/boot-guard";
import { queryPersister, PERSIST_MAX_AGE, PERSIST_BUSTER } from "@/lib/query-persister";
import { flushQueue, startOfflineQueueAutoRetry, queueSize } from "@/lib/offline-queue";
import { readGuestSession } from "@/lib/guest-session";
import { startLocalWriteReconciler } from "@/lib/local-write";
import { ensureFreshSession, shouldWarnSessionExpired } from "@/lib/session-ready";
import { isOfflineMode } from "@/lib/connection-mode";
import { installNativeBackButton } from "@/lib/native-back-button";
import { toast } from "sonner";
import "@/i18n";
import "@/lib/theme";

// Rede de segurança: nunca mais uma tela preta sem explicação no app instalado.
armBootGuard();

function NotFoundComponent() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold">{t("common.notFoundTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("common.notFoundDesc")}
        </p>
        <a href="/" className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          {t("common.goHome")}
        </a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">{t("common.somethingWrong")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{describeError(error)}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
            {t("common.tryAgain")}
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Visita do SC" },
      { name: "description", content: "Aplicativo para organizar a Semana da Visita do Superintendente de Circuito: cronograma, escala de campo, refeições e checklist da congregação." },
      { name: "theme-color", content: "#1e3a8a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Visita SC" },
      { property: "og:title", content: "Visita do SC" },
      { name: "twitter:title", content: "Visita do SC" },
      { property: "og:description", content: "Aplicativo para organizar a Semana da Visita do Superintendente de Circuito: cronograma, escala de campo, refeições e checklist da congregação." },
      { name: "twitter:description", content: "Aplicativo para organizar a Semana da Visita do Superintendente de Circuito: cronograma, escala de campo, refeições e checklist da congregação." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/2Pcc719CF8OHWGlzZtireHW8YSA2/social-images/social-1778926410708-visita2sc26.webp" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/2Pcc719CF8OHWGlzZtireHW8YSA2/social-images/social-1778926410708-visita2sc26.webp" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/icon-192.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const { i18n } = useTranslation();
  const AUTH_USER_KEY = "visita-sc:last-auth-user";

  // Onda 7.9 — Sincroniza <html lang> com o idioma ativo (a11y / SR).
  useEffect(() => {
    const apply = (lng: string) => {
      const norm = (lng || "pt").toLowerCase();
      const map: Record<string, string> = { pt: "pt-BR", en: "en", es: "es" };
      document.documentElement.lang = map[norm.split("-")[0]] ?? norm;
    };
    apply(i18n.language);
    i18n.on("languageChanged", apply);
    return () => { i18n.off("languageChanged", apply); };
  }, [i18n]);

  useEffect(() => {
    const clearIdentityScopedCaches = () => {
      queryClient.clear();
      // Missão 05B: warm-up incremental fica preso ao user/cong anteriores.
      try { localStorage.removeItem("visita-sc:last-warmup"); } catch { /* noop */ }
      try { sessionStorage.removeItem("visita-sc:warmup-session"); } catch { /* noop */ }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      // Missão 05A — Persistência absoluta.
      // Offline: só processa SIGNED_IN.
      if (isOfflineMode() && event !== "SIGNED_IN") return;
      // Ignora eventos ruidosos que não trocam usuário.
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION" || event === "USER_UPDATED") return;
      // SIGNED_OUT espúrio (refresh-token recusado): preserva tudo.
      if (event === "SIGNED_OUT") {
        const deliberate = sessionStorage.getItem("visita-sc:logout-intent") === "1";
        if (!deliberate) return;
      }
      // Só invalida/limpa quando há troca real de identidade. Em WebView/APK,
      // SIGNED_IN pode disparar a cada abertura por restauração de token; limpar
      // aqui apagava o gate diário e reiniciava todo download offline.
      if (event === "SIGNED_IN") {
        const nextUserId = nextSession?.user?.id ?? null;
        if (!nextUserId) return;
        let previousUserId: string | null = null;
        try { previousUserId = localStorage.getItem(AUTH_USER_KEY); } catch { /* noop */ }
        const changedUser = !!previousUserId && previousUserId !== nextUserId;
        if (changedUser) clearIdentityScopedCaches();
        try { localStorage.setItem(AUTH_USER_KEY, nextUserId); } catch { /* noop */ }
        if (!previousUserId || changedUser) {
          router.invalidate();
          queryClient.invalidateQueries();
        }
        return;
      }

      if (event === "SIGNED_OUT") {
        clearIdentityScopedCaches();
        try { localStorage.removeItem(AUTH_USER_KEY); } catch { /* noop */ }
        router.invalidate();
      }
    });
    let sessionToastShown = false;
    const runFlushWithSession = async (label: string) => {
      try {
        const sess = await ensureFreshSession();
        if (!sess.ok) {
          const warnNow = () =>
            shouldWarnSessionExpired({
              reason: sess.reason,
              queued: queueSize(),
              isGuest: !!readGuestSession(),
              online: navigator.onLine !== false,
            });
          if (!warnNow() || sessionToastShown) return;
          // Rede costuma demorar 1-2s ao acordar: tenta de novo antes de avisar.
          await new Promise((r) => window.setTimeout(r, 3000));
          const retry = await ensureFreshSession();
          if (retry.ok) {
            await flushQueue();
            return;
          }
          console.warn("[session] sessão não renovada após nova tentativa:", label, retry.reason);
          if (
            shouldWarnSessionExpired({
              reason: retry.reason,
              queued: queueSize(),
              isGuest: !!readGuestSession(),
              online: navigator.onLine !== false,
            }) &&
            !sessionToastShown
          ) {
            sessionToastShown = true;
            toast.warning("Sessão expirada — faça login para sincronizar", {
              id: "session-expired",
              duration: 5000,
            });
          }
          return;
        }
        sessionToastShown = false;
        await flushQueue();
      } catch (e) {
        console.warn(`[${label}] flush`, e);
      }
    };

    const onOnline = () => { void runFlushWithSession("online"); };
    const onResume = () => { void runFlushWithSession("resume"); };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void runFlushWithSession("visible");
    };
    const onPageShow = (ev: PageTransitionEvent) => {
      if (ev.persisted) void runFlushWithSession("pageshow");
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("resume", onResume);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    // Rede crítica: rejeições não tratadas não devem matar a tela.
    const onUnhandled = (ev: PromiseRejectionEvent) => {
      const msg = String((ev.reason as { message?: string })?.message ?? ev.reason ?? "");
      if (/network|fetch|timeout|offline|failed/i.test(msg)) {
        ev.preventDefault();
        console.warn("[unhandledrejection] suprimido (rede):", msg);
      }
    };
    window.addEventListener("unhandledrejection", onUnhandled);
    // Tenta flush no boot (com session-ready) e arma auto-retry com backoff.
    void runFlushWithSession("boot");
    startOfflineQueueAutoRetry();
    // Pede ao sistema para não apagar os dados guardados no aparelho.
    void navigator.storage?.persist?.().catch(() => undefined);
    const stopReconciler = startLocalWriteReconciler();
    // Celular primeiro: sem download automático; só pelo botão Sincronizar.
    return () => {
      stopReconciler();
      subscription.unsubscribe();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("resume", onResume);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("unhandledrejection", onUnhandled);
    };
  }, [router, queryClient]);

  useEffect(() => { markAppMounted(); }, []);
  useEffect(() => {
    void installNativeBackButton(() => toast("Toque novamente para sair", { id: "exit-confirm", duration: 2000 }));
  }, []);

  return (
    <ChunkErrorBoundary>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: PERSIST_MAX_AGE,
        buster: PERSIST_BUSTER,
        dehydrateOptions: {
          shouldDehydrateQuery: (q) =>
            q.state.status === "success" &&
            !(Array.isArray(q.queryKey) && typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("auth")),
        },
      }}
    >
      <AuthProvider>
        <PwaRegister />
        <AppOriginDiagnostics />
        <AppUpdatePrompt />
        <WhatsNewDialog />
        <TermsUpdateDialog />
        <Outlet />
        <Toaster richColors position="top-center" />
        <AppDialogsHost />
      </AuthProvider>
    </PersistQueryClientProvider>
    </ChunkErrorBoundary>
  );
}
