import { classifyError, describeError } from "@/lib/error-messages";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isOrgEmail } from "@/lib/email-rules";
import { emailConfirmRedirect } from "@/lib/email-confirm";
import { isNativeApp } from "@/lib/api-origin";
import { syncConfirmedEmail } from "@/lib/auth.functions";
import { isOfflineMode } from "@/lib/connection-mode";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { isFirstRunPending, finishFirstRun, setGuideStep, finishGuide, stepAfterName } from "@/lib/first-run";
import { useGuideStep, GuideCard, GUIDE_RING } from "@/components/guide/GuidedAccess";
import { GuestDataDialog } from "@/components/guest-workspace/GuestDataDialog";
import { LAST_BACKUP_KEY } from "@/components/guest-workspace/GuestWorkspace";
import { wsUserKey } from "@/lib/guest-workspace-store";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";
import { ActivityNotificationSettings } from "@/components/reminders/ActivityNotifications";
import { ReminderSettingsCard } from "@/components/reminders/EventReminders";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useAutoBackup } from "@/hooks/use-auto-backup";
import { supabase } from "@/integrations/supabase/client";
import { exportFullBackup, restoreFullBackup } from "@/lib/backup.functions";
import { dumpClientBackup, restoreClientBackup } from "@/lib/backup-client";
import { packBackupZip, unpackBackupZip, looksLikeZip } from "@/lib/backup-package";
import { saveBlob, readJsonFile, pickFile } from "@/lib/share";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { User as UserIcon, Mail, KeyRound, ShieldCheck, Download, Upload, Loader2, ChevronDown, Globe, Languages, UserCircle2, Maximize2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { setImmersivePref, useImmersivePref } from "@/lib/immersive";
import { SupportDeveloperContent } from "@/components/SupportDeveloper";
import { SupportHeart } from "@/components/SupportHeart";
import { dismissSupportNudge } from "@/lib/support-nudge";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Badge } from "@/components/ui/badge";
import { BibleManagerDialog } from "@/components/bible/BibleManagerDialog";
import { BibleScopePicker } from "@/components/bible/BibleScopePicker";
import { OfflinePinCard } from "@/components/auth/OfflinePinCard";
import { SyncStatusCard } from "@/components/SyncStatusCard";
import { VisitFeaturesCard } from "@/components/visit-features/VisitFeaturesCard";
import { CircuitsCard } from "@/components/account/CircuitsCard";
import { ConnectedDevicesCard } from "@/components/account/ConnectedDevicesCard";
import { DangerZoneCard } from "@/components/account/DangerZoneCard";
import { getActiveLibrary, type BibleLibrary } from "@/lib/bible-notes-store";

import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_app/perfil")({ head: () => ({ meta: [{ title: "Meu Perfil — Visita SC" }, { name: "description", content: "Dados pessoais, preferências, notificações e aparelhos do Visita SC." }, { property: "og:title", content: "Meu Perfil — Visita SC" }, { property: "og:description", content: "Dados pessoais e preferências do Visita SC." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: Page });

