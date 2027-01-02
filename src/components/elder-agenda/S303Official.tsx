// S-303 no desenho do formulário oficial (igual ao S21Official: só leitura, só texto, cores do app).
import type { ReactNode } from "react";
import { EXTERNAL_LINK_PROPS, handleExternalLinkClick } from "@/lib/external-link";
import type { AnalysisS303 } from "@/lib/elder-agenda/analysis-import";

const Field = ({ label, value, className = "" }: { label: string; value: string; className?: string }) => (
  <div className={`flex min-w-0 flex-wrap items-end gap-x-1.5 ${className}`}>
    <dt className="text-xs text-muted-foreground">{label}:</dt>
    <dd className="min-h-6 min-w-[6rem] flex-1 break-words border-b border-foreground/40 px-1 text-sm font-medium">{value}</dd>
  </div>
);

/** Troca os trechos com endereço oficial por links, sem mexer no resto do texto. */
export function linkify(text: string, links: AnalysisS303["links"]): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  for (let n = 0; rest && n < 100; n++) {
    let at = -1, hit: AnalysisS303["links"][number] | undefined;
    for (const l of links) { const i = rest.indexOf(l.text); if (i >= 0 && (at < 0 || i < at)) { at = i; hit = l; } }
    if (!hit) break;
    const url = hit.url;
    if (at) out.push(rest.slice(0, at));
    out.push(<a key={n} href={url} {...EXTERNAL_LINK_PROPS} onClick={(e) => handleExternalLinkClick(e, url)} className="text-primary underline underline-offset-2">{hit.text}</a>);
    rest = rest.slice(at + hit.text.length);
  }
  if (rest) out.push(rest);
  return out;
}

export function S303Official({ d }: { d: AnalysisS303 }) {
  return (
    <article className="mx-auto w-full max-w-4xl space-y-3 rounded-2xl border bg-card p-4 md:p-6">
      <h4 className="text-center text-sm font-bold uppercase leading-snug">Relatório sobre a visita do superintendente de circuito à congregação</h4>
      <dl className="grid gap-x-4 gap-y-2 border-b-2 border-foreground/70 pb-3 md:grid-cols-2">
        <Field label="Número da congregação" value={d.number} />
        <Field label="Datas em que visitou" value={d.dates} />
        <Field label="Nome da congregação" value={d.name} className="md:col-span-2" />
        <Field label="Cidade" value={d.city} />
        <Field label="Província ou estado" value={d.state} />
        <Field label="Sup. de circuito" value={d.sc} />
        <Field label="Número do circuito" value={d.circuit} />
      </dl>
      <p className="text-xs text-muted-foreground">Descreva brevemente o espírito da congregação e que encorajamento ou conselhos foram dados:</p>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{linkify(d.body, d.links)}</p>
      <p className="text-xs leading-snug text-muted-foreground">(Antes de terminar a visita à congregação no domingo, e numa hora que não interfira na programação de serviço de campo, considere este relatório com a comissão de serviço da congregação. Deixe uma cópia com o coordenador do corpo de anciãos para que todos os anciãos a leiam e para que a recapitulem na próxima reunião trimestral dos anciãos.)</p>
      <p className="text-[11px] text-muted-foreground">{d.form || "S-303"}</p>
    </article>
  );
}
