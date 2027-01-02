import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { getSchoolInvite, respondSchoolInvite, type PublicInvite, type PublicStudent, type PublicTask, type SchoolAnswer } from "@/lib/pioneer-school/confirm.functions";
import { DECLINE_REASONS, dateOfWeekday, replyProblem } from "@/lib/pioneer-school/model";
import { participantReportProblem, schoolPeriod, selectedBookFormat } from "@/lib/pioneer-school/public-answer";

// Página pública da Escola do Serviço de Pioneiro: convite do aluno e designações das sessões de treino.
export const Route = createFileRoute("/e/$code")({
  head: () => ({ meta: [
    { title: "Escola do Serviço de Pioneiro — Visita SC" },
    { name: "description", content: "Confirme sua presença ou sua designação na Escola do Serviço de Pioneiro." },
    { name: "robots", content: "noindex, nofollow" },
    { property: "og:title", content: "Escola do Serviço de Pioneiro — Visita SC" },
    { property: "og:description", content: "Confirme sua presença ou sua designação na Escola do Serviço de Pioneiro." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: InvitePage,
  errorComponent: () => <Shell><p className="text-center text-sm text-muted-foreground">Não foi possível abrir a página. Recarregue e tente de novo.</p></Shell>,
  notFoundComponent: () => <Shell><p className="text-center text-sm text-muted-foreground">Página não encontrada. <Link to="/" className="underline">Início</Link></p></Shell>,
});

function Shell({ children }: { children: ReactNode }) {
  return <main className="min-h-dvh bg-background px-4 py-8"><div className="mx-auto max-w-md space-y-4"><p className="text-center text-sm font-semibold text-muted-foreground">Visita SC</p>{children}</div></main>;
}
const ERRORS = ["notfound", "invalid", "locked", "noclass"];

function InvitePage() {
  const { code } = Route.useParams();
  const { t } = useTranslation();
  const get = useServerFn(getSchoolInvite), respond = useServerFn(respondSchoolInvite);
  const [pin, setPin] = useState("");
  const [invite, setInvite] = useState<PublicInvite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const p = (k: string) => t(`pioneerSchool.public.${k}`);
  const first = useQuery({ queryKey: ["school-invite", code], queryFn: () => get({ data: { code } }), staleTime: 0, gcTime: 0, retry: 1, enabled: typeof window !== "undefined" });

  const submitPin = async () => {
    if (!/^\d{6}$/.test(pin)) { setError(p("errPin")); return; }
    setBusy(true); setError(null);
    try { const r = await get({ data: { code, pin } }); if (r.ok) setInvite(r.invite); else setError(p(r.error)); } catch (err) { console.error("[Escola] PIN:", err); setError(p("offline")); }
    setBusy(false);
  };
  const send = async (answer: SchoolAnswer) => {
    setBusy(true); setError(null);
    try {
      const r = await respond({ data: { code, answer, ...(pin ? { pin } : {}) } });
      if (r.ok) setInvite(r.invite); else setError(p(r.error === "phone" ? "errPhone" : r.error === "book" ? "errBook" : r.error === "reason" ? "errReason" : r.error));
    } catch (err) { console.error("[Escola] resposta:", err); setError(p("offline")); }
    setBusy(false);
  };

  const shown = invite ?? (first.data?.ok ? first.data.invite : null);
  if (first.isPending) return <Shell><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" aria-hidden /></Shell>;
  if (first.isError) return <Shell><Card><CardContent className="space-y-4 p-6 text-center"><p className="text-sm">{p("offline")}</p><Button onClick={() => void first.refetch()}>{p("retry")}</Button></CardContent></Card></Shell>;
  if (shown) return <Shell><Card><CardContent className="space-y-4 p-5">{shown.kind === "student" ? <StudentCard invite={shown} busy={busy} error={error} setError={setError} send={send} /> : <TaskCard invite={shown} busy={busy} error={error} setError={setError} send={send} />}</CardContent></Card></Shell>;
  const blocked = first.data && !first.data.ok && ERRORS.includes(first.data.error) ? first.data.error : null;
  if (blocked) return <Shell><Card><CardContent className="p-6 text-center text-sm">{p(blocked)}</CardContent></Card></Shell>;
  return (
    <Shell><Card><CardContent className="space-y-4 p-6">
      <h1 className="text-lg font-semibold">{p("title")}</h1>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submitPin(); }}>
        <Label htmlFor="pin">{p("enterPin")}</Label>
        <Input id="pin" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="h-12 text-center font-mono text-2xl tracking-[0.4em]" />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="h-11 w-full" disabled={busy}>{p("continue")}</Button>
      </form>
    </CardContent></Card></Shell>
  );
}

function useDate() {
  const { i18n } = useTranslation();
  return (iso: string | null, long = false) => (iso ? new Intl.DateTimeFormat(i18n.language, { ...(long ? { weekday: "long" as const } : {}), day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)) : "");
}
const Line = ({ label, value }: { label: string; value: string | null | undefined }) => (value ? <p className="break-words"><b>{label}:</b> <span className="whitespace-pre-wrap">{value}</span></p> : null);
function Done({ ok, text }: { ok: boolean; text: string }) {
  const { t } = useTranslation();
  return <div className="space-y-2" role="status"><div className="flex items-center gap-2 rounded-2xl border p-3 text-sm font-medium">{ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> : <XCircle className="h-5 w-5 shrink-0 text-destructive" />}{text}</div><p className="text-xs text-muted-foreground">{t("pioneerSchool.public.changed")}</p></div>;
}
interface CardProps<T> { invite: T; busy: boolean; error: string | null; setError: (e: string | null) => void; send: (a: SchoolAnswer) => Promise<void> }

function StudentCard({ invite: v, busy, error, setError, send }: CardProps<PublicStudent>) {
  const { t, i18n } = useTranslation();
  const p = (k: string) => t(`pioneerSchool.public.${k}`);
  const [phone, setPhone] = useState(v.phone ?? "");
  const [noPhone, setNoPhone] = useState(v.no_phone);
  const [print, setPrint] = useState(v.book_format === "print" || v.book_format === "both");
  const [digital, setDigital] = useState(v.book_format === "digital" || v.book_format === "both");
  const [lodging, setLodging] = useState(v.lodging);
  const [nickname, setNickname] = useState(v.nickname ?? "");
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const c = v.cls;
  const confirmStudent = () => {
    const book_format = selectedBookFormat(print, digital);
    const problem = replyProblem({ phone, no_phone: noPhone, book_format });
    if (problem) { setError(p(problem === "phone" ? "errPhone" : "errBook")); return; }
    void send({ action: "confirm", phone: noPhone ? "" : phone, no_phone: noPhone, book_format, lodging, nickname });
  };
  const req = <span className="text-xs font-normal text-muted-foreground">({p("required")})</span>, opt = <span className="text-xs font-normal text-muted-foreground">({p("optional")})</span>;
  return <>
    <div><h1 className="text-lg font-semibold">{p("title")}</h1><p className="text-base font-medium">{v.name}</p><p className="text-sm text-muted-foreground">{v.congregation}</p></div>
    <div className="space-y-1 rounded-2xl bg-muted/50 p-3 text-sm">
      <Line label={p("date")} value={schoolPeriod(c.start_date, c.end_date, i18n.language)} /><Line label={p("place")} value={c.location} />
    </div>
    {v.status !== "pending" ? <Done ok={v.status === "confirmed"} text={p(v.status === "confirmed" ? "done" : "doneNot")} /> : declining ? (
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!reason) { setError(p("errReason")); return; } void send({ action: "decline", reason }); }}>
        <p className="font-medium" id="why">{p("why")}</p>
        <div role="radiogroup" aria-labelledby="why" className="divide-y overflow-hidden rounded-2xl bg-muted/50">
          {DECLINE_REASONS.map((r) => <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => { setReason(r); setError(null); }} className="flex min-h-12 w-full items-center gap-3 px-3 text-left text-sm"><span className={cn("h-5 w-5 shrink-0 rounded-full border-2", reason === r ? "border-[6px] border-primary" : "border-muted-foreground/40")} />{t(`pioneerSchool.reasons.${r}`)}</button>)}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="h-11" onClick={() => { setDeclining(false); setError(null); }}>{p("back")}</Button><Button type="submit" className="h-11" disabled={busy}>{p("send")}</Button></div>
      </form>
    ) : (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); confirmStudent(); }}>
        <div className="space-y-2"><Label htmlFor="phone">{p("contact")} {req}</Label>
          <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} className="h-11" disabled={noPhone} value={noPhone ? "" : phone} onChange={(e) => setPhone(e.target.value.replace(/[^+\d\s().-]/g, ""))} />
          <label className="flex min-h-9 items-center gap-2 text-sm"><Checkbox className="h-5 w-5" checked={noPhone} onCheckedChange={(x) => setNoPhone(x === true)} />{p("noPhone")}</label></div>
        <fieldset className="space-y-1"><legend className="text-sm font-medium">{p("bookFormat")} {req}</legend>
          <div className="grid grid-cols-2 gap-2 pt-1">{([["print", print, setPrint], ["digital", digital, setDigital]] as const).map(([k, on, set]) => <label key={k} className={cn("flex min-h-12 items-center gap-2 rounded-2xl border px-3 text-sm", on && "border-primary bg-primary/10")}><Checkbox className="h-5 w-5" checked={on} onCheckedChange={(x) => set(x === true)} />{p(k)}</label>)}</div>
          <label className={cn("flex min-h-12 items-center gap-2 rounded-2xl border px-3 text-sm", print && digital && "border-primary bg-primary/10")}><Checkbox className="h-5 w-5" checked={print && digital} onCheckedChange={(x) => { setPrint(x === true); setDigital(x === true); }} />{p("bothFormats")}</label></fieldset>
        <label className="flex min-h-9 items-center gap-2 text-sm"><Checkbox className="h-5 w-5" checked={lodging} onCheckedChange={(x) => setLodging(x === true)} /><span>{p("lodging")} {opt}</span></label>
        <div className="space-y-2"><Label htmlFor="nick">{p("nickname")} {opt}</Label><Input id="nick" maxLength={60} className="h-11" value={nickname} onChange={(e) => setNickname(e.target.value)} /></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="space-y-2"><Button type="submit" className="h-12 w-full rounded-2xl text-base" disabled={busy}>{p("coming")}</Button><Button type="button" variant="outline" className="h-12 w-full rounded-2xl" disabled={busy} onClick={() => { setDeclining(true); setError(null); }}>{p("notComing")}</Button></div>
      </form>
    )}
  </>;
}

