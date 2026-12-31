// Confirmação de designações por WhatsApp: botão ao lado do telefone (um por
// um) e "Vários" no cabeçalho do bloco (fila). A mensagem é montada no aparelho
// conforme quem envia; nada é gravado no servidor.
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, ChevronRight, Copy, MessageCircle, Users } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";
import { useAuthOptional } from "@/hooks/use-auth";
import { EXTERNAL_LINK_PROPS, handleExternalLinkClick } from "@/lib/external-link";
import { getWaSender } from "@/lib/whatsapp-contact.functions";
import { setWaSent, useWaSent } from "@/lib/wa-sent";
import { isNativeApp, openWhatsAppNative, otherWaWay, type WaOpenWay } from "@/lib/whatsapp-open";
import {
  batchGroupKey, buildWaMessage, defaultTreatment, splitTreatment, splitWaPhone, waDigits, waPhone, waUrl,
  type Tr, type Treatment, type WaItem, type WaKind, type WaPhoneParts, type WaSender,
} from "@/lib/whatsapp-confirm";

/* ---- Quem envia ---- */
const WaSenderContext = createContext<WaSender | null>(null);

/** Acesso por código (esposa/anciãos): quem envia vem do retrato da semana. */
export function WaSenderProvider({ value, children }: { value: WaSender | null; children: ReactNode }) {
  return <WaSenderContext.Provider value={value}>{children}</WaSenderContext.Provider>;
}

const senderKey = (uid: string) => `visita-sc:wa-sender:${uid}`;
function readCachedSender(uid: string): WaSender | null {
  try {
    const o: unknown = JSON.parse(localStorage.getItem(senderKey(uid)) ?? "null");
    if (!o || typeof o !== "object") return null;
    const r = o as Record<string, unknown>;
    if (r["kind"] !== "sc" && r["kind"] !== "elder") return null;
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    return { kind: r["kind"], scName: s(r["scName"]), wifeName: s(r["wifeName"]), scPhone: s(r["scPhone"]) };
  } catch (err) {
    console.error("[WhatsApp] cópia local de quem assina:", err);
    return null;
  }
}

const SENDER_TIMEOUT_MS = 6000;

/** Com conta: busca quem assina só quando a folha abre; sem nuvem usa a cópia do aparelho ou o nome do perfil. */
export function useWaSender(enabled: boolean): WaSender {
  const ctx = useContext(WaSenderContext);
  const auth = useAuthOptional();
  const fn = useServerFn(getWaSender);
  const uid = auth?.user?.id ?? null;
  const fallback = useMemo<WaSender>(() => ({
    kind: auth?.role === "superintendent" ? "sc" : "elder",
    scName: auth?.role === "superintendent" ? auth.profile?.full_name?.trim() ?? "" : "", wifeName: "", scPhone: "",
  }), [auth?.role, auth?.profile?.full_name]);
  const q = useQuery({
    queryKey: ["wa-sender", uid],
    enabled: enabled && !ctx && !!uid,
    staleTime: 60 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<WaSender> => {
      const cached = uid ? readCachedSender(uid) : null;
      try {
        const fresh = await Promise.race([
          fn(),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), SENDER_TIMEOUT_MS)),
        ]);
        if (uid) try { localStorage.setItem(senderKey(uid), JSON.stringify(fresh)); } catch (err) { console.error("[WhatsApp] gravação de quem assina:", err); }
        return fresh;
      } catch (err) {
        // Nuvem fora ou sinal fraco: a mensagem sai com o que o aparelho já tem.
        console.error("[WhatsApp] quem assina (usando a cópia do aparelho):", err);
        return cached ?? fallback;
      }
    },
  });
  return ctx ?? q.data ?? fallback;
}

function useBuild(sender: WaSender) {
  const { t, i18n } = useTranslation();
  const tr: Tr = (key, vars) => t(key, vars ?? {});
  return (item: WaItem, treatment: Treatment) => buildWaMessage(item, { sender, treatment, hour: new Date().getHours(), lang: i18n.language || "pt", tr });
}

function WaIcon({ sent, className }: { sent: boolean; className?: string }) {
  return sent ? <Check className={cn("h-4 w-4", className)} /> : <MessageCircle className={cn("h-4 w-4", className)} />;
}

