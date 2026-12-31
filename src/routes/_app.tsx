import { ActivityNotificationHost } from "@/components/reminders/ActivityNotifications";
import { startLiveSync } from "@/lib/live-sync";
import { useQueryClient } from "@tanstack/react-query";
import { VISIT_PROGRAM_PATHS } from "@/components/visit-week/VisitProgramTabs";
import { useHideOnScroll } from "@/lib/use-hide-on-scroll";
import { createFileRoute, Outlet, Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useActiveCongregation } from "@/hooks/use-active-congregation";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  UtensilsCrossed,
  ListChecks,
  Lock,
  LogOut,
  Menu,
  Building2,
  Car,
  FileStack,
  MapPin,
  UserCircle,
  Plane,
  ChevronDown,
  Layers,
  ClipboardList,
  BookOpen,
  FileText,
  Heart,
  Trash2,

} from "lucide-react";
import { Logo } from "@/components/Logo";
import { lazy, Suspense, useEffect, useState } from "react";
import { startPackageAutoSync } from "@/lib/visit-packages";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SyncButton } from "@/components/SyncButton";
import { CloudStatusBanner } from "@/components/CloudStatusBanner";
import { SyncPausedBanner } from "@/components/SyncPausedBanner";
import { useActionQueueFlush } from "@/hooks/use-action-queue";
import { RefusedActionsBanner } from "@/components/RefusedActionsBanner";
import { SupportDeveloperDialog, SupportSidebarTile } from "@/components/SupportDeveloper";
import { SidebarSyncInfo } from "@/components/SidebarSyncInfo";
import { dismissSupportNudge } from "@/lib/support-nudge";
import { ChunkErrorBoundary } from "@/components/ChunkErrorBoundary";
import { CommandPalette } from "@/components/CommandPalette";
import { GraduationCap, HelpCircle } from "lucide-react";
import { setActiveContext } from "@/lib/active-context";
import { useOutlinesSync } from "@/hooks/use-outlines-sync";
import { accentForPath, accentStyle } from "@/lib/route-accent";
import { RouteTransition } from "@/components/RouteTransition";
import { useOfflineWarmup } from "@/hooks/use-offline-warmup";
import { OfflineReadyBadge } from "@/components/OfflineReadyBadge";
import { RouteAnnouncer } from "@/components/RouteAnnouncer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OfflineStatusTile, useOfflineAttention } from "@/components/OfflineStatusBar";
import { VisitTemplateReminder } from "@/components/VisitTemplateReminder";
import { CircuitSwitcher } from "@/components/account/CircuitSwitcher";
import { DeviceHeartbeat } from "@/components/account/DeviceHeartbeat";
import { EmailConfirmSync } from "@/components/auth/EmailConfirmSync";
import { ProfileGuideAuto } from "@/components/guide/ProfileGuideAuto";
import { useCircuits } from "@/hooks/use-circuits";
import { useFocusChrome } from "@/lib/focus-chrome";
import { pageTitleKey } from "@/lib/page-titles";


import { VisitUpdateHost } from "@/components/visit-update/VisitUpdateHost";
const MeetingFloatHost = lazy(() => import("@/components/meeting/MeetingFloatHost"));

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }> };
type NavSection = { id: string; label: string; items: NavItem[]; collapsible?: boolean };

