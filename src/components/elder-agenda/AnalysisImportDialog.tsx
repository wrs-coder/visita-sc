// Importar do Analisador: o SC escolhe as seções e o tópico de cada uma, e vincula os S-21 dos
// recomendados aos nomes da pauta. Tudo é lido no aparelho; só a pauta e as recomendações novas vão à nuvem.
import { describeError } from "@/lib/error-messages";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, FileUp, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import i18n from "@/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MAX_CARDS, newCard, type AgendaAutoRec, type AgendaBlock, type AgendaPayload } from "@/lib/elder-agenda/agenda";
import { analysisTitle, importTitles, MAX_ANALYSIS_TITLE, renameAnalysis, bestMatch, composeSections, defaultLayout, moveSub, parseAnalysisFile, type AnalysisFile, type ImportLayout } from "@/lib/elder-agenda/analysis-import";
import { DropReceiver } from "./DropReceiver";
import type { ElderVisitEventDTO } from "@/lib/elder-program.functions";
import { runOrQueue } from "@/lib/action-queue";
import { blankProgramRow, newActionId, programScope, queuedOk } from "@/lib/visit-week-pending";

const NEW = "__new", SKIP = "__skip";
/** Tópico sugerido para cada seção: Recomendações para designações, Assunto local para o resto. */
function defaultBlock(blocks: AgendaBlock[], key: string): string {
  const withType = (t: string) => blocks.find((b) => b.cards.some((c) => c.type === t))?.id;
  if (key === "desig") return withType("recs") ?? blocks[0]?.id ?? "";
  return withType("local") ?? withType("notes") ?? blocks[0]?.id ?? "";
}

