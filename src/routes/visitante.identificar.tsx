// Identificação do ancião no acesso por código: nome, último nome e usuário do
// JW Hub (obrigatórios), confirmação antes de entrar, ou código temporário
// gerado em outro aparelho já liberado. Precisa da nuvem.
import { createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Pencil, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { getGuestSnapshot } from "@/lib/guest.functions";
import { redeemGuestPairing, registerGuestAccess } from "@/lib/guest-access.functions";
import { guestLogin, markGuestBlocked } from "@/lib/guest-login";
import { describeDevice } from "@/lib/device-identity";
import {
  PAIRING_CODE_RE, cleanIdentity, cleanPairingCode, identityErrors, isElderCodeShape, newGuestKey, readGuestAccess, saveGuestAccess, savePendingRequest,
  type GuestIdentity,
} from "@/lib/guest-access";

export const Route = createFileRoute("/visitante/identificar")({
  validateSearch: (search: Record<string, unknown>): { c?: string; par?: string } => {
    const c = typeof search["c"] === "string" || typeof search["c"] === "number" ? String(search["c"]).toUpperCase() : ""; // código só de números chega como número
    const par = typeof search["par"] === "string" || typeof search["par"] === "number" ? cleanPairingCode(String(search["par"])) : "";
    return { ...(c ? { c } : {}), ...(par ? { par } : {}) };
  },
  head: () => ({ meta: [{ title: "Identificação — Visita SC" }, { name: "robots", content: "noindex" }] }),
  component: Page,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-6 text-center text-sm text-destructive">{error instanceof Error ? error.message : "Não foi possível abrir a identificação."}</p>
  ),
  notFoundComponent: () => <p className="p-6 text-center text-sm text-muted-foreground">Página não encontrada.</p>,
});

type Step = "form" | "confirm" | "pair";