function AppLayout() {
  const { loading, user, role, needsOnboarding, signOut, congregation, profile } = useAuth();
  const liveQueryClient = useQueryClient();
  const liveRouter = useRouter();
  useEffect(() => {
    if (!user?.id) return;
    return startLiveSync(user.id, () => {
      void liveQueryClient.invalidateQueries();
      void liveRouter.invalidate();
    });
  }, [user?.id, liveQueryClient, liveRouter]);
  const activeCong = useActiveCongregation();
  const nav = useNavigate();
  const location = useLocation();
  const focusChrome = useFocusChrome();
  const { t } = useTranslation();
  const titleKey = pageTitleKey(location.pathname);
  // Cronograma mostra o nome do circuito cadastrado no perfil, quando existir.
  // Circuitos do superintendente; com mais de um, vale o ativo neste aparelho.
  const circuits = useCircuits({ load: true });
  const circuitName = circuits.name ?? undefined;
  const pageTitle = location.pathname.startsWith("/cronograma") && circuitName
    ? circuitName
    : titleKey ? (t(titleKey) as string) : null;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const offlineAttention = useOfflineAttention();
  const [supportOpen, setSupportOpen] = useState(false);
  useActionQueueFlush();
  // Seções do menu recolhidas (preferência local do aparelho).
  const [closedSections, setClosedSections] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem("visita-sc:nav-closed") || "[]");
      if (Array.isArray(v)) setClosedSections(v.filter((x) => typeof x === "string"));
    } catch { /* ignore */ }
  }, []);
  const toggleSection = (id: string) => {
    setClosedSections((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem("visita-sc:nav-closed", JSON.stringify(next)); } catch { /* quota */ }
      return next;
    });
  };

  // auto:false → o sync de Esboços Pessoais só roda sob demanda (botão de
  // sincronização, Salvar de uma nota ou diálogo de Nuvem). Edições locais
  // (criar, mover, reordenar, excluir) ficam apenas no aparelho até o
  // utilizador pedir para sincronizar.
  const syncOutlines = useOutlinesSync({ auto: false });

  // Onda 7.4 — Warm-up offline silencioso após o login (idle, 1x/6h por aba).
  useOfflineWarmup();

  // Prepara a Bíblia ativa em segundo plano, só depois do login concluído
  // e com o aparelho ocioso. Erros são ignorados (balão funciona como antes).
  const bibleWarmUserId = !loading && user ? user.id : null;
  useEffect(() => {
    if (!bibleWarmUserId) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const run = () => {
        if (cancelled) return;
        import("@/lib/bible-notes-store")
          .then(async (m) => {
            const lib = await m.getActiveLibrary();
            if (!cancelled && lib) await m.getChapterFromLibrary(lib.id, "B43", 1);
          })
          .catch(() => { /* ignore */ });
      };
      const idle = (window as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
      if (idle) idle(run); else run();
    }, 4000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [bibleWarmUserId]);


  const openSupport = () => {
    setMobileMenuOpen(false);
    dismissSupportNudge();
    // espera o Sheet fechar antes de abrir o Dialog (evita conflito de foco/overlay)
    setTimeout(() => setSupportOpen(true), 50);
  };

  // Fecha automaticamente o menu lateral em mobile ao trocar de rota.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Mantém o contexto ativo global em sincronia para a fila offline.
  useEffect(() => (role === "superintendent" ? startPackageAutoSync(user?.id) : undefined), [role, user?.id]);
  useEffect(() => {
    setActiveContext({ congregationId: activeCong?.id ?? null, userId: user?.id ?? null });
  }, [activeCong?.id, user?.id]);

  const redirectTo: string | null =
    !loading && !user
      ? "/"
      : !loading && needsOnboarding && location.pathname !== "/onboarding"
        ? "/onboarding"
        : null;

  useEffect(() => {
    if (redirectTo) nav({ to: redirectTo });
  }, [redirectTo, nav]);

  const headerHidden = useHideOnScroll(mobileMenuOpen, location.pathname);

  if (loading || redirectTo) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // Bloqueio de membros comuns quando a congregação está inativa.
  const blocked = role !== "superintendent" && congregation && congregation.is_active === false;
  const displayedCongregationName =
    role === "superintendent" ? activeCong?.name : (activeCong?.name ?? congregation?.name);

  const sections: NavSection[] = [
    {
      id: "principal",
      label: t("sidebar.sectionPrincipal"),
      items: [
        { to: "/dashboard", label: t("sidebar.home"), icon: LayoutDashboard },
        ...(role === "superintendent"
          ? [
              { to: "/configuracoes", label: circuitName || t("circuit.fallbackTitle"), icon: CalendarDays },
            ]
          : []),
        ...(role === "superintendent"
          ? [
              { to: "/consideracoes-campo", label: t("sidebar.personalOutlines"), icon: FileText },
              { to: "/estudo-pessoal", label: t("sidebar.studyNotes", { defaultValue: "Estudo e Anotações" }), icon: GraduationCap },
              { to: "/notas", label: t("sidebar.privateNotes"), icon: Lock },
            ]
          : []),
        // Ancião: anotações e esboços pessoais, guardados só no aparelho.
        ...(role === "elder"
          ? [{ to: "/caderno", label: t("guestWs.myNotebook", { defaultValue: "Anotações e Esboços" }), icon: FileText }]
          : []),
      ],
    },
    {
      id: "visita",
      label: t("sidebar.sectionVisita"),
      items: [
        ...(role === "superintendent" || role === "elder"
          ? [{ to: "/resumo-semana", label: t("sidebar.weekSummary"), icon: ClipboardList }]
          : []),
        ...(role === "superintendent"
          ? [{ to: "/comunicacao-casal", label: t("sidebar.coupleMessages"), icon: Heart }]
          : []),
        { to: "/programa-visita", label: t("sidebar.visitProgram", { defaultValue: "Programa da visita" }), icon: BookOpen },
      ],
    },


    {
      id: "modelos",
      label: t("sidebar.sectionModelos"),
      items: [
        ...(role === "superintendent"
          ? [
              { to: "/modelos", label: t("sidebar.visitTemplates"), icon: FileStack },
            ]
          : []),
        { to: "/perfil", label: t("sidebar.myProfile"), icon: UserCircle },
      ],
    },
  ].filter((s) => s.items.length > 0);

  const isActiveLink = (to: string) =>
    location.pathname === to ||
    (to === "/programa-visita" && VISIT_PROGRAM_PATHS.includes(location.pathname)) ||
    (to === "/configuracoes" && (location.pathname.startsWith("/congregacoes") || location.pathname.startsWith("/cronograma"))) || (to !== "/dashboard" && location.pathname.startsWith(to));

  const LinkItem = ({ it, onClick }: { it: NavItem; onClick?: () => void }) => {
    const active = isActiveLink(it.to);
    const Icon = it.icon;
    return (
      <Link
        to={it.to}
        onClick={() => {
          // Navegação somente-cache: não dispara refetch ao Supabase.
          // Sync acontece apenas via botão "Sincronizar" ou pull-to-refresh.
          onClick?.();
        }}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon className="h-4 w-4" /> {it.label}
      </Link>
    );
  };

  const SectionHeader = ({ id, label, open }: { id: string; label: string; open: boolean }) => (
    <button
      type="button"
      onClick={() => toggleSection(id)}
      aria-expanded={open}
      className="w-full flex items-center justify-between rounded-md hover:bg-sidebar-accent/40 transition"
    >
      <SectionLabel>{label}</SectionLabel>
      <ChevronDown className={cn("h-3.5 w-3.5 mr-2 opacity-60 transition-transform", open && "rotate-180")} aria-hidden="true" />
    </button>
  );

  const Nav = ({ onClick }: { onClick?: () => void }) => (
    <nav className="space-y-5">
      {sections.map((sec) => {
        const open = !closedSections.includes(sec.id);
        if (sec.collapsible) {
          // "Modelos de Base" — accordion com os 3 itens de modelos; perfil fica fora, abaixo.
          const modelItems = sec.items.filter((i) => i.to !== "/perfil");
          const perfil = sec.items.find((i) => i.to === "/perfil");
          const anyActive = modelItems.some((i) => isActiveLink(i.to));
          return (
            <div key={sec.id} className="space-y-1">
              <SectionHeader id={sec.id} label={sec.label} open={open} />
              {open && modelItems.length > 0 && (
                <Collapsible defaultOpen={anyActive}>
                  <CollapsibleTrigger
                    className={cn(
                      "group w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition",
                      "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Layers className="h-4 w-4" /> {t("sidebar.baseTemplates")}
                    </span>
                    <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pl-3 mt-1 space-y-1">
                    {modelItems.map((it) => (
                      <LinkItem key={it.to} it={it} onClick={onClick} />
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              )}
              {open && perfil && <LinkItem it={perfil} onClick={onClick} />}
              {open && <SidebarSyncInfo userId={user?.id} />}
            </div>
          );
        }
        const hasPerfil = sec.items.some((i) => i.to === "/perfil");
        return (
          <div key={sec.id} className="space-y-1">
            <SectionHeader id={sec.id} label={sec.label} open={open} />
            {open && sec.items.map((it) => (
              <LinkItem key={it.to} it={it} onClick={onClick} />
            ))}
            {open && hasPerfil && <SidebarSyncInfo userId={user?.id} />}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Onda 6.6 — Skip-to-content (WCAG 2.4.1). */}
      <a href="#main-content" className="skip-to-content">
        {t("a11y.skipToContent", { defaultValue: "Pular para o conteúdo" })}
      </a>
      {/* Onda 7.9 — Anunciador SR-only de mudança de rota. */}
      <RouteAnnouncer pathname={location.pathname} />
      {/* Mobile top bar */}
      <header className={cn("lg:hidden sticky top-0 z-30 bg-primary text-primary-foreground shadow-sm safe-top safe-x transition-transform duration-200 will-change-transform", headerHidden && "-translate-y-full", focusChrome && "hidden")}>
        <div className="flex items-center justify-between px-3 h-14">
          <div className="flex items-center gap-2">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  className="relative p-2 -ml-2 rounded-md hover:bg-primary-foreground/10"
                  aria-label={t("a11y.openMenu", { defaultValue: "Abrir menu de navegação" })}
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                  {offlineAttention && <span aria-hidden="true" className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-warning ring-2 ring-primary" />}
                </button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="bg-sidebar text-sidebar-foreground border-0 p-0 w-72 flex flex-col h-full"
              >
                <SheetTitle className="sr-only">{t("sidebar.menu")}</SheetTitle>
                <div className="shrink-0">
                  <SidebarHeader
                    congregationName={displayedCongregationName}
                    userName={profile?.full_name ?? null}
                    role={role}
                    circuit={circuitName ?? null}
                  />
                </div>
                <div className="p-3 pb-0 grid grid-cols-4 gap-2">
                  <ThemeToggle variant="sidebar" />
                  <SupportSidebarTile onClick={openSupport} />
                  <OfflineStatusTile />
                </div>
                <div className="p-3 flex-1 overflow-y-auto overscroll-contain safe-bottom-content">
                  <Nav onClick={() => setMobileMenuOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
            {pageTitle ? (
              <span className="min-w-0 truncate text-base font-semibold" aria-hidden="true">{pageTitle}</span>
            ) : (
              <div className="flex items-center gap-2">
                <Logo className="h-6 w-6" />
                <span className="font-semibold text-sm truncate">
                  {displayedCongregationName ?? circuitName ?? t("login.appTitle")}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <CircuitSwitcher />
            <OfflineReadyBadge />
            <span data-guide="home-sync" className="inline-flex"><SyncButton onSync={syncOutlines} /></span>
            <Link to="/ajuda" className="p-2 rounded-md hover:bg-white/10" aria-label="Ajuda" title="Ajuda">
              <HelpCircle className="h-5 w-5" />
            </Link>
            {role === "superintendent" && (
              <Link
                to="/lixeira"
                className="p-2 rounded-md hover:bg-white/10"
                aria-label={t("sidebar.trash", { defaultValue: "Lixeira" })}
                title={t("sidebar.trash", { defaultValue: "Lixeira" })}
              >
                <Trash2 className="h-4 w-4" />
              </Link>
            )}
            <button
              onClick={() => {
                signOut().then((ok) => { if (ok) nav({ to: "/" }); });
              }}
              className="p-2 rounded-md hover:bg-white/10"
              aria-label={t("sidebar.logout")}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="lg:flex">
        {/* Menu lateral fixo: iPad/tablet na horizontal e computador (no vertical usa a barra do celular). */}
        <aside className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-sidebar text-sidebar-foreground safe-top safe-bottom">
          <div className="shrink-0">
            <SidebarHeader
              congregationName={displayedCongregationName}
              userName={profile?.full_name ?? null}
              role={role}
              circuit={circuitName ?? null}
            />
            <CircuitSwitcher className="mx-5 my-3" />
          </div>
          <div className="p-3 pb-0 grid grid-cols-4 gap-2">
            <ThemeToggle variant="sidebar" />
            <SupportSidebarTile onClick={openSupport} />
            <OfflineStatusTile />
          </div>
          <div className="p-3 flex-1 overflow-y-auto overscroll-contain min-h-0">
            <Nav />
          </div>
          <div className="p-3 border-t border-sidebar-border space-y-2">
            <div className="px-1 flex items-center justify-between">
              <SyncButton onSync={syncOutlines} className="flex-1 justify-start text-sidebar-foreground hover:bg-sidebar-accent/60 px-3 py-2 rounded-md" />
              {role === "superintendent" && (
                <Link
                  to="/lixeira"
                  className="p-2 rounded-md text-sidebar-foreground hover:bg-sidebar-accent/60"
                  aria-label={t("sidebar.trash", { defaultValue: "Lixeira" })}
                  title={t("sidebar.trash", { defaultValue: "Lixeira" })}
                >
                  <Trash2 className="h-4 w-4" />
                </Link>
              )}
              <OfflineReadyBadge className="text-sidebar-foreground/80" />
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent/60"
              onClick={() => signOut().then((ok) => { if (ok) nav({ to: "/" }); })}
            >
              <LogOut className="mr-2 h-4 w-4" /> {t("sidebar.logout")}
            </Button>
          </div>
        </aside>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 lg:ml-64 xl:ml-72 min-w-0 max-w-full overflow-x-hidden focus:outline-none"
          style={accentStyle(accentForPath(location.pathname))}
        >
          {pageTitle && !focusChrome && (
            <div className="sticky top-0 z-20 hidden h-12 items-center border-b bg-background/90 px-8 backdrop-blur lg:flex safe-top" aria-hidden="true">
              <span className="truncate text-base font-semibold">{pageTitle}</span>
            </div>
          )}
          {!focusChrome && <CloudStatusBanner />}
          <SyncPausedBanner hidden={focusChrome} />
          <RefusedActionsBanner hidden={focusChrome} />
          <div className="max-w-5xl mx-auto px-3 pt-3 min-[400px]:px-4 md:pt-5 lg:pt-8 safe-bottom-content content-x min-w-0">

            {blocked ? (
              <div className="min-h-[60vh] flex items-center justify-center">
                <Card className="max-w-md w-full border-primary/20">
                  <CardContent className="p-8 text-center space-y-3">
                    <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                      <Lock className="h-7 w-7" />
                    </div>
                    <h2 className="text-lg font-semibold">{t("sidebar.blockedTitle")}</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("sidebar.blockedDesc")}
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <ChunkErrorBoundary>
                <RouteTransition pathname={location.pathname}>
                  {/* Trocar de circuito recarrega a tela aberta com os dados do circuito escolhido. */}
                  <Outlet key={circuits.multi ? circuits.activeId ?? "one" : "one"} />
                </RouteTransition>
              </ChunkErrorBoundary>
            )}
          </div>
        </main>
      </div>
      <SupportDeveloperDialog open={supportOpen} onOpenChange={setSupportOpen} />
      <CommandPalette />
      {role === "superintendent" && user && <Suspense fallback={null}><MeetingFloatHost userId={user.id} /></Suspense>}
      <VisitTemplateReminder userId={user?.id ?? null} enabled={role === "superintendent"} />
      {role === "superintendent" && <VisitUpdateHost />}
      <ActivityNotificationHost />
      <DeviceHeartbeat />
      <EmailConfirmSync />
      <ProfileGuideAuto />
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">
      {children}
    </div>
  );
}

function SidebarHeader({
  congregationName,
  userName,
  role,
  circuit,
}: {
  congregationName?: string;
  userName: string | null;
  role: string | null;
  circuit?: string | null;
}) {
  const { t } = useTranslation();
  const title =
    role === "superintendent"
      ? circuit?.trim() || congregationName || t("sidebar.circuitNotSet")
      : (congregationName ?? t("sidebar.noCongregation"));
  return (
    <div className="p-5 border-b border-sidebar-border">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center overflow-hidden">
          <Logo className="h-7 w-7" />
        </div>
        <div className="text-xs uppercase tracking-wider opacity-70">{t("sidebar.appName")}</div>
      </div>
      <div className="font-semibold leading-tight truncate">{title}</div>
      {role === "superintendent" && congregationName && (
        <div className="text-[11px] opacity-75 mt-0.5 truncate">
          {t("sidebar.active")}: <span className="font-medium">{congregationName}</span>
        </div>
      )}
      <div className="text-xs opacity-80 mt-1 truncate">{userName ?? ""}</div>
      <div className="mt-2 inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/15">
        {role === "superintendent" ? t("sidebar.roleSuper") : role === "elder" ? t("sidebar.roleElder") : "—"}
      </div>
    </div>
  );
}
