import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronDown, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { fetchVersionPayload } from "@/lib/app-update-check";
import { normalizeTutorial, shouldShowTutorial } from "@/lib/tutorials";
import { readActivityPrefs, saveActivityPrefs } from "@/lib/activity-notifications";
import { EXTERNAL_LINK_PROPS, handleExternalLinkClick } from "@/lib/external-link";
import { useConnectionMode } from "@/lib/connection-mode";
import { useActivityPrefs } from "./ActivityNotifications";

/** Only when the SC is outside the agenda/editors. Never background push. */
export function TutorialVideoPrompt({ uid, role, enabled }: { uid: string | null; role: string | null; enabled: boolean }) {
  const { t } = useTranslation();
  const prefs = useActivityPrefs(uid), mode = useConnectionMode();
  const [closed, setClosed] = useState(false);
  const [dismissed, setDismissed] = useState("");
  const query = useQuery({ queryKey: ["tutorial-announcement", uid],
    enabled: !!uid && role === "superintendent" && enabled && prefs.videos && mode !== "offline",
    staleTime: 6 * 60 * 60 * 1000, retry: false,
    queryFn: async () => {
      const payload = await fetchVersionPayload();
      if (!payload) throw new Error("Publicação indisponível; próxima abertura tenta novamente.");
      return normalizeTutorial(payload.tutorial);
    },
  });
  const video = query.data ?? null;
  if (!uid || !enabled || mode === "offline" || !shouldShowTutorial(video, prefs, role) || !video || dismissed === `${uid}:${video.id}`) return null;
  const dismiss = () => {
    try { saveActivityPrefs(uid, { ...readActivityPrefs(uid), tutorialSeen: video.id }); }
    catch (err) { console.warn("[Vídeos] Não foi possível guardar a leitura:", err); toast.error(t("activityNotifications.saveError")); }
    setDismissed(`${uid}:${video.id}`);
  };
  return <aside aria-label={t("tutorialNotice.title")} className="fixed inset-x-3 bottom-4 z-[130] mx-auto max-w-md rounded-2xl border bg-card p-4 shadow-lg">
    <button type="button" aria-expanded={!closed} onClick={() => setClosed(v => !v)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-left">
      <PlayCircle className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="text-sm font-semibold">{t("tutorialNotice.title")}</span><ChevronDown className={`size-4 ${closed ? "-rotate-90" : ""}`} aria-hidden />
    </button>
    <div className={closed ? "hidden" : "mt-2 space-y-3"}>
      <div><p className="break-words text-sm font-medium">{video.title}</p>{video.description ? <p className="mt-1 break-words text-xs text-muted-foreground">{video.description}</p> : null}</div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={dismiss}>{t("tutorialNotice.later")}</Button>
        <a href={video.url} {...EXTERNAL_LINK_PROPS} className={buttonVariants({ size: "sm" })} onClick={e => {
          if (navigator.onLine === false) { e.preventDefault(); toast.message(t("tutorialNotice.offline")); return; }
          handleExternalLinkClick(e, video.url); dismiss();
        }}>{t("tutorialNotice.watch")}</a>
      </div>
    </div>
  </aside>;
}