function Page() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { c, par } = Route.useSearch();
  const code = c != null && isElderCodeShape(String(c)) ? String(c) : "";
  const fnSnap = useServerFn(getGuestSnapshot);
  const fnRegister = useServerFn(registerGuestAccess);
  const fnRedeem = useServerFn(redeemGuestPairing);
  const [step, setStep] = useState<Step>(par ? "pair" : "form");
  const [form, setForm] = useState<GuestIdentity>({ firstName: "", lastName: "", jwUsername: "" });
  const [pairCode, setPairCode] = useState(par ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) { void nav({ to: "/visitante" }); return; }
    // Dados já informados neste aparelho voltam preenchidos (ex.: depois de ser desconectado).
    const saved = readGuestAccess(code);
    if (saved) setForm({ firstName: saved.firstName, lastName: saved.lastName, jwUsername: saved.jwUsername });
  }, [code, nav]);

  // A mesma chave é reaproveitada se a resposta do servidor se perder no caminho.
  const keyFor = () => readGuestAccess(code)?.key ?? newGuestKey();

  const enter = async () => {
    const res = await guestLogin(code, fnSnap as never);
    if (res === "ok") { toast.success(t("guestAccess.identify.welcome")); void nav({ to: "/visitante/painel" }); return; }
    if (res === "blocked") { void nav({ to: "/visitante/desconectado" }); return; }
    if (res === "pending") { void nav({ to: "/visitante/aguardando", search: { c: code } }); return; }
    toast.error(res === "invalid" ? t("guestAccess.identify.invalid") : t("guestAccess.identify.network"));
  };

  const toConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = identityErrors(form);
    if (bad.length) { toast.error(bad.includes("firstName") || bad.includes("lastName") || !form.jwUsername.trim() ? t("guestAccess.identify.required") : t("guestAccess.identify.badUsername")); return; }
    setForm(cleanIdentity(form));
    setStep("confirm");
  };

  const register = async () => {
    setBusy(true);
    try {
      const id = cleanIdentity(form);
      const key = keyFor();
      saveGuestAccess(code, { key, ...id });
      const device = describeDevice();
      const r = await fnRegister({ data: { inviteCode: code, ...id, deviceKey: key, label: device.label, platform: device.platform } });
      if (!r.ok && r.reason === "blocked") { markGuestBlocked(code, r.congregationName); void nav({ to: "/visitante/desconectado" }); return; }
      if (!r.ok) {
        toast.error(t(`guestAccess.identify.${r.reason}`), { duration: 9000 });
        if (r.reason === "taken") setStep("pair");
        return;
      }
      // Aparelho novo: o pedido fica aguardando a aprovação do superintendente.
      if (r.pending) {
        savePendingRequest(code, { sentAt: new Date().toISOString(), congregationName: r.congregationName });
        void nav({ to: "/visitante/aguardando", search: { c: code } });
        return;
      }
      await enter();
    } catch {
      toast.error(t("guestAccess.identify.network"));
    } finally {
      setBusy(false);
    }
  };

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PAIRING_CODE_RE.test(pairCode)) { toast.error(t("guestAccess.identify.wrongCode")); return; }
    setBusy(true);
    try {
      const key = keyFor();
      const device = describeDevice();
      const r = await fnRedeem({ data: { inviteCode: code, pairingCode: pairCode, deviceKey: key, label: device.label, platform: device.platform } });
      if (!r.ok && r.reason === "blocked") { markGuestBlocked(code, r.congregationName); void nav({ to: "/visitante/desconectado" }); return; }
      if (!r.ok) { toast.error(t(r.reason === "wrong" ? "guestAccess.identify.wrongCode" : `guestAccess.identify.${r.reason}`), { duration: 9000 }); return; }
      saveGuestAccess(code, { key, firstName: r.firstName, lastName: r.lastName, jwUsername: r.jwUsername });
      await enter();
    } catch {
      toast.error(t("guestAccess.identify.network"));
    } finally {
      setBusy(false);
    }
  };

  if (!code) return null;
  const field = (k: keyof GuestIdentity, extra?: React.ComponentProps<typeof Input>) => (
    <div>
      <Label htmlFor={`ga-${k}`}>{t(`guestAccess.identify.${k}`)}</Label>
      <Input id={`ga-${k}`} className="mt-1 h-11" required maxLength={k === "jwUsername" ? 80 : 60} value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-primary-soft/40 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center text-primary-foreground mb-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-3 overflow-hidden"><Logo className="h-10 w-10" /></div>
          <h1 className="text-2xl font-bold tracking-tight">{t("guestAccess.identify.title")}</h1>
          <p className="text-sm text-primary-foreground/80 mt-1">{t("guestAccess.identify.subtitle", { code })}</p>
        </div>
        <Card className="shadow-elevated border-0">
          <CardContent className="p-5 space-y-4">
            {step === "form" && (
              <form onSubmit={toConfirm} className="space-y-3">
                <p className="text-sm text-muted-foreground">{t("guestAccess.identify.intro")}</p>
                {field("firstName", { autoComplete: "given-name" })}
                {field("lastName", { autoComplete: "family-name" })}
                {field("jwUsername", { autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, placeholder: t("guestAccess.identify.jwUsernamePlaceholder") })}
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-xl bg-warning/10 p-3 text-xs text-foreground">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-warning" />
                  <p>{t("guestAccess.identify.neverPassword")}</p>
                </div>
                <p className="text-xs text-muted-foreground">{t("guestAccess.identify.forgot")}</p>
                <Button type="submit" className="w-full h-11">{t("guestAccess.identify.continue")}</Button>
                <Button type="button" variant="ghost" className="w-full h-11" onClick={() => setStep("pair")}>
                  <Smartphone className="mr-2 h-4 w-4" /> {t("guestAccess.identify.haveOther")}
                </Button>
              </form>
            )}
            {step === "confirm" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /><h2 className="font-semibold">{t("guestAccess.identify.confirmTitle")}</h2></div>
                <dl className="divide-y rounded-2xl border text-sm">
                  {(["firstName", "lastName", "jwUsername"] as const).map((k) => (
                    <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 p-3">
                      <dt className="text-muted-foreground">{t(`guestAccess.identify.${k}`)}</dt>
                      <dd className="min-w-0 break-words font-medium">{form[k]}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">{t("guestAccess.identify.confirmHelp")}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => setStep("form")}><Pencil className="mr-2 h-4 w-4" />{t("guestAccess.identify.edit")}</Button>
                  <Button type="button" className="h-11" disabled={busy} onClick={() => void register()}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t("guestAccess.identify.enter")}
                  </Button>
                </div>
              </div>
            )}
            {step === "pair" && (
              <form onSubmit={redeem} className="space-y-3">
                <div className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-primary" /><h2 className="font-semibold">{t("guestAccess.identify.pairTitle")}</h2></div>
                <p className="text-sm text-muted-foreground">{t("guestAccess.identify.pairHelp")}</p>
                <div>
                  <Label htmlFor="ga-pair">{t("guestAccess.identify.pairCode")}</Label>
                  <Input id="ga-pair" className="mt-1 h-12 text-center font-mono text-xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={7}
                    value={pairCode} onChange={(e) => setPairCode(cleanPairingCode(e.target.value))} placeholder="000000" />
                </div>
                <Button type="submit" className="w-full h-11" disabled={busy || pairCode.length !== 6}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t("guestAccess.identify.pairEnter")}
                </Button>
                <Button type="button" variant="ghost" className="w-full h-11" disabled={busy} onClick={() => setStep("form")}>{t("guestAccess.identify.useForm")}</Button>
              </form>
            )}
          </CardContent>
        </Card>
        <Link to="/visitante" className="mt-4 w-full text-sm text-primary-foreground/90 hover:text-primary-foreground inline-flex items-center justify-center gap-2 py-2">
          <ArrowLeft className="h-4 w-4" /> {t("guestAccess.identify.back")}
        </Link>
      </div>
    </div>
  );
}