function TreatmentToggle({ value, onChange }: { value: Treatment; onChange: (t: Treatment) => void }) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t("waConfirm.ui.treatment")} className="inline-flex rounded-full border p-0.5 text-xs">
      {(["m", "f"] as const).map((k) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={cn("rounded-full px-2.5 py-1", value === k ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
          {t(k === "m" ? "waConfirm.ui.brother" : "waConfirm.ui.sister")}
        </button>
      ))}
    </div>
  );
}

/* ---- País e número, corrigíveis antes de abrir ---- */
const COUNTRY_KEY = "visita-sc:wa-country";
const OTHER = "other";
function readCountry(): string | null {
  try { return localStorage.getItem(COUNTRY_KEY); } catch (err) { console.error("[WhatsApp] país guardado:", err); return null; }
}
function saveCountry(code: string) {
  try { localStorage.setItem(COUNTRY_KEY, code); } catch (err) { console.error("[WhatsApp] gravação do país:", err); }
}
const initialParts = (raw: string): WaPhoneParts => splitWaPhone(raw, readCountry());

function WaPhoneField({ value, onChange }: { value: WaPhoneParts; onChange: (v: WaPhoneParts) => void }) {
  const { t } = useTranslation();
  const c = COUNTRIES.find((x) => x.code === value.country);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs text-muted-foreground" htmlFor="wa-phone">{t("waConfirm.ui.phoneLabel")}</label>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <Select value={c ? c.code : OTHER}
          onValueChange={(v) => { const code = v === OTHER ? "" : v; if (code) saveCountry(code); onChange({ ...value, country: code }); }}>
          <SelectTrigger aria-label={t("waConfirm.ui.country")} className="h-10 w-28">
            <SelectValue>{c ? `${c.flag} +${c.dial}` : "🌐 +"}</SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {COUNTRIES.map((x) => <SelectItem key={x.code} value={x.code}>{x.flag} {x.name} +{x.dial}</SelectItem>)}
            <SelectItem value={OTHER}>🌐 {t("waConfirm.ui.otherCountry")}</SelectItem>
          </SelectContent>
        </Select>
        <Input id="wa-phone" type="tel" inputMode="tel" autoComplete="off" value={value.local} className="h-10"
          onChange={(e) => onChange({ ...value, local: e.target.value.replace(/[^\d\s()+.-]/g, "").slice(0, 24) })} />
      </div>
      <p className="text-xs text-muted-foreground">{t(waDigits(value) ? "waConfirm.ui.phoneHint" : "waConfirm.ui.phoneEmpty")}</p>
    </div>
  );
}

function OpenWhatsApp({ phone, text, onOpened, className, children }: { phone: string; text: string; onOpened: () => void; className?: string; children: ReactNode }) {
  const { t } = useTranslation();
  // Só no aplicativo instalado: forma que abriu por último, para oferecer a outra como reserva.
  const [tried, setTried] = useState<WaOpenWay | null>(null);
  const cls = cn("inline-flex h-10 items-center justify-center gap-2 rounded-md bg-success px-4 text-sm font-medium text-success-foreground", className);
  if (!phone) return <button type="button" disabled className={cn(cls, "opacity-50")}><MessageCircle className="h-4 w-4" />{children}</button>;
  const url = waUrl(phone, text);
  const openNative = async (first: WaOpenWay) => {
    const way = await openWhatsAppNative(url, first);
    if (!way) { toast.error(t("waConfirm.ui.openFailed")); return; }
    setTried(way);
    onOpened();
  };
  return (
    <>
      <a href={url} {...EXTERNAL_LINK_PROPS}
        onClick={(e) => {
          const online = typeof navigator === "undefined" || navigator.onLine !== false;
          if (online && isNativeApp()) { e.preventDefault(); void openNative("direct"); return; }
          handleExternalLinkClick(e, url, t("waConfirm.ui.offline"));
          if (online) onOpened();
        }}
        className={cls}>
        <MessageCircle className="h-4 w-4" />{children}
      </a>
      {tried && (
        <button type="button" onClick={() => void openNative(otherWaWay(tried))}
          className="col-span-full min-h-11 w-full basis-full text-center text-xs font-medium text-primary underline underline-offset-2">
          {t("waConfirm.ui.tryOther")}
        </button>
      )}
    </>
  );
}

async function copyText(text: string, ok: string, fail: string) {
  try { await navigator.clipboard.writeText(text); toast.success(ok); } catch (err) { console.error("[WhatsApp] copiar:", err); toast.error(fail); }
}