function TaskCard({ invite: v, busy, error, setError, send }: CardProps<PublicTask>) {
  const { t } = useTranslation();
  const date = useDate();
  const p = (k: string) => t(`pioneerSchool.public.${k}`);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [allAccepted, setAllAccepted] = useState<boolean | null>(v.all_participants_accepted ?? null);
  const [notAccepted, setNotAccepted] = useState<string[]>(v.not_accepted_participant_ids ?? []);
  const confirmTask = () => {
    const report = v.role === "pioneer" ? { all_participants_accepted: allAccepted, not_accepted_participant_ids: allAccepted === false ? notAccepted : [] } : {};
    const problem = participantReportProblem(v.role, v.partners.map(x => x.id), report);
    if (problem) { setError(p(problem)); return; }
    void send({ action: "confirm", ...report });
  };
  const role = (x: { role: string; role_other: string | null }) => (x.role === "other" ? x.role_other || t("pioneerSchool.roles.other") : t(`pioneerSchool.roles.${x.role}`));
  const day = dateOfWeekday(v.cls.start_date, v.weekday);
  const f = (k: string) => t(`pioneerSchool.taskField.${k}`);
  return <>
    <div><h1 className="text-lg font-semibold">{p("title")}</h1><p className="text-base font-medium">{v.name}</p><p className="text-sm text-muted-foreground">{p("youAre")}: <b>{role(v)}</b></p></div>
    <div className="space-y-1.5 rounded-2xl bg-muted/50 p-3 text-sm">
      <Line label={f("weekday")} value={day ? date(day, true) : t(`pioneerSchool.days.${v.weekday}`)} /><Line label={p("place")} value={v.cls.location} /><Line label={f("unit")} value={v.unit} /><Line label={f("title")} value={v.title} />
      <Line label={f("notes")} value={v.notes} />
      <Line label={p("partners")} value={v.partners.map((x) => `${x.name}${x.congregation ? ` — ${x.congregation}` : ""} (${role(x)})`).join("\n")} />
    </div>
    {v.status !== "pending" ? <><Done ok={v.status === "confirmed"} text={p(v.status === "confirmed" ? "taskDone" : "doneNot")} />{v.role === "pioneer" && v.all_participants_accepted != null && <p className="text-sm text-muted-foreground">{p(v.all_participants_accepted ? "reportAll" : "reportNot")}{!v.all_participants_accepted && ` ${v.partners.filter(x => v.not_accepted_participant_ids.includes(x.id)).map(x => x.name).join(", ")}`}</p>}</> : declining ? (
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!reason.trim()) { setError(p("errTaskReason")); return; } void send({ action: "decline", reason: reason.trim() }); }}>
        <Label htmlFor="reason">{p("taskWhy")}</Label><Textarea id="reason" rows={4} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="h-11" onClick={() => { setDeclining(false); setError(null); }}>{p("back")}</Button><Button type="submit" className="h-11" disabled={busy}>{p("send")}</Button></div>
      </form>
    ) : <div className="space-y-3">
      {v.role === "pioneer" && <fieldset className="space-y-3"><legend className="text-sm font-medium">{p("allAccepted")} <span className="font-normal text-muted-foreground">({p("required")})</span></legend>
        <div role="radiogroup" aria-label={p("allAccepted")} className="grid grid-cols-2 gap-2">{([true, false] as const).map(value => <button key={String(value)} type="button" role="radio" aria-checked={allAccepted === value} disabled={busy} onClick={() => { setAllAccepted(value); setError(null); }} className={cn("min-h-12 rounded-2xl border text-sm", allAccepted === value && "border-primary bg-primary/10 font-medium")}>{p(value ? "yes" : "no")}</button>)}</div>
        {!v.partners.length && <p className="text-xs text-muted-foreground">{p("noPartners")}</p>}
        <div hidden={allAccepted !== false} className="space-y-2"><p className="text-sm font-medium">{p("whichParticipants")}</p>{v.partners.map(x => <label key={x.id} className="flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-2 text-sm"><Checkbox className="h-5 w-5 shrink-0" checked={notAccepted.includes(x.id)} disabled={busy} onCheckedChange={on => { setNotAccepted(ids => on === true ? [...ids.filter(id => id !== x.id), x.id] : ids.filter(id => id !== x.id)); setError(null); }} /><span>{x.name}{x.congregation && ` — ${x.congregation}`}</span></label>)}</div>
      </fieldset>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button className="h-12 w-full rounded-2xl text-base" disabled={busy} onClick={confirmTask}>{p("accept")}</Button><Button variant="outline" className="h-12 w-full rounded-2xl" disabled={busy} onClick={() => { setDeclining(true); setError(null); }}>{p("refuse")}</Button></div>}
  </>;
}