export function AnalysisImportDialog({ initialCode = "", open, onOpenChange, visitId, payload, recommendations, onApply }: {
  initialCode?: string; open: boolean; onOpenChange: (v: boolean) => void; visitId: string; payload: AgendaPayload; recommendations: AgendaAutoRec[];
  onApply: (next: AgendaPayload, reload: boolean) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<AnalysisFile | null>(null);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [withRecs, setWithRecs] = useState(true);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [layout, setLayout] = useState<ImportLayout>({});
  const [off, setOff] = useState<Set<string>>(new Set());
  const [wide, setWide] = useState<Record<string, boolean>>({});
  const [step, setStep] = useState<"pick" | "link">("pick");
  const [links, setLinks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const cands = recommendations.map((r) => ({ id: r.id, name: r.name || r.title.split(" — ")[0] || r.title }));

  const onFile = async (f: File | undefined) => { if (f) loadText(await f.text()); };
  const loadText = (text: string) => {
    try {
      const parsed = parseAnalysisFile(text);
      setFile(parsed);
      setTitles(importTitles(parsed, payload.blocks.flatMap((b) => b.cards.flatMap((c) => c.type === "analysis" && c.analysis ? [c.analysis] : []))));
      setPick(Object.fromEntries(parsed.sections.map((s) => [s.key, defaultBlock(payload.blocks, s.key)])));
      setLayout(defaultLayout(parsed)); setOff(new Set()); setWide({});
      setLinks(parsed.recs.map((r) => bestMatch(r.name, cands) ?? NEW));
      setStep("pick");
    } catch (e) { toast.error(describeError(e, "Não foi possível ler o arquivo.")); }
  };

  const apply = async () => {
    if (!file) return;
    const composed = composeSections(file, layout, off).filter((s) => pick[s.key]);
    if (composed.some((s) => !analysisTitle(titles[s.key] ?? s.title))) {
      toast.error(i18n.t("agendaAnalysis.invalidTitle")); return;
    }
    setBusy(true);
    try {
      let blocks = payload.blocks.map((b) => ({ ...b, cards: b.cards.slice() }));
      const chosen = composed.map((s) => renameAnalysis(s, titles[s.key] ?? s.title)!);
      // Importar de novo troca a seção antiga, não duplica.
      blocks = blocks.map((b) => ({ ...b, cards: b.cards.filter((c) => !(c.type === "analysis" && chosen.some((s) => s.key === c.analysis?.key))) }));
      let skipped = 0;
      for (const s of chosen) {
        const b = blocks.find((x) => x.id === pick[s.key]);
        if (!b || b.cards.length >= MAX_CARDS) { skipped++; continue; }
        b.cards.push(newCard("analysis", { analysis: s }));
      }
      let reload = false;
      const recs = withRecs ? file.recs : [];
      if (recs.length) {
        let recsCard = blocks.flatMap((b) => b.cards).find((c) => c.type === "recs");
        if (!recsCard) {
          const b = blocks.find((x) => x.id === defaultBlock(blocks, "desig")) ?? blocks[0];
          if (b && b.cards.length < MAX_CARDS) { recsCard = newCard("recs"); b.cards.push(recsCard); }
        }
        if (recsCard) {
          const recInfo = { ...recsCard.recInfo };
          for (let i = 0; i < recs.length; i++) {
            const r = recs[i]!; let id = links[i] ?? NEW;
            if (id === SKIP) continue;
            if (id === NEW) {
              // Pela fila do aparelho: sem a nuvem, a recomendação fica guardada e sobe depois.
              const newId = newActionId();
              const q = { area: "program" as const, scope: programScope(visitId) };
              const res = await runOrQueue("program.createRecommendation", { visitId, id: newId }, { ...q, queuedResult: queuedOk({ row: blankProgramRow("recommendations", visitId, newId, 0) as ElderVisitEventDTO | null }) });
              if (!res.ok || !res.row) { toast.error(`Não foi possível criar ${r.name}.`); continue; }
              id = res.row.id;
              await runOrQueue("program.update", { id, visitId, section: "recommendations", patch: { purpose: r.purpose, full_name: r.name, family_members: r.family.join(", ") || null, field_group: r.fieldGroup || null } }, { ...q, queuedResult: queuedOk() });
              reload = true;
            }
            const cur = recInfo[id] ?? { family: "", fieldGroup: "", info: "" };
            recInfo[id] = { ...cur, s21: r.s21 };
          }
          const cardId = recsCard.id;
          blocks = blocks.map((b) => ({ ...b, cards: b.cards.map((c) => (c.id === cardId ? { ...c, recInfo } : c)) }));
        }
      }
      await onApply({ ...payload, blocks }, reload);
      if (skipped) toast.warning(`${skipped} parte(s) não couberam: o tópico já tem ${MAX_CARDS} cartões.`);
      onOpenChange(false);
    } finally { setBusy(false); }
  };

  const sel = "h-10 w-full rounded-xl border bg-background px-2 text-sm";
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!busy) onOpenChange(v); }}>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4 pb-8">
        <SheetHeader><SheetTitle className="text-center">{step === "link" ? "Vincular cartões S-21" : "Importar do Analisador"}</SheetTitle></SheetHeader>
        <input ref={fileRef} type="file" accept=".visitasc,.json,application/json" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
        {!file ? (
          <div className="mt-4 space-y-3 text-center">
            <p className="text-sm text-muted-foreground">No Analisador, toque em “Enviar para a Pauta (Visita SC)” e escolha aqui o arquivo gerado.</p>
            <Button className="w-full" onClick={() => fileRef.current?.click()}><FileUp className="h-4 w-4" />Escolher arquivo</Button>
            <DropReceiver initialCode={initialCode} onText={loadText} />
          </div>
        ) : step === "pick" ? (
          <div className="mt-3 space-y-3">
            <p className="text-center text-xs text-muted-foreground">{[file.congregation, file.period].filter(Boolean).join(" · ")}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">O que importar · tópico da pauta</p>
            <div className="divide-y rounded-2xl border">
              {file.sections.map((s) => {
                const refs = layout[s.key] ?? [], open = !!wide[s.key], shown = open ? refs : refs.slice(0, 6);
                const titleOf = (k: string) => file.sections.find((x) => x.key === k)?.title ?? k;
                return (
                <div key={s.key} className="space-y-1.5 p-3">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" className="h-5 w-5 accent-primary" checked={!!pick[s.key]} onChange={(e) => setPick((m) => ({ ...m, [s.key]: e.target.checked ? defaultBlock(payload.blocks, s.key) : "" }))} />
                    <span className="min-w-0 break-words">{s.title} <span className="text-muted-foreground">({refs.filter((r) => !off.has(`${r.from}:${r.page}`)).length})</span></span>
                  </label>
                  {pick[s.key] ? (
                    <>
                    <label className="block space-y-1 text-xs text-muted-foreground">
                      <span>{i18n.t("agendaAnalysis.importTitle")}</span>
                      <Input value={titles[s.key] ?? s.title} maxLength={MAX_ANALYSIS_TITLE}
                        aria-label={i18n.t("agendaAnalysis.importTitleFor", { title: s.title })}
                        onChange={(e) => setTitles((m) => ({ ...m, [s.key]: e.target.value }))} />
                    </label>
                    <select aria-label={`Tópico para ${s.title}`} className={sel} value={pick[s.key]} onChange={(e) => setPick((m) => ({ ...m, [s.key]: e.target.value }))}>
                      {payload.blocks.map((b, i) => <option key={b.id} value={b.id}>{i + 1}. {b.title}</option>)}
                    </select>
                    <ul className="space-y-1">
                      {shown.map((r, i) => {
                        const id = `${r.from}:${r.page}`, src = file.sections.find((x) => x.key === r.from), lab = src?.pages[r.page]?.label ?? "";
                        return (
                          <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 rounded-xl bg-muted/50 px-2 py-1">
                            <input type="checkbox" aria-label={`Incluir ${lab}`} className="h-4 w-4 accent-primary" checked={!off.has(id)} onChange={() => setOff((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; })} />
                            <span className={`min-w-0 truncate text-xs ${off.has(id) ? "text-muted-foreground line-through" : ""}`}>{r.from !== s.key ? `${titleOf(r.from)} · ` : ""}{lab}</span>
                            <span className="flex shrink-0 items-center gap-0.5">
                              <button type="button" aria-label="Subir" disabled={i === 0} className="rounded-lg p-1 disabled:opacity-30" onClick={() => setLayout((l) => moveSub(l, s.key, i, s.key, i - 1))}><ChevronUp className="h-4 w-4" /></button>
                              <button type="button" aria-label="Descer" disabled={i === refs.length - 1} className="rounded-lg p-1 disabled:opacity-30" onClick={() => setLayout((l) => moveSub(l, s.key, i, s.key, i + 1))}><ChevronDown className="h-4 w-4" /></button>
                              <select aria-label={`Mover ${lab} para`} className="h-7 max-w-[5.5rem] rounded-lg border bg-background px-1 text-[11px]" value="" onChange={(e) => { const to = e.target.value; if (to) setLayout((l) => moveSub(l, s.key, i, to)); }}>
                                <option value="">Mover…</option>
                                {file.sections.filter((x) => x.key !== s.key).map((x) => <option key={x.key} value={x.key}>{x.title}</option>)}
                              </select>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    {refs.length > 6 ? (
                      <button type="button" className="w-full rounded-xl py-1 text-xs font-medium text-primary" onClick={() => setWide((w) => ({ ...w, [s.key]: !open }))}>
                        {open ? "Recolher ⌃" : `+ ${refs.length - 6} subcards ⌄`}
                      </button>
                    ) : null}
                    </>
                  ) : null}
                </div>
                );
              })}
              {file.recs.length ? (
                <label className="flex items-center gap-2 p-3 text-sm font-medium">
                  <input type="checkbox" className="h-5 w-5 accent-primary" checked={withRecs} onChange={(e) => setWithRecs(e.target.checked)} />
                  Recomendados ({file.recs.length}) → Recomendações
                </label>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => fileRef.current?.click()}>Outro arquivo</Button>
              {withRecs && file.recs.length
                ? <Button className="flex-1" onClick={() => setStep("link")}>Continuar</Button>
                : <Button className="flex-1" disabled={busy} onClick={() => void apply()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Importar</Button>}
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-center text-xs text-muted-foreground">Escolha a quem cada cartão pertence na pauta. O que já foi escrito não muda.</p>
            <div className="divide-y rounded-2xl border">
              {file.recs.map((r, i) => (
                <div key={i} className="space-y-1.5 p-3">
                  <p className="text-sm font-semibold break-words">S-21 {r.name}{r.family.length ? <span className="font-normal text-muted-foreground"> (+ {r.family.join(", ")})</span> : null}</p>
                  <p className="text-xs text-muted-foreground">{r.purpose === "elder" ? "Ancião" : "Servo ministerial"}{r.fieldGroup ? ` · ${r.fieldGroup}` : ""}</p>
                  <select aria-label={`Na pauta: ${r.name}`} className={sel} value={links[i] ?? NEW} onChange={(e) => setLinks((l) => l.map((x, j) => (j === i ? e.target.value : x)))}>
                    {cands.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    <option value={NEW}>— Criar novo recomendado</option>
                    <option value={SKIP}>— Não vincular</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep("pick")}>Voltar</Button>
              <Button className="flex-1" disabled={busy} onClick={() => void apply()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Importar</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
