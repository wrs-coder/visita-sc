import { APP_VERSION_CODE } from "@/lib/app-update-check";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DEVICE_SYNC_EVENT, readDeviceSyncReport, type DeviceSyncReport } from "@/lib/device-sync";
import { version } from "../../package.json";

/** Displays an existing device report only; never initiates a sync or network read. */
export function SidebarSyncInfo({ userId }: { userId: string | undefined }) {
  const { t, i18n } = useTranslation();
  const [report, setReport] = useState<DeviceSyncReport | null>(null);
  useEffect(() => {
    const update = () => setReport(readDeviceSyncReport(userId));
    update();
    window.addEventListener(DEVICE_SYNC_EVENT, update);
    return () => window.removeEventListener(DEVICE_SYNC_EVENT, update);
  }, [userId]);
  const incomplete = report && (report.aborted || report.remaining > 0 || report.tablesFailed.length > 0 || report.screensFailed > 0);
  return (
    <div className="mx-3 mt-2 border-t border-sidebar-border pt-3 pb-2 space-y-1 text-xs text-sidebar-foreground/70">
      <p>{t("about.versionLine", { version, build: APP_VERSION_CODE })}</p>
      <p>{t("support.lastFullSync")}</p>
      <p>{report && Number.isFinite(report.at) ? new Date(report.at).toLocaleString(i18n.language, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : t("support.noSyncRecord")}</p>
      {incomplete && <p>{t("support.syncIncomplete")}</p>}
    </div>
  );
}
