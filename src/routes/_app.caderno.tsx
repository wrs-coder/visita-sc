// Anotações e Esboços do ancião (comissão de serviço): tudo fica só no aparelho,
// sem sincronizar. "Esboços" abre a tela própria dos anciãos (ElderOutlinesWorkspace).
import { createFileRoute, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isSuperintendentLocally } from "@/lib/local-role-guard";
import { useAuth } from "@/hooks/use-auth";
import { GuestWorkspace } from "@/components/guest-workspace/GuestWorkspace";
import { wsUserKey } from "@/lib/guest-workspace-store";
import { ElderOutlinesHost } from "@/components/elder-outlines/ElderOutlinesHost";
import { elderSpaceForUser } from "@/lib/elder-outlines-store";
import { cn } from "@/lib/utils";
import { ScreenGuide } from "@/components/guide/ScreenGuide";
import { BibleImportInvite } from "@/components/bible/BibleImportInvite";

type Tab = "notes" | "outlines";
const TAB_KEY = "elderNotebook.tab";

export const Route = createFileRoute("/_app/caderno")({
  // Só confere no aparelho: a tela abre sem internet. O superintendente tem as telas dele.
  beforeLoad: () => {
    if (isSuperintendentLocally() === true) throw redirect({ to: "/estudo-pessoal", search: {} });
  },
  head: () => ({ meta: [
    { title: "Anotações e Esboços — Visita SC" },
    { name: "description", content: "Anotações e esboços pessoais do ancião, guardados só neste aparelho." },
    { property: "og:title", content: "Anotações e Esboços — Visita SC" },
    { property: "og:description", content: "Anotações e esboços pessoais do ancião, guardados só neste aparelho." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NotebookPage,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p role="alert" className="p-6 text-center text-sm text-destructive">{error instanceof Error ? error.message : "Erro ao abrir a tela."}</p>
  ),
  notFoundComponent: () => <p className="p-6 text-center text-sm text-muted-foreground">Página não encontrada.</p>,
});

function NotebookPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("notes");
  useEffect(() => {
    try { if (localStorage.getItem(TAB_KEY) === "outlines") setTab("outlines"); } catch { /* */ }
  }, []);
  const choose = (v: Tab) => { setTab(v); try { localStorage.setItem(TAB_KEY, v); } catch { /* */ } };
  const pills: Array<{ id: Tab; label: string }> = [
    { id: "notes", label: t("guestWs.notes", { defaultValue: "Anotações" }) },
    { id: "outlines", label: t("guestWs.outlines", { defaultValue: "Esboços" }) },
  ];
  return (
    <div className="space-y-3">
      <h1 className="sr-only">{t("guestWs.myNotebook", { defaultValue: "Anotações e Esboços" })}</h1>
      <div role="tablist" data-guide="study-tabs" className="flex w-full rounded-full border bg-background p-0.5">
        {pills.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={tab === p.id} onClick={() => choose(p.id)}
            className={cn("flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition", tab === p.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
            {p.label}
          </button>
        ))}
      </div>
      <ScreenGuide id="notes" />
      {!user ? null : tab === "outlines"
        ? <><BibleImportInvite variant="account" /><ElderOutlinesHost space={elderSpaceForUser(user.id)} wsKey={wsUserKey(user.id)} /></>
        : <GuestWorkspace key={tab} section={tab} storageKey={wsUserKey(user.id)} hideSettings />}
    </div>
  );
}