function WelcomeCard({ circuitOk, nameOk, onGoFeatures }: { circuitOk: boolean; nameOk: boolean; onGoFeatures: () => void }) {
  const nav = useNavigate();
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(isFirstRunPending()); }, []);
  if (!show) return null;
  const Item = ({ ok, label, onClick }: { ok: boolean; label: string; onClick?: () => void }) => (
    <li className="flex items-center gap-2 text-sm">
      {ok ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
      {onClick ? <button type="button" onClick={onClick} className="underline-offset-2 hover:underline text-left">{label}</button> : <span className={ok ? "text-muted-foreground line-through" : ""}>{label}</span>}
    </li>
  );
  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4 space-y-3">
        <div>
          <p className="font-semibold">Bem-vindo! 👋</p>
          <p className="text-sm text-muted-foreground">Complete seus dados para começar a usar o aplicativo.</p>
        </div>
        <ul className="space-y-1.5">
          <Item ok={circuitOk} label="Circuito" />
          <Item ok={nameOk} label="Nome completo" />
          <Item ok={false} label="PIN offline (aba Recursos do aplicativo)" onClick={onGoFeatures} />
        </ul>
        <Button className="w-full rounded-full" onClick={() => { finishFirstRun(); setShow(false); nav({ to: "/dashboard" }); }}>
          Ir para o Painel <ArrowRight className="h-4 w-4 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}


const INTERNAL_EMAIL = /@visita-sc\.local$/i;

function Page() {
  const nav = useNavigate();
  const guide = useGuideStep();
  const [dataOpen, setDataOpen] = useState(false);
  const { user, profile, refresh, role } = useAuth();
  const { t } = useTranslation();
  const autoBackup = useAutoBackup();
  const fnExportBackup = useServerFn(exportFullBackup);
  const fnRestoreBackup = useServerFn(restoreFullBackup);
  
  const [pendingRestore, setPendingRestore] = useState<
    | { kind: "v1"; payload: unknown }
    | { kind: "v2"; full: Awaited<ReturnType<typeof unpackBackupZip>> }
    | null
  >(null);
  const [busyBackup, setBusyBackup] = useState<null | "export" | "restore">(null);
  const [backupPhase, setBackupPhase] = useState<string>("");
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  // Telefone do superintendente: vai nas confirmações por WhatsApp enviadas pelos anciãos.
  const [scPhone, setScPhone] = useState("");
  // O endereço interno das contas por nome de usuário (@visita-sc.local) nunca aparece no campo.
  const [email, setEmail] = useState(() => [user?.email, profile?.email].find((e) => !!e && !INTERNAL_EMAIL.test(e)) ?? "");
  const emailBlocked = isOrgEmail(email);
  // E-mail pessoal já confirmado → gravado no cadastro, para "Esqueci minha senha" e a entrada pelo usuário o encontrarem.
  // A chave inclui o e-mail da conta: ao voltar do link de confirmação, a conferência roda de novo.
  const fnSyncEmail = useServerFn(syncConfirmedEmail);
  useQuery({
    queryKey: ["sync-confirmed-email", user?.id ?? "", user?.email ?? ""],
    enabled: !!user && !isOfflineMode(),
    staleTime: Infinity, retry: false,
    queryFn: async () => {
      try {
        const r = await fnSyncEmail();
        if (r.changed) await refresh();
        return r.changed;
      } catch (err) {
        console.warn("[perfil] Conferência do e-mail confirmado adiada:", err);
        return false;
      }
    },
  });
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [busyName, setBusyName] = useState(false);
  const [busyEmail, setBusyEmail] = useState(false);
  const [busyPwd, setBusyPwd] = useState(false);
  const [bibleOpen, setBibleOpen] = useState(false);
  const [activeBible, setActiveBible] = useState<BibleLibrary | null>(null);
  const [wifeCode, setWifeCode] = useState("");
  const [busyWife, setBusyWife] = useState(false);
  const [wifeName, setWifeName] = useState("");
  // Aba escolhida fica lembrada no aparelho (só apresentação).
  const [tab, setTab] = useState("personal");
  useEffect(() => {
    try {
      const v = localStorage.getItem("visita-sc:profile-tab");
      if (v === "personal" || v === "features" || v === "settings") setTab(v);
    } catch { /* ignore */ }
  }, []);
  const changeTab = (v: string) => {
    setTab(v);
    try { localStorage.setItem("visita-sc:profile-tab", v); } catch { /* quota */ }
  };
  const [username, setUsername] = useState("");
  const [usernameLoaded, setUsernameLoaded] = useState(false);
  const [busyUsername, setBusyUsername] = useState(false);

  const refreshActiveBible = async () => setActiveBible(await getActiveLibrary());
  useEffect(() => { refreshActiveBible(); }, []);

  useEffect(() => {
    if (!user || role !== "superintendent") return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("profiles").select("wife_invite_code,wife_display_name,phone").eq("id", user.id).maybeSingle();
      const row = data as { wife_invite_code: string | null; wife_display_name: string | null; phone: string | null } | null;
      if (!cancelled) { setWifeCode(row?.wife_invite_code ?? ""); setWifeName(row?.wife_display_name ?? ""); setScPhone(row?.phone ?? ""); }
    })();
    return () => { cancelled = true; };
  }, [user, role]);

  // Carrega username apenas para anciões (super não usa username sintético).
  useEffect(() => {
    if (!user || role !== "elder") return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle();
      if (cancelled) return;
      setUsername(((data as { username: string | null } | null)?.username) ?? "");
      setUsernameLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [user, role]);

  const saveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const value = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,30}$/.test(value)) {
      toast.error(t("profile.usernameSection.invalid"));
      return;
    }
    setBusyUsername(true);
    const { error } = await supabase.from("profiles").update({ username: value }).eq("id", user.id);
    setBusyUsername(false);
    if (error) {
      if (error.code === "23505") { toast.error(t("profile.usernameSection.taken")); return; }
      toast.error(t("profile.saveError"), { description: describeError(error) });
      return;
    }
    setUsername(value);
    toast.success(t("profile.usernameSection.updated"));
    refresh();
  };

  const generateWifeCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    setWifeCode(s);
  };

  const saveWifeCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const value = wifeCode.trim().toUpperCase();
    if (value && !/^[A-Z0-9]{4,12}$/.test(value)) {
      toast.error(t("profile.wifeAccess.errorFormat"));
      return;
    }
    setBusyWife(true);
    const { error } = await supabase
      .from("profiles")
      .update({ wife_invite_code: value || null, wife_display_name: wifeName.trim().slice(0, 60) || null })
      .eq("id", user.id);
    setBusyWife(false);
    if (error) {
      if (error.code === "23505") toast.error(t("profile.wifeAccess.errorTaken"));
      else toast.error(t("profile.saveError"), { description: describeError(error) });
      return;
    }
    toast.success(value ? t("profile.wifeAccess.saved") : t("profile.wifeAccess.removed"));
  };

  const copyWifeCode = async () => {
    if (!wifeCode) return;
    try {
      await navigator.clipboard.writeText(wifeCode.trim().toUpperCase());
      toast.success(t("profile.wifeAccess.copied"));
    } catch { /* ignore */ }
  };


  const doExportBackup = async () => {
    setBusyBackup("export");
    setBackupPhase(t("profile.backup.phaseServer"));
    try {
      const r = await fnExportBackup();
      if (!r.ok || !r.file) { toast.error(r.error ?? t("profile.failGeneric")); return; }

      setBackupPhase(t("profile.backup.phaseClient"));
      const client = await dumpClientBackup();

      setBackupPhase(t("profile.backup.phasePackage"));
      const blob = await packBackupZip({
        manifest: {
          type: "visita_sc_backup_zip",
          version: 3,
          exportedAt: new Date().toISOString(),
          app: "visita-sc",
        },
        server: r.file,
        client,
      });
      const fname = `visita-sc-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      const res = await saveBlob(blob, {
        filename: fname,
        mimeType: "application/zip",
        pickerTypes: [{ description: "Backup .zip", accept: { "application/zip": [".zip"] } }],
      });
      toast.success(res === "shared" ? t("profile.shareOpened") : t("profile.backupDownloaded"));
    } catch (e) {
      toast.error(t("profile.failGeneric"), { description: describeError(e) });
    } finally {
      setBackupPhase("");
      setBusyBackup(null);
    }
  };

  const pickRestoreFile = async (file: File) => {
    try {
      if (looksLikeZip(file)) {
        const full = await unpackBackupZip(file);
        setPendingRestore({ kind: "v2", full });
      } else {
        const json = await readJsonFile(file);
        setPendingRestore({ kind: "v1", payload: json });
      }
    } catch (e) {
      toast.error(t("profile.invalidFile"), { description: describeError(e) });
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    setBusyBackup("restore");
    try {
      if (pendingRestore.kind === "v2") {
        // Restaura o aparelho primeiro: esboços, pastas e Bíblias nunca
        // dependem do servidor responder sem erro.
        setBackupPhase(t("profile.backup.phaseClient"));
        const c = await restoreClientBackup(pendingRestore.full.client);
        setBackupPhase(t("profile.backup.phaseServer"));
        let serverCount = 0;
        try {
          const r = await fnRestoreBackup({ data: { file: pendingRestore.full.server as never } });
          serverCount = r.restored ?? 0;
          if (!r.ok) toast.warning(t("profile.restoreFail"), { description: r.error });
        } catch (e) {
          toast.warning(t("profile.restoreFail"), { description: describeError(e) });
        }
        toast.success(t("profile.backup.restoredFull", {
          server: serverCount, notes: c.notes, libraries: c.libraries,
        }));
      } else {
        const r = await fnRestoreBackup({ data: { file: pendingRestore.payload as never } });
        if (!r.ok) { toast.error(t("profile.restoreFail"), { description: r.error }); return; }
        toast.success(t("profile.restoredCount", { count: r.restored }));
      }
    } catch (e) {
      toast.error(t("profile.restoreFail"), { description: describeError(e) });
    } finally {
      setPendingRestore(null);
      setBackupPhase("");
      setBusyBackup(null);
    }
  };

  const saveName = (e: React.FormEvent) => { e.preventDefault(); void persistName(); };
  const persistName = async (): Promise<boolean> => {
    if (!user) return false;
    setBusyName(true);
    const { error } = await supabase.from("profiles")
      .update({ full_name: fullName.trim(), ...(role === "superintendent" ? { phone: scPhone.trim().slice(0, 30) || null } : {}) })
      .eq("id", user.id);
    setBusyName(false);
    if (error) { toast.error(t("profile.saveError"), { description: describeError(error) }); return false; }
    // A assinatura das confirmações por WhatsApp usa estes dados: descarta a cópia antiga.
    try { localStorage.removeItem(`visita-sc:wa-sender:${user.id}`); } catch (err) { console.error("[Perfil] cópia da assinatura:", err); }
    void queryClient.invalidateQueries({ queryKey: ["wa-sender"] });
    toast.success(t("profile.nameUpdated"));
    refresh();
    return true;
  };

  const saveEmail = (e: React.FormEvent) => { e.preventDefault(); void sendEmailChange(); };
  const sendEmailChange = async (): Promise<boolean> => {
    if (isOrgEmail(email)) { toast.error(t("profile.emailOrgBlocked")); return false; }
    setBusyEmail(true);
    const { error } = await supabase.auth.updateUser({ email: email.trim() }, { emailRedirectTo: emailConfirmRedirect(window.location.origin, isNativeApp()) });
    setBusyEmail(false);
    if (error) {
      // Conta por nome de usuário: o serviço recusa o endereço interno antigo e o link enviado não vale.
      const internal = INTERNAL_EMAIL.test(user?.email ?? "") && classifyError(error) === "emailInvalid";
      toast.error(t("profile.emailUpdateFail"), { description: internal ? t("profile.emailTryLater") : describeError(error) });
      return false;
    }
    toast.success(t("profile.emailConfirm"));
    return true;
  };

  // Acesso guiado (primeiro acesso da comissão): 1 nome, 2 e-mail, 3 Programa da visita.
  useEffect(() => {
    if (guide !== 1 && guide !== 2) return;
    setTab("personal");
    const id = window.setTimeout(() => document.getElementById(guide === 1 ? "name" : "email")?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
    return () => window.clearTimeout(id);
  }, [guide]);
  const guideNext = async () => {
    if (guide === 1) {
      if (!fullName.trim()) { toast.error(t("guide.nameRequired")); document.getElementById("name")?.focus(); return; }
      if (fullName.trim() !== (profile?.full_name ?? "").trim() && !(await persistName())) return;
      const next = stepAfterName([user?.email, profile?.email]);
      setGuideStep(next);
      if (next === 3) void nav({ to: "/programa-visita" });
    } else if (guide === 2) {
      const typed = email.trim();
      if (typed && emailBlocked) { toast.error(t("profile.emailOrgBlocked")); return; }
      if (typed && typed.toLowerCase() !== (user?.email ?? "").toLowerCase()) await sendEmailChange();
      setGuideStep(3);
      void nav({ to: "/programa-visita" });
    }
  };

  const savePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.length < 6) { toast.error(t("profile.passwordMin")); return; }
    if (pwd !== pwd2) { toast.error(t("profile.passwordMismatch")); return; }
    setBusyPwd(true);
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setBusyPwd(false);
    if (error) { toast.error(t("profile.passwordUpdateFail"), { description: describeError(error) }); return; }
    toast.success(t("profile.passwordUpdated"));
    setPwd(""); setPwd2("");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <header>
        <h1 className="sr-only text-2xl md:text-3xl font-bold">{t("profile.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("profile.subtitle")}</p>
      </header>
      <SupportProfileCard />
      <WelcomeCard circuitOk={!!profile?.circuit} nameOk={!!profile?.full_name?.trim()} onGoFeatures={() => changeTab("features")} />
      <Tabs value={tab} onValueChange={changeTab} className="space-y-4">
        <TabsList className="sticky top-14 md:top-0 z-10 w-full h-auto p-1 rounded-full bg-muted/80 backdrop-blur grid grid-cols-3">
          <TabsTrigger value="personal" className="rounded-full text-xs sm:text-sm py-1.5">{t("profile.tabPersonal")}</TabsTrigger>
          <TabsTrigger value="features" className="rounded-full text-xs sm:text-sm py-1.5">{t("profile.tabFeatures")}</TabsTrigger>
          <TabsTrigger value="settings" className="rounded-full text-xs sm:text-sm py-1.5">{t("profile.tabSettings")}</TabsTrigger>
        </TabsList>
        <TabsContent value="personal" forceMount className="space-y-4 mt-0 data-[state=inactive]:hidden">
      {role === "superintendent" && <CircuitsCard />}
      {role === "superintendent" && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" /> {t("profile.wifeAccess.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveWifeCode} className="space-y-3">
              <p className="text-xs text-muted-foreground">{t("profile.wifeAccess.description")}</p>
              <div className="space-y-1.5">
                <Label htmlFor="wifeName">{t("profile.wifeAccess.nameLabel", { defaultValue: "Nome da esposa" })}</Label>
                <Input id="wifeName" value={wifeName} maxLength={60} autoComplete="off"
                  onChange={(e) => setWifeName(e.target.value)}
                  placeholder={t("profile.wifeAccess.namePlaceholder", { defaultValue: "Ex.: Maria" })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wifeCode">{t("profile.wifeAccess.codeLabel")}</Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id="wifeCode"
                    value={wifeCode}
                    onChange={(e) => setWifeCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12))}
                    placeholder={t("profile.wifeAccess.placeholder")}
                    maxLength={12}
                    className="flex-1 min-w-[160px] font-mono tracking-widest"
                  />
                  <Button type="button" variant="outline" onClick={generateWifeCode}>{t("profile.wifeAccess.generate")}</Button>
                  <Button type="button" variant="outline" onClick={copyWifeCode} disabled={!wifeCode}>{t("profile.wifeAccess.copy")}</Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busyWife}>{t("profile.wifeAccess.save")}</Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busyWife || !wifeCode}
                  onClick={() => { setWifeCode(""); }}
                >
                  {t("profile.wifeAccess.remove")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
      <Card className="shadow-card">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><UserIcon className="h-4 w-4 text-primary" /> {t("profile.personalData")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={saveName} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("profile.fullName")}</Label>
              <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={120} placeholder={t("profile.fullNamePlaceholder")} className={guide === 1 ? GUIDE_RING : undefined} />
              <p className="text-xs text-muted-foreground">{t("profile.fullNameHelp")}</p>
            </div>
            {role === "superintendent" && (
              <div className="space-y-1.5">
                <Label htmlFor="sc-phone">{t("profile.phoneWhatsapp")}</Label>
                <Input id="sc-phone" type="tel" inputMode="tel" value={scPhone} onChange={(e) => setScPhone(e.target.value)} maxLength={30} placeholder="(71) 90000-0000" />
                <p className="text-xs text-muted-foreground">{t("profile.phoneWhatsappHelp")}</p>
              </div>
            )}
            <Button type="submit" disabled={busyName}>{t("profile.saveName")}</Button>
          </form>
        </CardContent>
      </Card>
      {role === "elder" && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserCircle2 className="h-4 w-4 text-primary" /> {t("profile.usernameSection.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveUsername} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="username">{t("profile.usernameSection.label")}</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30))}
                  placeholder={t("profile.usernameSection.placeholder")}
                  maxLength={30}
                  minLength={3}
                  autoComplete="username"
                  disabled={!usernameLoaded}
                />
                <p className="text-xs text-muted-foreground">{t("profile.usernameSection.help")}</p>
                <p className="text-xs text-amber-600 dark:text-amber-400">{t("profile.usernameSection.loginNote")}</p>
              </div>
              <Button type="submit" disabled={busyUsername || !usernameLoaded}>{t("profile.usernameSection.save")}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card className="shadow-card">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4 text-primary" /> {t("profile.email")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={saveEmail} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("profile.emailLabel")}</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("profile.emailPlaceholder")} className={guide === 2 ? GUIDE_RING : undefined} />
              {emailBlocked
                ? <p role="alert" className="text-xs text-destructive">{t("profile.emailOrgBlocked")}</p>
                : <p className="text-xs text-muted-foreground">{t("profile.emailHelp")}</p>}
            </div>
            <Button type="submit" disabled={busyEmail || !email.trim() || emailBlocked}>{t("profile.updateEmail")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card className="shadow-card">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><KeyRound className="h-4 w-4 text-primary" /> {t("profile.changePassword")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={savePwd} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="pwd">{t("profile.newPassword")}</Label>
              <Input id="pwd" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} required minLength={6} autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pwd2">{t("profile.confirmPassword")}</Label>
              <Input id="pwd2" type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} required minLength={6} autoComplete="new-password" />
            </div>
            <Button type="submit" disabled={busyPwd}>{t("profile.updatePassword")}</Button>
          </form>
        </CardContent>
      </Card>
        </TabsContent>
        <TabsContent value="features" forceMount className="space-y-4 mt-0 data-[state=inactive]:hidden">
      <VisitFeaturesCard />
      {(role === "superintendent" || role === "elder") && (
        <>
          <Card className="shadow-card border-primary/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Languages className="h-4 w-4 text-primary" /> {t("bibleManager.manage")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">{t("bibleManager.activeLabel")}:</span>
                <Badge variant={activeBible ? "secondary" : "outline"}>
                  {activeBible
                    ? `${activeBible.title} (${activeBible.langLabel}) · ${activeBible.verseCount}`
                    : t("bibleManager.noneActive", { defaultValue: "Nenhuma" })}
                </Badge>
              </div>
              <Button variant="outline" size="sm" onClick={() => setBibleOpen(true)}>
                <Languages className="h-4 w-4 mr-1.5" />
                {t("bibleManager.manage")}
              </Button>
              <BibleScopePicker refreshKey={activeBible} />
            </CardContent>
          </Card>

          <BibleManagerDialog open={bibleOpen} onOpenChange={setBibleOpen} onChanged={refreshActiveBible} />
        </>
      )}
      <OfflinePinCard />
      <SyncStatusCard />
        </TabsContent>
        <TabsContent value="settings" forceMount className="space-y-4 mt-0 data-[state=inactive]:hidden">
      {user && role === "superintendent" && <ActivityNotificationSettings uid={user.id} />}
      {user && <ReminderSettingsCard scope={user.id} role={role === "elder" ? "elder" : "superintendent"} />}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" /> {t("profile.language")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <LanguageSwitcher />
          <p className="text-xs text-muted-foreground">{t("profile.languageHelp")}</p>
        </CardContent>
      </Card>
      <ImmersiveSettingsCard />
      <ConnectedDevicesCard />
      {role === "elder" && user && (
        <Card className="shadow-card border-primary/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> {t("profile.personalBackupTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">{t("profile.personalBackupHelp")}</p>
            <Button variant="outline" size="sm" onClick={() => setDataOpen(true)}>
              <Download className="h-4 w-4 mr-1.5" />{t("profile.personalBackupOpen")}
            </Button>
            <GuestDataDialog open={dataOpen} onOpenChange={setDataOpen} storageKey={wsUserKey(user.id)} backupKey={`${LAST_BACKUP_KEY}.${wsUserKey(user.id)}`} outlinesHint />
          </CardContent>
        </Card>
      )}
      {role === "superintendent" && (
        <Card className="shadow-card border-primary/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> {t("profile.backupSection")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">
              {autoBackup
                ? t("profile.autoBackupLast", { date: new Date(autoBackup.updatedAt).toLocaleString() })
                : t("profile.autoBackupNone")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={doExportBackup} disabled={busyBackup !== null}>
                {busyBackup === "export" ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
                {t("profile.generateBackup")}
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  const f = await pickFile("application/zip,application/json,.zip,.json,application/octet-stream");
                  if (f) pickRestoreFile(f);
                }}
                disabled={busyBackup !== null}
              >
                <Upload className="h-4 w-4 mr-1" />{t("profile.restoreBackup")}
              </Button>
            </div>
            {backupPhase && (
              <p className="text-xs text-primary">{backupPhase}</p>
            )}
            <p className="text-xs text-muted-foreground">{t("profile.backupIncludes")}</p>

          </CardContent>
        </Card>
      )}
      {role === "superintendent" && <DangerZoneCard onBackup={doExportBackup} backupBusy={busyBackup !== null} />}
        </TabsContent>
      </Tabs>
      {guide === 1 || guide === 2 ? (
        <>
          <div aria-hidden className="h-48" />
          <GuideCard n={guide} title={t(guide === 1 ? "guide.nameTitle" : "guide.emailTitle")} busy={busyName || busyEmail}
            onSkip={finishGuide} onBack={guide === 2 ? () => setGuideStep(1) : undefined} onNext={() => { void guideNext(); }}>
            {t(guide === 1 ? "guide.nameText" : "guide.emailText")}
          </GuideCard>
        </>
      ) : null}




      <AlertDialog open={pendingRestore !== null} onOpenChange={(o) => { if (!o) setPendingRestore(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("profile.confirmRestoreTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("profile.confirmRestoreDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRestore} disabled={busyBackup === "restore"}>
              {busyBackup === "restore" ? t("profile.restoring") : t("profile.yesRestore")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ImmersiveSettingsCard() {
  const { t } = useTranslation();
  const on = useImmersivePref();
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Maximize2 className="h-4 w-4 text-primary" /> {t("profile.immersiveTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="immersive-pref" className="text-sm font-medium">{t("profile.immersiveLabel")}</Label>
          <Switch id="immersive-pref" checked={on} onCheckedChange={setImmersivePref} />
        </div>
        <p className="text-xs text-muted-foreground">{t("profile.immersiveHelp")}</p>
      </CardContent>
    </Card>
  );
}

const SUPPORT_OPEN_KEY = "visita-sc:support-card-open";

/** "♥ Apoie o desenvolvedor" no topo do Perfil: recolhido mostra só a frase. */
function SupportProfileCard() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { setOpen(localStorage.getItem(SUPPORT_OPEN_KEY) === "1"); } catch { /* sem preferência */ }
  }, []);
  const toggle = () => {
    dismissSupportNudge();
    setOpen((v) => {
      try { localStorage.setItem(SUPPORT_OPEN_KEY, v ? "0" : "1"); } catch { /* sem espaço */ }
      return !v;
    });
  };
  return (
    <Card className="shadow-card border-primary/30 bg-primary-soft/40">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="support-profile-card"
        className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left"
      >
        <SupportHeart className="h-5 w-5" />
        <span className="truncate text-base font-semibold">{t("support.title")}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {/* Recolhido fica escondido, nunca desmontado. */}
      <CardContent id="support-profile-card" hidden={!open} className="pt-0">
        <SupportDeveloperContent />
      </CardContent>
    </Card>
  );
}