/**
 * Gatilho como <span role="button">: as telas de preenchimento ficam dentro de
 * <fieldset disabled> quando a edição está travada, e um <button> de verdade
 * ficaria desligado junto. Confirmar por WhatsApp não edita nada.
 */
function Trigger({ label, onOpen, className, children }: { label: string; onOpen: () => void; className?: string; children: ReactNode }) {
  return (
    <span role="button" tabIndex={0} aria-label={label} title={label} data-html2canvas-ignore="true"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpen(); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onOpen(); } }}
      className={cn("inline-flex h-8 shrink-0 cursor-pointer select-none print:hidden items-center justify-center gap-1.5 rounded-full border border-success/40 text-xs font-medium text-success hover:bg-success/10 focus-visible:outline-2 focus-visible:outline-ring", className)}>
      {children}
    </span>
  );
}

/* ---- Um por um ---- */
export function WaConfirmButton({ item, compact = false, className }: { item: WaItem; compact?: boolean; className?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const sent = !!useWaSent()[item.id];
  if (!waPhone(item.phone)) return null;
  const label = t("waConfirm.ui.confirmAria", { name: splitTreatment(item.name).bare || t("waConfirm.ui.noName") });
  return (
    <>
      <Trigger label={label} onOpen={() => setOpen(true)} className={cn(compact ? "w-8" : "px-3", className)}>
        <WaIcon sent={sent} />{!compact && <span>{sent ? t("waConfirm.ui.sent") : t("waConfirm.ui.confirm")}</span>}
      </Trigger>
      {open && <WaConfirmSheet item={item} onClose={() => setOpen(false)} />}
    </>
  );
}

function WaConfirmSheet({ item, onClose }: { item: WaItem; onClose: () => void }) {
  const { t } = useTranslation();
  const sender = useWaSender(true);
  const build = useBuild(sender);
  const [parts, setParts] = useState<WaPhoneParts>(() => initialParts(item.phone));
  const phone = waDigits(parts);
  const [treatment, setTreatment] = useState<Treatment>(() => defaultTreatment(item));
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? build(item, treatment);
  const sent = !!useWaSent()[item.id];
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl" onClick={(e) => e.stopPropagation()}>
        <SheetHeader className="text-left">
          <SheetTitle>{t("waConfirm.ui.title")}</SheetTitle>
          <SheetDescription>{splitTreatment(item.name).bare || t("waConfirm.ui.noName")}</SheetDescription>
        </SheetHeader>
        <div className="mx-auto mt-3 flex w-full max-w-xl flex-col gap-3">
          <WaPhoneField value={parts} onChange={setParts} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{t("waConfirm.ui.treatment")}</span>
            <TreatmentToggle value={treatment} onChange={(v) => { setTreatment(v); setEdited(null); }} />
          </div>
          <label className="text-xs text-muted-foreground" htmlFor="wa-confirm-text">{t("waConfirm.ui.message")}</label>
          <Textarea id="wa-confirm-text" value={text} onChange={(e) => setEdited(e.target.value)} rows={12} className="text-sm leading-relaxed" />
          {sent && (
            <button type="button" onClick={() => setWaSent(item.id, false)} className="self-start text-xs text-muted-foreground underline">
              {t("waConfirm.ui.unmark")}
            </button>
          )}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <Button type="button" variant="outline" onClick={() => void copyText(text, t("waConfirm.ui.copied"), t("waConfirm.ui.copyFail"))}>
              <Copy className="mr-1 h-4 w-4" />{t("waConfirm.ui.copy")}
            </Button>
            <OpenWhatsApp phone={phone} text={text} onOpened={() => setWaSent(item.id, true)}>{t("waConfirm.ui.open")}</OpenWhatsApp>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---- Vários de uma vez (fila) ---- */
export function WaBatchButton({ items, compact = false, className }: { items: WaItem[]; compact?: boolean; className?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const named = items.filter((i) => i.name);
  if (named.filter((i) => waPhone(i.phone)).length < 1) return null;
  return (
    <>
      <Trigger label={t("waConfirm.ui.manyAria")} onOpen={() => setOpen(true)} className={cn(compact ? "w-8" : "px-3", className)}>
        <Users className="h-4 w-4" />{!compact && <span>{t("waConfirm.ui.many")}</span>}
      </Trigger>
      {open && <WaBatchSheet items={named} onClose={() => setOpen(false)} />}
    </>
  );
}

function groupLabel(kind: WaKind, key: string, t: (k: string) => string): string {
  if (kind === "meal") return t(`meals.${key}`);
  return t(key === "wife" ? "waConfirm.ui.forWife" : "waConfirm.ui.forSc");
}

function WaBatchSheet({ items, onClose }: { items: WaItem[]; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const sender = useWaSender(true);
  const build = useBuild(sender);
  const sentMap = useWaSent();
  const ok = (i: WaItem) => !!waPhone(i.phone);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(items.filter((i) => ok(i) && !sentMap[i.id]).map((i) => i.id)));
  const [treat, setTreat] = useState<Record<string, Treatment>>({});
  const [preview, setPreview] = useState(false);
  const [queue, setQueue] = useState<WaItem[] | null>(null);
  const [pos, setPos] = useState(0);
  const [edited, setEdited] = useState<string | null>(null);
  // Correção do país/número de cada pessoa da fila; vale só para este envio.
  const [phones, setPhones] = useState<Record<string, WaPhoneParts>>({});
  const treatmentOf = (i: WaItem): Treatment => treat[i.id] ?? defaultTreatment(i);
  const groups = useMemo(() => {
    const seen: string[] = [];
    for (const i of items) { const k = batchGroupKey(i); if (k && ok(i) && !seen.includes(k)) seen.push(k); }
    return seen.length > 1 ? seen : [];
  }, [items]);
  const kind = items[0]?.kind ?? "meal";
  const sendableIds = items.filter(ok).map((i) => i.id);
  const pickOnly = (ids: string[]) => setPicked(new Set(ids));
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const dateShort = (iso: string | null) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
    if (!m) return "";
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    try { return `${new Intl.DateTimeFormat(i18n.language || "pt", { weekday: "short", timeZone: "UTC" }).format(d)} ${m[3]}/${m[2]}`; } catch { return `${m[3]}/${m[2]}`; }
  };
  const sub = (i: WaItem) => [dateShort(i.date), i.kind === "meal" && i.mealType ? t(`meals.${i.mealType}`) : i.kind === "field" ? i.period : i.time?.slice(0, 5)].filter(Boolean).join(" ");

  const current = queue?.[pos] ?? null;
  const advance = () => {
    if (!queue) return;
    // Trocar de pessoa na fila descarta o ajuste manual do texto anterior.
    setEdited(null);
    if (pos + 1 >= queue.length) { toast.success(t("waConfirm.ui.done")); onClose(); return; }
    setPos(pos + 1);
  };

  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl" onClick={(e) => e.stopPropagation()}>
        <SheetHeader className="text-left">
          <SheetTitle>{current && queue ? t("waConfirm.ui.step", { n: String(pos + 1), total: String(queue.length), name: splitTreatment(current.name).bare }) : t("waConfirm.ui.manyTitle")}</SheetTitle>
          <SheetDescription>{t("waConfirm.ui.manyHint")}</SheetDescription>
        </SheetHeader>
        {current && queue ? (() => {
          const text = edited ?? build(current, treatmentOf(current));
          const last = pos + 1 >= queue.length;
          const parts = phones[current.id] ?? initialParts(current.phone);
          return (
            <div className="mx-auto mt-3 flex w-full max-w-xl flex-col gap-3">
              <WaPhoneField value={parts} onChange={(v) => setPhones((m) => ({ ...m, [current.id]: v }))} />
              <Textarea aria-label={t("waConfirm.ui.message")} value={text} onChange={(e) => setEdited(e.target.value)} rows={10} className="text-sm leading-relaxed" />
              <OpenWhatsApp phone={waDigits(parts)} text={text} onOpened={() => setWaSent(current.id, true)}>{t("waConfirm.ui.open")}</OpenWhatsApp>
              <p className="text-xs text-muted-foreground">{t("waConfirm.ui.back")}</p>
              <div className="grid grid-cols-3 gap-2">
                <Button type="button" variant="ghost" onClick={() => { setQueue(null); setPos(0); setEdited(null); }}>{t("waConfirm.ui.backToList")}</Button>
                <Button type="button" variant="outline" onClick={advance}>{t("waConfirm.ui.skip")}</Button>
                <Button type="button" onClick={advance}>{last ? t("waConfirm.ui.finish") : t("waConfirm.ui.next")}{!last && <ChevronRight className="ml-1 h-4 w-4" />}</Button>
              </div>
            </div>
          );
        })() : (
          <div className="mx-auto mt-3 flex w-full max-w-xl flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => pickOnly(sendableIds)} className="rounded-full border px-3 py-1 text-xs">{t("waConfirm.ui.all")}</button>
              {groups.map((g) => (
                <button key={g} type="button" onClick={() => pickOnly(items.filter((i) => ok(i) && batchGroupKey(i) === g).map((i) => i.id))}
                  className="rounded-full border px-3 py-1 text-xs">{groupLabel(kind, g, t)}</button>
              ))}
              <button type="button" onClick={() => pickOnly([])} className="rounded-full border px-3 py-1 text-xs text-muted-foreground">{t("waConfirm.ui.none")}</button>
            </div>
            <ul className="divide-y rounded-lg border">
              {items.map((i) => {
                const can = ok(i), on = picked.has(i.id);
                return (
                  <li key={i.id} className="px-3 py-2">
                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                      <Checkbox checked={on} disabled={!can} onCheckedChange={() => toggle(i.id)} aria-label={splitTreatment(i.name).bare} />
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", !can && "text-muted-foreground")}>{splitTreatment(i.name).bare}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[sub(i), can ? null : t("waConfirm.ui.noPhone")].filter(Boolean).join(" · ")}
                          {sentMap[i.id] ? <span className="ml-1 text-success">✓ {t("waConfirm.ui.sent")}</span> : null}
                        </p>
                      </div>
                      {can && <TreatmentToggle value={treatmentOf(i)} onChange={(v) => setTreat((m) => ({ ...m, [i.id]: v }))} />}
                    </div>
                    {preview && can && on && <pre className="mt-2 whitespace-pre-wrap rounded-md bg-muted p-2 font-sans text-xs leading-relaxed">{build(i, treatmentOf(i))}</pre>}
                  </li>
                );
              })}
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setPreview((v) => !v)} aria-expanded={preview}>
                {t(preview ? "waConfirm.ui.hidePreview" : "waConfirm.ui.preview")}
              </Button>
              <Button type="button" disabled={picked.size === 0}
                onClick={() => { setQueue(items.filter((i) => ok(i) && picked.has(i.id))); setPos(0); setEdited(null); }}>
                {t("waConfirm.ui.send", { count: String(picked.size) })}<ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ---- Texto pronto (convites da Escola de Pioneiros): um ou vários, em fila ---- */
export interface WaTextItem { id: string; name: string; phone: string; text: string }
export function WaTextSheet({ items, onOpened, onClose }: { items: WaTextItem[]; onOpened: (id: string) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(0);
  const [parts, setParts] = useState<Record<string, WaPhoneParts>>({});
  const [edited, setEdited] = useState<Record<string, string>>({});
  const cur = items[pos];
  if (!cur) return null;
  const phone = parts[cur.id] ?? initialParts(cur.phone), text = edited[cur.id] ?? cur.text;
  const many = items.length > 1, last = pos + 1 >= items.length;
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl">
        <SheetHeader className="text-left">
          <SheetTitle>{many ? t("waConfirm.ui.step", { n: String(pos + 1), total: String(items.length), name: cur.name }) : cur.name}</SheetTitle>
          <SheetDescription>{t(many ? "waConfirm.ui.manyHint" : "waConfirm.ui.title")}</SheetDescription>
        </SheetHeader>
        <div className="mx-auto mt-3 flex w-full max-w-xl flex-col gap-3">
          <WaPhoneField value={phone} onChange={(v) => setParts((m) => ({ ...m, [cur.id]: v }))} />
          <Textarea aria-label={t("waConfirm.ui.message")} value={text} onChange={(e) => setEdited((m) => ({ ...m, [cur.id]: e.target.value }))} rows={10} className="text-sm leading-relaxed" />
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <Button type="button" variant="outline" onClick={() => void copyText(text, t("waConfirm.ui.copied"), t("waConfirm.ui.copyFail")).then(() => onOpened(cur.id))}>
              <Copy className="mr-1 h-4 w-4" />{t("waConfirm.ui.copy")}
            </Button>
            <OpenWhatsApp key={cur.id} phone={waDigits(phone)} text={text} onOpened={() => onOpened(cur.id)}>{t("waConfirm.ui.open")}</OpenWhatsApp>
          </div>
          {many && (
            <Button type="button" variant="ghost" onClick={() => (last ? onClose() : setPos(pos + 1))}>
              {last ? t("waConfirm.ui.finish") : t("waConfirm.ui.next")}{!last && <ChevronRight className="ml-1 h-4 w-4" />}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
