import { VisitUpdateChip, usePendingVisitUpdates } from "@/components/visit-update/VisitUpdateChip";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useActiveVisit } from "@/hooks/use-active-visit";
import { useVisitAccess } from "@/hooks/use-visit-access";
import type { FeatureKey } from "@/lib/visit-features";
import { VisitFeatureOverridesButton } from "@/components/visit-features/VisitFeatureOverridesDialog";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { ChevronDown, BookOpen, Users, MapPin, UtensilsCrossed, Car, ClipboardList } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { writePref } from "@/lib/template-day-pills";
import { VisitProgramTopBar } from "./VisitProgramTopBar";
import { useGuideStep, GuideCard, GUIDE_RING } from "@/components/guide/GuidedAccess";
import { finishGuide } from "@/lib/first-run";

export const VISIT_PROGRAM_TABS = [
  { to: "/programa-ancioes", key: "elders", label: "Anciãos", icon: BookOpen },
  { to: "/pauta-ancioes", key: "agenda", label: "Pauta", icon: ClipboardList },
  { to: "/escala", key: "studies", label: "Companhia (Ministério)", icon: Users },
  { to: "/reunioes-discursos", key: "meetings", label: "Reuniões", icon: MapPin },
  { to: "/refeicoes", key: "meals", label: "Refeições", icon: UtensilsCrossed },
  { to: "/transporte", key: "transport", label: "Transporte", icon: Car },
] as const;

/** Recursos que mantêm cada pílula visível (basta um ligado). */
const TAB_FEATURES: Record<(typeof VISIT_PROGRAM_TABS)[number]["key"], FeatureKey[]> = {
  elders: ["elderProgram", "checklist"],
  agenda: ["agenda"],
  studies: ["studies"],
  meetings: ["field", "meetings"],
  meals: ["meals"],
  transport: ["transport"],
};

const TABS_FOLD_KEY = "visita-sc:program-tabs-closed";
export const VISIT_PROGRAM_PREF = "visita-sc:visit-program-tab";
export const VISIT_PROGRAM_PATHS: string[] = [...VISIT_PROGRAM_TABS.map((t) => t.to), "/checklist"];

/** Pílulas da aba única "Programa da visita". */
export function VisitProgramTabs() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    if (VISIT_PROGRAM_PATHS.includes(pathname)) writePref(VISIT_PROGRAM_PREF, pathname);
  }, [pathname]);
  // Recolher a faixa de pílulas: só o superintendente; preferência só neste aparelho.
  const { role } = useAuth();
  const isSuper = role === "superintendent";
  const [folded, setFolded] = useState(false);
  useEffect(() => { try { setFolded(localStorage.getItem(TABS_FOLD_KEY) === "1"); } catch { /* sem preferência */ } }, []);
  const fold = () => setFolded((v) => { try { localStorage.setItem(TABS_FOLD_KEY, v ? "0" : "1"); } catch { /* cheio */ } return !v; });
  // Recursos desligados pelo superintendente somem das pílulas (nada é apagado).
  const { visit } = useActiveVisit();
  const access = useVisitAccess(visit?.id);
  const navigate = useNavigate();
  const tabs = VISIT_PROGRAM_TABS.filter((x) => TAB_FEATURES[x.key].some((f) => access.on(f)));
  const firstOn = tabs[0]?.to;
  const currentOff = VISIT_PROGRAM_TABS.some((x) => x.to === pathname) && !tabs.some((x) => x.to === pathname);
  useEffect(() => {
    if (currentOff && firstOn) void navigate({ to: firstOn, replace: true });
  }, [currentOff, firstOn, navigate]);
  const current = tabs.find((x) => x.to === pathname);
  const pendingUpdates = usePendingVisitUpdates();
  // Acesso guiado, passo 3: explica, uma por vez, só as abas que esta conta enxerga.
  const guide = useGuideStep();
  const [guideIdx, setGuideIdx] = useState(0);
  const guideTab = guide === 3 ? tabs[Math.min(guideIdx, Math.max(0, tabs.length - 1))] : undefined;
  if (isSuper && folded) return (
    <>
    <button type="button" onClick={fold} aria-expanded={false} className="mb-2 flex w-full items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-left text-sm font-medium">
      {current ? <current.icon className="h-3.5 w-3.5 text-primary shrink-0" /> : null}
      <span className="flex-1 min-w-0 truncate">{current ? t(`visitProgram.tabs.${current.key}`, { defaultValue: current.label }) : t("visitProgram.title", { defaultValue: "Programa da visita" })}</span>
      <span className="sr-only">Mostrar abas</span>
      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
    </button>
    <VisitProgramTopBar />
    </>
  );
  return (
    <>
    {isSuper ? (
      <div className="mb-1 flex items-center justify-end gap-1">
        <VisitUpdateChip visitId={visit?.id} pending={pendingUpdates} className="mr-auto" />
        {visit ? <VisitFeatureOverridesButton visitId={visit.id} visitTitle={visit.title} /> : null}
        <button type="button" onClick={fold} aria-expanded={true} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-muted-foreground active:bg-muted">
          Recolher<ChevronDown className="h-3.5 w-3.5 rotate-180" />
        </button>
      </div>
    ) : null}
    <nav aria-label={t("visitProgram.title", { defaultValue: "Programa da visita" })} className="flex flex-wrap gap-1.5 mb-2">
      {tabs.map(({ to, key, label, icon: Icon }) => {
        const active = pathname === to;
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              active ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:bg-muted",
              guideTab?.key === key && GUIDE_RING,
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {t(`visitProgram.tabs.${key}`, { defaultValue: label })}
          </Link>
        );
      })}
    </nav>
    <VisitProgramTopBar />
    {guide === 3 ? (
      <GuideCard n={3} title={t("guide.programTitle")} onSkip={finishGuide}
        onBack={guideIdx > 0 ? () => setGuideIdx((i) => i - 1) : undefined}
        onNext={() => { if (guideIdx < tabs.length - 1) setGuideIdx((i) => i + 1); else finishGuide(); }}
        nextLabel={guideIdx < tabs.length - 1 ? t("guide.next") : t("guide.finish")}>
        {guideTab ? (
          <>
            {guideIdx === 0 ? <span className="block">{t("guide.programIntro")}</span> : null}
            <span className="mt-1 block font-medium text-foreground">{t(`guide.tabs.${guideTab.key}`)}</span>
            <span className="mt-1 block text-xs">{Math.min(guideIdx, tabs.length - 1) + 1} / {tabs.length}</span>
          </>
        ) : t("guide.noTabs")}
      </GuideCard>
    ) : null}
    </>
  );
}
