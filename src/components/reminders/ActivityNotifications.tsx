import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useConnectionMode } from "@/lib/connection-mode";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CollapseProvider, CollapseIdToggle, CollapseBody } from "@/components/ui/collapsible-blocks";
import { Switch } from "@/components/ui/switch";
import { ACTIVITY_PREFS_EVENT, activityKinds, advanceActivity, defaultActivityPrefs, fetchActivity, readActivityPrefs, saveActivityPrefs, toggleActivity, unreadActivity, type ActivityPrefs } from "@/lib/activity-notifications";
import { requestReminderPermission, isRemindersSupported, sendActivityNotification } from "@/lib/event-reminders";

export function useActivityPrefs(uid: string | null) {
  const [prefs, setPrefs] = useState<ActivityPrefs>(() => ({ ...defaultActivityPrefs(), videos: false }));
  useEffect(() => {
    const read = () => setPrefs(uid ? readActivityPrefs(uid) : defaultActivityPrefs());
    read(); window.addEventListener(ACTIVITY_PREFS_EVENT, read);
    return () => window.removeEventListener(ACTIVITY_PREFS_EVENT, read);
  }, [uid]);
  return prefs;
}
/** Mounted once for the SC, in every authenticated screen. */
export function ActivityNotificationHost() {
  const { user, role } = useAuth();
  const uid = role === "superintendent" ? user?.id ?? null : null;
  const prefs = useActivityPrefs(uid), mode = useConnectionMode();
  const qc = useQueryClient(), nav = useNavigate(), { t } = useTranslation();
  const query = useQuery({ queryKey: ["owner-activity", uid, prefs], enabled: !!uid && mode !== "offline" && (prefs.confirmation || prefs.access),
    queryFn: () => fetchActivity(uid!, prefs), retry: false, staleTime: 0, refetchOnWindowFocus: "always", refetchOnMount: "always", refetchOnReconnect: "always" });
  const seen = useRef(new Set<number>());
  useEffect(() => { seen.current.clear(); }, [uid]);
  useEffect(() => {
    if (!uid || !query.data?.length || document.visibilityState === "hidden") return;
    let next = readActivityPrefs(uid), changed = false;
    for (const kind of activityKinds) {
      const rows = unreadActivity(query.data, next, kind).filter(r => !seen.current.has(r.id));
      if (!rows.length) continue;
      rows.forEach(r => seen.current.add(r.id));
      const title = t(`activityNotifications.${kind}Count`, { count: rows.length });
      const last = rows[rows.length - 1]!;
      const description = rows.length === 1 ? `${last.person_name} · ${last.context_name}` : t("activityNotifications.seeDetails");
      toast(title, { description, duration: 8000, action: { label: t("activityNotifications.view"), onClick: () => void nav({ to: "/congregacoes" }) } });
      void sendActivityNotification(title, description).catch(err => console.warn("[Avisos] Notificação do aparelho:", err));
      next = advanceActivity(next, rows, kind); changed = true;
    }
    if (changed) { try { saveActivityPrefs(uid, next); } catch (err) { console.warn("[Avisos] Posição de leitura:", err); } }
  }, [uid, query.data, nav, t]);
  useEffect(() => {
    if (query.error) console.warn("[Avisos] Nuvem indisponível; próxima abertura tenta de novo:", query.error);
  }, [query.error]);
  useEffect(() => {
    if (!uid || mode === "offline" || !(prefs.confirmation || prefs.access)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void qc.invalidateQueries({ queryKey: ["owner-activity", uid] }), 500);
    };
    const channel = supabase.channel(`activity-${uid}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "owner_activity_notifications", filter: `superintendent_id=eq.${uid}` }, refresh)
      .subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("visita-sc:screen-synced", refresh);
    return () => { document.removeEventListener("visibilitychange", visible); clearTimeout(timer); void supabase.removeChannel(channel); window.removeEventListener("visita-sc:screen-synced", refresh); };
  }, [uid, mode, prefs.confirmation, prefs.access, qc]);
  return null;
}

export function ActivityNotificationSettings({ uid }: { uid: string }) {
  const prefs = useActivityPrefs(uid), { t } = useTranslation();
  return <CollapseProvider scope="activity-notifications"><Card className="shadow-card">
    <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Bell className="h-4 w-4 text-primary"/><span className="flex-1">{t("activityNotifications.title")}</span><CollapseIdToggle id="card"/></CardTitle></CardHeader>
    <CollapseBody id="card"><CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("activityNotifications.description")}</p>
      <div className="divide-y rounded-xl border">
        {activityKinds.map(kind => <label key={kind} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3">
          <span className="min-w-0 text-sm">{t(`activityNotifications.${kind}`)}</span>
          <Switch aria-label={t(`activityNotifications.${kind}`)} checked={prefs[kind]} onCheckedChange={async on => {
            try {
              saveActivityPrefs(uid, toggleActivity(readActivityPrefs(uid), kind, on, new Date().toISOString()));
              if (on && await isRemindersSupported() && !(await requestReminderPermission())) toast.message(t("activityNotifications.inAppOnly"));
            } catch (err) { console.error("[Avisos] Preferências:", err); toast.error(t("activityNotifications.saveError")); }
          }}/>
        </label>)}
        <label className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3">
          <span className="min-w-0 text-sm">{t("activityNotifications.videos")}</span>
          <Switch aria-label={t("activityNotifications.videos")} checked={prefs.videos} onCheckedChange={on => {
            try { saveActivityPrefs(uid, { ...readActivityPrefs(uid), videos: on }); }
            catch (err) { console.error("[Avisos] Preferências de vídeos:", err); toast.error(t("activityNotifications.saveError")); }
          }} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t("activityNotifications.deviceHint")}</p>
    </CardContent></CollapseBody>
  </Card></CollapseProvider>;
}
