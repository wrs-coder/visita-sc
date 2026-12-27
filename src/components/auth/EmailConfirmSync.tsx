import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { syncConfirmedEmail } from "@/lib/auth.functions";
import { isOfflineMode } from "@/lib/connection-mode";
import { clearEmailConfirmPending, isEmailConfirmPending } from "@/lib/email-confirm";

/** Depois do link de confirmação: na primeira entrada com internet, grava o e-mail no cadastro. */
export function EmailConfirmSync() {
  const { user, refresh } = useAuth();
  const { t } = useTranslation();
  const sync = useServerFn(syncConfirmedEmail);
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !isEmailConfirmPending() || isOfflineMode()) return;
    let alive = true;
    void (async () => {
      try {
        const r = await sync();
        if (!r.ok) return; // tenta de novo na próxima abertura
        clearEmailConfirmPending();
        if (!alive) return;
        if (r.changed) await refresh();
        toast.success(t("login.emailConfirmedDone"));
      } catch (err) {
        console.warn("[e-mail] Conclusão da confirmação adiada:", err);
      }
    })();
    return () => { alive = false; };
  }, [userId, sync, refresh, t]);
  return null;
}
